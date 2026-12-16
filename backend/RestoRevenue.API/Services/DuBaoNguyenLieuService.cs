using System.Globalization;
using Microsoft.EntityFrameworkCore;
using RestoRevenue.API.Data;

namespace RestoRevenue.API.Services
{
    public sealed class DiemDuBaoNguyenLieu
    {
        public string Ngay { get; set; } = string.Empty;

        public double GiaTri { get; set; }
    }

    public sealed class NguyenLieuDuBaoItem
    {
        public int MaNguyenLieu { get; set; }

        public string TenNguyenLieu { get; set; }
            = string.Empty;

        public string DonViTinh { get; set; }
            = string.Empty;

        public int? MaDanhMucNguyenLieu { get; set; }

        public string TenDanhMucNguyenLieu { get; set; }
            = string.Empty;

        public bool DuDuLieu { get; set; }

        public int SoNgayLichSu { get; set; }

        public int SoNgayCoTieuDung { get; set; }

        public string? MoHinh { get; set; }

        public double? Wape { get; set; }

        public double? TonHienTai { get; set; }

        public double? MucTonToiThieu { get; set; }

        public double? NhuCauDuBao { get; set; }

        public double? TieuDungTrungBinhNgay { get; set; }

        public double? DeXuatNhap { get; set; }

        public double? SoNgayDuTon { get; set; }

        public string? NgayDuKienHetHang { get; set; }

        public decimal? DonGiaNhapGanNhat { get; set; }

        public decimal? ChiPhiNhapDuKien { get; set; }

        public string TrangThai { get; set; }
            = "ChuaDuDuLieu";

        // Các trường cảnh báo mới.

        public string MucCanhBao { get; set; }
            = "ThieuDuLieu";

        public string LyDoCanhBao { get; set; }
            = string.Empty;

        public string? NgayHetHangCanhBao { get; set; }

        public object? SoSanhMoHinh { get; set; }

        public List<DiemDuBaoNguyenLieu> LichSu { get; set; }
            = new();

        public List<DiemDuBaoNguyenLieu> DuBao { get; set; }
            = new();
    }

    public sealed class DuBaoNguyenLieuResult
    {
        public int MaChiNhanh { get; set; }

        public string TenChiNhanh { get; set; }
            = string.Empty;

        public int SoNgayDuBao { get; set; }

        public string TuNgayDuBao { get; set; }
            = string.Empty;

        public string DenNgayDuBao { get; set; }
            = string.Empty;

        public int TongNguyenLieu { get; set; }

        public int SoDuDuLieu { get; set; }

        public int SoChuaDuDuLieu { get; set; }

        public int SoCanNhap { get; set; }

        public int SoChuaCoTonKho { get; set; }

        public int SoChuaCoGiaNhap { get; set; }

        public int SoHetHang { get; set; }

        public int SoNguyCap { get; set; }

        public int SoSapHet { get; set; }

        public decimal TongChiPhiNhapDuKien { get; set; }

        public List<NguyenLieuDuBaoItem> DanhSach { get; set; }
            = new();

        public string GhiChu { get; set; }
            = string.Empty;
    }

    public class DuBaoNguyenLieuService
    {
        private readonly ApplicationDbContext _context;

        private readonly ForecastService _forecast;

        private static readonly CultureInfo ViVN =
            CultureInfo.GetCultureInfo("vi-VN");

        public DuBaoNguyenLieuService(
            ApplicationDbContext context,
            ForecastService forecast)
        {
            _context = context;
            _forecast = forecast;
        }

        private sealed class KetQuaMoHinh
        {
            public bool DuDuLieu { get; set; }

            public string? TenMoHinh { get; set; }

            public double? Wape { get; set; }

            public object? SoSanh { get; set; }

            public List<ForecastPoint> Diem { get; set; }
                = new();
        }

