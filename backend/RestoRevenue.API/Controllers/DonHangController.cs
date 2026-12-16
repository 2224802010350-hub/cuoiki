
using System;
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
    public class DonHangController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public DonHangController(ApplicationDbContext context)
        {
            _context = context;
        }

        // ==============================================
        // TRẠNG THÁI
        // ==============================================

        private const string DangPhucVu = "DangPhucVu";

        private const string ChuaLenMon = "ChuaLenMon";

        private const string DaLenMon = "DaLenMon";

        private const string ChuaXacDinh = "ChuaXacDinh";

        // ==============================================
        // LẤY NHÂN VIÊN HIỆN TẠI
        // ==============================================

        private async Task<NhanVien?> LayNhanVien()
        {
            var claim = User.FindFirstValue(
                ClaimTypes.NameIdentifier
            );

            if (!int.TryParse(claim, out var maTaiKhoan))
            {
                return null;
            }

            return await _context.NhanViens
                .Include(nv => nv.ChiNhanh)
                .FirstOrDefaultAsync(nv =>
                    nv.MaTaiKhoan == maTaiKhoan &&
                    nv.TrangThai
                );
        }

        // ==============================================
        // KIỂM TRA CA LÀM VIỆC
        // ==============================================

        private async Task<CaLam?> LayCaDangMo(
            NhanVien nhanVien)
        {
            return await _context.CaLams
                .Where(c =>
                    c.MaNhanVien == nhanVien.MaNhanVien &&
                    c.MaChiNhanh == nhanVien.MaChiNhanh &&
                    c.TrangThai == "DangMo"
                )
                .OrderByDescending(c => c.ThoiGianMo)
                .FirstOrDefaultAsync();
        }

        // ==============================================
        // KIỂM TRA DANH SÁCH MÓN
        // ==============================================

        private async Task<(
            List<ChiTietDonHang> ChiTiet,
            string? Loi
        )> TaoDanhSachChiTiet(
            List<TaoChiTietDonHangDTO> monAn,
            int maChiNhanh,
            DateTime thoiGianGoi)
        {
            var result = new List<ChiTietDonHang>();

            if (monAn == null || monAn.Count == 0)
            {
                return (
                    result,
                    "Đơn hàng phải có ít nhất một món."
                );
            }

            foreach (var item in monAn)
            {
                if (item == null ||
                    item.MaMon <= 0 ||
                    item.SoLuong <= 0)
                {
                    return (
                        result,
                        "Mã món hoặc số lượng không hợp lệ."
                    );
                }

                var mon = await _context.MonAns
                    .AsNoTracking()
                    .FirstOrDefaultAsync(m =>
                        m.MaMon == item.MaMon &&
                        m.TrangThai
                    );

                if (mon == null)
                {
                    return (
                        result,
                        $"Món có mã {item.MaMon} không tồn tại hoặc đã ngừng hoạt động."
                    );
                }

                var dangBan =
                    await _context.MonAnChiNhanhs
                        .AnyAsync(mc =>
                            mc.MaMon == item.MaMon &&
                            mc.MaChiNhanh == maChiNhanh &&
                            mc.DangBan
                        );

                if (!dangBan)
                {
                    return (
                        result,
                        $"Món {mon.TenMon} hiện không bán tại chi nhánh này."
                    );
                }

                // Mỗi lượt gọi tạo chi tiết mới.
                // Không cộng dồn với món đã gọi trước đó.

                var chiTiet = new ChiTietDonHang
                {
                    MaMon = mon.MaMon,

                    SoLuong = item.SoLuong,

                    DonGia = mon.GiaBan,

                    GhiChu = item.GhiChu?.Trim(),

                    ThoiGianGoiMon = thoiGianGoi,

                    ThoiGianLenMon = null,

                    TrangThaiMon = ChuaLenMon
                };

                result.Add(chiTiet);
            }

            return (result, null);
        }

        // ==============================================
        // CHUẨN HÓA THỜI GIAN UTC
        // ==============================================

        private static DateTime? ChuanHoaUtc(
            DateTime? value)
        {
            if (!value.HasValue)
            {
                return null;
            }

            return DateTime.SpecifyKind(
                value.Value,
                DateTimeKind.Utc
            );
        }

        // ==============================================
        // TÍNH SỐ PHÚT CHỜ
        // ==============================================

        private static int? TinhSoPhutCho(
            ChiTietDonHangResponseDTO mon,
            DateTime hienTai)
        {
            if (!mon.ThoiGianGoiMon.HasValue)
            {
                return null;
            }

            if (mon.TrangThaiMon == ChuaXacDinh)
            {
                return null;
            }

            DateTime ketThuc;

            if (mon.TrangThaiMon == DaLenMon)
            {
                if (!mon.ThoiGianLenMon.HasValue)
                {
                    return null;
                }

                ketThuc = mon.ThoiGianLenMon.Value;
            }
            else if (mon.TrangThaiMon == ChuaLenMon)
            {
                ketThuc = hienTai;
            }
            else
            {
                return null;
            }

            var soPhut = (
                ketThuc -
                mon.ThoiGianGoiMon.Value
            ).TotalMinutes;

            return Math.Max(
                0,
                (int)Math.Floor(soPhut)
            );
        }

        // ==============================================
        // TẠO RESPONSE ĐƠN HÀNG
        // ==============================================

        private async Task<DonHangResponseDTO>
            TaoResponse(DonHang donHang)
        {
            var hienTai = DateTime.UtcNow;

            var chiTiet =
                await _context.ChiTietDonHangs
                    .AsNoTracking()
                    .Where(ct =>
                        ct.MaDonHang ==
                        donHang.MaDonHang
                    )
                    .OrderBy(ct =>
                        ct.ThoiGianGoiMon
                    )
                    .ThenBy(ct =>
                        ct.MaChiTiet
                    )
                    .Select(ct =>
                        new ChiTietDonHangResponseDTO
                        {
                            MaChiTiet = ct.MaChiTiet,

                            MaMon = ct.MaMon,

                            TenMon = ct.MonAn != null
                                ? ct.MonAn.TenMon
                                : string.Empty,

                            HinhAnh = ct.MonAn != null
                                ? ct.MonAn.HinhAnh
                                : null,

                            SoLuong = ct.SoLuong,

                            DonGia = ct.DonGia,

                            ThanhTien =
                                ct.DonGia * ct.SoLuong,

                            GhiChu = ct.GhiChu,

                            ThoiGianGoiMon =
                                ct.ThoiGianGoiMon,

                            ThoiGianLenMon =
                                ct.ThoiGianLenMon,

                            TrangThaiMon =
                                ct.TrangThaiMon
                        }
                    )
                    .ToListAsync();

            foreach (var mon in chiTiet)
            {
                mon.ThoiGianGoiMon =
                    ChuanHoaUtc(
                        mon.ThoiGianGoiMon
                    );

                mon.ThoiGianLenMon =
                    ChuanHoaUtc(
                        mon.ThoiGianLenMon
                    );

                mon.SoPhutCho =
                    TinhSoPhutCho(
                        mon,
                        hienTai
                    );
            }

            return new DonHangResponseDTO
            {
                MaDonHang =
                    donHang.MaDonHang,

                MaBan =
                    donHang.MaBan,

                TenBan =
                    donHang.Ban?.TenBan
                    ?? string.Empty,

                MaNhanVien =
                    donHang.MaNhanVien,

                HoTenNhanVien =
                    donHang.NhanVien?.HoTen
                    ?? string.Empty,

                MaChiNhanh =
                    donHang.MaChiNhanh,

                TenChiNhanh =
                    donHang.ChiNhanh?.TenChiNhanh
                    ?? string.Empty,

                MaCa =
                    donHang.MaCa,

                ThoiGianTao =
                    donHang.ThoiGianTao,

                TrangThai =
                    donHang.TrangThai,

                GhiChu =
                    donHang.GhiChu,

                TongTien =
                    chiTiet.Sum(x => x.ThanhTien),

                TongSoLuongMon =
                    chiTiet.Sum(x => x.SoLuong),

                SoMonChuaLen =
                    chiTiet
                        .Where(x =>
                            x.TrangThaiMon == ChuaLenMon
                        )
                        .Sum(x => x.SoLuong),

                SoMonDaLen =
                    chiTiet
                        .Where(x =>
                            x.TrangThaiMon == DaLenMon
                        )
                        .Sum(x => x.SoLuong),

                SoMonChuaXacDinh =
                    chiTiet
                        .Where(x =>
                            x.TrangThaiMon != ChuaLenMon &&
                            x.TrangThaiMon != DaLenMon
                        )
                        .Sum(x => x.SoLuong),

                ThoiGianMayChu =
                    hienTai,

                ChiTiet =
                    chiTiet
            };
        }

        // ==============================================
        // TẠO ĐƠN HÀNG MỚI
        // POST: api/DonHang
        // ==============================================

        [HttpPost]
        public async Task<IActionResult> Create(
            [FromBody] TaoDonHangDTO dto)
        {
            await using var transaction =
                await _context.Database
                    .BeginTransactionAsync(
                        IsolationLevel.Serializable
                    );

            var nhanVien = await LayNhanVien();

            if (nhanVien == null)
            {
                return BadRequest(new
                {
                    message =
                        "Không xác định được nhân viên đang hoạt động."
                });
            }

            if (nhanVien.ChiNhanh == null ||
                !nhanVien.ChiNhanh.TrangThai)
            {
                return BadRequest(new
                {
                    message =
                        "Chi nhánh đang ngừng hoạt động."
                });
            }

            var caDangMo =
                await LayCaDangMo(nhanVien);

            if (caDangMo == null)
            {
                return BadRequest(new
                {
                    message =
                        "Bạn phải mở ca trước khi tạo đơn hàng."
                });
            }

            var ban = await _context.Bans
                .FirstOrDefaultAsync(b =>
                    b.MaBan == dto.MaBan
                );

            if (ban == null)
            {
                return NotFound(new
                {
                    message =
                        "Không tìm thấy bàn."
                });
            }

            if (ban.MaChiNhanh !=
                nhanVien.MaChiNhanh)
            {
                return Forbid();
            }

            if (ban.TrangThai != "Trong")
            {
                return Conflict(new
                {
                    message =
                        "Bàn đang được sử dụng. Vui lòng mở đơn hiện tại để gọi thêm món."
                });
            }

            var coDonDangPhucVu =
                await _context.DonHangs
                    .AnyAsync(d =>
                        d.MaBan == dto.MaBan &&
                        d.TrangThai == DangPhucVu
                    );

            if (coDonDangPhucVu)
            {
                return Conflict(new
                {
                    message =
                        "Bàn đã có đơn hàng đang phục vụ."
                });
            }

            var thoiGianGoi =
                DateTime.UtcNow;

            var (chiTiet, loi) =
                await TaoDanhSachChiTiet(
                    dto.MonAn,
                    nhanVien.MaChiNhanh,
                    thoiGianGoi
                );

            if (loi != null)
            {
                return BadRequest(new
                {
                    message = loi
                });
            }

            var donHang = new DonHang
            {
                MaBan = ban.MaBan,

                MaNhanVien =
                    nhanVien.MaNhanVien,

                MaChiNhanh =
                    nhanVien.MaChiNhanh,

                MaCa =
                    caDangMo.MaCa,

                // Giữ thời gian địa phương
                // cho báo cáo doanh thu hiện tại.

                ThoiGianTao =
                    DateTime.Now,

                TrangThai =
                    DangPhucVu,

                GhiChu =
                    dto.GhiChu?.Trim()
            };

            _context.DonHangs.Add(donHang);

            await _context.SaveChangesAsync();

            foreach (var mon in chiTiet)
            {
                mon.MaDonHang =
                    donHang.MaDonHang;
            }

            _context.ChiTietDonHangs
                .AddRange(chiTiet);

            ban.TrangThai =
                DangPhucVu;

            await _context.SaveChangesAsync();

            await transaction.CommitAsync();

            return Ok(new
            {
                message =
                    "Tạo đơn hàng thành công.",

                maDonHang =
                    donHang.MaDonHang,

                soMonDaGoi =
                    chiTiet.Sum(x => x.SoLuong),

                thoiGianGoiMon =
                    thoiGianGoi
            });
        }

        // ==============================================
        // LẤY CHI TIẾT ĐƠN HÀNG
        // GET: api/DonHang/1
        // ==============================================

        [HttpGet("{id:int}")]
        public async Task<IActionResult> GetById(
            int id)
        {
            var nhanVien =
                await LayNhanVien();

            if (nhanVien == null)
            {
                return Forbid();
            }

            var donHang =
                await _context.DonHangs
                    .AsNoTracking()
                    .Include(d => d.Ban)
                    .Include(d => d.NhanVien)
                    .Include(d => d.ChiNhanh)
                    .FirstOrDefaultAsync(d =>
                        d.MaDonHang == id
                    );

            if (donHang == null)
            {
                return NotFound(new
                {
                    message =
                        "Không tìm thấy đơn hàng."
                });
            }

            if (donHang.MaChiNhanh !=
                nhanVien.MaChiNhanh)
            {
                return Forbid();
            }

            var response =
                await TaoResponse(donHang);

            return Ok(response);
        }

        // ==============================================
        // LẤY ĐƠN ĐANG PHỤC VỤ THEO BÀN
        // GET: api/DonHang/ban/1/dang-phuc-vu
        // ==============================================

        [HttpGet("ban/{maBan:int}/dang-phuc-vu")]
        public async Task<IActionResult>
            GetDonDangPhucVuTheoBan(
                int maBan)
        {
            var nhanVien =
                await LayNhanVien();

            if (nhanVien == null)
            {
                return Forbid();
            }

            var ban =
                await _context.Bans
                    .AsNoTracking()
                    .FirstOrDefaultAsync(b =>
                        b.MaBan == maBan
                    );

            if (ban == null)
            {
                return NotFound(new
                {
                    message =
                        "Không tìm thấy bàn."
                });
            }

            if (ban.MaChiNhanh !=
                nhanVien.MaChiNhanh)
            {
                return Forbid();
            }

            var donHang =
                await _context.DonHangs
                    .AsNoTracking()
                    .Include(d => d.Ban)
                    .Include(d => d.NhanVien)
                    .Include(d => d.ChiNhanh)
                    .Where(d =>
                        d.MaBan == maBan &&
                        d.MaChiNhanh ==
                            nhanVien.MaChiNhanh &&
                        d.TrangThai == DangPhucVu
                    )
                    .OrderByDescending(d =>
                        d.ThoiGianTao
                    )
                    .FirstOrDefaultAsync();

            if (donHang == null)
            {
                return NotFound(new
                {
                    message =
                        "Bàn hiện không có đơn đang phục vụ."
                });
            }

            var response =
                await TaoResponse(donHang);

            return Ok(response);
        }

        // ==============================================
        // THÊM MỘT MÓN
        // GIỮ NGUYÊN API CŨ
        // POST: api/DonHang/1/them-mon
        // ==============================================

        [HttpPost("{id:int}/them-mon")]
        public async Task<IActionResult> ThemMon(
            int id,
            [FromBody] ThemMonVaoDonDTO dto)
        {
            var danhSach =
                new List<TaoChiTietDonHangDTO>
                {
                    new TaoChiTietDonHangDTO
                    {
                        MaMon = dto.MaMon,

                        SoLuong = dto.SoLuong,

                        GhiChu = dto.GhiChu
                    }
                };

            return await ThemMonNoiBo(
                id,
                danhSach
            );
        }

        // ==============================================
        // THÊM NHIỀU MÓN CÙNG LÚC
        // POST: api/DonHang/1/them-nhieu-mon
        // ==============================================

        [HttpPost("{id:int}/them-nhieu-mon")]
        public async Task<IActionResult> ThemNhieuMon(
            int id,
            [FromBody] ThemNhieuMonVaoDonDTO dto)
        {
            return await ThemMonNoiBo(
                id,
                dto.MonAn
            );
        }

        // ==============================================
        // XỬ LÝ THÊM MÓN DÙNG CHUNG
        // ==============================================

        private async Task<IActionResult>
            ThemMonNoiBo(
                int id,
                List<TaoChiTietDonHangDTO> monAn)
        {
            await using var transaction =
                await _context.Database
                    .BeginTransactionAsync(
                        IsolationLevel.Serializable
                    );

            var nhanVien =
                await LayNhanVien();

            if (nhanVien == null)
            {
                return Forbid();
            }

            if (nhanVien.ChiNhanh == null ||
                !nhanVien.ChiNhanh.TrangThai)
            {
                return BadRequest(new
                {
                    message =
                        "Chi nhánh đang ngừng hoạt động."
                });
            }

            var caDangMo =
                await LayCaDangMo(nhanVien);

            if (caDangMo == null)
            {
                return BadRequest(new
                {
                    message =
                        "Bạn phải mở ca trước khi gọi thêm món."
                });
            }

            var donHang =
                await _context.DonHangs
                    .FirstOrDefaultAsync(d =>
                        d.MaDonHang == id
                    );

            if (donHang == null)
            {
                return NotFound(new
                {
                    message =
                        "Không tìm thấy đơn hàng."
                });
            }

            if (donHang.MaChiNhanh !=
                nhanVien.MaChiNhanh)
            {
                return Forbid();
            }

            if (donHang.TrangThai != DangPhucVu)
            {
                return Conflict(new
                {
                    message =
                        "Đơn hàng đã kết thúc, không thể gọi thêm món."
                });
            }

            // Khóa thay đổi đơn hàng khi VNPAY chưa có kết quả cuối cùng.
            var dangChoVnPay = await _context.GiaoDichVnPays.AnyAsync(g =>
                g.MaDonHang == donHang.MaDonHang &&
                (g.TrangThai == "ChoThanhToan" ||
                 g.TrangThai == "CanDoiSoat"));

            if (dangChoVnPay)
            {
                return Conflict(new
                {
                    message = "Không thể gọi thêm món khi giao dịch VNPAY chưa được xác nhận."
                });
            }

            var thoiGianGoi =
                DateTime.UtcNow;

            var (chiTiet, loi) =
                await TaoDanhSachChiTiet(
                    monAn,
                    donHang.MaChiNhanh,
                    thoiGianGoi
                );

            if (loi != null)
            {
                return BadRequest(new
                {
                    message = loi
                });
            }

            foreach (var mon in chiTiet)
            {
                mon.MaDonHang =
                    donHang.MaDonHang;
            }

            // QUAN TRỌNG:
            // Luôn tạo dòng chi tiết mới.
            // Không tìm món cũ để cộng số lượng.

            _context.ChiTietDonHangs
                .AddRange(chiTiet);

            await _context.SaveChangesAsync();

            await transaction.CommitAsync();

            return Ok(new
            {
                message =
                    "Gọi thêm món thành công.",

                maDonHang =
                    donHang.MaDonHang,

                soMonDaThem =
                    chiTiet.Sum(x => x.SoLuong),

                thoiGianGoiMon =
                    thoiGianGoi
            });
        }

        // ==============================================
        // XÁC NHẬN MÓN ĐÃ ĐƯỢC PHỤC VỤ
        // PATCH: api/DonHang/1/chi-tiet/5/len-mon
        // ==============================================

        [HttpPatch(
            "{id:int}/chi-tiet/{maChiTiet:int}/len-mon"
        )]
        public async Task<IActionResult> XacNhanLenMon(
            int id,
            int maChiTiet)
        {
            await using var transaction =
                await _context.Database
                    .BeginTransactionAsync(
                        IsolationLevel.Serializable
                    );

            var nhanVien =
                await LayNhanVien();

            if (nhanVien == null)
            {
                return Forbid();
            }

            var caDangMo =
                await LayCaDangMo(nhanVien);

            if (caDangMo == null)
            {
                return BadRequest(new
                {
                    message =
                        "Bạn phải mở ca trước khi xác nhận phục vụ món."
                });
            }

            if (nhanVien.ChiNhanh == null ||
                !nhanVien.ChiNhanh.TrangThai)
            {
                return BadRequest(new
                {
                    message =
                        "Chi nhánh đang ngừng hoạt động."
                });
            }

            var donHang =
                await _context.DonHangs
                    .FirstOrDefaultAsync(d =>
                        d.MaDonHang == id
                    );

            if (donHang == null)
            {
                return NotFound(new
                {
                    message =
                        "Không tìm thấy đơn hàng."
                });
            }

            if (donHang.MaChiNhanh !=
                nhanVien.MaChiNhanh)
            {
                return Forbid();
            }

            if (donHang.TrangThai != DangPhucVu)
            {
                return Conflict(new
                {
                    message =
                        "Đơn hàng không còn phục vụ."
                });
            }

            var chiTiet =
                await _context.ChiTietDonHangs
                    .FirstOrDefaultAsync(ct =>
                        ct.MaChiTiet == maChiTiet &&
                        ct.MaDonHang == id
                    );

            if (chiTiet == null)
            {
                return NotFound(new
                {
                    message =
                        "Không tìm thấy món trong đơn hàng."
                });
            }

            // Nếu đã xác nhận trước đó thì không
            // ghi đè thời gian lên món.

            if (chiTiet.TrangThaiMon == DaLenMon)
            {
                return Ok(new
                {
                    message =
                        "Món này đã được phục vụ.",

                    maChiTiet =
                        chiTiet.MaChiTiet,

                    trangThaiMon =
                        chiTiet.TrangThaiMon,

                    thoiGianLenMon =
                        ChuanHoaUtc(
                            chiTiet.ThoiGianLenMon
                        )
                });
            }

            chiTiet.TrangThaiMon =
                DaLenMon;

            chiTiet.ThoiGianLenMon =
                DateTime.UtcNow;

            await _context.SaveChangesAsync();

            await transaction.CommitAsync();

            int? soPhutCho = null;

            if (chiTiet.ThoiGianGoiMon.HasValue)
            {
                soPhutCho = Math.Max(
                    0,
                    (int)Math.Floor(
                        (
                            chiTiet.ThoiGianLenMon.Value -
                            chiTiet.ThoiGianGoiMon.Value
                        ).TotalMinutes
                    )
                );
            }

            return Ok(new
            {
                message =
                    "Xác nhận món đã được phục vụ.",

                maChiTiet =
                    chiTiet.MaChiTiet,

                trangThaiMon =
                    chiTiet.TrangThaiMon,

                thoiGianLenMon =
                    chiTiet.ThoiGianLenMon,

                soPhutCho =
                    soPhutCho
            });
        }
    }
}
