
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using RestoRevenue.API.Data;
using RestoRevenue.API.Services;

namespace RestoRevenue.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize(Roles = "ChuQuan")]
    public class AIController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        private readonly ForecastService _forecast;

        public AIController(
            ApplicationDbContext context,
            ForecastService forecast)
        {
            _context = context;
            _forecast = forecast;
        }

        [HttpGet("du-bao-doanh-thu")]
        public async Task<IActionResult> DuBaoDoanhThu(
            [FromQuery] int soNgay = 7,
            [FromQuery] int lichSu = 90,
            [FromQuery] int? maChiNhanh = null)
        {
            if (soNgay != 7 &&
                soNgay != 14 &&
                soNgay != 30)
            {
                return BadRequest(new
                {
                    message =
                        "Chỉ hỗ trợ dự báo 7, 14 hoặc 30 ngày."
                });
            }

            if (lichSu != 90 &&
                lichSu != 180 &&
                lichSu != 365)
            {
                return BadRequest(new
                {
                    message =
                        "Lịch sử phải là 90, 180 hoặc 365 ngày."
                });
            }

            if (maChiNhanh.HasValue &&
                !await _context.ChiNhanhs.AnyAsync(c =>
                    c.MaChiNhanh == maChiNhanh.Value))
            {
                return NotFound(new
                {
                    message = "Không tìm thấy chi nhánh."
                });
            }

            // Không sử dụng ngày hôm nay vì doanh thu
            // trong ngày có thể chưa được ghi nhận đủ.

            var ketThuc = DateTime.Today;

            var batDau =
                ketThuc.AddDays(-lichSu);

            // =====================================
            // LẤY HÓA ĐƠN ĐÃ THANH TOÁN
            // =====================================

            var query =
                from h in _context.HoaDons.AsNoTracking()
                join d in _context.DonHangs.AsNoTracking()
                    on h.MaDonHang equals d.MaDonHang
                where
                    h.TrangThai == "DaThanhToan" &&
                    h.ThoiGianThanhToan.HasValue &&
                    h.ThoiGianThanhToan >= batDau &&
                    h.ThoiGianThanhToan < ketThuc &&
                    (!maChiNhanh.HasValue ||
                     d.MaChiNhanh == maChiNhanh.Value)
                select new
                {
                    Ngay =
                        h.ThoiGianThanhToan!.Value.Date,

                    h.TongTien
                };

            var raw = await query
                .GroupBy(h => h.Ngay)
                .Select(g => new
                {
                    Ngay = g.Key,

                    DoanhThu =
                        g.Sum(h => h.TongTien),

                    SoHoaDon = g.Count()
                })
                .OrderBy(g => g.Ngay)
                .ToListAsync();

            if (raw.Count == 0)
            {
                return Ok(new
                {
                    DuDuLieu = false,

                    SoNgayLichSu = 0,

                    SoNgayCoDoanhThu = 0,

                    Message =
                        "Chưa có lịch sử doanh thu phù hợp để dự báo."
                });
            }

            // =====================================
            // CHUẨN HÓA CHUỖI THỜI GIAN
            // =====================================

            var ngayDau = raw.First().Ngay;

            var map = raw.ToDictionary(
                r => r.Ngay,
                r => (double)r.DoanhThu);

            var history = new List<ForecastPoint>();

            for (var date = ngayDau;
                date < ketThuc;
                date = date.AddDays(1))
            {
                history.Add(new ForecastPoint
                {
                    Ngay = date,

                    GiaTri = map.TryGetValue(
                        date, out var value)
                            ? value
                            : 0
                });
            }

            var soNgayCoDoanhThu =
                history.Count(d => d.GiaTri > 0);

            if (history.Count < 28 ||
                soNgayCoDoanhThu < 14)
            {
                return Ok(new
                {
                    DuDuLieu = false,

                    SoNgayLichSu = history.Count,

                    SoNgayCoDoanhThu =
                        soNgayCoDoanhThu,

                    Message =
                        "Cần ít nhất 28 ngày lịch sử và 14 ngày có doanh thu để dự báo."
                });
            }

            // =====================================
            // DỰ BÁO VÀ ĐÁNH GIÁ
            // =====================================

           var soSanhMoHinh =
    _forecast.SoSanhMoHinh(
        history,
        soNgay);

var moHinhTotNhat = soSanhMoHinh
    .FirstOrDefault(m => m.TotNhat);

var maMoHinhDuocChon =
    moHinhTotNhat?.MaMoHinh
    ?? "Hybrid";

var tenMoHinhDuocChon =
    moHinhTotNhat?.TenMoHinh
    ?? "Hybrid Forecast";

var duBao = _forecast.DuBaoTheoMoHinh(
    history,
    soNgay,
    maMoHinhDuocChon);

ForecastMetrics? metrics =
    moHinhTotNhat == null
        ? null
        : new ForecastMetrics
        {
            MAE = moHinhTotNhat.MAE,

            RMSE = moHinhTotNhat.RMSE,

            WAPE = moHinhTotNhat.WAPE,

            SoNgayKiemThu =
                moHinhTotNhat.SoNgayKiemThu
        };

            var tongDuBao =
                duBao.Sum(d => d.GiaTri);

            var trungBinhDuBao =
                tongDuBao / soNgay;

            // =====================================
            // PHÂN TÍCH XU HƯỚNG
            // =====================================

            var doanhThu7Ngay =
                history
                    .TakeLast(7)
                    .Sum(d => d.GiaTri);

            var doanhThu7NgayTruoc =
                history
                    .Take(history.Count - 7)
                    .TakeLast(7)
                    .Sum(d => d.GiaTri);

            double? tangTruong =
                doanhThu7NgayTruoc > 0
                    ? Math.Round(
                        (doanhThu7Ngay -
                         doanhThu7NgayTruoc) /
                         doanhThu7NgayTruoc *
                         100, 2)
                    : null;

            var theoThu = history
                .GroupBy(d => d.Ngay.DayOfWeek)
                .Select(g => new
                {
                    Thu = (int)g.Key,

                    DoanhThuTrungBinh =
                        Math.Round(
                            g.Average(d => d.GiaTri), 2),

                    SoNgay = g.Count()
                })
                .OrderByDescending(
                    g => g.DoanhThuTrungBinh)
                .ToList();

            var ngayCaoNhat = duBao
                .OrderByDescending(d => d.GiaTri)
                .First();

            // =====================================
            // KHUYẾN NGHỊ THEO QUY TẮC
            // =====================================

            var khuyenNghi = new List<string>();
            if (moHinhTotNhat != null)
{
    khuyenNghi.Add(
        $"Hệ thống đã so sánh " +
        $"{soSanhMoHinh.Count} mô hình " +
        $"và lựa chọn {tenMoHinhDuocChon} " +
        "dựa trên sai số của tập đánh giá.");
}
else
{
    khuyenNghi.Add(
        "Chưa đủ dữ liệu để so sánh mô hình. " +
        "Hệ thống sử dụng Hybrid Forecast mặc định.");
}
            if (tangTruong.HasValue)
            {
                if (tangTruong.Value > 10)
                {
                    khuyenNghi.Add(
                        "Doanh thu tuần gần nhất tăng. " +
                        "Nên xem xét tăng dự trữ và bố trí nhân sự phù hợp.");
                }
                else if (tangTruong.Value < -10)
                {
                    khuyenNghi.Add(
                        "Doanh thu tuần gần nhất giảm. " +
                        "Nên kiểm tra lượng khách, chất lượng phục vụ và chương trình bán hàng.");
                }
                else
                {
                    khuyenNghi.Add(
                        "Doanh thu tuần gần nhất biến động trong khoảng 10%.");
                }
            }
            else
            {
                khuyenNghi.Add(
                    "Chưa đủ cơ sở tính tỷ lệ tăng trưởng tuần.");
            }

            khuyenNghi.Add(
                $"Ngày {ngayCaoNhat.Ngay:dd/MM/yyyy} " +
                "có doanh thu dự báo cao nhất. " +
                "Nên cân nhắc chuẩn bị nguyên liệu và nhân sự.");

            if (metrics == null)
            {
                khuyenNghi.Add(
                    "Chưa đủ dữ liệu để đánh giá sai số mô hình. " +
                    "Cần tiếp tục thu thập doanh thu.");
            }
            else if (metrics.WAPE == null ||
                     metrics.WAPE.Value > 30)
            {
                khuyenNghi.Add(
                    "Mô hình chưa có độ tin cậy được xác nhận ở mức tốt. " +
                    "Không nên sử dụng dự báo làm căn cứ duy nhất để nhập hàng.");
            }

            khuyenNghi.Add(
                "Kết quả dự báo chưa tính đến ngày lễ, " +
                "khuyến mãi, thời tiết hoặc sự kiện đột xuất.");

            // =====================================
            // TRẢ VỀ KẾT QUẢ
            // =====================================

            return Ok(new
            {
                DuDuLieu = true,

                MoHinh = tenMoHinhDuocChon,

MaMoHinh = maMoHinhDuocChon,

SoSanhMoHinh = soSanhMoHinh,

SoNgayHuanLuyen =
    moHinhTotNhat != null
        ? history.Count -
          moHinhTotNhat.SoNgayKiemThu
        : history.Count,

TuDongChonMoHinh =
    moHinhTotNhat != null,

                MaChiNhanh = maChiNhanh,

                SoNgayLichSu = history.Count,

                SoNgayCoDoanhThu =
                    soNgayCoDoanhThu,

                SoNgayDuBao = soNgay,

                TongDoanhThuDuBao =
                    Math.Round(tongDuBao, 0),

                DoanhThuTrungBinhDuBao =
                    Math.Round(trungBinhDuBao, 0),

                DoanhThu7Ngay =
                    Math.Round(doanhThu7Ngay, 0),

                DoanhThu7NgayTruoc =
                    Math.Round(doanhThu7NgayTruoc, 0),

                TangTruong = tangTruong,

                NgayCaoNhat = new
                {
                    Ngay =
                        ngayCaoNhat.Ngay
                            .ToString("yyyy-MM-dd"),

                    GiaTri = ngayCaoNhat.GiaTri
                },

                DanhGia = metrics,

                TheoThu = theoThu,

                LichSu = history.Select(d => new
                {
                    Ngay =
                        d.Ngay.ToString("yyyy-MM-dd"),

                    d.GiaTri
                }),

                DuBao = duBao.Select(d => new
                {
                    Ngay =
                        d.Ngay.ToString("yyyy-MM-dd"),

                    d.GiaTri
                }),

                KhuyenNghi = khuyenNghi
            });
        }
    }
}
