using System.Globalization;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using RestoRevenue.API.Data;

namespace RestoRevenue.API.Controllers
{
    [ApiController]
    [Route("api/AI")]
    [Authorize(Roles = "ChuQuan")]
    public class AIVanHanhController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public AIVanHanhController(
            ApplicationDbContext context)
        {
            _context = context;
        }

        private sealed class HourRow
        {
            public int? MaChiNhanh { get; set; }

            public DateTime Ngay { get; set; }

            public int Gio { get; set; }

            public decimal DoanhThu { get; set; }

            public int SoHoaDon { get; set; }

            public decimal DoanhThuCungGio { get; set; }

            public int SoHoaDonCungGio { get; set; }
        }

        private sealed record Sample(
            DateTime Ngay,
            decimal DoanhThu,
            int SoHoaDon,
            decimal DoanhThuCungGio,
            int SoHoaDonCungGio
        );

        private sealed record Summary(
            decimal DoanhThuHomNay,
            int SoHoaDonHomNay,
            decimal? HoaDonTrungBinh,
            int SoNgaySoSanh,
            decimal? DoanhThuThamChieu,
            decimal? SoHoaDonThamChieu,
            decimal? HoaDonTrungBinhThamChieu,
            decimal? ChenhLechDoanhThu,
            decimal? ChenhLechHoaDon,
            decimal? ChenhLechGiaTriHoaDon,
            decimal? UocTinhCuoiNgay,
            decimal? UocTinhThap,
            decimal? UocTinhCao,
            decimal? DoanhThu7Ngay,
            decimal? DoanhThu7NgayTruoc,
            decimal? TangTruong7Ngay,
            int? GioCaoDiem,
            DateTime? TuNgayCoDuLieu
        );

        // ==========================================
        // TÍNH CHÊNH LỆCH PHẦN TRĂM
        // ==========================================

        private static decimal? PhanTram(
            decimal now,
            decimal before)
        {
            return before > 0
                ? Math.Round(
                    (now - before) / before * 100m, 1)
                : null;
        }

        // ==========================================
        // TÍNH TRUNG VỊ
        // ==========================================

        private static decimal Median(
            IEnumerable<decimal> values)
        {
            var sorted = values
                .OrderBy(x => x)
                .ToArray();

            var n = sorted.Length;

            if (n == 0)
                return 0;

            return n % 2 == 0
                ? (
                    sorted[n / 2 - 1] +
                    sorted[n / 2]
                  ) / 2m
                : sorted[n / 2];
        }

        // ==========================================
        // LẤY DỮ LIỆU CÙNG THỨ TRONG TUẦN
        // ==========================================

        private static List<Sample> LayMau(
            IReadOnlyList<HourRow> rows,
            DateTime today)
        {
            if (rows.Count == 0)
                return new List<Sample>();

            var first = rows.Min(x => x.Ngay);

            var past = rows
                .Where(x => x.Ngay < today)
                .ToLookup(x => x.Ngay);

            // Tối đa 8 ngày cùng thứ đã kết thúc.
            // Không sử dụng ngày trước hóa đơn đầu tiên.
            // Ngày không ghi nhận hóa đơn sau mốc
            // này được tính bằng 0.

            return Enumerable.Range(1, 8)

                .Select(i =>
                    today.AddDays(-7 * i))

                .Where(date =>
                    date >= first)

                .Select(date => new Sample(
                    date,

                    past[date].Sum(
                        x => x.DoanhThu),

                    past[date].Sum(
                        x => x.SoHoaDon),

                    past[date].Sum(
                        x => x.DoanhThuCungGio),

                    past[date].Sum(
                        x => x.SoHoaDonCungGio)
                ))

                .ToList();
        }

        // ==========================================
        // PHÂN TÍCH HOẠT ĐỘNG KINH DOANH
        // ==========================================

