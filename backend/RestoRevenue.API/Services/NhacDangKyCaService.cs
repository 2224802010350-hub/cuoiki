using System.Data;

using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

using RestoRevenue.API.Data;

namespace RestoRevenue.API.Services;

public class NhacDangKyCaService(
    IServiceScopeFactory scopeFactory,
    ILogger<NhacDangKyCaService> logger
) : BackgroundService
{
    public class NhanVienCanNhac
    {
        public int MaNhanVien { get; set; }

        public int MaChiNhanh { get; set; }

        public int MaTaiKhoan { get; set; }
    }

    private static DateTime NowVN =>
        DateTime.UtcNow.AddHours(7);

    protected override async Task ExecuteAsync(
        CancellationToken stoppingToken
    )
    {
        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                var now = NowVN;

                if (
                    now.DayOfWeek == DayOfWeek.Saturday &&
                    now.Hour >= 9
                )
                {
                    await KiemTraAsync(
                        now.Date.AddDays(2),
                        stoppingToken
                    );
                }
            }
            catch (OperationCanceledException)
                when (stoppingToken.IsCancellationRequested)
            {
                return;
            }
            catch (Exception ex)
            {
                logger.LogError(
                    ex,
                    "Lỗi kiểm tra đăng ký ca làm."
                );
            }

            await Task.Delay(
                TimeSpan.FromMinutes(5),
                stoppingToken
            );
        }
    }

    private async Task KiemTraAsync(
        DateTime tuan,
        CancellationToken ct
    )
    {
        List<NhanVienCanNhac> danhSach;

        await using (
            var scope = scopeFactory.CreateAsyncScope()
        )
        {
            var db = scope.ServiceProvider
                .GetRequiredService<ApplicationDbContext>();

            danhSach = await db.Database
                .SqlQuery<NhanVienCanNhac>($"""
                    SELECT
                        n.MaNhanVien,
                        n.MaChiNhanh,
                        n.MaTaiKhoan

                    FROM dbo.NhanViens n

                    INNER JOIN dbo.TaiKhoans t
                        ON t.MaTaiKhoan = n.MaTaiKhoan

                    INNER JOIN dbo.ChiNhanhs cn
                        ON cn.MaChiNhanh = n.MaChiNhanh

                    WHERE n.TrangThai = 1
                      AND t.TrangThai = 1
                      AND cn.TrangThai = 1
                      AND t.VaiTro = N'NhanVien'

                      AND NOT EXISTS
                      (
                          SELECT 1

                          FROM dbo.DangKyLichTuans d

                          WHERE d.MaNhanVien = n.MaNhanVien
                            AND d.MaChiNhanh = n.MaChiNhanh
                            AND d.TuanBatDau = {tuan}
                      )
                    """)
                .ToListAsync(ct);
        }

        foreach (var nv in danhSach)
        {
            if (
                ct.IsCancellationRequested ||
                NowVN.DayOfWeek != DayOfWeek.Saturday
            )
            {
                return;
            }

            try
            {
                await NhacNhanVienAsync(nv, tuan, ct);
            }
            catch (OperationCanceledException)
                when (ct.IsCancellationRequested)
            {
                return;
            }
            catch (Exception ex)
            {
                logger.LogWarning(
                    ex,
                    "Không gửi được nhắc đăng ký cho NV {MaNhanVien}",
                    nv.MaNhanVien
                );
            }
        }
    }

    private async Task NhacNhanVienAsync(
        NhanVienCanNhac nv,
        DateTime tuan,
        CancellationToken ct
    )
    {
        await using var scope =
            scopeFactory.CreateAsyncScope();

        var db = scope.ServiceProvider
            .GetRequiredService<ApplicationDbContext>();

        var thongBao = scope.ServiceProvider
            .GetRequiredService<ThongBaoCaNhanService>();

        await using var tx = await db.Database
            .BeginTransactionAsync(
                IsolationLevel.Serializable,
                ct
            );

        // Kiểm tra lại để tránh nhắc người vừa đăng ký.

        var canNhac = await db.Database
            .SqlQuery<int>($"""
                SELECT COUNT(*) AS [Value]

                FROM dbo.NhanViens n

                INNER JOIN dbo.TaiKhoans t
                    ON t.MaTaiKhoan = n.MaTaiKhoan

                INNER JOIN dbo.ChiNhanhs cn
                    ON cn.MaChiNhanh = n.MaChiNhanh

                WHERE n.MaNhanVien = {nv.MaNhanVien}
                  AND n.MaChiNhanh = {nv.MaChiNhanh}
                  AND n.MaTaiKhoan = {nv.MaTaiKhoan}
                  AND n.TrangThai = 1
                  AND t.TrangThai = 1
                  AND cn.TrangThai = 1
                  AND t.VaiTro = N'NhanVien'

                  AND NOT EXISTS
                  (
                      SELECT 1

                      FROM dbo.DangKyLichTuans
                           WITH (UPDLOCK, HOLDLOCK)

                      WHERE MaNhanVien = n.MaNhanVien
                        AND MaChiNhanh = n.MaChiNhanh
                        AND TuanBatDau = {tuan}
                  )

                  AND NOT EXISTS
                  (
                      SELECT 1

                      FROM dbo.LichTuanChiNhanhs

                      WHERE MaChiNhanh = n.MaChiNhanh
                        AND TuanBatDau = {tuan}
                        AND NgayCongBo IS NOT NULL
                  )
                """)
            .SingleAsync(ct) > 0;

        if (
            !canNhac ||
            NowVN.DayOfWeek != DayOfWeek.Saturday
        )
        {
            return;
        }

        var targets = await thongBao.LuuAsync(
            nv.MaChiNhanh,

            new[] { nv.MaTaiKhoan },

            "LichLamViec",

            "Nhắc đăng ký ca làm việc",

            $"Bạn chưa đăng ký lịch làm việc tuần " +
            $"{tuan:dd/MM} – {tuan.AddDays(6):dd/MM/yyyy}. " +
            "Vui lòng mở Không gian của tôi → Lịch làm việc " +
            "→ Đăng ký ca làm trước 23:59 hôm nay.",

            $"NhacCa:{nv.MaChiNhanh}:{nv.MaNhanVien}:{tuan:yyyyMMdd}"
        );

        await tx.CommitAsync(ct);

        await thongBao.PhatAsync(targets);
    }
}