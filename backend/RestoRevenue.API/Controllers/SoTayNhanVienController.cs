using System.ComponentModel.DataAnnotations;
using System.Data;
using System.Globalization;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
using RestoRevenue.API.Data;
using RestoRevenue.API.Services;

namespace RestoRevenue.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "ChuQuan,QuanLyChiNhanh,NhanVien")]
public class SoTayNhanVienController : ControllerBase
{
    private readonly ApplicationDbContext _context;
    private readonly ThongBaoCaNhanService _thongBao;

    public SoTayNhanVienController(
        ApplicationDbContext context,
        ThongBaoCaNhanService thongBao)
    {
        _context = context;
        _thongBao = thongBao;
    }

    private static readonly string[] DanhMucs =
    {
        "Nội quy chung",
        "Quy trình làm việc",
        "Phúc lợi",
        "Khen thưởng và kỷ luật",
        "Đào tạo kỹ năng",
        "An toàn và PCCC"
    };

    private static readonly string[] KhuVucs =
    {
        "Tất cả",
        "Phục vụ",
        "Bếp",
        "Thu ngân",
        "Kho",
        "Vệ sinh",
        "Quản lý"
    };

    // ==================================================
    // DTO VÀ KIỂU DỮ LIỆU
    // ==================================================

    public class SoTayDTO
    {
        [Required, MaxLength(150)]
        public string TieuDe { get; set; } = "";

        [Required, MaxLength(12000)]
        public string NoiDung { get; set; } = "";

        [Required, MaxLength(100)]
        public string DanhMuc { get; set; } = "";

        [Required, MaxLength(100)]
        public string KhuVuc { get; set; } = "";

        public bool TrangThai { get; set; }
    }

    public class TrangThaiDTO
    {
        public bool TrangThai { get; set; }
    }

    public class XacNhanDocDTO
    {
        [Range(1, int.MaxValue)]
        public int PhienBan { get; set; }
    }

    public class BaiRow
    {
        public int MaBai { get; set; }

        public int? MaChiNhanh { get; set; }

        public string TieuDe { get; set; } = "";

        public string NoiDung { get; set; } = "";

        public string DanhMuc { get; set; } = "";

        public string KhuVuc { get; set; } = "";

        public bool TrangThai { get; set; }

        public int PhienBan { get; set; }
    }

    public class BaiResponse
    {
        public int MaBai { get; set; }

        public int? MaChiNhanh { get; set; }

        public string TieuDe { get; set; } = "";

        public string NoiDung { get; set; } = "";

        public string DanhMuc { get; set; } = "";

        public string KhuVuc { get; set; } = "";

        public bool TrangThai { get; set; }

        public int PhienBan { get; set; }

        public DateTime NgayTao { get; set; }

        public DateTime? NgayCapNhat { get; set; }

        public bool DaDoc { get; set; }

        public DateTime? NgayDoc { get; set; }
    }

    public class NguoiDocResponse
    {
        public int MaNhanVien { get; set; }

        public string HoTen { get; set; } = "";

        public int MaChiNhanh { get; set; }

        public string TenChiNhanh { get; set; } = "";

        public string VaiTro { get; set; } = "";

        public bool DaDoc { get; set; }

        public DateTime? NgayDoc { get; set; }
    }

    private sealed record Quyen(
        int MaTaiKhoan,
        int MaChiNhanh,
        bool LaChuQuan
    );

    // ==================================================
    // KIỂM TRA TÀI KHOẢN
    // ==================================================

    private async Task<Quyen?> LayQuyen(
        CancellationToken ct)
    {
        if (!int.TryParse(
            User.FindFirstValue(ClaimTypes.NameIdentifier),
            out var maTaiKhoan))
        {
            return null;
        }

        var taiKhoan = await _context.TaiKhoans
            .AsNoTracking()
            .FirstOrDefaultAsync(
                x => x.MaTaiKhoan == maTaiKhoan &&
                     x.TrangThai,
                ct
            );

        if (taiKhoan == null ||
            !User.IsInRole(taiKhoan.VaiTro))
        {
            return null;
        }

        if (taiKhoan.VaiTro == "ChuQuan")
        {
            return new Quyen(maTaiKhoan, 0, true);
        }

        if (taiKhoan.VaiTro != "NhanVien" &&
            taiKhoan.VaiTro != "QuanLyChiNhanh")
        {
            return null;
        }

        var maChiNhanh = await _context.NhanViens
            .AsNoTracking()
            .Where(x =>
                x.MaTaiKhoan == maTaiKhoan &&
                x.TrangThai &&
                x.ChiNhanh != null &&
                x.ChiNhanh.TrangThai)
            .Select(x => (int?)x.MaChiNhanh)
            .FirstOrDefaultAsync(ct);

        return maChiNhanh.HasValue
            ? new Quyen(
                maTaiKhoan,
                maChiNhanh.Value,
                false)
            : null;
    }

