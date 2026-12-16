using System.ComponentModel.DataAnnotations;
using System.Data;
using System.Globalization;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using RestoRevenue.API.Data;
using RestoRevenue.API.Services;

namespace RestoRevenue.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "NhanVien,QuanLyChiNhanh")]
public class LichLamViecTuanController : ControllerBase
{
    private readonly ApplicationDbContext _context;
    private readonly ThongBaoCaNhanService _thongBao;

    public LichLamViecTuanController(
        ApplicationDbContext context,
        ThongBaoCaNhanService thongBao)
    {
        _context = context;
        _thongBao = thongBao;
    }

    private static DateTime GioVN =>
        DateTime.SpecifyKind(
            DateTime.UtcNow.AddHours(7),
            DateTimeKind.Unspecified
        );

    private static DateTime ThuHai(DateTime ngay)
    {
        return ngay.Date.AddDays(
            -(((int)ngay.DayOfWeek + 6) % 7)
        );
    }

    private static DateTime TuanSau =>
        ThuHai(GioVN).AddDays(7);

    private static string ISO(DateTime ngay) =>
        ngay.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);

    // ==========================================
    // DTO
    // ==========================================

    public class CaLamDto
    {
        public int MaNhanVien { get; set; }

        public DateTime BatDau { get; set; }

        public DateTime KetThuc { get; set; }
    }

    public class LichTuanDto
    {
        [Required]
        public string TuanBatDau { get; set; } = "";

        [Range(0, int.MaxValue)]
        public int PhienBan { get; set; }

        [Required]
        public List<CaLamDto> CaLam { get; set; } = new();
    }

    public class TrangThaiTuan
    {
        public int PhienBan { get; set; }

        public DateTime? NgayCongBo { get; set; }
    }

    public class PhieuDangKy
    {
        public int MaNhanVien { get; set; }

        public DateTime NgayGui { get; set; }
    }

    private sealed record Phien(
        int MaTaiKhoan,
        int MaNhanVien,
        int MaChiNhanh,
        bool QuanLy
    );

    private sealed record Nguoi(
        int MaNhanVien,
        int MaTaiKhoan,
        string HoTen
    );

    // ==========================================
    // KIỂM TRA PHÂN QUYỀN
    // ==========================================

    private async Task<Phien?> LayPhien()
    {
        if (!int.TryParse(
            User.FindFirstValue(ClaimTypes.NameIdentifier),
            out var maTaiKhoan))
        {
            return null;
        }

        var quanLy = User.IsInRole("QuanLyChiNhanh");

        var vaiTro = quanLy
            ? "QuanLyChiNhanh"
            : "NhanVien";

        return await _context.NhanViens
            .AsNoTracking()
            .Where(n =>
                n.MaTaiKhoan == maTaiKhoan &&
                n.TrangThai &&
                n.TaiKhoan != null &&
                n.TaiKhoan.TrangThai &&
                n.TaiKhoan.VaiTro == vaiTro &&
                n.ChiNhanh != null &&
                n.ChiNhanh.TrangThai)
            .Select(n => new Phien(
                maTaiKhoan,
                n.MaNhanVien,
                n.MaChiNhanh,
                quanLy))
            .FirstOrDefaultAsync();
    }

    private async Task<List<Nguoi>> LayNhanVien(int maChiNhanh)
    {
        return await _context.NhanViens
            .AsNoTracking()
            .Where(n =>
                n.MaChiNhanh == maChiNhanh &&
                n.TrangThai &&
                n.TaiKhoan != null &&
                n.TaiKhoan.TrangThai &&
                n.TaiKhoan.VaiTro == "NhanVien")
            .OrderBy(n => n.HoTen)
            .Select(n => new Nguoi(
                n.MaNhanVien,
                (int)n.MaTaiKhoan,
                n.HoTen))
            .ToListAsync();
    }

    private static bool DocTuan(
        string? value,
        out DateTime tuan)
    {
        return DateTime.TryParseExact(
            value,
            "yyyy-MM-dd",
            CultureInfo.InvariantCulture,
            DateTimeStyles.None,
            out tuan
        ) && tuan.DayOfWeek == DayOfWeek.Monday;
    }

    // ==========================================
    // KIỂM TRA KHUNG GIỜ
    // ==========================================

    private static string? KiemTraCa(
        List<CaLamDto> caLam,
        DateTime tuan,
        int gioiHan)
    {
        if (caLam.Count > gioiHan)
            return "Số lượng ca vượt giới hạn.";

        foreach (var ca in caLam)
        {
            if (ca == null ||
                ca.MaNhanVien <= 0 ||
                ca.BatDau.Kind != DateTimeKind.Unspecified ||
                ca.KetThuc.Kind != DateTimeKind.Unspecified ||
                ca.BatDau < tuan ||
                ca.KetThuc > tuan.AddDays(7) ||
                ca.BatDau >= ca.KetThuc ||
                ca.BatDau.Date != ca.KetThuc.Date ||
                ca.BatDau.Ticks % TimeSpan.TicksPerMinute != 0 ||
                ca.KetThuc.Ticks % TimeSpan.TicksPerMinute != 0)
            {
                return "Khung giờ không hợp lệ. Ca phải nằm trong tuần và kết thúc trong cùng ngày.";
            }
        }

        foreach (var group in caLam.GroupBy(x => x.MaNhanVien))
        {
            DateTime? ketThucTruoc = null;

            foreach (var ca in group.OrderBy(x => x.BatDau))
            {
                if (ketThucTruoc.HasValue &&
                    ca.BatDau < ketThucTruoc.Value)
                {
                    return $"Nhân viên {group.Key} có ca trùng giờ.";
                }

                ketThucTruoc = ca.KetThuc;
            }
        }

        return null;
    }

    // ==========================================
    // XEM LỊCH TUẦN
    // ==========================================

    [HttpGet]
    public async Task<IActionResult> Get(
        [FromQuery] string? tuanBatDau = null)
    {
        var p = await LayPhien();

        if (p == null)
            return Forbid();

        var now = GioVN;
        var tuanHienTai = ThuHai(now);

        var tuan = now.DayOfWeek is
            DayOfWeek.Saturday or DayOfWeek.Sunday
                ? tuanHienTai.AddDays(7)
                : tuanHienTai;

        if (tuanBatDau != null &&
            !DocTuan(tuanBatDau, out tuan))
        {
            return BadRequest(new
            {
                message = "Ngày bắt đầu tuần phải là thứ Hai."
            });
        }

        if (tuan < tuanHienTai.AddDays(-364) ||
            tuan > tuanHienTai.AddDays(7))
        {
            return BadRequest(new
            {
                message = "Tuần được chọn nằm ngoài phạm vi tra cứu."
            });
        }

        var ketThuc = tuan.AddDays(7);
        var all = p.QuanLy ? 1 : 0;

        var trangThai = await _context.Database
            .SqlQuery<TrangThaiTuan>($@"
                SELECT PhienBan, NgayCongBo
                FROM dbo.LichTuanChiNhanhs
                WHERE MaChiNhanh = {p.MaChiNhanh}
                  AND TuanBatDau = {tuan}
            ")
            .SingleOrDefaultAsync();

        var nhanViens = await LayNhanVien(p.MaChiNhanh);

        if (!p.QuanLy)
        {
            nhanViens = nhanViens
                .Where(n => n.MaNhanVien == p.MaNhanVien)
                .ToList();
        }

        var maNhanViens = nhanViens
            .Select(n => n.MaNhanVien)
            .ToHashSet();

        var dangKy = await _context.Database
            .SqlQuery<PhieuDangKy>($@"
                SELECT MaNhanVien, NgayGui
                FROM dbo.DangKyLichTuans
                WHERE MaChiNhanh = {p.MaChiNhanh}
                  AND TuanBatDau = {tuan}
                  AND ({all} = 1 OR MaNhanVien = {p.MaNhanVien})
            ")
            .ToListAsync();

        var dangKyCa = await _context.Database
            .SqlQuery<CaLamDto>($@"
                SELECT d.MaNhanVien, c.BatDau, c.KetThuc
                FROM dbo.ChiTietDangKyLichTuans c
                INNER JOIN dbo.DangKyLichTuans d
                    ON c.MaDangKy = d.MaDangKy
                WHERE d.MaChiNhanh = {p.MaChiNhanh}
                  AND d.TuanBatDau = {tuan}
                  AND ({all} = 1 OR d.MaNhanVien = {p.MaNhanVien})
            ")
            .ToListAsync();

        var lichNhap = new List<CaLamDto>();

        if (p.QuanLy)
        {
            lichNhap = await _context.Database
                .SqlQuery<CaLamDto>($@"
                    SELECT MaNhanVien, BatDau, KetThuc
                    FROM dbo.LichTuanNhaps
                    WHERE MaChiNhanh = {p.MaChiNhanh}
                      AND TuanBatDau = {tuan}
                ")
                .ToListAsync();
        }

        var lichChinhThuc = await _context.Database
            .SqlQuery<CaLamDto>($@"
                SELECT MaNhanVien, BatDau, KetThuc
                FROM dbo.LichLamViecs
                WHERE MaChiNhanh = {p.MaChiNhanh}
                  AND BatDau >= {tuan}
                  AND BatDau < {ketThuc}
                  AND TrangThai = N'DaPhanCong'
                  AND ({all} = 1 OR MaNhanVien = {p.MaNhanVien})
            ")
            .ToListAsync();

        var daCongBo = trangThai?.NgayCongBo != null;

        return Ok(new
        {
            tuanBatDau = ISO(tuan),
            tuanHienTai = ISO(tuanHienTai),
            tuanSau = ISO(tuanHienTai.AddDays(7)),
            ngayHienTai = ISO(now),

            maNhanVien = p.MaNhanVien,
            quanLy = p.QuanLy,

            phienBan = trangThai?.PhienBan ?? 0,
            daCongBo,
            ngayCongBo = trangThai?.NgayCongBo,

            duocDangKy =
                !p.QuanLy &&
                tuan == tuanHienTai.AddDays(7) &&
                now.DayOfWeek == DayOfWeek.Saturday &&
                !daCongBo,

            duocXepLich =
                p.QuanLy &&
                tuan == tuanHienTai.AddDays(7) &&
                now.DayOfWeek == DayOfWeek.Sunday &&
                !daCongBo,

            nhanViens = nhanViens.Select(n => new
            {
                n.MaNhanVien,
                n.HoTen
            }),

            daDangKy = dangKy.Where(d =>
                maNhanViens.Contains(d.MaNhanVien)),

            dangKyCa = dangKyCa
                .Where(c => maNhanViens.Contains(c.MaNhanVien))
                .OrderBy(c => c.BatDau),

            lichNhap = lichNhap
                .OrderBy(c => c.BatDau),

            lichChinhThuc = lichChinhThuc
                .OrderBy(c => c.BatDau)
        });
    }

    // ==========================================
    // NHÂN VIÊN ĐĂNG KÝ LỊCH THỨ BẢY
    // ==========================================

    [HttpPut("dang-ky")]
    [Authorize(Roles = "NhanVien")]
    public async Task<IActionResult> DangKy(LichTuanDto dto)
    {
        var p = await LayPhien();

        if (p == null || p.QuanLy)
            return Forbid();

        if (!DocTuan(dto.TuanBatDau, out var tuan) ||
            tuan != TuanSau ||
            GioVN.DayOfWeek != DayOfWeek.Saturday)
        {
            return BadRequest(new
            {
                message = "Chỉ đăng ký lịch tuần sau vào thứ Bảy."
            });
        }

        if (dto.CaLam.Any(c => c == null))
        {
            return BadRequest(new
            {
                message = "Danh sách ca không hợp lệ."
            });
        }

        foreach (var ca in dto.CaLam)
            ca.MaNhanVien = p.MaNhanVien;

        var loi = KiemTraCa(dto.CaLam, tuan, 28);

        if (loi != null)
            return BadRequest(new { message = loi });

        await using var transaction =
            await _context.Database.BeginTransactionAsync(
                IsolationLevel.Serializable);

        var trangThai = await _context.Database
            .SqlQuery<TrangThaiTuan>($@"
                SELECT PhienBan, NgayCongBo
                FROM dbo.LichTuanChiNhanhs WITH (UPDLOCK, HOLDLOCK)
                WHERE MaChiNhanh = {p.MaChiNhanh}
                  AND TuanBatDau = {tuan}
            ")
            .SingleOrDefaultAsync();

        if (trangThai?.NgayCongBo != null)
            return Conflict(new { message = "Lịch tuần đã công bố." });

        var maDangKy = await _context.Database
            .SqlQuery<int>($@"
                SELECT MaDangKy AS [Value]
                FROM dbo.DangKyLichTuans WITH (UPDLOCK, HOLDLOCK)
                WHERE MaChiNhanh = {p.MaChiNhanh}
                  AND MaNhanVien = {p.MaNhanVien}
                  AND TuanBatDau = {tuan}
            ")
            .SingleOrDefaultAsync();

        if (maDangKy == 0)
        {
            await _context.Database.ExecuteSqlInterpolatedAsync($@"
                INSERT INTO dbo.DangKyLichTuans
                    (MaNhanVien, MaChiNhanh, TuanBatDau)
                VALUES
                    ({p.MaNhanVien}, {p.MaChiNhanh}, {tuan})
            ");

            maDangKy = await _context.Database
                .SqlQuery<int>($@"
                    SELECT MaDangKy AS [Value]
                    FROM dbo.DangKyLichTuans
                    WHERE MaChiNhanh = {p.MaChiNhanh}
                      AND MaNhanVien = {p.MaNhanVien}
                      AND TuanBatDau = {tuan}
                ")
                .SingleAsync();
        }
        else
        {
            await _context.Database.ExecuteSqlInterpolatedAsync($@"
                UPDATE dbo.DangKyLichTuans
                SET NgayGui = SYSUTCDATETIME()
                WHERE MaDangKy = {maDangKy}
            ");
        }

        await _context.Database.ExecuteSqlInterpolatedAsync($@"
            DELETE FROM dbo.ChiTietDangKyLichTuans
            WHERE MaDangKy = {maDangKy}
        ");

        foreach (var ca in dto.CaLam)
        {
            await _context.Database.ExecuteSqlInterpolatedAsync($@"
                INSERT INTO dbo.ChiTietDangKyLichTuans
                    (MaDangKy, BatDau, KetThuc)
                VALUES
                    ({maDangKy}, {ca.BatDau}, {ca.KetThuc})
            ");
        }

        await transaction.CommitAsync();

        return Ok(new
        {
            message = "Đã gửi đăng ký lịch tuần sau.",
            soCa = dto.CaLam.Count
        });
    }

    // ==========================================
    // QUẢN LÝ LƯU LỊCH NHÁP
    // ==========================================

    [HttpPut("lich-nhap")]
    [Authorize(Roles = "QuanLyChiNhanh")]
    public Task<IActionResult> LuuNhap(LichTuanDto dto)
    {
        return LuuLich(dto, false);
    }

    // ==========================================
    // QUẢN LÝ CÔNG BỐ LỊCH
    // ==========================================

    [HttpPost("cong-bo")]
    [Authorize(Roles = "QuanLyChiNhanh")]
    public Task<IActionResult> CongBo(LichTuanDto dto)
    {
        return LuuLich(dto, true);
    }

    private async Task<IActionResult> LuuLich(
        LichTuanDto dto,
        bool congBo)
    {
        var p = await LayPhien();

        if (p == null || !p.QuanLy)
            return Forbid();

        if (!DocTuan(dto.TuanBatDau, out var tuan) ||
            tuan != TuanSau ||
            GioVN.DayOfWeek != DayOfWeek.Sunday)
        {
            return BadRequest(new
            {
                message = "Chỉ xếp và công bố lịch tuần sau vào Chủ nhật."
            });
        }

        var loi = KiemTraCa(dto.CaLam, tuan, 1000);

        if (loi != null)
            return BadRequest(new { message = loi });

        if (congBo && dto.CaLam.Count == 0)
        {
            return BadRequest(new
            {
                message = "Không thể công bố lịch trống."
            });
        }

        await using var transaction =
            await _context.Database.BeginTransactionAsync(
                IsolationLevel.Serializable);

        var nhanViens = await LayNhanVien(p.MaChiNhanh);

        var ids = nhanViens
            .Select(n => n.MaNhanVien)
            .ToHashSet();

        if (dto.CaLam.Any(c => !ids.Contains(c.MaNhanVien)))
        {
            return BadRequest(new
            {
                message = "Có nhân viên không thuộc chi nhánh."
            });
        }

        var trangThai = await _context.Database
            .SqlQuery<TrangThaiTuan>($@"
                SELECT PhienBan, NgayCongBo
                FROM dbo.LichTuanChiNhanhs WITH (UPDLOCK, HOLDLOCK)
                WHERE MaChiNhanh = {p.MaChiNhanh}
                  AND TuanBatDau = {tuan}
            ")
            .SingleOrDefaultAsync();

        if (trangThai?.NgayCongBo != null)
        {
            return Conflict(new
            {
                message = "Lịch tuần đã được công bố."
            });
        }

        if (dto.PhienBan != (trangThai?.PhienBan ?? 0))
        {
            return Conflict(new
            {
                message = "Lịch vừa được thay đổi. Vui lòng làm mới."
            });
        }

        if (trangThai == null)
        {
            await _context.Database.ExecuteSqlInterpolatedAsync($@"
                INSERT INTO dbo.LichTuanChiNhanhs
                    (MaChiNhanh, TuanBatDau, PhienBan)
                VALUES ({p.MaChiNhanh}, {tuan}, 0)
            ");
        }

        if (congBo)
        {
            foreach (var ca in dto.CaLam)
            {
                var trungLich = await _context.Database
                    .SqlQuery<int>($@"
                        SELECT COUNT(*) AS [Value]
                        FROM dbo.LichLamViecs WITH (UPDLOCK, HOLDLOCK)
                        WHERE MaNhanVien = {ca.MaNhanVien}
                          AND TrangThai = N'DaPhanCong'
                          AND BatDau < {ca.KetThuc}
                          AND KetThuc > {ca.BatDau}
                    ")
                    .SingleAsync();

                if (trungLich > 0)
                {
                    return Conflict(new
                    {
                        message =
                            $"Nhân viên {ca.MaNhanVien} đã có lịch trùng giờ."
                    });
                }
            }
        }

        await _context.Database.ExecuteSqlInterpolatedAsync($@"
            DELETE FROM dbo.LichTuanNhaps
            WHERE MaChiNhanh = {p.MaChiNhanh}
              AND TuanBatDau = {tuan}
        ");

        foreach (var ca in dto.CaLam)
        {
            await _context.Database.ExecuteSqlInterpolatedAsync($@"
                INSERT INTO dbo.LichTuanNhaps
                    (MaChiNhanh, TuanBatDau, MaNhanVien, BatDau, KetThuc)
                VALUES
                    ({p.MaChiNhanh}, {tuan}, {ca.MaNhanVien},
                     {ca.BatDau}, {ca.KetThuc})
            ");

            if (congBo)
            {
                await _context.Database.ExecuteSqlInterpolatedAsync($@"
                    INSERT INTO dbo.LichLamViecs
                    (
                        MaNhanVien,
                        MaChiNhanh,
                        BatDau,
                        KetThuc,
                        GhiChu,
                        TrangThai,
                        MaTaiKhoanNguoiTao
                    )
                    VALUES
                    (
                        {ca.MaNhanVien},
                        {p.MaChiNhanh},
                        {ca.BatDau},
                        {ca.KetThuc},
                        {"Lịch tuần " + ISO(tuan)},
                        N'DaPhanCong',
                        {p.MaTaiKhoan}
                    )
                ");
            }
        }

        var nguoiNhan = new List<int>();

        if (congBo)
        {
            await _context.Database.ExecuteSqlInterpolatedAsync($@"
                UPDATE dbo.LichTuanChiNhanhs
                SET PhienBan = PhienBan + 1,
                    NgayCongBo = SYSUTCDATETIME(),
                    MaTaiKhoanNguoiCongBo = {p.MaTaiKhoan}
                WHERE MaChiNhanh = {p.MaChiNhanh}
                  AND TuanBatDau = {tuan}
            ");

            foreach (var nv in nhanViens)
            {
                var soCa = dto.CaLam.Count(c =>
                    c.MaNhanVien == nv.MaNhanVien);

                var noiDung =
                    $"Lịch làm việc từ {tuan:dd/MM/yyyy} " +
                    $"đến {tuan.AddDays(6):dd/MM/yyyy} đã được công bố. " +
                    $"Bạn được phân công {soCa} ca.";

                var targets = await _thongBao.LuuAsync(
                    p.MaChiNhanh,
                    new[] { nv.MaTaiKhoan },
                    "LichLamViec",
                    "Lịch làm việc tuần mới",
                    noiDung,
                    $"LichTuan:{p.MaChiNhanh}:{tuan:yyyyMMdd}:{nv.MaNhanVien}"
                );

                nguoiNhan.AddRange(targets);
            }
        }
        else
        {
            await _context.Database.ExecuteSqlInterpolatedAsync($@"
                UPDATE dbo.LichTuanChiNhanhs
                SET PhienBan = PhienBan + 1
                WHERE MaChiNhanh = {p.MaChiNhanh}
                  AND TuanBatDau = {tuan}
            ");
        }

        await transaction.CommitAsync();

        if (congBo)
            await _thongBao.PhatAsync(nguoiNhan);

        return Ok(new
        {
            message = congBo
                ? "Đã công bố lịch và lưu thông báo cho nhân viên."
                : "Đã lưu lịch nháp.",
            soCa = dto.CaLam.Count
        });
    }
}