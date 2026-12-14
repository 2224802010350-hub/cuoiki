
using System.Data;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using RestoRevenue.API.Data;
using RestoRevenue.API.DTOs;
using RestoRevenue.API.Models;

namespace RestoRevenue.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class ChamCongController : ControllerBase
    {
        private readonly ApplicationDbContext _context;
        private readonly IWebHostEnvironment _environment;

        private const int MaxImageBytes = 2 * 1024 * 1024;
        private const double MaxGpsAccuracy = 500;

        public ChamCongController(
            ApplicationDbContext context,
            IWebHostEnvironment environment)
        {
            _context = context;
            _environment = environment;
        }

        // ==========================================
        // NHÂN VIÊN ĐANG ĐĂNG NHẬP
        // ==========================================

        private async Task<NhanVien?> LayNhanVienDangNhap()
        {
            var claim = User.FindFirstValue(
                ClaimTypes.NameIdentifier);

            if (!int.TryParse(claim, out var maTaiKhoan))
                return null;

            return await _context.NhanViens
                .Include(nv => nv.ChiNhanh)
                .FirstOrDefaultAsync(nv =>
                    nv.MaTaiKhoan == maTaiKhoan);
        }

        private async Task<ChamCong?> LayChamCongGanNhat(
            int maNhanVien)
        {
            return await _context.ChamCongs
                .Where(cc =>
                    cc.MaNhanVien == maNhanVien)
                .OrderByDescending(cc => cc.ThoiGian)
                .ThenByDescending(cc => cc.MaChamCong)
                .FirstOrDefaultAsync();
        }

        // Giữ thời gian địa phương Việt Nam,
        // tương thích dữ liệu DateTime cũ.
        private static DateTime GioVietNam()
        {
            return DateTime.SpecifyKind(
                DateTime.UtcNow.AddHours(7),
                DateTimeKind.Unspecified);
        }

        // ==========================================
        // TÍNH KHOẢNG CÁCH GPS - HAVERSINE
        // ==========================================

        private static double TinhKhoangCach(
            double lat1,
            double lon1,
            double lat2,
            double lon2)
        {
            const double R = 6371000;

            double Rad(double value)
                => value * Math.PI / 180;

            var dLat = Rad(lat2 - lat1);
            var dLon = Rad(lon2 - lon1);

            var a =
                Math.Sin(dLat / 2) *
                Math.Sin(dLat / 2) +

                Math.Cos(Rad(lat1)) *
                Math.Cos(Rad(lat2)) *

                Math.Sin(dLon / 2) *
                Math.Sin(dLon / 2);

            a = Math.Clamp(a, 0, 1);

            return R * 2 * Math.Atan2(
                Math.Sqrt(a),
                Math.Sqrt(1 - a));
        }

        private static bool ToaDoHopLe(
            double? viDo,
            double? kinhDo)
        {
            return viDo.HasValue &&
                   kinhDo.HasValue &&
                   double.IsFinite(viDo.Value) &&
                   double.IsFinite(kinhDo.Value) &&
                   viDo.Value >= -90 &&
                   viDo.Value <= 90 &&
                   kinhDo.Value >= -180 &&
                   kinhDo.Value <= 180;
        }

        private static bool DaCauHinhViTri(
            ChiNhanh chiNhanh)
        {
            return ToaDoHopLe(
                       chiNhanh.ViDo,
                       chiNhanh.KinhDo) &&
                   chiNhanh.BanKinhChamCong >= 20 &&
                   chiNhanh.BanKinhChamCong <= 500 &&
                   !(chiNhanh.ViDo == 0 &&
                     chiNhanh.KinhDo == 0);
        }

        // ==========================================
        // THƯ MỤC ẢNH RIÊNG
        // KHÔNG SỬ DỤNG WWWROOT
        // ==========================================

        private string ThuMucAnh()
        {
            return Path.Combine(
                _environment.ContentRootPath,
                "PrivateStorage",
                "ChamCong");
        }

        private static byte[]? DocAnh(string? data)
        {
            if (string.IsNullOrWhiteSpace(data))
                return null;

            const string prefix =
                "data:image/jpeg;base64,";

            if (!data.StartsWith(
                    prefix,
                    StringComparison.OrdinalIgnoreCase))
                return null;

            var base64 = data.Substring(prefix.Length);

            if (base64.Length >
                ((MaxImageBytes + 2) / 3) * 4)
                return null;

            try
            {
                var bytes = Convert.FromBase64String(
                    base64);

                if (bytes.Length < 100 ||
                    bytes.Length > MaxImageBytes)
                    return null;

                // Kiểm tra dấu nhận dạng JPEG.
                if (bytes[0] != 0xFF ||
                    bytes[1] != 0xD8 ||
                    bytes[2] != 0xFF ||
                    bytes[^2] != 0xFF ||
                    bytes[^1] != 0xD9)
                    return null;

                return bytes;
            }
            catch (FormatException)
            {
                return null;
            }
        }

        // ==========================================
        // TRẠNG THÁI HIỆN TẠI CỦA NHÂN VIÊN
        // Không trả lịch sử hoặc tổng giờ công.
        // ==========================================

        [HttpGet("trang-thai")]
        public async Task<IActionResult> GetTrangThai()
        {
            var nv = await LayNhanVienDangNhap();

            if (nv == null || !nv.TrangThai)
                return Forbid();

            if (nv.ChiNhanh == null ||
                !nv.ChiNhanh.TrangThai)
                return BadRequest(new
                {
                    message = "Chi nhánh đã ngừng hoạt động."
                });

            var ganNhat = await LayChamCongGanNhat(
                nv.MaNhanVien);

            var dangLamViec =
                ganNhat?.LoaiChamCong == "VaoCa";

            var conCaDangMo = await _context.CaLams
                .AnyAsync(c =>
                    c.MaNhanVien == nv.MaNhanVien &&
                    c.TrangThai == "DangMo");

            var daCauHinh = DaCauHinhViTri(
                nv.ChiNhanh);

            return Ok(new
            {
                nv.MaNhanVien,
                nv.HoTen,
                nv.MaChiNhanh,
                tenChiNhanh = nv.ChiNhanh.TenChiNhanh,

                dangLamViec,
                conCaDangMo,
                daCauHinhViTri = daCauHinh,

                loaiChamCongTiepTheo =
                    dangLamViec ? "RaCa" : "VaoCa",

                banKinhChamCong =
                    nv.ChiNhanh.BanKinhChamCong,

                thoiGianMayChu = GioVietNam()
            });
        }

        // ==========================================
        // CHẶN API LỊCH SỬ CÁ NHÂN CŨ
        // ==========================================

        [HttpGet("cua-toi")]
        public IActionResult GetCuaToi()
        {
            return StatusCode(403, new
            {
                message =
                    "Lịch sử chấm công chỉ dành cho quản lý và chủ quán."
            });
        }

        // ==========================================
        // CHẤM CÔNG VÀO - RA
        // ==========================================

        [HttpPost]
        [RequestSizeLimit(3000000)]
        public async Task<IActionResult> Create(
            [FromBody] TaoChamCongDTO dto)
        {
            var loai = dto.LoaiChamCong.Trim();

            if (loai != "VaoCa" && loai != "RaCa")
                return BadRequest(new
                {
                    message = "Loại chấm công không hợp lệ."
                });

            if (!ToaDoHopLe(dto.ViDo, dto.KinhDo))
                return BadRequest(new
                {
                    message = "Vui lòng cung cấp vị trí GPS hợp lệ."
                });

            if (!dto.DoChinhXacGPS.HasValue ||
                !double.IsFinite(dto.DoChinhXacGPS.Value) ||
                dto.DoChinhXacGPS.Value <= 0 ||
                dto.DoChinhXacGPS.Value > MaxGpsAccuracy)
                return BadRequest(new
                {
                    message = "GPS chưa đủ chính xác. Vui lòng lấy lại vị trí."
                });

            var anh = DocAnh(dto.HinhAnh);

            if (anh == null)
                return BadRequest(new
                {
                    message =
                        "Ảnh chấm công phải là JPEG hợp lệ và không vượt quá 2 MB."
                });

            // Giao dịch Serializable hạn chế hai yêu cầu
            // chấm công đồng thời cùng một nhân viên.

            await using var transaction =
                await _context.Database.BeginTransactionAsync(
                    IsolationLevel.Serializable);

            var nv = await LayNhanVienDangNhap();

            if (nv == null || !nv.TrangThai)
                return Forbid();

            if (nv.ChiNhanh == null ||
                !nv.ChiNhanh.TrangThai)
                return BadRequest(new
                {
                    message = "Chi nhánh không hoạt động."
                });

            var chiNhanh = nv.ChiNhanh;

            if (!DaCauHinhViTri(chiNhanh))
                return BadRequest(new
                {
                    message =
                        "Chi nhánh chưa được cấu hình vị trí chấm công."
                });

            var khoangCach = TinhKhoangCach(
                chiNhanh.ViDo!.Value,
                chiNhanh.KinhDo!.Value,
                dto.ViDo!.Value,
                dto.KinhDo!.Value
            );

            if (khoangCach > chiNhanh.BanKinhChamCong)
                return BadRequest(new
                {
                    message =
                        $"Bạn cách nhà hàng khoảng {Math.Round(khoangCach)} m. " +
                        $"Phạm vi cho phép là {chiNhanh.BanKinhChamCong} m.",
                    khoangCach = Math.Round(khoangCach, 1)
                });

            var ganNhat = await LayChamCongGanNhat(
                nv.MaNhanVien);

            var dangLamViec =
                ganNhat?.LoaiChamCong == "VaoCa";

            if (loai == "VaoCa" && dangLamViec)
                return Conflict(new
                {
                    message =
                        "Bạn đã chấm công vào. Hãy chấm công ra trước."
                });

            if (loai == "RaCa" && !dangLamViec)
                return Conflict(new
                {
                    message =
                        "Bạn phải chấm công vào trước."
                });

            if (loai == "RaCa")
            {
                if (ganNhat!.MaChiNhanh != nv.MaChiNhanh)
                    return Conflict(new
                    {
                        message =
                            "Phiên làm việc thuộc chi nhánh khác. Hãy liên hệ quản lý."
                    });

                var conCaDangMo = await _context.CaLams
                    .AnyAsync(c =>
                        c.MaNhanVien == nv.MaNhanVien &&
                        c.TrangThai == "DangMo");

                if (conCaDangMo)
                    return BadRequest(new
                    {
                        message =
                            "Hãy đóng ca bán hàng trước khi chấm công ra."
                    });
            }

            var now = GioVietNam();

            if (ganNhat != null && now < ganNhat.ThoiGian)
                return Conflict(new
                {
                    message =
                        "Thời gian chấm công không hợp lệ. Hãy liên hệ quản lý."
                });

            // Backend tự sinh tên file,
            // không sử dụng tên file từ client.

            var tenFile =
                $"{Guid.NewGuid():N}.jpg";

            var thuMuc = ThuMucAnh();

            var duongDan = Path.Combine(
                thuMuc, tenFile);

            var chamCong = new ChamCong
            {
                MaNhanVien = nv.MaNhanVien,
                MaChiNhanh = nv.MaChiNhanh,
                ThoiGian = now,

                LoaiChamCong = loai,
                HinhAnh = tenFile,

                ViDo = dto.ViDo,
                KinhDo = dto.KinhDo,

                KhoangCach = Math.Round(
                    khoangCach, 2),

                DoChinhXacGPS = dto.DoChinhXacGPS,

                PhuongThuc = "CameraGPS"
            };

            var daThuCommit = false;

            try
            {
                Directory.CreateDirectory(thuMuc);

                await System.IO.File.WriteAllBytesAsync(
                    duongDan,
                    anh);

                _context.ChamCongs.Add(chamCong);

                await _context.SaveChangesAsync();

                daThuCommit = true;

                await transaction.CommitAsync();
            }
            catch
            {
                // Nếu chưa commit, có thể dọn file.
                // Nếu commit chưa rõ kết quả, giữ ảnh
                // để tránh mất minh chứng đã lưu.

                if (!daThuCommit)
                {
                    try
                    {
                        System.IO.File.Delete(duongDan);
                    }
                    catch
                    {
                        // File mồ côi có thể dọn sau.
                    }
                }

                throw;
            }

            return Ok(new
            {
                message =
                    loai == "VaoCa"
                        ? "Chấm công vào ca thành công."
                        : "Chấm công ra ca thành công.",

                maChamCong = chamCong.MaChamCong,

                thoiGian = chamCong.ThoiGian,

                dangLamViec = loai == "VaoCa"
            });
        }

        // ==========================================
        // PHÂN QUYỀN DỮ LIỆU QUẢN TRỊ
        // ==========================================

        private async Task<IQueryable<ChamCong>?> QueryQuanTri()
        {
            var query = _context.ChamCongs
                .AsNoTracking();

            if (User.IsInRole("ChuQuan"))
                return query;

            if (!User.IsInRole("QuanLyChiNhanh"))
                return null;

            var nv = await LayNhanVienDangNhap();

            if (nv == null || !nv.TrangThai)
                return null;

            return query.Where(cc =>
                cc.MaChiNhanh == nv.MaChiNhanh);
        }

        // ==========================================
        // QUẢN LÝ XEM LỊCH SỬ CHẤM CÔNG
        // ==========================================

        [Authorize(Roles = "ChuQuan,QuanLyChiNhanh")]
        [HttpGet]
        public async Task<IActionResult> GetAll(
            [FromQuery] int? maChiNhanh,
            [FromQuery] int? maNhanVien,
            [FromQuery] DateTime? tuNgay,
            [FromQuery] DateTime? denNgay)
        {
            var query = await QueryQuanTri();

            if (query == null)
                return Forbid();

            if (maChiNhanh.HasValue)
                query = query.Where(cc =>
                    cc.MaChiNhanh == maChiNhanh.Value);

            if (maNhanVien.HasValue)
                query = query.Where(cc =>
                    cc.MaNhanVien == maNhanVien.Value);

            if (tuNgay.HasValue)
            {
                var start = tuNgay.Value.Date;

                query = query.Where(cc =>
                    cc.ThoiGian >= start);
            }

            if (denNgay.HasValue)
            {
                if (denNgay.Value.Date == DateTime.MaxValue.Date)
                    return BadRequest(new
                    {
                        message = "Ngày kết thúc không hợp lệ."
                    });

                var end = denNgay.Value.Date.AddDays(1);

                query = query.Where(cc =>
                    cc.ThoiGian < end);
            }

            if (tuNgay.HasValue &&
                denNgay.HasValue &&
                tuNgay.Value.Date > denNgay.Value.Date)
                return BadRequest(new
                {
                    message = "Khoảng ngày không hợp lệ."
                });

            var danhSach = await query
                .OrderByDescending(cc => cc.ThoiGian)
                .ThenByDescending(cc => cc.MaChamCong)
                .Select(cc => new ChamCongResponseDTO
                {
                    MaChamCong = cc.MaChamCong,
                    MaNhanVien = cc.MaNhanVien,

                    HoTen = cc.NhanVien != null
                        ? cc.NhanVien.HoTen
                        : string.Empty,

                    MaChiNhanh = cc.MaChiNhanh,

                    TenChiNhanh = cc.ChiNhanh != null
                        ? cc.ChiNhanh.TenChiNhanh
                        : string.Empty,

                    ThoiGian = cc.ThoiGian,
                    LoaiChamCong = cc.LoaiChamCong,

                    HinhAnh =
                        cc.HinhAnh != null &&
                        cc.PhuongThuc == "CameraGPS"
                            ? "/api/ChamCong/" +
                              cc.MaChamCong + "/anh"
                            : null,

                    ViDo = cc.ViDo,
                    KinhDo = cc.KinhDo,
                    KhoangCach = cc.KhoangCach,
                    DoChinhXacGPS = cc.DoChinhXacGPS,
                    PhuongThuc = cc.PhuongThuc
                })
                .ToListAsync();

            return Ok(danhSach);
        }

        // ==========================================
        // XEM ẢNH CÓ PHÂN QUYỀN
        // ==========================================

        [Authorize(Roles = "ChuQuan,QuanLyChiNhanh")]
        [HttpGet("{id:int}/anh")]
        public async Task<IActionResult> GetAnh(int id)
        {
            var query = await QueryQuanTri();

            if (query == null)
                return Forbid();

            var chamCong = await query
                .FirstOrDefaultAsync(cc =>
                    cc.MaChamCong == id);

            if (chamCong == null ||
                chamCong.PhuongThuc != "CameraGPS" ||
                string.IsNullOrWhiteSpace(chamCong.HinhAnh))
                return NotFound();

            // Chỉ chấp nhận tên ảnh do Backend sinh.
            var fileName = chamCong.HinhAnh;

            if (!fileName.EndsWith(
                    ".jpg",
                    StringComparison.OrdinalIgnoreCase) ||
                !Guid.TryParseExact(
                    Path.GetFileNameWithoutExtension(fileName),
                    "N",
                    out _) ||
                fileName != Path.GetFileName(fileName))
                return NotFound();

            var duongDan = Path.Combine(
                ThuMucAnh(),
                fileName);

            if (!System.IO.File.Exists(duongDan))
                return NotFound();

            Response.Headers["Cache-Control"] =
                "private, no-store";

            Response.Headers["X-Content-Type-Options"] =
                "nosniff";

            return PhysicalFile(
                duongDan,
                "image/jpeg");
        }
    }
}
