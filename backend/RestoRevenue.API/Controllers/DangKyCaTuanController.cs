using System.Data;
using System.Globalization;
using System.Security.Claims;

using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

using RestoRevenue.API.Data;

namespace RestoRevenue.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "NhanVien")]
public class DangKyCaTuanController(
    ApplicationDbContext db
) : ControllerBase
{
    private static DateTime NowVN =>
        DateTime.UtcNow.AddHours(7);

    private static DateTime TuanSau(DateTime now)
    {
        int offset = ((int)now.DayOfWeek + 6) % 7;

        return now.Date.AddDays(7 - offset);
    }

    private static readonly Dictionary<string, (TimeSpan BatDau, TimeSpan KetThuc)> CacCa =
        new()
        {
            ["A1"] = (
                new TimeSpan(8, 30, 0),
                new TimeSpan(12, 0, 0)
            ),

            ["A2"] = (
                new TimeSpan(12, 0, 0),
                new TimeSpan(17, 0, 0)
            ),

            ["A3"] = (
                new TimeSpan(17, 0, 0),
                new TimeSpan(22, 30, 0)
            )
        };

    private sealed record PhienNhanVien(
        int MaNhanVien,
        int MaChiNhanh
    );

    public class CaDTO
    {
        public string Ngay { get; set; } = "";

        public string MaCa { get; set; } = "";
    }

    public class DangKyDTO
    {
        public string TuanBatDau { get; set; } = "";

        public List<CaDTO> CaDaChon { get; set; } = new();
    }

    public class DongDangKy
    {
        public int MaDangKy { get; set; }

        public DateTime NgayGui { get; set; }
    }

    public class DongCa
    {
        public DateTime BatDau { get; set; }

        public DateTime KetThuc { get; set; }
    }

    private async Task<PhienNhanVien?> LayNhanVien()
    {
        if (!int.TryParse(
            User.FindFirstValue(
                ClaimTypes.NameIdentifier
            ),
            out int maTaiKhoan
        ))
        {
            return null;
        }

        return await db.NhanViens
            .AsNoTracking()
            .Where(n =>
                n.MaTaiKhoan == maTaiKhoan &&
                n.TrangThai &&
                n.TaiKhoan != null &&
                n.TaiKhoan.TrangThai &&
                n.TaiKhoan.VaiTro == "NhanVien" &&
                n.ChiNhanh != null &&
                n.ChiNhanh.TrangThai
            )
            .Select(n => new PhienNhanVien(
                n.MaNhanVien,
                n.MaChiNhanh
            ))
            .FirstOrDefaultAsync();
    }

    // =================================================
    // XEM ĐĂNG KÝ TUẦN SAU
    // =================================================

    [HttpGet]
    public async Task<IActionResult> Get()
    {
        var nv = await LayNhanVien();

        if (nv == null)
        {
            return Forbid();
        }

        var now = NowVN;
        var tuan = TuanSau(now);

        var dangKy = await db.Database
            .SqlQuery<DongDangKy>($"""
                SELECT MaDangKy, NgayGui

                FROM dbo.DangKyLichTuans

                WHERE MaNhanVien = {nv.MaNhanVien}
                  AND MaChiNhanh = {nv.MaChiNhanh}
                  AND TuanBatDau = {tuan}
                """)
            .FirstOrDefaultAsync();

        var daCongBo = await db.Database
            .SqlQuery<int>($"""
                SELECT COUNT(*) AS [Value]

                FROM dbo.LichTuanChiNhanhs

                WHERE MaChiNhanh = {nv.MaChiNhanh}
                  AND TuanBatDau = {tuan}
                  AND NgayCongBo IS NOT NULL
                """)
            .SingleAsync() > 0;

        var caDaChon = new List<CaDTO>();

        if (dangKy != null)
        {
            var rows = await db.Database
                .SqlQuery<DongCa>($"""
                    SELECT BatDau, KetThuc

                    FROM dbo.ChiTietDangKyLichTuans

                    WHERE MaDangKy = {dangKy.MaDangKy}
                    """)
                .ToListAsync();

            foreach (var row in rows)
            {
                var ca = CacCa.FirstOrDefault(x =>
                    x.Value.BatDau == row.BatDau.TimeOfDay &&
                    x.Value.KetThuc == row.KetThuc.TimeOfDay
                );

                if (!string.IsNullOrEmpty(ca.Key))
                {
                    caDaChon.Add(new CaDTO
                    {
                        Ngay = row.BatDau.ToString("yyyy-MM-dd"),
                        MaCa = ca.Key
                    });
                }
            }
        }

        return Ok(new
        {
            tuanBatDau = tuan.ToString("yyyy-MM-dd"),

            tuanKetThuc =
                tuan.AddDays(6).ToString("yyyy-MM-dd"),

            hanDangKy =
                tuan.AddDays(-1)
                    .AddSeconds(-1)
                    .ToString("yyyy-MM-ddTHH:mm:ss"),

            duocDangKy =
                now.DayOfWeek != DayOfWeek.Sunday &&
                !daCongBo,

            daGui = dangKy != null,

            ngayGui = dangKy == null
                ? (DateTime?)null
                : DateTime.SpecifyKind(
                    dangKy.NgayGui,
                    DateTimeKind.Utc
                ),

            caDaChon
        });
    }

    // =================================================
    // GỬI HOẶC SỬA ĐĂNG KÝ
    // =================================================

    [HttpPut]
    public async Task<IActionResult> DangKy(DangKyDTO dto)
    {
        var nv = await LayNhanVien();

        if (nv == null)
        {
            return Forbid();
        }

        var now = NowVN;
        var tuan = TuanSau(now);

        if (
            now.DayOfWeek == DayOfWeek.Sunday
        )
        {
            return BadRequest(new
            {
                message =
                    "Chủ nhật đã khóa đăng ký để quản lý xếp lịch."
            });
        }

        if (
            !DateTime.TryParseExact(
                dto.TuanBatDau,
                "yyyy-MM-dd",
                CultureInfo.InvariantCulture,
                DateTimeStyles.None,
                out var ngayBatDau
            ) ||
            ngayBatDau.Date != tuan
        )
        {
            return BadRequest(new
            {
                message =
                    "Chỉ được đăng ký cho tuần kế tiếp."
            });
        }

        if (
            dto.CaDaChon == null ||
            dto.CaDaChon.Count > 21
        )
        {
            return BadRequest(new
            {
                message = "Danh sách ca không hợp lệ."
            });
        }

        var danhSach =
            new HashSet<(DateTime BatDau, DateTime KetThuc)>();

        foreach (var item in dto.CaDaChon)
        {
            if (item == null)
            {
                return BadRequest(new
                {
                    message = "Ca đăng ký không hợp lệ."
                });
            }

            if (
                !DateTime.TryParseExact(
                    item.Ngay,
                    "yyyy-MM-dd",
                    CultureInfo.InvariantCulture,
                    DateTimeStyles.None,
                    out var ngay
                ) ||
                ngay < tuan ||
                ngay >= tuan.AddDays(7) ||
                string.IsNullOrWhiteSpace(item.MaCa) ||
                !CacCa.TryGetValue(item.MaCa, out var ca)
            )
            {
                return BadRequest(new
                {
                    message = "Ca đăng ký không hợp lệ."
                });
            }

            danhSach.Add((
                ngay.Date.Add(ca.BatDau),
                ngay.Date.Add(ca.KetThuc)
            ));
        }

        await using var tx = await db.Database
            .BeginTransactionAsync(
                IsolationLevel.Serializable
            );

        var daCongBo = await db.Database
            .SqlQuery<int>($"""
                SELECT COUNT(*) AS [Value]

                FROM dbo.LichTuanChiNhanhs
                     WITH (UPDLOCK, HOLDLOCK)

                WHERE MaChiNhanh = {nv.MaChiNhanh}
                  AND TuanBatDau = {tuan}
                  AND NgayCongBo IS NOT NULL
                """)
            .SingleAsync() > 0;

        if (
            daCongBo ||
            NowVN.DayOfWeek == DayOfWeek.Sunday ||
            TuanSau(NowVN) != tuan
        )
        {
            return Conflict(new
            {
                message = "Tuần làm việc đã khóa đăng ký."
            });
        }

        var soDong = await db.Database
            .ExecuteSqlInterpolatedAsync($"""
                UPDATE dbo.DangKyLichTuans

                SET NgayGui = SYSUTCDATETIME()

                WHERE MaNhanVien = {nv.MaNhanVien}
                  AND MaChiNhanh = {nv.MaChiNhanh}
                  AND TuanBatDau = {tuan}
                """);

        if (soDong == 0)
        {
            await db.Database
                .ExecuteSqlInterpolatedAsync($"""
                    INSERT INTO dbo.DangKyLichTuans
                    (
                        MaNhanVien,
                        MaChiNhanh,
                        TuanBatDau,
                        NgayGui
                    )
                    VALUES
                    (
                        {nv.MaNhanVien},
                        {nv.MaChiNhanh},
                        {tuan},
                        SYSUTCDATETIME()
                    )
                    """);
        }

        var maDangKy = await db.Database
            .SqlQuery<int>($"""
                SELECT MaDangKy AS [Value]

                FROM dbo.DangKyLichTuans

                WHERE MaNhanVien = {nv.MaNhanVien}
                  AND MaChiNhanh = {nv.MaChiNhanh}
                  AND TuanBatDau = {tuan}
                """)
            .SingleAsync();

        await db.Database
            .ExecuteSqlInterpolatedAsync($"""
                DELETE FROM dbo.ChiTietDangKyLichTuans

                WHERE MaDangKy = {maDangKy}
                """);

        foreach (var ca in danhSach)
        {
            await db.Database
                .ExecuteSqlInterpolatedAsync($"""
                    INSERT INTO dbo.ChiTietDangKyLichTuans
                    (
                        MaDangKy,
                        BatDau,
                        KetThuc
                    )
                    VALUES
                    (
                        {maDangKy},
                        {ca.BatDau},
                        {ca.KetThuc}
                    )
                    """);
        }

        await tx.CommitAsync();

        return Ok(new
        {
            message = "Đã gửi đăng ký lịch làm việc.",

            soCa = danhSach.Count
        });
    }
}