        public static DateTime GioVietNam()
        {
            return DateTime.SpecifyKind(
                DateTime.UtcNow.AddHours(7),
                DateTimeKind.Unspecified);
        }

        private static string HienSo(double value)
        {
            return value.ToString("0.##", ViVN);
        }

        // ==========================================
        // CHUẨN HÓA DỮ LIỆU LỊCH SỬ
        // ==========================================

        private static List<ForecastPoint> TaoLichSu(
            Dictionary<DateTime, double> map,
            DateTime batDau,
            DateTime ketThuc)
        {
            var history = new List<ForecastPoint>();

            var dates = map.Keys
                .Where(x =>
                    x >= batDau &&
                    x < ketThuc)
                .ToList();

            if (dates.Count == 0)
                return history;

            for (
                var date = dates.Min();
                date < ketThuc;
                date = date.AddDays(1))
            {
                history.Add(new ForecastPoint
                {
                    Ngay = date,

                    GiaTri = map.TryGetValue(
                        date,
                        out var value)

                        ? Math.Max(0, value)

                        : 0
                });
            }

            return history;
        }

        // ==========================================
        // CHẠY MÔ HÌNH DỰ BÁO
        // ==========================================

        private KetQuaMoHinh ChayMoHinh(
            List<ForecastPoint> history,
            int soNgay,
            DateTime today,
            double daTieuDungHomNay)
        {
            var result = new KetQuaMoHinh();

            if (
                history.Count < 28 ||

                history.Count(x =>
                    x.GiaTri > 0) < 14
            )
            {
                return result;
            }

            var soSanh = _forecast.SoSanhMoHinh(
                history,
                soNgay);

            var totNhat = soSanh.FirstOrDefault(
                x => x.TotNhat);

            var maMoHinh =
                totNhat?.MaMoHinh ?? "Hybrid";

            var duBao = _forecast.DuBaoTheoMoHinh(
                history,
                soNgay,
                maMoHinh);

            var diem = duBao
                .OrderBy(x => x.Ngay)
                .ToList();

            if (
                diem.Count != soNgay ||

                diem.Any(x =>
                    !double.IsFinite(x.GiaTri))
            )
            {
                return result;
            }

            // Kiểm tra chuỗi ngày dự báo liên tục.

            for (int i = 0; i < diem.Count; i++)
            {
                if (
                    diem[i].Ngay.Date !=
                    today.AddDays(i)
                )
                {
                    return result;
                }
            }

            result.DuDuLieu = true;

            result.TenMoHinh =
                totNhat?.TenMoHinh ??
                "Hybrid Forecast";

            result.Wape =
                (double?)totNhat?.WAPE;

            result.SoSanh = soSanh;

            // Tồn kho hiện tại đã phản ánh lượng xuất
            // hôm nay, tránh tính trùng tiêu dùng cả ngày.

            result.Diem = diem
                .Select(x => new ForecastPoint
                {
                    Ngay = x.Ngay.Date,

                    GiaTri = Math.Max(
                        0,

                        x.GiaTri -

                        (
                            x.Ngay.Date == today

                                ? daTieuDungHomNay

                                : 0
                        )
                    )
                })
                .ToList();

            return result;
        }

        // ==========================================
        // XÁC ĐỊNH NGÀY DỰ KIẾN HẾT HÀNG
        // ==========================================

        private static DateTime? TimNgayHetHang(
            double ton,
            List<ForecastPoint> duBao,
            DateTime today)
        {
            if (ton <= 0)
                return today;

            double conLai = ton;

            foreach (var diem in duBao)
            {
                conLai -= Math.Max(
                    0,
                    diem.GiaTri);

                if (conLai <= 0)
                    return diem.Ngay.Date;
            }

            return null;
        }

        // ==========================================
        // PHÂN LOẠI CẢNH BÁO
        // ==========================================

