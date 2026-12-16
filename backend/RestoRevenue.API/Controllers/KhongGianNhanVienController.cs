using System;
using System.Data;
using System.Linq;
using System.Globalization;
using System.Security.Claims;
using System.Threading.Tasks;
using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
using RestoRevenue.API.Data;
using RestoRevenue.API.Services;

namespace RestoRevenue.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize(Roles = "NhanVien,QuanLyChiNhanh,ChuQuan")]
    public class KhongGianNhanVienController : ControllerBase
    {
        private readonly ApplicationDbContext _context;
        private readonly ThongBaoCaNhanService _thongBao;
        private readonly BangLuongService _bangLuong;

        public KhongGianNhanVienController(
            ApplicationDbContext context,
            ThongBaoCaNhanService thongBao)
        {
            _context = context;
            _thongBao = thongBao;
            _bangLuong = new BangLuongService(context);
        }

        private static DateTime Now =>
            BangLuongService.GioVietNam();

        // =====================================================
        // PHIÊN ĐĂNG NHẬP
        // =====================================================

        private sealed class PhienNhanVien
        {
            public int MaTaiKhoan { get; set; }

            public int MaNhanVien { get; set; }

            public int MaChiNhanh { get; set; }

            public string HoTen { get; set; } = "";

            public string? ChucVu { get; set; }

            public string TenChiNhanh { get; set; } = "";

            public DateTime? NgayVaoLam { get; set; }

            public bool LaQuanLy { get; set; }
        }

        private async Task<PhienNhanVien?> LayPhienAsync()
        {
            var claim = User.FindFirstValue(
                ClaimTypes.NameIdentifier
            );

            if (!int.TryParse(claim, out int maTaiKhoan))
                return null;

            string vaiTro;

            if (User.IsInRole("QuanLyChiNhanh"))
                vaiTro = "QuanLyChiNhanh";
            else if (User.IsInRole("NhanVien"))
                vaiTro = "NhanVien";
            else
                return null;

            return await _context.NhanViens
                .AsNoTracking()
                .Where(n =>
                    n.MaTaiKhoan == maTaiKhoan &&
                    n.TrangThai &&
                    n.TaiKhoan != null &&
                    n.TaiKhoan.TrangThai &&
                    n.TaiKhoan.VaiTro == vaiTro &&
                    n.ChiNhanh != null &&
                    n.ChiNhanh.TrangThai
                )
                .Select(n => new PhienNhanVien
                {
                    MaTaiKhoan = maTaiKhoan,
                    MaNhanVien = n.MaNhanVien,
                    MaChiNhanh = n.MaChiNhanh,
                    HoTen = n.HoTen,
                    ChucVu = n.ChucVu,
                    TenChiNhanh = n.ChiNhanh!.TenChiNhanh,
                    NgayVaoLam = n.NgayVaoLam,
                    LaQuanLy = vaiTro == "QuanLyChiNhanh"
                })
                .FirstOrDefaultAsync();
        }

        // =====================================================
        // TÌM TÀI KHOẢN NHÂN VIÊN CÙNG CHI NHÁNH
        // =====================================================

        private async Task<int?> LayTaiKhoanNhanVienAsync(
            int maNhanVien,
            int maChiNhanh)
        {
            return await _context.NhanViens
                .AsNoTracking()
                .Where(n =>
                    n.MaNhanVien == maNhanVien &&
                    n.MaChiNhanh == maChiNhanh &&
                    n.TrangThai &&
                    n.TaiKhoan != null &&
                    n.TaiKhoan.TrangThai &&
                    n.TaiKhoan.VaiTro == "NhanVien"
                )
                .Select(n => (int?)n.MaTaiKhoan)
                .FirstOrDefaultAsync();
        }

        // =====================================================
        // INSERT DỮ LIỆU VÀ TRẢ VỀ ID
        // =====================================================

        private async Task<int> ThemLayIdAsync(
            FormattableString statement)
        {
            var transaction =
                _context.Database.CurrentTransaction
                ?? throw new InvalidOperationException(
                    "Chưa khởi tạo transaction."
                );

            await using var command =
                _context.Database
                    .GetDbConnection()
                    .CreateCommand();

            command.Transaction =
                transaction.GetDbTransaction();

            var arguments = statement.GetArguments();

            var parameterNames =
                new object[arguments.Length];

            for (int i = 0; i < arguments.Length; i++)
            {
                var parameter =
                    command.CreateParameter();

                parameter.ParameterName = "@p" + i;

                parameter.Value =
                    arguments[i] ?? DBNull.Value;

                command.Parameters.Add(parameter);

                parameterNames[i] =
                    parameter.ParameterName;
            }

            command.CommandText =
                "SET NOCOUNT ON; " +
                string.Format(
                    CultureInfo.InvariantCulture,
                    statement.Format,
                    parameterNames
                ) +
                "; SELECT CONVERT(int, SCOPE_IDENTITY());";

            var result =
                await command.ExecuteScalarAsync(
                    HttpContext.RequestAborted
                );

            if (result == null || result == DBNull.Value)
            {
                throw new InvalidOperationException(
                    "Không lấy được mã bản ghi vừa tạo."
                );
            }

            return Convert.ToInt32(result);
        }

        // =====================================================
        // 1. HỒ SƠ CÁ NHÂN
        // GET: api/KhongGianNhanVien/ho-so
        // =====================================================

        [HttpGet("ho-so")]
        public async Task<IActionResult> GetHoSo()
        {
            var phien = await LayPhienAsync();

            if (phien == null)
                return Forbid();

            return Ok(new
            {
                phien.MaNhanVien,
                phien.HoTen,
                phien.ChucVu,
                phien.MaChiNhanh,
                phien.TenChiNhanh,
                phien.NgayVaoLam,

                VaiTro = phien.LaQuanLy
                    ? "QuanLyChiNhanh"
                    : "NhanVien"
            });
        }

        // =====================================================
        // 2. DANH SÁCH ĐỒNG NGHIỆP
        // =====================================================

        [HttpGet("dong-nghiep")]
        public async Task<IActionResult> GetDongNghiep()
        {
            var phien = await LayPhienAsync();

            if (phien == null)
                return Forbid();

            var danhSach = await _context.NhanViens
                .AsNoTracking()
                .Where(n =>
                    n.MaChiNhanh == phien.MaChiNhanh &&
                    n.TrangThai &&
                    n.TaiKhoan != null &&
                    n.TaiKhoan.TrangThai &&
                    n.TaiKhoan.VaiTro == "NhanVien"
                )
                .OrderBy(n => n.HoTen)
                .Select(n => new
                {
                    n.MaNhanVien,
                    n.HoTen
                })
                .ToListAsync();

            return Ok(danhSach);
        }

        // =====================================================
        // DTO LỊCH LÀM VIỆC
        // =====================================================

        public class LichLamViecDTO
        {
            [Range(1, int.MaxValue)]
            public int MaNhanVien { get; set; }

            [Required]
            public DateTime? BatDau { get; set; }

            [Required]
            public DateTime? KetThuc { get; set; }

            [MaxLength(500)]
            public string? GhiChu { get; set; }
        }

        public class LichLamViecResponse
        {
            public int MaLich { get; set; }

            public int MaNhanVien { get; set; }

            public string HoTen { get; set; } = "";

            public DateTime BatDau { get; set; }

            public DateTime KetThuc { get; set; }

            public string? GhiChu { get; set; }

            public string TrangThai { get; set; } = "";
        }

        // =====================================================
        // 3. XEM LỊCH LÀM VIỆC
        // =====================================================

        [HttpGet("lich")]
        public async Task<IActionResult> GetLich(
            [FromQuery] int? id)
        {
            var phien = await LayPhienAsync();

            if (phien == null)
                return Forbid();

            var tuNgay = Now.Date.AddDays(-30);

            var denNgay = Now.Date.AddDays(91);

            int xemTatCa = phien.LaQuanLy ? 1 : 0;

            var danhSach = await _context.Database
                .SqlQuery<LichLamViecResponse>($@"
                    SELECT
                        l.MaLich,
                        l.MaNhanVien,
                        n.HoTen,
                        l.BatDau,
                        l.KetThuc,
                        l.GhiChu,
                        l.TrangThai
                    FROM dbo.LichLamViecs l
                    INNER JOIN dbo.NhanViens n
                        ON n.MaNhanVien = l.MaNhanVien
                    WHERE l.MaChiNhanh = {phien.MaChiNhanh}
                        AND (
                            {xemTatCa} = 1
                            OR l.MaNhanVien = {phien.MaNhanVien}
                        )
                        AND (
                            (
                                {id} IS NOT NULL
                                AND l.MaLich = {id}
                            )
                            OR (
                                {id} IS NULL
                                AND l.KetThuc > {tuNgay}
                                AND l.BatDau < {denNgay}
                            )
                        )
                ")
                .OrderBy(x => x.BatDau)
                .ThenBy(x => x.MaLich)
                .ToListAsync();

            return Ok(danhSach);
        }

        // =====================================================
        // 4. PHÂN CÔNG LỊCH LÀM VIỆC
        // =====================================================

        [HttpPost("lich")]
        [Authorize(Roles = "QuanLyChiNhanh")]
        public async Task<IActionResult> TaoLich(
            [FromBody] LichLamViecDTO dto)
        {
            var phien = await LayPhienAsync();

            if (phien == null || !phien.LaQuanLy)
                return Forbid();

            if (!dto.BatDau.HasValue ||
                !dto.KetThuc.HasValue)
            {
                return BadRequest(new
                {
                    message =
                        "Vui lòng nhập thời gian bắt đầu và kết thúc."
                });
            }

            var batDau =
                BangLuongService.ChuanHoaGio(
                    dto.BatDau.Value
                );

            var ketThuc =
                BangLuongService.ChuanHoaGio(
                    dto.KetThuc.Value
                );

            if (batDau < Now ||
                batDau >= Now.Date.AddDays(91) ||
                ketThuc <= batDau ||
                (ketThuc - batDau).TotalHours > 24)
            {
                return BadRequest(new
                {
                    message =
                        "Lịch phải nằm trong 90 ngày tới và tối đa 24 giờ."
                });
            }

            await using var transaction =
                await _context.Database.BeginTransactionAsync(
                    IsolationLevel.Serializable
                );

            var maTaiKhoan =
                await LayTaiKhoanNhanVienAsync(
                    dto.MaNhanVien,
                    phien.MaChiNhanh
                );

            if (!maTaiKhoan.HasValue)
            {
                return BadRequest(new
                {
                    message =
                        "Nhân viên không thuộc chi nhánh hoặc đã ngừng hoạt động."
                });
            }

            var soLichTrung = await _context.Database
                .SqlQuery<int>($@"
                    SELECT COUNT(*) AS [Value]
                    FROM dbo.LichLamViecs
                    WITH (UPDLOCK, HOLDLOCK)
                    WHERE MaNhanVien = {dto.MaNhanVien}
                        AND TrangThai = N'DaPhanCong'
                        AND BatDau < {ketThuc}
                        AND KetThuc > {batDau}
                ")
                .SingleAsync();

            if (soLichTrung > 0)
            {
                return Conflict(new
                {
                    message =
                        "Nhân viên đã có lịch làm việc trùng thời gian."
                });
            }

            var maLich = await ThemLayIdAsync($@"
                INSERT INTO dbo.LichLamViecs
                (
                    MaNhanVien,
                    MaChiNhanh,
                    BatDau,
                    KetThuc,
                    GhiChu,
                    MaTaiKhoanNguoiTao
                )
                VALUES
                (
                    {dto.MaNhanVien},
                    {phien.MaChiNhanh},
                    {batDau},
                    {ketThuc},
                    {dto.GhiChu?.Trim()},
                    {phien.MaTaiKhoan}
                )
            ");

            var nguoiNhan = await _thongBao.LuuAsync(
                phien.MaChiNhanh,
                new[] { maTaiKhoan.Value },
                "LichLamViec",
                "Bạn có lịch làm việc mới",
                $"Ca {batDau:dd/MM/yyyy HH:mm} - {ketThuc:dd/MM/yyyy HH:mm}.",
                $"Lich:{maLich}:Tao",
                maLich
            );

            await transaction.CommitAsync();

            await _thongBao.PhatAsync(nguoiNhan);

            return Ok(new
            {
                maLich,
                message = "Phân công lịch thành công."
            });
        }

        // =====================================================
        // 5. HỦY LỊCH LÀM VIỆC
        // =====================================================

        [HttpPatch("lich/{id:int}/huy")]
        [Authorize(Roles = "QuanLyChiNhanh")]
        public async Task<IActionResult> HuyLich(int id)
        {
            var phien = await LayPhienAsync();

            if (phien == null || !phien.LaQuanLy)
                return Forbid();

            await using var transaction =
                await _context.Database.BeginTransactionAsync(
                    IsolationLevel.Serializable
                );

            var lich = await _context.Database
                .SqlQuery<LichLamViecResponse>($@"
                    SELECT
                        l.MaLich,
                        l.MaNhanVien,
                        n.HoTen,
                        l.BatDau,
                        l.KetThuc,
                        l.GhiChu,
                        l.TrangThai
                    FROM dbo.LichLamViecs l
                    INNER JOIN dbo.NhanViens n
                        ON n.MaNhanVien = l.MaNhanVien
                    WHERE l.MaLich = {id}
                        AND l.MaChiNhanh = {phien.MaChiNhanh}
                ")
                .FirstOrDefaultAsync();

            if (lich == null)
            {
                return NotFound(new
                {
                    message = "Không tìm thấy lịch làm việc."
                });
            }

            if (lich.TrangThai != "DaPhanCong" ||
                lich.BatDau <= Now)
            {
                return Conflict(new
                {
                    message = "Chỉ được hủy lịch chưa bắt đầu."
                });
            }

            var affected =
                await _context.Database
                    .ExecuteSqlInterpolatedAsync($@"
                        UPDATE dbo.LichLamViecs
                        SET TrangThai = N'DaHuy'
                        WHERE MaLich = {id}
                            AND MaChiNhanh = {phien.MaChiNhanh}
                            AND TrangThai = N'DaPhanCong'
                    ");

            if (affected != 1)
                return Conflict();

            var maTaiKhoan =
                await LayTaiKhoanNhanVienAsync(
                    lich.MaNhanVien,
                    phien.MaChiNhanh
                );

            int[] nguoiNhan = Array.Empty<int>();

            if (maTaiKhoan.HasValue)
            {
                nguoiNhan = await _thongBao.LuuAsync(
                    phien.MaChiNhanh,
                    new[] { maTaiKhoan.Value },
                    "LichLamViec",
                    "Lịch làm việc đã được hủy",
                    $"Ca làm ngày {lich.BatDau:dd/MM/yyyy HH:mm} đã được hủy.",
                    $"Lich:{id}:Huy",
                    id
                );
            }

            await transaction.CommitAsync();

            await _thongBao.PhatAsync(nguoiNhan);

            return Ok(new
            {
                message = "Đã hủy lịch làm việc."
            });
        }

        // =====================================================
        // DTO SỔ TAY NHÂN VIÊN
        // =====================================================

        public class SoTayDTO
        {
            [Required]
            [MaxLength(150)]
            public string TieuDe { get; set; } = "";

            [Required]
            [MaxLength(2000)]
            public string NoiDung { get; set; } = "";
        }

        public class SoTayResponse
        {
            public int MaBai { get; set; }

            public string TieuDe { get; set; } = "";

            public string NoiDung { get; set; } = "";

            public DateTime NgayTao { get; set; }
        }

        // =====================================================
        // 6. XEM SỔ TAY NHÂN VIÊN
        // =====================================================

        [HttpGet("so-tay")]
        public async Task<IActionResult> GetSoTay(
            [FromQuery] int? id)
        {
            var phien = await LayPhienAsync();

            if (phien == null)
                return Forbid();

            var danhSach = await _context.Database
                .SqlQuery<SoTayResponse>($@"
                    SELECT
                        MaBai,
                        TieuDe,
                        NoiDung,
                        NgayTao
                    FROM dbo.SoTayNhanViens
                    WHERE MaChiNhanh = {phien.MaChiNhanh}
                        AND TrangThai = 1
                        AND (
                            {id} IS NULL
                            OR MaBai = {id}
                        )
                ")
                .OrderByDescending(x => x.NgayTao)
                .ToListAsync();

            return Ok(danhSach);
        }

        // =====================================================
        // 7. ĐĂNG BÀI SỔ TAY
        // =====================================================

        [HttpPost("so-tay")]
    [Authorize(Roles = "ChuQuan")]
        public async Task<IActionResult> TaoSoTay(
            [FromBody] SoTayDTO dto)
        {
            var phien = await LayPhienAsync();

            if (phien == null || !phien.LaQuanLy)
                return Forbid();

            if (string.IsNullOrWhiteSpace(dto.TieuDe) ||
                string.IsNullOrWhiteSpace(dto.NoiDung))
            {
                return BadRequest(new
                {
                    message =
                        "Vui lòng nhập tiêu đề và nội dung."
                });
            }

            await using var transaction =
                await _context.Database.BeginTransactionAsync(
                    IsolationLevel.Serializable
                );

            var maBai = await ThemLayIdAsync($@"
                INSERT INTO dbo.SoTayNhanViens
                (
                    MaChiNhanh,
                    TieuDe,
                    NoiDung,
                    MaTaiKhoanNguoiTao
                )
                VALUES
                (
                    {phien.MaChiNhanh},
                    {dto.TieuDe.Trim()},
                    {dto.NoiDung.Trim()},
                    {phien.MaTaiKhoan}
                )
            ");

            var taiKhoans = await _context.NhanViens
                .Where(n =>
                    n.MaChiNhanh == phien.MaChiNhanh &&
                    n.TrangThai &&
                    n.TaiKhoan != null &&
                    n.TaiKhoan.TrangThai &&
                    n.TaiKhoan.VaiTro == "NhanVien"
                )
                .Select(n => n.TaiKhoan!.MaTaiKhoan)
                .ToListAsync();

            var nguoiNhan = await _thongBao.LuuAsync(
                phien.MaChiNhanh,
                taiKhoans,
                "SoTayNhanVien",
                "Sổ tay nhân viên có nội dung mới",
                dto.TieuDe.Trim(),
                $"SoTay:{maBai}:Tao",
                maBai
            );

            await transaction.CommitAsync();

            await _thongBao.PhatAsync(nguoiNhan);

            return Ok(new
            {
                maBai,
                message = "Đăng bài thành công."
            });
        }

        // =====================================================
        // 8. ẨN BÀI SỔ TAY
        // =====================================================

        [HttpPatch("so-tay/{id:int}/an")]
    [Authorize(Roles = "ChuQuan")]
        public async Task<IActionResult> AnSoTay(int id)
        {
            var phien = await LayPhienAsync();

            if (phien == null || !phien.LaQuanLy)
                return Forbid();

            var affected =
                await _context.Database
                    .ExecuteSqlInterpolatedAsync($@"
                        UPDATE dbo.SoTayNhanViens
                        SET TrangThai = 0
                        WHERE MaBai = {id}
                            AND MaChiNhanh = {phien.MaChiNhanh}
                            AND TrangThai = 1
                    ");

            if (affected == 0)
            {
                return NotFound(new
                {
                    message = "Không tìm thấy bài sổ tay."
                });
            }

            return Ok(new
            {
                message = "Đã ẩn bài sổ tay."
            });
        }

        // =====================================================
        // DTO BÀN GIAO CA
        // =====================================================

        public class BanGiaoCaDTO
        {
            [Range(1, int.MaxValue)]
            public int MaNhanVienNhan { get; set; }

            [Required]
            [MaxLength(2000)]
            public string NoiDung { get; set; } = "";

            [MaxLength(1000)]
            public string? CongViecConLai { get; set; }
        }

        public class BanGiaoCaResponse
        {
            public int MaBanGiao { get; set; }

            public int MaNhanVienGui { get; set; }

            public int MaNhanVienNhan { get; set; }

            public string TenNguoiGui { get; set; } = "";

            public string TenNguoiNhan { get; set; } = "";

            public string NoiDung { get; set; } = "";

            public string? CongViecConLai { get; set; }

            public bool DaNhan { get; set; }

            public DateTime NgayTao { get; set; }

            public DateTime? NgayNhan { get; set; }
        }

        // =====================================================
        // 9. DANH SÁCH BÀN GIAO
        // =====================================================

        [HttpGet("ban-giao")]
        public async Task<IActionResult> GetBanGiao(
            [FromQuery] int? id)
        {
            var phien = await LayPhienAsync();

            if (phien == null)
                return Forbid();

            int xemTatCa = phien.LaQuanLy ? 1 : 0;

            var danhSach = await _context.Database
                .SqlQuery<BanGiaoCaResponse>($@"
                    SELECT
                        b.MaBanGiao,
                        b.MaNhanVienGui,
                        b.MaNhanVienNhan,
                        nvGui.HoTen AS TenNguoiGui,
                        nvNhan.HoTen AS TenNguoiNhan,
                        b.NoiDung,
                        b.CongViecConLai,
                        b.DaNhan,
                        b.NgayTao,
                        b.NgayNhan
                    FROM dbo.BanGiaoCas b
                    INNER JOIN dbo.NhanViens nvGui
                        ON nvGui.MaNhanVien = b.MaNhanVienGui
                    INNER JOIN dbo.NhanViens nvNhan
                        ON nvNhan.MaNhanVien = b.MaNhanVienNhan
                    WHERE b.MaChiNhanh = {phien.MaChiNhanh}
                        AND (
                            {xemTatCa} = 1
                            OR b.MaNhanVienGui = {phien.MaNhanVien}
                            OR b.MaNhanVienNhan = {phien.MaNhanVien}
                        )
                        AND (
                            {id} IS NULL
                            OR b.MaBanGiao = {id}
                        )
                ")
                .OrderByDescending(x => x.NgayTao)
                .ThenByDescending(x => x.MaBanGiao)
                .Take(100)
                .ToListAsync();

            return Ok(danhSach);
        }

        // =====================================================
        // 10. GỬI BÀN GIAO CA
        // =====================================================

        [HttpPost("ban-giao")]
        public async Task<IActionResult> TaoBanGiao(
            [FromBody] BanGiaoCaDTO dto)
        {
            var phien = await LayPhienAsync();

            if (phien == null)
                return Forbid();

            if (dto.MaNhanVienNhan == phien.MaNhanVien)
            {
                return BadRequest(new
                {
                    message =
                        "Không thể bàn giao ca cho chính mình."
                });
            }

            if (string.IsNullOrWhiteSpace(dto.NoiDung))
            {
                return BadRequest(new
                {
                    message =
                        "Vui lòng nhập nội dung bàn giao."
                });
            }

            await using var transaction =
                await _context.Database.BeginTransactionAsync(
                    IsolationLevel.Serializable
                );

            var taiKhoanNhan =
                await LayTaiKhoanNhanVienAsync(
                    dto.MaNhanVienNhan,
                    phien.MaChiNhanh
                );

            if (!taiKhoanNhan.HasValue)
            {
                return BadRequest(new
                {
                    message =
                        "Người nhận không thuộc chi nhánh."
                });
            }

            var maBanGiao = await ThemLayIdAsync($@"
                INSERT INTO dbo.BanGiaoCas
                (
                    MaChiNhanh,
                    MaNhanVienGui,
                    MaNhanVienNhan,
                    NoiDung,
                    CongViecConLai
                )
                VALUES
                (
                    {phien.MaChiNhanh},
                    {phien.MaNhanVien},
                    {dto.MaNhanVienNhan},
                    {dto.NoiDung.Trim()},
                    {dto.CongViecConLai?.Trim()}
                )
            ");

            var nguoiNhan = await _thongBao.LuuAsync(
                phien.MaChiNhanh,
                new[] { taiKhoanNhan.Value },
                "BanGiaoCa",
                "Bạn có bàn giao ca mới",
                $"{phien.HoTen} vừa gửi nội dung bàn giao cho bạn.",
                $"BanGiao:{maBanGiao}:Tao",
                maBanGiao
            );

            await transaction.CommitAsync();

            await _thongBao.PhatAsync(nguoiNhan);

            return Ok(new
            {
                maBanGiao,
                message = "Gửi bàn giao thành công."
            });
        }

        // =====================================================
        // 11. XÁC NHẬN ĐÃ NHẬN BÀN GIAO
        // =====================================================

        [HttpPatch("ban-giao/{id:int}/nhan")]
        public async Task<IActionResult> NhanBanGiao(int id)
        {
            var phien = await LayPhienAsync();

            if (phien == null)
                return Forbid();

            await using var transaction =
                await _context.Database.BeginTransactionAsync(
                    IsolationLevel.Serializable
                );

            var danhSachNguoiGui = await _context.Database
                .SqlQuery<int>($@"
                    SELECT MaNhanVienGui AS [Value]
                    FROM dbo.BanGiaoCas
                    WHERE MaBanGiao = {id}
                        AND MaChiNhanh = {phien.MaChiNhanh}
                        AND MaNhanVienNhan = {phien.MaNhanVien}
                        AND DaNhan = 0
                ")
                .ToListAsync();

            if (danhSachNguoiGui.Count == 0)
            {
                return NotFound(new
                {
                    message =
                        "Không tìm thấy bàn giao chưa tiếp nhận."
                });
            }

            var affected =
                await _context.Database
                    .ExecuteSqlInterpolatedAsync($@"
                        UPDATE dbo.BanGiaoCas
                        SET
                            DaNhan = 1,
                            NgayNhan = SYSUTCDATETIME()
                        WHERE MaBanGiao = {id}
                            AND MaChiNhanh = {phien.MaChiNhanh}
                            AND MaNhanVienNhan = {phien.MaNhanVien}
                            AND DaNhan = 0
                    ");

            if (affected != 1)
                return Conflict();

            var maNhanVienGui =
                danhSachNguoiGui[0];

            var maTaiKhoanGui =
                await _context.NhanViens
                    .AsNoTracking()
                    .Where(n =>
                        n.MaNhanVien == maNhanVienGui &&
                        n.MaChiNhanh == phien.MaChiNhanh &&
                        n.TrangThai
                    )
                    .Select(n => (int?)n.MaTaiKhoan)
                    .FirstOrDefaultAsync();

            int[] nguoiNhan = Array.Empty<int>();

            if (maTaiKhoanGui.HasValue)
            {
                nguoiNhan = await _thongBao.LuuAsync(
                    phien.MaChiNhanh,
                    new[] { maTaiKhoanGui.Value },
                    "BanGiaoCa",
                    "Bàn giao đã được tiếp nhận",
                    $"{phien.HoTen} đã xác nhận nhận bàn giao.",
                    $"BanGiao:{id}:Nhan",
                    id
                );
            }

            await transaction.CommitAsync();

            await _thongBao.PhatAsync(nguoiNhan);

            return Ok(new
            {
                message = "Đã xác nhận tiếp nhận bàn giao."
            });
        }

        // =====================================================
        // 12. NHÂN VIÊN XEM GIỜ CÔNG CÁ NHÂN
        // =====================================================

        [HttpGet("gio-cong")]
        [Authorize(Roles = "NhanVien")]
        public async Task<IActionResult> GetGioCong(
            [FromQuery] int? id)
        {
            var phien = await LayPhienAsync();

            if (phien == null || phien.LaQuanLy)
                return Forbid();

            var tuNgay = Now.Date.AddDays(-90);

            var yeuCaus = await _bangLuong
                .TruyVanGioCong()
                .Where(x =>
                    x.MaNhanVien == phien.MaNhanVien &&
                    x.MaChiNhanh == phien.MaChiNhanh &&
                    (
                        id.HasValue
                        ? x.MaXacNhan == id.Value
                        : x.GioRaDeXuat >= tuNgay ||
                          x.TrangThai == "ChoDuyet"
                    )
                )
                .OrderByDescending(x => x.NgayTao)
                .ThenByDescending(x => x.MaXacNhan)
                .ToListAsync();

            var chamCongs = await _context.ChamCongs
                .AsNoTracking()
                .Where(c =>
                    c.MaNhanVien == phien.MaNhanVien &&
                    c.MaChiNhanh == phien.MaChiNhanh &&
                    c.ThoiGian >= tuNgay &&
                    (
                        c.LoaiChamCong == "VaoCa" ||
                        c.LoaiChamCong == "RaCa"
                    )
                )
                .OrderByDescending(c => c.ThoiGian)
                .Select(c => new
                {
                    c.MaChamCong,
                    c.LoaiChamCong,
                    c.ThoiGian
                })
                .ToListAsync();

            return Ok(new
            {
                yeuCaus = yeuCaus.Select(x => new
                {
                    x.MaXacNhan,
                    x.GioVaoThucTe,
                    x.GioRaThucTe,
                    x.GioVaoDeXuat,
                    x.GioRaDeXuat,
                    x.GioVaoDuocDuyet,
                    x.GioRaDuocDuyet,
                    x.TrangThai,
                    x.LyDo,
                    x.PhanHoi
                }),

                chamCongs
            });
        }

        // =====================================================
        // DTO YÊU CẦU ĐIỀU CHỈNH GIỜ CÔNG
        // =====================================================

        public class YeuCauGioCongDTO
        {
            public int? MaChamCongVao { get; set; }

            public int? MaChamCongRa { get; set; }

            [Required]
            public DateTime? GioVaoDeXuat { get; set; }

            [Required]
            public DateTime? GioRaDeXuat { get; set; }

            [Required]
            [MaxLength(1000)]
            public string LyDo { get; set; } = "";
        }

        // =====================================================
        // 13. GỬI YÊU CẦU ĐIỀU CHỈNH GIỜ CÔNG
        // =====================================================

        [HttpPost("gio-cong")]
        [Authorize(Roles = "NhanVien")]
        public async Task<IActionResult> TaoYeuCauGioCong(
            [FromBody] YeuCauGioCongDTO dto)
        {
            var phien = await LayPhienAsync();

            if (phien == null || phien.LaQuanLy)
                return Forbid();

            if (!dto.GioVaoDeXuat.HasValue ||
                !dto.GioRaDeXuat.HasValue)
            {
                return BadRequest(new
                {
                    message =
                        "Vui lòng nhập giờ vào và giờ ra."
                });
            }

            if (string.IsNullOrWhiteSpace(dto.LyDo))
            {
                return BadRequest(new
                {
                    message =
                        "Vui lòng nhập lý do điều chỉnh."
                });
            }

            var gioVao =
                BangLuongService.ChuanHoaGio(
                    dto.GioVaoDeXuat.Value
                );

            var gioRa =
                BangLuongService.ChuanHoaGio(
                    dto.GioRaDeXuat.Value
                );

            if (gioVao < Now.Date.AddDays(-90) ||
                gioRa <= gioVao ||
                gioRa > Now ||
                (gioRa - gioVao).TotalHours > 24 ||
                (
                    phien.NgayVaoLam.HasValue &&
                    gioVao.Date < phien.NgayVaoLam.Value.Date
                ))
            {
                return BadRequest(new
                {
                    message =
                        "Giờ công không hợp lệ. Chỉ được đề xuất ca đã kết thúc trong 90 ngày gần đây."
                });
            }

            await using var transaction =
                await _context.Database.BeginTransactionAsync(
                    IsolationLevel.Serializable
                );

            // Không thay đổi kỳ lương đã chốt.

            if (await _bangLuong.CoKyDaChot(
                phien.MaNhanVien,
                gioVao,
                gioRa))
            {
                return Conflict(new
                {
                    message =
                        "Kỳ lương đã chốt. Vui lòng liên hệ quản lý."
                });
            }

            // Không được tạo ca trùng với giờ công đã duyệt.

            if (await _bangLuong.TrungGioCong(
                phien.MaNhanVien,
                gioVao,
                gioRa))
            {
                return Conflict(new
                {
                    message =
                        "Khoảng thời gian này trùng với giờ công đã được duyệt."
                });
            }

            var chamCongVao =
                dto.MaChamCongVao.HasValue

                    ? await _context.ChamCongs
                        .AsNoTracking()
                        .FirstOrDefaultAsync(c =>
                            c.MaChamCong == dto.MaChamCongVao &&
                            c.MaNhanVien == phien.MaNhanVien &&
                            c.MaChiNhanh == phien.MaChiNhanh &&
                            c.LoaiChamCong == "VaoCa"
                        )

                    : null;

            var chamCongRa =
                dto.MaChamCongRa.HasValue

                    ? await _context.ChamCongs
                        .AsNoTracking()
                        .FirstOrDefaultAsync(c =>
                            c.MaChamCong == dto.MaChamCongRa &&
                            c.MaNhanVien == phien.MaNhanVien &&
                            c.MaChiNhanh == phien.MaChiNhanh &&
                            c.LoaiChamCong == "RaCa"
                        )

                    : null;

            if (
                (
                    dto.MaChamCongVao.HasValue &&
                    chamCongVao == null
                ) ||
                (
                    dto.MaChamCongRa.HasValue &&
                    chamCongRa == null
                )
            )
            {
                return BadRequest(new
                {
                    message =
                        "Lượt chấm công không hợp lệ."
                });
            }

            if (chamCongVao != null &&
                chamCongRa != null &&
                chamCongRa.ThoiGian <= chamCongVao.ThoiGian)
            {
                return BadRequest(new
                {
                    message =
                        "Giờ chấm công ra phải sau giờ vào."
                });
            }

            if (
                (
                    chamCongVao != null &&
                    Math.Abs(
                        (chamCongVao.ThoiGian - gioVao)
                            .TotalHours
                    ) > 24
                ) ||
                (
                    chamCongRa != null &&
                    Math.Abs(
                        (chamCongRa.ThoiGian - gioRa)
                            .TotalHours
                    ) > 24
                )
            )
            {
                return BadRequest(new
                {
                    message =
                        "Giờ đề xuất không phù hợp với lượt chấm công."
                });
            }

            var daCoYeuCau = await _bangLuong
                .TruyVanGioCong()
                .AnyAsync(x =>
                    x.MaNhanVien == phien.MaNhanVien &&
                    x.TrangThai != "TuChoi" &&
                    (
                        (
                            dto.MaChamCongVao.HasValue &&
                            x.MaChamCongVao == dto.MaChamCongVao
                        ) ||
                        (
                            dto.MaChamCongRa.HasValue &&
                            x.MaChamCongRa == dto.MaChamCongRa
                        ) ||
                        (
                            x.TrangThai == "ChoDuyet" &&
                            x.GioVaoDeXuat < gioRa &&
                            x.GioRaDeXuat > gioVao
                        )
                    )
                );

            if (daCoYeuCau)
            {
                return Conflict(new
                {
                    message =
                        "Ca này đã có yêu cầu hoặc đã được xử lý."
                });
            }

            var maXacNhan = await ThemLayIdAsync($@"
                INSERT INTO dbo.XacNhanGioCongs
                (
                    MaNhanVien,
                    MaChiNhanh,
                    MaChamCongVao,
                    MaChamCongRa,
                    GioVaoThucTe,
                    GioRaThucTe,
                    GioVaoDeXuat,
                    GioRaDeXuat,
                    LyDo,
                    TrangThai,
                    MaTaiKhoanNguoiTao,
                    NgayTao
                )
                VALUES
                (
                    {phien.MaNhanVien},
                    {phien.MaChiNhanh},
                    {dto.MaChamCongVao},
                    {dto.MaChamCongRa},
                    {chamCongVao?.ThoiGian},
                    {chamCongRa?.ThoiGian},
                    {gioVao},
                    {gioRa},
                    {dto.LyDo.Trim()},
                    N'ChoDuyet',
                    {phien.MaTaiKhoan},
                    {Now}
                )
            ");

            // Thông báo cho chủ quán.

            var chuQuans = await _context.TaiKhoans
                .AsNoTracking()
                .Where(t =>
                    t.VaiTro == "ChuQuan" &&
                    t.TrangThai
                )
                .Select(t => t.MaTaiKhoan)
                .ToListAsync();

            // Thông báo cho quản lý cùng chi nhánh.

            var quanLys = await _context.NhanViens
                .AsNoTracking()
                .Where(n =>
                    n.MaChiNhanh == phien.MaChiNhanh &&
                    n.TrangThai &&
                    n.TaiKhoan != null &&
                    n.TaiKhoan.TrangThai &&
                    n.TaiKhoan.VaiTro == "QuanLyChiNhanh"
                )
                .Select(n => n.TaiKhoan!.MaTaiKhoan)
                .ToListAsync();

            var nguoiNhan = await _thongBao.LuuAsync(
                phien.MaChiNhanh,
                chuQuans.Concat(quanLys),
                "YeuCauGioCong",
                "Yêu cầu điều chỉnh giờ công",
                $"{phien.HoTen} gửi yêu cầu điều chỉnh giờ công ngày {gioVao:dd/MM/yyyy}.",
                $"GioCong:{maXacNhan}:Tao",
                maXacNhan
            );

            await transaction.CommitAsync();

            await _thongBao.PhatAsync(nguoiNhan);

            return Ok(new
            {
                maXacNhan,
                message =
                    "Gửi yêu cầu thành công. Vui lòng chờ chủ quán duyệt."
            });
        }

        // =====================================================
        // 14. CHỦ QUÁN VÀ QUẢN LÝ XEM YÊU CẦU GIỜ CÔNG
        // =====================================================

        [HttpGet("gio-cong-quan-ly")]
        [Authorize(Roles = "ChuQuan,QuanLyChiNhanh")]
        public async Task<IActionResult> GetGioCongQuanLy(
            [FromQuery] int? id)
        {
            int? maChiNhanh = null;

            if (User.IsInRole("ChuQuan"))
            {
                var claim = User.FindFirstValue(
                    ClaimTypes.NameIdentifier
                );

                if (!int.TryParse(
                    claim,
                    out int maTaiKhoan))
                {
                    return Forbid();
                }

                var hopLe = await _context.TaiKhoans
                    .AsNoTracking()
                    .AnyAsync(t =>
                        t.MaTaiKhoan == maTaiKhoan &&
                        t.TrangThai &&
                        t.VaiTro == "ChuQuan"
                    );

                if (!hopLe)
                    return Forbid();
            }
            else
            {
                var phien = await LayPhienAsync();

                if (phien == null || !phien.LaQuanLy)
                    return Forbid();

                maChiNhanh = phien.MaChiNhanh;
            }

            var query =
                from x in _bangLuong.TruyVanGioCong()

                join n in _context.NhanViens.AsNoTracking()
                    on x.MaNhanVien equals n.MaNhanVien

                join c in _context.ChiNhanhs.AsNoTracking()
                    on x.MaChiNhanh equals c.MaChiNhanh

                where
                    (
                        !maChiNhanh.HasValue ||
                        x.MaChiNhanh == maChiNhanh.Value
                    ) &&
                    x.MaTaiKhoanNguoiTao == n.MaTaiKhoan

                select new
                {
                    x.MaXacNhan,

                    x.MaNhanVien,

                    n.HoTen,

                    c.TenChiNhanh,

                    x.GioVaoThucTe,

                    x.GioRaThucTe,

                    x.GioVaoDeXuat,

                    x.GioRaDeXuat,

                    x.GioVaoDuocDuyet,

                    x.GioRaDuocDuyet,

                    x.TrangThai,

                    x.LyDo,

                    x.PhanHoi,

                    x.NgayTao
                };

            var tuNgay = Now.Date.AddDays(-90);

            if (id.HasValue)
            {
                query = query.Where(
                    x => x.MaXacNhan == id.Value
                );
            }
            else
            {
                query = query.Where(x =>
                    x.NgayTao >= tuNgay ||
                    x.TrangThai == "ChoDuyet"
                );
            }

            var danhSach = await query
                .OrderByDescending(
                    x => x.TrangThai == "ChoDuyet"
                )
                .ThenByDescending(x => x.NgayTao)
                .Take(100)
                .ToListAsync();

            return Ok(danhSach);
        }
    }
}