    private static bool HopLe(SoTayDTO dto)
    {
        return
            !string.IsNullOrWhiteSpace(dto.TieuDe) &&
            !string.IsNullOrWhiteSpace(dto.NoiDung) &&
            DanhMucs.Contains(dto.DanhMuc) &&
            KhuVucs.Contains(dto.KhuVuc);
    }

    private static DateTime? Utc(DateTime? value)
    {
        return value.HasValue
            ? DateTime.SpecifyKind(
                value.Value,
                DateTimeKind.Utc)
            : null;
    }

    // ==================================================
    // LẤY BÀI VIẾT
    // ==================================================

    private async Task<BaiRow?> LayBai(
        int id,
        CancellationToken ct)
    {
        return await _context.Database
            .SqlQuery<BaiRow>($@"
                SELECT
                    MaBai,
                    MaChiNhanh,
                    TieuDe,
                    NoiDung,
                    DanhMuc,
                    KhuVuc,
                    TrangThai,
                    PhienBan
                FROM dbo.SoTayNhanViens
                WHERE MaBai = {id}
            ")
            .SingleOrDefaultAsync(ct);
    }

    // ==================================================
    // INSERT VÀ LẤY ID TRONG CÙNG TRANSACTION
    // ==================================================

    private async Task<int> ThemLayId(
        FormattableString sql,
        CancellationToken ct)
    {
        await using var cmd =
            _context.Database.GetDbConnection()
                .CreateCommand();

        cmd.Transaction =
            _context.Database.CurrentTransaction!
                .GetDbTransaction();

        var args = sql.GetArguments();
        var parameters = new object[args.Length];

        for (int i = 0; i < args.Length; i++)
        {
            var p = cmd.CreateParameter();

            p.ParameterName = "@p" + i;
            p.Value = args[i] ?? DBNull.Value;

            cmd.Parameters.Add(p);

            parameters[i] = p.ParameterName;
        }

        cmd.CommandText =
            "SET NOCOUNT ON; " +
            string.Format(
                CultureInfo.InvariantCulture,
                sql.Format,
                parameters
            ) +
            "; SELECT CONVERT(INT, SCOPE_IDENTITY());";

        var result = await cmd.ExecuteScalarAsync(ct);

        return Convert.ToInt32(
            result ?? throw new InvalidOperationException(
                "Không lấy được mã bài viết."
            )
        );
    }

    // ==================================================
    // TẠO THÔNG BÁO CHO TỪNG CHI NHÁNH
    // ==================================================

    private async Task<int[]> LuuThongBao(
        int maBai,
        int? maChiNhanh,
        int phienBan,
        string tieuDe,
        CancellationToken ct)
    {
        var chiNhanh = maChiNhanh ?? 0;

        var nguoiNhan = await _context.NhanViens
            .AsNoTracking()
            .Where(n =>
                n.TrangThai &&
                n.TaiKhoan != null &&
                n.TaiKhoan.TrangThai &&
                n.ChiNhanh != null &&
                n.ChiNhanh.TrangThai &&
                (
                    n.TaiKhoan.VaiTro == "NhanVien" ||
                    n.TaiKhoan.VaiTro == "QuanLyChiNhanh"
                ) &&
                (
                    chiNhanh == 0 ||
                    n.MaChiNhanh == chiNhanh
                ))
            .Select(n => new
            {
                n.MaChiNhanh,
                n.TaiKhoan!.MaTaiKhoan
            })
            .ToListAsync(ct);

        var allAccounts = new List<int>();

        foreach (var group in nguoiNhan.GroupBy(
            x => x.MaChiNhanh))
        {
            var accounts = await _thongBao.LuuAsync(
                group.Key,
                group.Select(x => x.MaTaiKhoan),
                "SoTayNhanVien",
                "Sổ tay nhân viên có nội dung mới",
                "Vui lòng đọc và xác nhận nội dung: " + tieuDe,
                $"SoTay:{maBai}:V{phienBan}:CN{group.Key}",
                maBai
            );

            allAccounts.AddRange(accounts);
        }

        return allAccounts.Distinct().ToArray();
    }

    // ==================================================
    // GET DANH SÁCH
    // ==================================================

    [HttpGet]
    public async Task<IActionResult> GetDanhSach(
        CancellationToken ct)
    {
        var quyen = await LayQuyen(ct);

        if (quyen == null)
            return Forbid();

        var rows = await _context.Database
            .SqlQuery<BaiResponse>($@"
                SELECT
                    s.MaBai,
                    s.MaChiNhanh,
                    s.TieuDe,
                    s.NoiDung,
                    s.DanhMuc,
                    s.KhuVuc,
                    s.TrangThai,
                    s.PhienBan,
                    s.NgayTao,
                    s.NgayCapNhat,
                    CAST(
                        CASE
                            WHEN d.MaTaiKhoan IS NULL THEN 0
                            ELSE 1
                        END
                    AS BIT) AS DaDoc,
                    d.NgayDoc
                FROM dbo.SoTayNhanViens s
                LEFT JOIN dbo.SoTayDaDocs d
                    ON d.MaBai = s.MaBai
                    AND d.PhienBan = s.PhienBan
                    AND d.MaTaiKhoan = {quyen.MaTaiKhoan}
                WHERE
                    {quyen.LaChuQuan} = 1
                    OR
                    (
                        s.TrangThai = 1
                        AND
                        (
                            s.MaChiNhanh IS NULL
                            OR s.MaChiNhanh = {quyen.MaChiNhanh}
                        )
                    )
            ")
            .OrderByDescending(
                x => x.NgayCapNhat ?? x.NgayTao)
            .ToListAsync(ct);

        foreach (var item in rows)
        {
            item.NgayTao = DateTime.SpecifyKind(
                item.NgayTao,
                DateTimeKind.Utc);

            item.NgayCapNhat = Utc(item.NgayCapNhat);
            item.NgayDoc = Utc(item.NgayDoc);
        }

        return Ok(new
        {
            coQuyenChinhSua = quyen.LaChuQuan,
            danhMucs = DanhMucs,
            khuVucs = KhuVucs,
            danhSach = rows
        });
    }

    // ==================================================
    // POST TẠO BÀI
    // ==================================================

    [HttpPost]
    [Authorize(Roles = "ChuQuan")]
    public async Task<IActionResult> TaoBai(
        SoTayDTO dto,
        CancellationToken ct)
    {
        var quyen = await LayQuyen(ct);

        if (quyen == null || !quyen.LaChuQuan)
            return Forbid();

        if (!HopLe(dto))
        {
            return BadRequest(new
            {
                message = "Nội dung bài viết không hợp lệ."
            });
        }

        await using var tx =
            await _context.Database.BeginTransactionAsync(
                IsolationLevel.Serializable,
                ct
            );

        var id = await ThemLayId($@"
            INSERT INTO dbo.SoTayNhanViens
            (
                MaChiNhanh,
                TieuDe,
                NoiDung,
                DanhMuc,
                KhuVuc,
                TrangThai,
                MaTaiKhoanNguoiTao,
                NgayTao,
                NgayCapNhat,
                PhienBan
            )
            VALUES
            (
                NULL,
                {dto.TieuDe.Trim()},
                {dto.NoiDung.Trim()},
                {dto.DanhMuc},
                {dto.KhuVuc},
                {dto.TrangThai},
                {quyen.MaTaiKhoan},
                SYSUTCDATETIME(),
                SYSUTCDATETIME(),
                1
            )
        ", ct);

        int[] recipients = [];

        if (dto.TrangThai)
        {
            recipients = await LuuThongBao(
                id,
                null,
                1,
                dto.TieuDe.Trim(),
                ct
            );
        }

        await tx.CommitAsync(ct);

        await _thongBao.PhatAsync(recipients);

        return Ok(new
        {
            maBai = id,
            message = dto.TrangThai
                ? "Đã công bố nội dung."
                : "Đã lưu bản nháp."
        });
    }

    // ==================================================
    // PUT CẬP NHẬT BÀI
    // ==================================================

    [HttpPut("{id:int}")]
    [Authorize(Roles = "ChuQuan")]
    public async Task<IActionResult> CapNhat(
        int id,
        SoTayDTO dto,
        CancellationToken ct)
    {
        var quyen = await LayQuyen(ct);

        if (quyen == null || !quyen.LaChuQuan)
            return Forbid();

        if (!HopLe(dto))
        {
            return BadRequest(new
            {
                message = "Nội dung bài viết không hợp lệ."
            });
        }

        await using var tx =
            await _context.Database.BeginTransactionAsync(
                IsolationLevel.Serializable,
                ct
            );

        var bai = await LayBai(id, ct);

        if (bai == null)
            return NotFound();

        var thayDoi =
            bai.TieuDe != dto.TieuDe.Trim() ||
            bai.NoiDung != dto.NoiDung.Trim() ||
            bai.DanhMuc != dto.DanhMuc ||
            bai.KhuVuc != dto.KhuVuc;

        var congBoMoi =
            dto.TrangThai && !bai.TrangThai;

        var phienBan = bai.PhienBan;

        if (thayDoi || congBoMoi)
            phienBan++;

        await _context.Database
            .ExecuteSqlInterpolatedAsync($@"
                UPDATE dbo.SoTayNhanViens
                SET
                    TieuDe = {dto.TieuDe.Trim()},
                    NoiDung = {dto.NoiDung.Trim()},
                    DanhMuc = {dto.DanhMuc},
                    KhuVuc = {dto.KhuVuc},
                    TrangThai = {dto.TrangThai},
                    PhienBan = {phienBan},
                    NgayCapNhat = SYSUTCDATETIME()
                WHERE MaBai = {id}
            ", ct);

        int[] recipients = [];

        if (dto.TrangThai &&
            (thayDoi || congBoMoi))
        {
            recipients = await LuuThongBao(
                id,
                bai.MaChiNhanh,
                phienBan,
                dto.TieuDe.Trim(),
                ct
            );
        }

        await tx.CommitAsync(ct);

        await _thongBao.PhatAsync(recipients);

        return Ok(new
        {
            phienBan,
            message = "Đã cập nhật bài viết."
        });
    }

    // ==================================================
    // PATCH CÔNG BỐ / ẨN
    // ==================================================

    [HttpPatch("{id:int}/trang-thai")]
    [Authorize(Roles = "ChuQuan")]
    public async Task<IActionResult> DoiTrangThai(
        int id,
        TrangThaiDTO dto,
        CancellationToken ct)
    {
        var quyen = await LayQuyen(ct);

        if (quyen == null || !quyen.LaChuQuan)
            return Forbid();

        await using var tx =
            await _context.Database.BeginTransactionAsync(
                IsolationLevel.Serializable,
                ct
            );

        var bai = await LayBai(id, ct);

        if (bai == null)
            return NotFound();

        if (bai.TrangThai == dto.TrangThai)
        {
            await tx.CommitAsync(ct);

            return Ok(new
            {
                message = "Trạng thái không thay đổi."
            });
        }

        var phienBan = dto.TrangThai
            ? bai.PhienBan + 1
            : bai.PhienBan;

        await _context.Database
            .ExecuteSqlInterpolatedAsync($@"
                UPDATE dbo.SoTayNhanViens
                SET
                    TrangThai = {dto.TrangThai},
                    PhienBan = {phienBan},
                    NgayCapNhat = SYSUTCDATETIME()
                WHERE MaBai = {id}
            ", ct);

        int[] recipients = [];

        if (dto.TrangThai)
        {
            recipients = await LuuThongBao(
                id,
                bai.MaChiNhanh,
                phienBan,
                bai.TieuDe,
                ct
            );
        }

        await tx.CommitAsync(ct);

        await _thongBao.PhatAsync(recipients);

        return Ok(new
        {
            message = dto.TrangThai
                ? "Đã công bố và gửi thông báo."
                : "Đã ẩn nội dung."
        });
    }

    // ==================================================
    // NHÂN VIÊN / QUẢN LÝ XÁC NHẬN ĐÃ ĐỌC
    // ==================================================

    [HttpPost("{id:int}/xac-nhan-doc")]
    [Authorize(Roles = "NhanVien,QuanLyChiNhanh")]
    public async Task<IActionResult> XacNhanDoc(
        int id,
        XacNhanDocDTO dto,
        CancellationToken ct)
    {
        var quyen = await LayQuyen(ct);

        if (quyen == null || quyen.LaChuQuan)
            return Forbid();

        await using var tx =
            await _context.Database.BeginTransactionAsync(
                IsolationLevel.Serializable,
                ct
            );

        var bai = await LayBai(id, ct);

        if (bai == null ||
            !bai.TrangThai ||
            (
                bai.MaChiNhanh.HasValue &&
                bai.MaChiNhanh != quyen.MaChiNhanh
            ))
        {
            return NotFound();
        }

        if (dto.PhienBan != bai.PhienBan)
        {
            return Conflict(new
            {
                message = "Tài liệu đã có phiên bản mới. Vui lòng tải lại."
            });
        }

        await _context.Database
            .ExecuteSqlInterpolatedAsync($@"
                INSERT INTO dbo.SoTayDaDocs
                (
                    MaBai,
                    MaTaiKhoan,
                    PhienBan,
                    NgayDoc
                )
                SELECT
                    {id},
                    {quyen.MaTaiKhoan},
                    {dto.PhienBan},
                    SYSUTCDATETIME()
                WHERE NOT EXISTS
                (
                    SELECT 1
                    FROM dbo.SoTayDaDocs
                        WITH (UPDLOCK, HOLDLOCK)
                    WHERE MaBai = {id}
                      AND MaTaiKhoan = {quyen.MaTaiKhoan}
                      AND PhienBan = {dto.PhienBan}
                )
            ", ct);

        await tx.CommitAsync(ct);

        return Ok(new
        {
            message = "Đã xác nhận đọc nội dung."
        });
    }

    // ==================================================
    // CHỦ QUÁN THEO DÕI TÌNH TRẠNG ĐỌC
    // ==================================================

    [HttpGet("{id:int}/theo-doi")]
    [Authorize(Roles = "ChuQuan")]
    public async Task<IActionResult> TheoDoi(
        int id,
        CancellationToken ct)
    {
        var quyen = await LayQuyen(ct);

        if (quyen == null || !quyen.LaChuQuan)
            return Forbid();

        var bai = await LayBai(id, ct);

        if (bai == null)
            return NotFound();

        var chiNhanh = bai.MaChiNhanh ?? 0;

        var rows = await _context.Database
            .SqlQuery<NguoiDocResponse>($@"
                SELECT
                    n.MaNhanVien,
                    n.HoTen,
                    n.MaChiNhanh,
                    c.TenChiNhanh,
                    t.VaiTro,
                    CAST(
                        CASE
                            WHEN d.MaTaiKhoan IS NULL THEN 0
                            ELSE 1
                        END
                    AS BIT) AS DaDoc,
                    d.NgayDoc
                FROM dbo.NhanViens n
                INNER JOIN dbo.TaiKhoans t
                    ON t.MaTaiKhoan = n.MaTaiKhoan
                INNER JOIN dbo.ChiNhanhs c
                    ON c.MaChiNhanh = n.MaChiNhanh
                LEFT JOIN dbo.SoTayDaDocs d
                    ON d.MaTaiKhoan = t.MaTaiKhoan
                    AND d.MaBai = {id}
                    AND d.PhienBan = {bai.PhienBan}
                WHERE n.TrangThai = 1
                    AND t.TrangThai = 1
                    AND c.TrangThai = 1
                    AND t.VaiTro IN
                        ('NhanVien', 'QuanLyChiNhanh')
                    AND
                    (
                        {chiNhanh} = 0
                        OR n.MaChiNhanh = {chiNhanh}
                    )
            ")
            .OrderBy(x => x.DaDoc)
            .ThenBy(x => x.TenChiNhanh)
            .ThenBy(x => x.HoTen)
            .ToListAsync(ct);

        foreach (var row in rows)
        {
            row.NgayDoc = Utc(row.NgayDoc);
        }

        var soDaDoc = rows.Count(x => x.DaDoc);

        return Ok(new
        {
            maBai = id,
            bai.PhienBan,
            tongSo = rows.Count,
            soDaDoc,
            soChuaDoc = rows.Count - soDaDoc,
            danhSach = rows
        });
    }
}