        private static void XepCanhBao(
            NguyenLieuDuBaoItem item,
            KetQuaMoHinh moHinhCanhBao,
            DateTime today)
        {
            if (!item.TonHienTai.HasValue)
            {
                item.MucCanhBao = "ChuaCoTonKho";

                item.LyDoCanhBao =
                    "Chưa có dữ liệu tồn kho.";

                return;
            }

            var ton = item.TonHienTai.Value;

            var toiThieu =
                item.MucTonToiThieu ?? 0;

            var unit = item.DonViTinh;

            DateTime? ngayHet = TimNgayHetHang(
                ton,
                moHinhCanhBao.Diem,
                today);

            item.NgayHetHangCanhBao =
                ngayHet?.ToString("yyyy-MM-dd");

            // HẾT HÀNG THỰC TẾ

            if (ton <= 0)
            {
                item.MucCanhBao = "HetHang";

                item.LyDoCanhBao =
                    $"Tồn kho hiện tại là {HienSo(ton)} {unit}. " +
                    "Cần kiểm tra và bổ sung nguyên liệu.";

                return;
            }

            // NGUY CẤP

            if (
                moHinhCanhBao.DuDuLieu &&

                ngayHet.HasValue &&

                ngayHet.Value <= today
            )
            {
                item.MucCanhBao = "NguyCap";

                item.LyDoCanhBao =
                    "Dự kiến không đủ nguyên liệu " +
                    "cho nhu cầu còn lại trong hôm nay.";

                return;
            }

            // CẢNH BÁO SỚM

            if (
                moHinhCanhBao.DuDuLieu &&

                ngayHet.HasValue &&

                ngayHet.Value <= today.AddDays(2)
            )
            {
                item.MucCanhBao = "SapHet";

                item.LyDoCanhBao =
                    "Dự kiến hết nguyên liệu vào ngày " +
                    ngayHet.Value.ToString("dd/MM/yyyy") +
                    ".";

                return;
            }

            // TỒN KHO TỐI THIỂU

            if (toiThieu > 0 && ton <= toiThieu)
            {
                item.MucCanhBao = "SapHet";

                item.LyDoCanhBao =
                    $"Tồn kho {HienSo(ton)} {unit} " +
                    $"đã chạm hoặc thấp hơn mức tối thiểu " +
                    $"{HienSo(toiThieu)} {unit}.";

                return;
            }

            if (!moHinhCanhBao.DuDuLieu)
            {
                item.MucCanhBao = "ThieuDuLieu";

                item.LyDoCanhBao =
                    "Chưa đủ lịch sử để xác định ngày hết hàng.";

                return;
            }

            item.MucCanhBao = "AnToan";

            item.LyDoCanhBao =
                "Chưa phát hiện nguy cơ hết hàng " +
                "trong ba ngày dự báo gần nhất.";
        }

        // ==========================================
        // TÍNH TOÀN BỘ DỰ BÁO
        // ==========================================