        private static Summary PhanTich(
            IReadOnlyList<HourRow> rows,
            DateTime today)
        {
            var actual = rows
                .Where(x => x.Ngay == today)
                .ToList();

            var revenue = actual.Sum(
                x => x.DoanhThu);

            var invoices = actual.Sum(
                x => x.SoHoaDon);

            decimal? average = invoices > 0
                ? revenue / invoices
                : null;

            DateTime? first = rows.Count > 0
                ? rows.Min(x => x.Ngay)
                : null;

            var sample = LayMau(rows, today);

            // Yêu cầu ít nhất 4 ngày cùng thứ,
            // trong đó có ít nhất 3 ngày có hóa đơn.

            bool enough =
                sample.Count >= 4 &&
                sample.Count(
                    x => x.SoHoaDon > 0
                ) >= 3;

            decimal? refRevenue = enough
                ? sample.Average(
                    x => x.DoanhThuCungGio)
                : null;

            decimal? refCount = enough
                ? sample.Average(
                    x => (decimal)x.SoHoaDonCungGio)
                : null;

            decimal? refAverage =
                refCount.HasValue &&
                refCount.Value > 0 &&
                refRevenue.HasValue
                    ? refRevenue.Value /
                      refCount.Value
                    : null;

            // ======================================
            // ƯỚC TÍNH DOANH THU CUỐI NGÀY
            // ======================================

            decimal? estimate = null;
            decimal? low = null;
            decimal? high = null;
            int? peak = null;

            if (enough)
            {
                // Doanh thu thực tế cộng với
                // doanh thu còn lại của những
                // ngày cùng thứ trước đây.

                var remaining = sample

                    .Select(x =>
                        Math.Max(
                            0m,
                            x.DoanhThu -
                            x.DoanhThuCungGio
                        ))

                    .ToArray();

                estimate =
                    revenue + Median(remaining);

                low =
                    revenue + remaining.Min();

                high =
                    revenue + remaining.Max();

                // Tìm khung giờ có doanh thu
                // lịch sử cao nhất.

                var peaks = rows

                    .Where(x =>
                        sample.Any(
                            s => s.Ngay == x.Ngay))

                    .GroupBy(x => x.Gio)

                    .Select(g => new
                    {
                        Gio = g.Key,

                        Total = g.Sum(
                            x => x.DoanhThu)
                    })

                    .Where(x => x.Total > 0)

                    .OrderByDescending(
                        x => x.Total)

                    .ThenBy(x => x.Gio)

                    .FirstOrDefault();

                peak = peaks?.Gio;
            }

            // ======================================
            // SO SÁNH 2 TUẦN ĐÃ KẾT THÚC
            // ======================================

            decimal? week = null;
            decimal? previous = null;

            if (first.HasValue &&
                first.Value <= today.AddDays(-14))
            {
                week = rows

                    .Where(x =>
                        x.Ngay >= today.AddDays(-7) &&
                        x.Ngay < today)

                    .Sum(x => x.DoanhThu);

                previous = rows

                    .Where(x =>
                        x.Ngay >= today.AddDays(-14) &&
                        x.Ngay < today.AddDays(-7))

                    .Sum(x => x.DoanhThu);
            }

            return new Summary(
                revenue,

                invoices,

                average,

                sample.Count,

                refRevenue,

                refCount,

                refAverage,

                refRevenue.HasValue
                    ? PhanTram(
                        revenue,
                        refRevenue.Value)
                    : null,

                refCount.HasValue
                    ? PhanTram(
                        invoices,
                        refCount.Value)
                    : null,

                average.HasValue &&
                refAverage.HasValue
                    ? PhanTram(
                        average.Value,
                        refAverage.Value)
                    : null,

                estimate,

                low,

                high,

                week,

                previous,

                week.HasValue &&
                previous.HasValue
                    ? PhanTram(
                        week.Value,
                        previous.Value)
                    : null,

                peak,

                first
            );
        }

        // ==========================================
        // API TRỢ LÝ VẬN HÀNH
        // ==========================================

