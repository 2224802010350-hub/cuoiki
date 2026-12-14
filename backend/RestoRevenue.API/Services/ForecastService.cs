
namespace RestoRevenue.API.Services
{
    // =====================================================
    // MODEL DỮ LIỆU DỰ BÁO
    // =====================================================

    public class ForecastPoint
    {
        public DateTime Ngay { get; set; }

        public double GiaTri { get; set; }
    }

    // =====================================================
    // MODEL ĐÁNH GIÁ SAI SỐ
    // =====================================================

    public class ForecastMetrics
    {
        public double MAE { get; set; }

        public double RMSE { get; set; }

        public double? WAPE { get; set; }

        public int SoNgayKiemThu { get; set; }
    }

    // =====================================================
    // MODEL SO SÁNH THUẬT TOÁN
    // =====================================================

    public class ForecastComparison
    {
        public string MaMoHinh { get; set; } = string.Empty;

        public string TenMoHinh { get; set; } = string.Empty;

        public double MAE { get; set; }

        public double RMSE { get; set; }

        public double? WAPE { get; set; }

        public int SoNgayKiemThu { get; set; }

        public bool TotNhat { get; set; }
    }

    // =====================================================
    // FORECAST SERVICE
    // =====================================================

    public class ForecastService
    {
        private readonly Dictionary<string, string> _moHinh =
            new()
            {
                ["Naive"] = "Naive Forecast",

                ["MovingAverage"] =
                    "Moving Average (7 ngày)",

                ["SeasonalNaive"] =
                    "Seasonal Naive (7 ngày)",

                ["Hybrid"] = "Hybrid Forecast"
            };

        // =================================================
        // TÍNH TRUNG BÌNH
        // =================================================

        private double TrungBinh(
            IEnumerable<double> values)
        {
            return values
                .DefaultIfEmpty(0)
                .Average();
        }

        // =================================================
        // TÍNH HỆ SỐ MÙA VỤ THEO THỨ
        // =================================================

        private Dictionary<DayOfWeek, double>
            TinhMuaVu(List<ForecastPoint> data)
        {
            var trungBinhChung =
                TrungBinh(data.Select(d => d.GiaTri));

            var result =
                new Dictionary<DayOfWeek, double>();

            foreach (DayOfWeek day in
                Enum.GetValues(typeof(DayOfWeek)))
            {
                var values = data
                    .Where(d => d.Ngay.DayOfWeek == day)
                    .Select(d => d.GiaTri)
                    .ToList();

                if (values.Count < 2 ||
                    trungBinhChung <= 0)
                {
                    result[day] = 1;
                    continue;
                }

                var ratio =
                    values.Average() / trungBinhChung;

                result[day] =
                    Math.Clamp(ratio, 0.2, 3.0);
            }

            var mean = result.Values.Average();

            foreach (var day in result.Keys.ToList())
            {
                result[day] /= mean;
            }

            return result;
        }

        // =================================================
        // MÔ HÌNH HYBRID FORECAST
        // =================================================

        public List<ForecastPoint> DuBao(
            List<ForecastPoint> history,
            int soNgay)
        {
            var data = history
                .OrderBy(d => d.Ngay)
                .ToList();

            var result =
                new List<ForecastPoint>();

            if (data.Count == 0 || soNgay <= 0)
                return result;

            var muaVu = TinhMuaVu(data);

            // Loại bỏ thành phần mùa vụ.

            var adjusted = data
                .Select(d =>
                    d.GiaTri /
                    muaVu[d.Ngay.DayOfWeek])
                .ToList();

            var recent = TrungBinh(
                adjusted.TakeLast(7));

            var monthly = TrungBinh(
                adjusted.TakeLast(28));

            // Trung bình có trọng số.

            var baseline =
                recent * 0.6 + monthly * 0.4;

            double trend = 0;

            // Tính xu hướng từ hai tuần liên tiếp.

            if (adjusted.Count >= 14)
            {
                var last7 = TrungBinh(
                    adjusted.TakeLast(7));

                var previous7 = TrungBinh(
                    adjusted
                        .Take(adjusted.Count - 7)
                        .TakeLast(7));

                trend =
                    (last7 - previous7) / 7;

                var limit =
                    Math.Max(0, baseline * 0.03);

                trend = Math.Clamp(
                    trend,
                    -limit,
                    limit);
            }

            var lastDate =
                data.Last().Ngay.Date;

            for (int i = 1; i <= soNgay; i++)
            {
                var ngay =
                    lastDate.AddDays(i);

                // Xu hướng giảm dần theo thời gian.

                var trendEffect =
                    trend *
                    (1 - Math.Pow(0.85, i)) /
                    (1 - 0.85);

                var estimate =
                    (baseline + trendEffect) *
                    muaVu[ngay.DayOfWeek];

                result.Add(new ForecastPoint
                {
                    Ngay = ngay,

                    GiaTri = Math.Round(
                        Math.Max(0, estimate), 2)
                });
            }

            return result;
        }

        // =================================================
        // DỰ BÁO THEO TỪNG MÔ HÌNH
        // =================================================