        public async Task<DuBaoNguyenLieuResult?> TinhAsync(
            int maChiNhanh,
            int soNgay = 7,
            int lichSu = 180,
            bool layChiPhi = true,
            CancellationToken cancellationToken = default)
        {
            var chiNhanh = await _context.ChiNhanhs

                .AsNoTracking()

                .FirstOrDefaultAsync(
                    x =>
                        x.MaChiNhanh == maChiNhanh &&
                        x.TrangThai,

                    cancellationToken);

            if (chiNhanh == null)
                return null;

            var now = GioVietNam();

            var today = now.Date;

            // Luôn sử dụng kỳ chuẩn 180 ngày lịch sử,
            // dự báo 7 ngày cho cảnh báo tự động.

            const int canhBaoLichSu = 180;

            const int canhBaoSoNgay = 7;

            var start = today.AddDays(
                -Math.Max(
                    lichSu,
                    canhBaoLichSu));

            // ======================================
            // NGUYÊN LIỆU
            // ======================================

            var nguyenLieus = await _context.NguyenLieus

                .AsNoTracking()

                .Where(n =>
                    n.TrangThai &&
                    n.DonViTinh != "Chưa xác định")

                .Select(n => new
                {
                    n.MaNguyenLieu,

                    n.TenNguyenLieu,

                    n.DonViTinh,

                    n.MaDanhMucNguyenLieu,

                    TenDanhMucNguyenLieu =
                        n.DanhMucNguyenLieu != null

                            ? n.DanhMucNguyenLieu.TenDanhMuc

                            : "Chưa phân loại"
                })

                .OrderBy(n => n.MaDanhMucNguyenLieu)

                .ThenBy(n => n.TenNguyenLieu)

                .ToListAsync(cancellationToken);

            // ======================================
            // TỒN KHO
            // ======================================

            var tonKhos = await _context.TonKhos

                .AsNoTracking()

                .Where(t =>
                    t.MaChiNhanh == maChiNhanh)

                .Select(t => new
                {
                    t.MaNguyenLieu,

                    t.SoLuongTon,

                    t.MucTonToiThieu
                })

                .ToListAsync(cancellationToken);

            var khoMap = tonKhos.ToLookup(
                t => t.MaNguyenLieu);

            // ======================================
            // LỊCH SỬ TIÊU DÙNG
            // ======================================

            var tieuDungRaw = await
            (
                from p in _context.PhieuXuats
                    .AsNoTracking()

                join ct in _context.ChiTietPhieuXuats
                    .AsNoTracking()

                    on p.MaPhieuXuat
                    equals ct.MaPhieuXuat

                where

                    p.MaChiNhanh == maChiNhanh &&

                    p.TrangThai == "DaXuat" &&

                    p.LyDoXuat == "Tiêu dùng hằng ngày" &&

                    p.NgayXuat >= start &&

                    p.NgayXuat <= now

                select new
                {
                    ct.MaNguyenLieu,

                    Ngay = (DateTime?)p.NgayXuat,

                    ct.SoLuong
                }

            ).ToListAsync(cancellationToken);

            var tieuDungMap = tieuDungRaw

                .Where(x => x.Ngay.HasValue)

                .GroupBy(x => x.MaNguyenLieu)

                .ToDictionary(

                    g => g.Key,

                    g => g.GroupBy(x =>
                            x.Ngay.GetValueOrDefault().Date)

                        .ToDictionary(

                            d => d.Key,

                            d => d.Sum(x =>
                                (double)x.SoLuong)
                        )
                );

            // ======================================
            // GIÁ NHẬP GẦN NHẤT
            // ======================================

            var giaNhapMap =
                new Dictionary<int, decimal>();

            if (layChiPhi)
            {
                var giaNhapRaw = await
                (
                    from p in _context.PhieuNhaps
                        .AsNoTracking()

                    join ct in _context.ChiTietPhieuNhaps
                        .AsNoTracking()

                        on p.MaPhieuNhap
                        equals ct.MaPhieuNhap

                    where

                        p.MaChiNhanh == maChiNhanh &&

                        p.TrangThai == "DaNhap" &&

                        p.NgayNhap <= now &&

                        ct.DonGiaNhap > 0

                    orderby

                        p.NgayNhap descending,

                        p.MaPhieuNhap descending

                    select new
                    {
                        ct.MaNguyenLieu,

                        ct.DonGiaNhap
                    }

                ).ToListAsync(cancellationToken);

                giaNhapMap = giaNhapRaw

                    .GroupBy(g => g.MaNguyenLieu)

                    .ToDictionary(

                        g => g.Key,

                        g => (decimal)g.First().DonGiaNhap
                    );
            }

            var result = new DuBaoNguyenLieuResult
            {
                MaChiNhanh = maChiNhanh,

                TenChiNhanh = chiNhanh.TenChiNhanh,

                SoNgayDuBao = soNgay,

                TuNgayDuBao =
                    today.ToString("yyyy-MM-dd"),

                DenNgayDuBao =
                    today.AddDays(soNgay - 1)
                        .ToString("yyyy-MM-dd"),

                TongNguyenLieu = nguyenLieus.Count
            };

            // ======================================
            // PHÂN TÍCH TỪNG NGUYÊN LIỆU
            // ======================================

            foreach (var nl in nguyenLieus)
            {
                cancellationToken.ThrowIfCancellationRequested();

                var kho = khoMap[nl.MaNguyenLieu]
                    .FirstOrDefault();

                var item = new NguyenLieuDuBaoItem
                {
                    MaNguyenLieu = nl.MaNguyenLieu,

                    TenNguyenLieu = nl.TenNguyenLieu,

                    DonViTinh = nl.DonViTinh,

                    MaDanhMucNguyenLieu =
                        nl.MaDanhMucNguyenLieu,

                    TenDanhMucNguyenLieu =
                        nl.TenDanhMucNguyenLieu,

                    TonHienTai = kho != null

                        ? (double)kho.SoLuongTon

                        : null,

                    MucTonToiThieu = kho != null

                        ? (double)kho.MucTonToiThieu

                        : null,

                    DonGiaNhapGanNhat =
                        giaNhapMap.TryGetValue(
                            nl.MaNguyenLieu,
                            out var gia)

                            ? gia

                            : null
                };

                tieuDungMap.TryGetValue(
                    nl.MaNguyenLieu,
                    out var map);

                map ??= new Dictionary<DateTime, double>();

                var daTieuDungHomNay =
                    map.TryGetValue(
                        today,
                        out var homNay)

                        ? Math.Max(0, homNay)

                        : 0;

                var history = TaoLichSu(
                    map,
                    today.AddDays(-lichSu),
                    today);

                var moHinh = ChayMoHinh(
                    history,
                    soNgay,
                    today,
                    daTieuDungHomNay);

                var canhBaoModel =

                    soNgay == canhBaoSoNgay &&
                    lichSu == canhBaoLichSu

                        ? moHinh

                        : ChayMoHinh(
                            TaoLichSu(
                                map,
                                today.AddDays(-canhBaoLichSu),
                                today),

                            canhBaoSoNgay,

                            today,

                            daTieuDungHomNay
                        );

                item.DuDuLieu =
                    moHinh.DuDuLieu;

                item.SoNgayLichSu =
                    history.Count;

                item.SoNgayCoTieuDung =
                    history.Count(x =>
                        x.GiaTri > 0);

                item.MoHinh =
                    moHinh.TenMoHinh;

                item.Wape =
                    moHinh.Wape;

                item.SoSanhMoHinh =
                    moHinh.SoSanh;

                item.LichSu = history

                    .Select(x => new DiemDuBaoNguyenLieu
                    {
                        Ngay =
                            x.Ngay.ToString("yyyy-MM-dd"),

                        GiaTri =
                            x.GiaTri
                    })

                    .ToList();

                item.DuBao = moHinh.Diem

                    .Select(x => new DiemDuBaoNguyenLieu
                    {
                        Ngay =
                            x.Ngay.ToString("yyyy-MM-dd"),

                        GiaTri =
                            x.GiaTri
                    })

                    .ToList();

                double tongNhuCau = 0;

                if (moHinh.DuDuLieu)
                {
                    tongNhuCau =
                        moHinh.Diem.Sum(x =>
                            x.GiaTri);

                    var trungBinh =
                        tongNhuCau / soNgay;

                    item.NhuCauDuBao =
                        Math.Round(
                            tongNhuCau,
                            2);

                    item.TieuDungTrungBinhNgay =
                        Math.Round(
                            trungBinh,
                            2);

                    if (
                        item.TonHienTai.HasValue &&

                        trungBinh > 0
                    )
                    {
                        item.SoNgayDuTon = Math.Round(

                            Math.Max(
                                0,
                                item.TonHienTai.Value)

                            / trungBinh,

                            1);
                    }
                }

                XepCanhBao(
                    item,
                    canhBaoModel,
                    today);

                // ==================================
                // ĐỀ XUẤT NHẬP HÀNG
                // ==================================

                if (!item.TonHienTai.HasValue)
                {
                    item.TrangThai =
                        "ChuaCoTonKho";
                }
                else
                {
                    var ton =
                        item.TonHienTai.Value;

                    var toiThieu =
                        item.MucTonToiThieu ?? 0;

                    if (
                        moHinh.DuDuLieu ||

                        toiThieu > ton
                    )
                    {
                        item.DeXuatNhap = Math.Ceiling(

                            Math.Max(
                                0,
                                tongNhuCau +
                                toiThieu -
                                ton
                            ) * 100

                        ) / 100;
                    }

                    item.NgayDuKienHetHang =
                        TimNgayHetHang(
                            ton,
                            moHinh.Diem,
                            today
                        )?.ToString("yyyy-MM-dd");

                    if (ton <= 0)
                    {
                        item.TrangThai =
                            "HetHang";

                        item.SoNgayDuTon = 0;
                    }
                    else if (
                        item.DeXuatNhap.GetValueOrDefault() > 0
                    )
                    {
                        item.TrangThai =
                            "CanNhap";
                    }
                    else if (!moHinh.DuDuLieu)
                    {
                        item.TrangThai =
                            "ChuaDuDuLieu";
                    }
                    else
                    {
                        item.TrangThai =
                            "DuTon";
                    }

                    if (
                        item.DeXuatNhap.HasValue &&

                        item.DonGiaNhapGanNhat.HasValue
                    )
                    {
                        item.ChiPhiNhapDuKien =
                            Math.Round(

                                (decimal)item.DeXuatNhap.Value *

                                item.DonGiaNhapGanNhat.Value,

                                0);
                    }
                    else if (
                        item.DeXuatNhap.HasValue &&
                        item.DeXuatNhap.Value == 0
                    )
                    {
                        item.ChiPhiNhapDuKien = 0;
                    }
                }

                result.DanhSach.Add(item);
            }

            // ======================================
            // TỔNG HỢP KẾT QUẢ
            // ======================================

            result.SoDuDuLieu =
                result.DanhSach.Count(n =>
                    n.DuDuLieu);

            result.SoChuaDuDuLieu =
                result.DanhSach.Count(n =>
                    !n.DuDuLieu);

            result.SoCanNhap =
                result.DanhSach.Count(n =>
                    n.DeXuatNhap.GetValueOrDefault() > 0);

            result.SoChuaCoTonKho =
                result.DanhSach.Count(n =>
                    !n.TonHienTai.HasValue);

            result.SoChuaCoGiaNhap =
                result.DanhSach.Count(n =>

                    n.DeXuatNhap.GetValueOrDefault() > 0 &&

                    !n.DonGiaNhapGanNhat.HasValue);

            result.SoHetHang =
                result.DanhSach.Count(n =>
                    n.MucCanhBao == "HetHang");

            result.SoNguyCap =
                result.DanhSach.Count(n =>
                    n.MucCanhBao == "NguyCap");

            result.SoSapHet =
                result.DanhSach.Count(n =>
                    n.MucCanhBao == "SapHet");

            result.TongChiPhiNhapDuKien =
                result.DanhSach.Sum(n =>
                    n.ChiPhiNhapDuKien ?? 0);

            result.GhiChu =
                "Cảnh báo sử dụng kỳ chuẩn 180 ngày lịch sử " +
                "và 7 ngày dự báo. Nhu cầu hôm nay đã trừ " +
                "lượng tiêu dùng ghi nhận trong ngày. " +
                "Ngày không có phiếu tiêu dùng được giả định bằng 0. " +
                "Chi phí chỉ tính nguyên liệu có đơn giá nhập.";

            return result;
        }
    }
}