        [HttpGet("van-hanh")]
        public async Task<IActionResult> VanHanh(
            [FromQuery] int? maChiNhanh = null,
            CancellationToken cancellationToken = default)
        {
            // Sử dụng giờ Việt Nam.
            // Giả định dữ liệu thời gian thanh toán
            // trong database đang lưu giờ địa phương.

            var now = DateTime.SpecifyKind(
                DateTime.UtcNow.AddHours(7),
                DateTimeKind.Unspecified
            );

            var today = now.Date;

            var start = today.AddDays(-56);

            var cutoff =
                now.Hour * 3600 +
                now.Minute * 60 +
                now.Second;

            // ======================================
            // DANH SÁCH CHI NHÁNH
            // ======================================

            var branches = await _context.ChiNhanhs

                .AsNoTracking()

                .Where(c =>
                    !maChiNhanh.HasValue ||
                    c.MaChiNhanh == maChiNhanh.Value)

                .Select(c => new
                {
                    c.MaChiNhanh,
                    c.TenChiNhanh,
                    c.TrangThai
                })

                .OrderBy(c => c.TenChiNhanh)

                .ToListAsync(cancellationToken);

            if (maChiNhanh.HasValue &&
                branches.Count == 0)
            {
                return NotFound(new
                {
                    message =
                        "Không tìm thấy chi nhánh."
                });
            }

            // ======================================
            // LẤY HÓA ĐƠN ĐÃ THANH TOÁN
            // ======================================

            var query =

                from h in _context.HoaDons
                    .AsNoTracking()

                join d in _context.DonHangs
                    .AsNoTracking()

                    on h.MaDonHang equals d.MaDonHang

                where

                    h.TrangThai == "DaThanhToan" &&

                    h.ThoiGianThanhToan.HasValue &&

                    h.ThoiGianThanhToan.Value >= start &&

                    h.ThoiGianThanhToan.Value < now &&

                    (
                        !maChiNhanh.HasValue ||

                        d.MaChiNhanh ==
                            maChiNhanh.Value
                    )

                select new
                {
                    d.MaChiNhanh,

                    Time =
                        h.ThoiGianThanhToan!.Value,

                    Tien =
                        (decimal?)h.TongTien ?? 0m
                };

            // Tổng hợp tại database,
            // không tải toàn bộ hóa đơn.

            var rows = await query

                .GroupBy(x => new
                {
                    x.MaChiNhanh,

                    Ngay = x.Time.Date,

                    Gio = x.Time.Hour
                })

                .Select(g => new HourRow
                {
                    MaChiNhanh =
                        g.Key.MaChiNhanh,

                    Ngay =
                        g.Key.Ngay,

                    Gio =
                        g.Key.Gio,

                    DoanhThu =
                        g.Sum(x => x.Tien),

                    SoHoaDon =
                        g.Count(),

                    DoanhThuCungGio =
                        g.Sum(x =>

                            x.Time.Hour * 3600 +
                            x.Time.Minute * 60 +
                            x.Time.Second <= cutoff

                                ? x.Tien
                                : 0m
                        ),

                    SoHoaDonCungGio =
                        g.Sum(x =>

                            x.Time.Hour * 3600 +
                            x.Time.Minute * 60 +
                            x.Time.Second <= cutoff

                                ? 1
                                : 0
                        )
                })

                .ToListAsync(cancellationToken);

            // ======================================
            // PHÂN TÍCH TỔNG QUAN
            // ======================================

            var summary = PhanTich(
                rows,
                today);

            var sample = LayMau(
                rows,
                today);

            var sampleDates = sample

                .Select(x => x.Ngay)

                .ToHashSet();

            var historical = rows

                .Where(x =>
                    sampleDates.Contains(x.Ngay))

                .ToLookup(x => x.Gio);

            var current = rows

                .Where(x => x.Ngay == today)

                .ToLookup(x => x.Gio);

            bool enough =
                summary.DoanhThuThamChieu.HasValue;

            // ======================================
            // DOANH THU THEO 24 KHUNG GIỜ
            // ======================================

            var hourly = Enumerable.Range(0, 24)

                .Select(hour => new
                {
                    Gio = hour,

                    DoanhThu =
                        hour <= now.Hour

                            ? (decimal?)current[hour]
                                .Sum(x => x.DoanhThu)

                            : null,

                    SoHoaDon =
                        hour <= now.Hour

                            ? (int?)current[hour]
                                .Sum(x => x.SoHoaDon)

                            : null,

                    TrungBinh =
                        enough

                            ? (decimal?)(
                                historical[hour]
                                    .Sum(x => x.DoanhThu)
                                / sample.Count
                            )

                            : null
                })

                .ToList();

            // ======================================
            // LỊCH SỬ 14 NGÀY
            // ======================================

            var daily = rows.ToLookup(
                x => x.Ngay);

            var recent = Enumerable.Range(1, 14)

                .Select(i =>
                    today.AddDays(-i))

                .OrderBy(date => date)

                .Select(date => new
                {
                    Ngay = date.ToString(
                        "yyyy-MM-dd",
                        CultureInfo.InvariantCulture),

                    DoanhThu =

                        summary.TuNgayCoDuLieu.HasValue &&

                        date >=
                            summary.TuNgayCoDuLieu.Value

                            ? (decimal?)daily[date]
                                .Sum(x => x.DoanhThu)

                            : null,

                    SoHoaDon =

                        summary.TuNgayCoDuLieu.HasValue &&

                        date >=
                            summary.TuNgayCoDuLieu.Value

                            ? (int?)daily[date]
                                .Sum(x => x.SoHoaDon)

                            : null
                })

                .ToList();

            // ======================================
            // PHÂN TÍCH TỪNG CHI NHÁNH
            // ======================================

            var byBranch = rows.ToLookup(
                x => x.MaChiNhanh);

            var branchStats = branches

                .Select(b => new
                {
                    b.MaChiNhanh,

                    b.TenChiNhanh,

                    b.TrangThai,

                    TongQuan = PhanTich(
                        byBranch[b.MaChiNhanh]
                            .ToList(),

                        today
                    )
                })

                .ToList();

            // ======================================
            // KẾT QUẢ
            // ======================================

            return Ok(new
            {
                Ngay = today.ToString(
                    "yyyy-MM-dd",
                    CultureInfo.InvariantCulture),

                CapNhatLuc = now.ToString(
                    "yyyy-MM-dd'T'HH:mm:ss",
                    CultureInfo.InvariantCulture),

                MaChiNhanh = maChiNhanh,

                TongQuan = summary,

                TheoGio = hourly,

                LichSu14Ngay = recent,

                ChiNhanhs = branchStats
            });
        }
    }
}