        public List<ForecastPoint> DuBaoTheoMoHinh(
            List<ForecastPoint> history,
            int soNgay,
            string maMoHinh)
        {
            var data = history
                .OrderBy(d => d.Ngay)
                .ToList();

            var result =
                new List<ForecastPoint>();

            if (data.Count == 0 || soNgay <= 0)
                return result;

            // Mô hình kết hợp.

            if (maMoHinh == "Hybrid")
            {
                return DuBao(data, soNgay);
            }

            var ngayCuoi =
                data.Last().Ngay.Date;

            var giaTriCuoi =
                data.Last().GiaTri;

            var trungBinh7Ngay = data
                .TakeLast(7)
                .Average(d => d.GiaTri);

            var tuanCuoi = data
                .TakeLast(7)
                .ToList();

            for (int i = 1; i <= soNgay; i++)
            {
                var ngayDuBao =
                    ngayCuoi.AddDays(i);

                double giaTri = maMoHinh switch
                {
                    // Dùng giá trị gần nhất.

                    "Naive" =>
                        giaTriCuoi,

                    // Trung bình 7 ngày gần nhất.

                    "MovingAverage" =>
                        trungBinh7Ngay,

                    // Lặp lại chu kỳ tuần gần nhất.

                    "SeasonalNaive" =>
                        tuanCuoi[
                            (i - 1) % tuanCuoi.Count
                        ].GiaTri,

                    _ => throw new ArgumentException(
                        "Mô hình dự báo không hợp lệ.")
                };

                result.Add(new ForecastPoint
                {
                    Ngay = ngayDuBao,

                    GiaTri = Math.Round(
                        Math.Max(0, giaTri), 2)
                });
            }

            return result;
        }

        // =================================================
        // TÍNH SAI SỐ CỦA MỘT MÔ HÌNH
        // =================================================

        private ForecastComparison TinhSaiSoMoHinh(
            List<ForecastPoint> train,
            List<ForecastPoint> test,
            string maMoHinh)
        {
            var predicted = DuBaoTheoMoHinh(
                train,
                test.Count,
                maMoHinh);

            double tongSaiSoTuyetDoi = 0;

            double tongBinhPhuongSaiSo = 0;

            double tongThucTe = 0;

            for (int i = 0; i < test.Count; i++)
            {
                var actual =
                    test[i].GiaTri;

                var estimate =
                    predicted[i].GiaTri;

                var error =
                    actual - estimate;

                tongSaiSoTuyetDoi +=
                    Math.Abs(error);

                tongBinhPhuongSaiSo +=
                    error * error;

                tongThucTe +=
                    Math.Abs(actual);
            }

            var mae =
                tongSaiSoTuyetDoi / test.Count;

            var rmse =
                Math.Sqrt(
                    tongBinhPhuongSaiSo / test.Count);

            double? wape =
                tongThucTe > 0
                    ? tongSaiSoTuyetDoi /
                        tongThucTe * 100
                    : null;

            return new ForecastComparison
            {
                MaMoHinh = maMoHinh,

                TenMoHinh =
                    _moHinh[maMoHinh],

                MAE = mae,

                RMSE = rmse,

                WAPE = wape,

                SoNgayKiemThu = test.Count,

                TotNhat = false
            };
        }

        // =================================================
        // SO SÁNH BỐN MÔ HÌNH DỰ BÁO
        // =================================================

        public List<ForecastComparison> SoSanhMoHinh(
            List<ForecastPoint> history,
            int soNgayDuBao)
        {
            var data = history
                .OrderBy(d => d.Ngay)
                .ToList();

            var result =
                new List<ForecastComparison>();

            int testSize = soNgayDuBao;

            // Ít nhất 28 ngày huấn luyện.

            if (testSize <= 0 ||
                data.Count < 28 + testSize)
            {
                return result;
            }

            var train = data
                .Take(data.Count - testSize)
                .ToList();

            var test = data
                .TakeLast(testSize)
                .ToList();

            // Đánh giá tất cả mô hình.

            foreach (var ma in _moHinh.Keys)
            {
                result.Add(
                    TinhSaiSoMoHinh(
                        train,
                        test,
                        ma)
                );
            }

            // Ưu tiên WAPE, sau đó MAE và RMSE.

            result = result
                .OrderBy(x =>
                    x.WAPE ?? double.MaxValue)
                .ThenBy(x => x.MAE)
                .ThenBy(x => x.RMSE)
                .ToList();

            // Đánh dấu mô hình được lựa chọn.

            if (result.Count > 0)
            {
                result[0].TotNhat = true;
            }

            // Làm tròn sau khi xếp hạng.

            foreach (var item in result)
            {
                item.MAE =
                    Math.Round(item.MAE, 2);

                item.RMSE =
                    Math.Round(item.RMSE, 2);

                if (item.WAPE.HasValue)
                {
                    item.WAPE =
                        Math.Round(
                            item.WAPE.Value, 2);
                }
            }

            return result;
        }

        // =================================================
        // ĐÁNH GIÁ MÔ HÌNH HYBRID
        // GIỮ TƯƠNG THÍCH VỚI CODE CŨ
        // =================================================

        public ForecastMetrics? DanhGia(
            List<ForecastPoint> history)
        {
            var data = history
                .OrderBy(d => d.Ngay)
                .ToList();

            if (data.Count < 35)
                return null;

            var testSize = Math.Clamp(
                data.Count / 5,
                7,
                14);

            var train = data
                .Take(data.Count - testSize)
                .ToList();

            var test = data
                .TakeLast(testSize)
                .ToList();

            var metrics = TinhSaiSoMoHinh(
                train,
                test,
                "Hybrid");

            return new ForecastMetrics
            {
                MAE =
                    Math.Round(metrics.MAE, 2),

                RMSE =
                    Math.Round(metrics.RMSE, 2),

                WAPE =
                    metrics.WAPE.HasValue
                        ? Math.Round(
                            metrics.WAPE.Value, 2)
                        : null,

                SoNgayKiemThu =
                    metrics.SoNgayKiemThu
            };
        }
    }
}
