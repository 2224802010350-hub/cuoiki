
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
    public class DuBaoBOMController : ControllerBase
    {
        private readonly ApplicationDbContext _context;
        private readonly ForecastService _forecast;

        public DuBaoBOMController(
            ApplicationDbContext context,
            ForecastService forecast)
        {
            _context = context;
            _forecast = forecast;
        }

        [HttpGet("du-bao")]
        public async Task<IActionResult> DuBao(
            [FromQuery] int maChiNhanh = 1,
            [FromQuery] int soNgay = 7,
            [FromQuery] int lichSu = 180)
        {
            // ========================================
            // 1. KIỂM TRA THAM SỐ
            // ========================================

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

            var chiNhanh =
                await _context.ChiNhanhs
                .AsNoTracking()
                .FirstOrDefaultAsync(c =>
                    c.MaChiNhanh == maChiNhanh &&
                    c.TrangThai);

            if (chiNhanh == null)
            {
                return NotFound(new
                {
                    message =
                        "Không tìm thấy chi nhánh hoạt động."
                });
            }

            var ketThuc = DateTime.Today;
            var batDau = ketThuc.AddDays(-lichSu);

            // ========================================
            // 2. DANH SÁCH MÓN ĐANG BÁN
            // ========================================

            var monAns = await (
                from m in _context.MonAns
                    .AsNoTracking()

                join mc in _context.MonAnChiNhanhs
                    .AsNoTracking()
                    on m.MaMon equals mc.MaMon

                where
                    mc.MaChiNhanh == maChiNhanh &&
                    mc.DangBan &&
                    m.TrangThai

                select new
                {
                    m.MaMon,
                    m.TenMon,
                    m.GiaBan
                })
                .Distinct()
                .ToListAsync();

            var maMons = monAns
                .Select(m => m.MaMon)
                .ToList();

            // ========================================
            // 3. LỊCH SỬ BÁN HÀNG ĐÃ THANH TOÁN
            // ========================================

            var banHangRaw = await (
                from d in _context.DonHangs
                    .AsNoTracking()

                join h in _context.HoaDons
                    .AsNoTracking()
                    on d.MaDonHang equals h.MaDonHang

                join ct in _context.ChiTietDonHangs
                    .AsNoTracking()
                    on d.MaDonHang equals ct.MaDonHang

                where
                    d.MaChiNhanh == maChiNhanh &&
                    d.TrangThai == "HoanTat" &&
                    h.TrangThai == "DaThanhToan" &&
                    h.ThoiGianThanhToan.HasValue &&
                    h.ThoiGianThanhToan >= batDau &&
                    h.ThoiGianThanhToan < ketThuc

                select new
                {
                    ct.MaMon,

                    Ngay =
                        h.ThoiGianThanhToan!.Value,

                    ct.SoLuong
                })
                .ToListAsync();

            if (banHangRaw.Count == 0)
            {
                return Ok(new
                {
                    DuDuLieu = false,

                    Message =
                        "Chưa có lịch sử bán hàng."
                });
            }

            var ngayDau = banHangRaw
                .Min(x => x.Ngay).Date;

            var soNgayLichSu =
                (ketThuc - ngayDau).Days;

            var soNgayCoBan =
                banHangRaw
                    .Select(x => x.Ngay.Date)
                    .Distinct()
                    .Count();

            if (soNgayLichSu < 28 ||
                soNgayCoBan < 14)
            {
                return Ok(new
                {
                    DuDuLieu = false,

                    SoNgayLichSu = soNgayLichSu,

                    SoNgayCoBan = soNgayCoBan,

                    Message =
                        "Chưa đủ lịch sử bán hàng để dự báo."
                });
            }

            var banHangMap = banHangRaw
                .GroupBy(x => new
                {
                    x.MaMon,
                    Ngay = x.Ngay.Date
                })
                .ToDictionary(
                    g => (
                        g.Key.MaMon,
                        g.Key.Ngay
                    ),
                    g => g.Sum(x =>
                        (double)x.SoLuong)
                );

            // ========================================
            // 4. LẤY ĐỊNH MỨC BOM
            // ========================================

            var dinhMucs =
                await _context.DinhMucNguyenLieus
                .AsNoTracking()
                .Where(d =>
                    d.TrangThai &&
                    maMons.Contains(d.MaMon))
                .Select(d => new
                {
                    d.MaMon,
                    d.MaNguyenLieu,
                    d.SoLuong,
                    d.LaGiaDinh,

                    NguyenLieuHoatDong =
                        d.NguyenLieu.TrangThai
                })
                .ToListAsync();

            // ========================================
            // 5. DỰ BÁO SỐ LƯỢNG MÓN BÁN
            // ========================================

            var danhSachMon = new List<object>();

            var monChuaCoBOM =
                new List<string>();

            var monThieuLichSu =
                new List<string>();

            var nhuCauBOM =
                new Dictionary<int, double>();

            var nhuCauTheoNgay =
                new Dictionary<(int, DateTime), double>();

            var nguyenLieuGiaDinh =
                new HashSet<int>();

            int soMonDuocDuBao = 0;

            int soMonDuocQuyDoiBOM = 0;

            foreach (var mon in monAns)
            {
                var bom = dinhMucs
                    .Where(d =>
                        d.MaMon == mon.MaMon)
                    .ToList();

                bool bomHopLe =
                    bom.Count > 0 &&
                    bom.All(d =>
                        d.NguyenLieuHoatDong);

                if (!bomHopLe)
                {
                    monChuaCoBOM.Add(mon.TenMon);
                }

                var history =
                    new List<ForecastPoint>();

                for (
                    var ngay = ngayDau;
                    ngay < ketThuc;
                    ngay = ngay.AddDays(1))
                {
                    history.Add(
                        new ForecastPoint
                        {
                            Ngay = ngay,

                            GiaTri =
                                banHangMap.TryGetValue(
                                    (mon.MaMon, ngay),
                                    out var sl)
                                    ? sl
                                    : 0
                        });
                }

                int ngayCoBan = history.Count(
                    x => x.GiaTri > 0);

                if (ngayCoBan < 14)
                {
                    monThieuLichSu.Add(
                        mon.TenMon);

                    continue;
                }

                var soSanh =
                    _forecast.SoSanhMoHinh(
                        history,
                        soNgay);

                var totNhat =
                    soSanh.FirstOrDefault(
                        x => x.TotNhat);

                var maMoHinh =
                    totNhat?.MaMoHinh ??
                    "Hybrid";

                var duBao =
                    _forecast.DuBaoTheoMoHinh(
                        history,
                        soNgay,
                        maMoHinh);

                double tongSoLuong =
                    duBao.Sum(d => d.GiaTri);

                soMonDuocDuBao++;

                danhSachMon.Add(new
                {
                    mon.MaMon,
                    mon.TenMon,
                    mon.GiaBan,

                    SoNgayCoBan = ngayCoBan,

                    SoLuongDuBao =
                        Math.Round(tongSoLuong, 2),

                    DoanhThuUocTinh =
                        Math.Round(
                            tongSoLuong *
                            (double)mon.GiaBan,
                            0),

                    CoBOM = bomHopLe,

                    MoHinh =
                        totNhat?.TenMoHinh ??
                        "Hybrid Forecast",

                    WAPE = totNhat?.WAPE
                });

                if (!bomHopLe)
                    continue;

                soMonDuocQuyDoiBOM++;

                // ================================
                // QUY ĐỔI MÓN BÁN SANG NGUYÊN LIỆU
                // ================================

                foreach (var dm in bom)
                {
                    int id = dm.MaNguyenLieu;

                    double dinhMuc =
                        (double)dm.SoLuong;

                    double nhuCau =
                        tongSoLuong * dinhMuc;

                    nhuCauBOM[id] =
                        nhuCauBOM.GetValueOrDefault(id)
                        + nhuCau;

                    if (dm.LaGiaDinh)
                    {
                        nguyenLieuGiaDinh.Add(id);
                    }

                    foreach (var point in duBao)
                    {
                        var key = (
                            id,
                            point.Ngay.Date
                        );

                        nhuCauTheoNgay[key] =
                            nhuCauTheoNgay
                                .GetValueOrDefault(key)
                            + point.GiaTri * dinhMuc;
                    }
                }
            }

            // ========================================
            // 6. LỊCH SỬ TIÊU DÙNG TRỰC TIẾP
            // ========================================

            var tieuDungRaw = await (
                from p in _context.PhieuXuats
                    .AsNoTracking()

                join ct in _context.ChiTietPhieuXuats
                    .AsNoTracking()
                    on p.MaPhieuXuat
                    equals ct.MaPhieuXuat

                where
                    p.MaChiNhanh == maChiNhanh &&
                    p.TrangThai == "DaXuat" &&
                    p.LyDoXuat ==
                        "Tiêu dùng hằng ngày" &&
                    p.NgayXuat >= batDau &&
                    p.NgayXuat < ketThuc

                select new
                {
                    ct.MaNguyenLieu,
                    Ngay = p.NgayXuat,
                    ct.SoLuong
                })
                .ToListAsync();

            var tieuDungMap = tieuDungRaw
                .GroupBy(x => new
                {
                    x.MaNguyenLieu,
                    Ngay = x.Ngay.Date
                })
                .ToDictionary(
                    g => (
                        g.Key.MaNguyenLieu,
                        g.Key.Ngay
                    ),
                    g => g.Sum(x =>
                        (double)x.SoLuong)
                );

            // ========================================
            // 7. THÔNG TIN NGUYÊN LIỆU VÀ TỒN KHO
            // ========================================

            var nguyenLieus =
                await _context.NguyenLieus
                .AsNoTracking()
                .Where(n =>
                    n.TrangThai &&
                    n.DonViTinh != "Chưa xác định")
                .Select(n => new
                {
                    n.MaNguyenLieu,
                    n.TenNguyenLieu,
                    n.DonViTinh,

                    TenDanhMucNguyenLieu =
                        n.DanhMucNguyenLieu != null
                            ? n.DanhMucNguyenLieu
                                .TenDanhMuc
                            : "Chưa phân loại"
                })
                .ToListAsync();

            var tonKhos =
                await _context.TonKhos
                .AsNoTracking()
                .Where(t =>
                    t.MaChiNhanh == maChiNhanh)
                .ToListAsync();

            // ========================================
            // 8. ĐƠN GIÁ NHẬP GẦN NHẤT
            // ========================================

            var giaRaw = await (
                from p in _context.PhieuNhaps
                    .AsNoTracking()

                join ct in _context.ChiTietPhieuNhaps
                    .AsNoTracking()
                    on p.MaPhieuNhap
                    equals ct.MaPhieuNhap

                where
                    p.MaChiNhanh == maChiNhanh &&
                    p.TrangThai == "DaNhap" &&
                    p.NgayNhap <= DateTime.Now &&
                    ct.DonGiaNhap > 0

                orderby
                    p.NgayNhap descending,
                    p.MaPhieuNhap descending

                select new
                {
                    ct.MaNguyenLieu,
                    ct.DonGiaNhap
                })
                .ToListAsync();

            var giaMap = giaRaw
                .GroupBy(x => x.MaNguyenLieu)
                .ToDictionary(
                    g => g.Key,
                    g => g.First().DonGiaNhap);

            // ========================================
            // 9. SO SÁNH HAI NGUỒN DỰ BÁO
            // ========================================

            var danhSachNguyenLieu =
                new List<object>();

            decimal tongChiPhiNhap = 0;

            int soCanNhap = 0;

            int soCoHaiNguon = 0;

            int soThieuGia = 0;

            foreach (var nl in nguyenLieus)
            {
                int id = nl.MaNguyenLieu;

                double? duBaoBOM =
                    nhuCauBOM.TryGetValue(
                        id, out var nhuCau)
                        ? nhuCau
                        : null;

                // --------------------------------
                // Dự báo từ tiêu dùng thực tế
                // --------------------------------

                var raw = tieuDungRaw
                    .Where(t =>
                        t.MaNguyenLieu == id)
                    .ToList();

                double? duBaoTrucTiep = null;

                string? moHinhTrucTiep = null;

                double? wapeTrucTiep = null;

                if (raw.Count > 0)
                {
                    var ngayBatDau =
                        raw.Min(t => t.Ngay).Date;

                    var history =
                        new List<ForecastPoint>();

                    for (
                        var ngay = ngayBatDau;
                        ngay < ketThuc;
                        ngay = ngay.AddDays(1))
                    {
                        history.Add(
                            new ForecastPoint
                            {
                                Ngay = ngay,

                                GiaTri =
                                    tieuDungMap
                                    .GetValueOrDefault(
                                        (id, ngay))
                            });
                    }

                    if (
                        history.Count >= 28 &&
                        history.Count(
                            h => h.GiaTri > 0
                        ) >= 14
                    )
                    {
                        var soSanh =
                            _forecast.SoSanhMoHinh(
                                history,
                                soNgay);

                        var totNhat =
                            soSanh.FirstOrDefault(
                                m => m.TotNhat);

                        var duBao =
                            _forecast
                            .DuBaoTheoMoHinh(
                                history,
                                soNgay,
                                totNhat?.MaMoHinh ??
                                    "Hybrid");

                        duBaoTrucTiep =
                            duBao.Sum(x => x.GiaTri);

                        moHinhTrucTiep =
                            totNhat?.TenMoHinh ??
                            "Hybrid Forecast";

                        wapeTrucTiep =
                            totNhat?.WAPE;
                    }
                }

                // --------------------------------
                // CHÊNH LỆCH HAI PHƯƠNG PHÁP
                // --------------------------------

                double? chenhLech = null;

                double? tyLeChenhLech = null;

                if (
                    duBaoBOM.HasValue &&
                    duBaoTrucTiep.HasValue
                )
                {
                    soCoHaiNguon++;

                    chenhLech =
                        duBaoTrucTiep.Value -
                        duBaoBOM.Value;

                    if (duBaoBOM.Value > 0)
                    {
                        tyLeChenhLech =
                            chenhLech.Value /
                            duBaoBOM.Value * 100;
                    }
                }

                // --------------------------------
                // ĐỐI CHIẾU VỚI TỒN KHO
                // --------------------------------

                var kho =
                    tonKhos.FirstOrDefault(t =>
                        t.MaNguyenLieu == id);

                double? tonHienTai =
                    kho != null
                        ? (double)kho.SoLuongTon
                        : null;

                double? tonToiThieu =
                    kho != null
                        ? (double)kho.MucTonToiThieu
                        : null;

                double? deXuatNhap = null;

                decimal? donGiaNhap = null;

                decimal? chiPhiNhap = null;

                if (giaMap.TryGetValue(
                    id, out var gia))
                {
                    donGiaNhap = gia;
                }

                // Ưu tiên nhu cầu BOM.
                // Nếu không có BOM thì dùng
                // dự báo tiêu dùng trực tiếp.

                double? nhuCauDeXuat =
                    duBaoBOM ?? duBaoTrucTiep;

                string nguonDeXuat =
                    duBaoBOM.HasValue
                        ? "BOM"
                        : duBaoTrucTiep.HasValue
                            ? "TrucTiep"
                            : "ChuaDuDuLieu";

                if (
                    nhuCauDeXuat.HasValue &&
                    tonHienTai.HasValue &&
                    tonToiThieu.HasValue
                )
                {
                    deXuatNhap = Math.Ceiling(
                        Math.Max(
                            0,
                            nhuCauDeXuat.Value +
                            tonToiThieu.Value -
                            tonHienTai.Value
                        ) * 100
                    ) / 100;

                    if (deXuatNhap.Value > 0)
                    {
                        soCanNhap++;

                        if (donGiaNhap.HasValue)
                        {
                            chiPhiNhap =
                                Math.Round(
                                    (decimal)
                                        deXuatNhap.Value *
                                    donGiaNhap.Value,
                                    0);

                            tongChiPhiNhap +=
                                chiPhiNhap.Value;
                        }
                        else
                        {
                            soThieuGia++;
                        }
                    }
                    else
                    {
                        chiPhiNhap = 0;
                    }
                }

                // --------------------------------
                // CẢNH BÁO
                // --------------------------------

                string trangThai =
                    "ChuaDuDuLieu";

                if (nhuCauDeXuat.HasValue)
                {
                    if (!tonHienTai.HasValue)
                    {
                        trangThai =
                            "ChuaCoTonKho";
                    }
                    else if (
                        deXuatNhap.GetValueOrDefault() > 0
                    )
                    {
                        trangThai =
                            tonHienTai.Value <= 0
                                ? "HetHang"
                                : "CanNhap";
                    }
                    else
                    {
                        trangThai = "DuTon";
                    }
                }

                var chiTietNgay =
                    Enumerable.Range(0, soNgay)
                    .Select(i =>
                    {
                        var ngay =
                            ketThuc.AddDays(i);

                        return new
                        {
                            Ngay =
                                ngay.ToString(
                                    "yyyy-MM-dd"),

                            NhuCauBOM =
                                duBaoBOM.HasValue
                                    ? (double?)
                                        Math.Round(
                                            nhuCauTheoNgay
                                            .GetValueOrDefault(
                                                (id, ngay)),
                                            4)
                                    : null
                        };
                    })
                    .ToList();

                danhSachNguyenLieu.Add(new
                {
                    nl.MaNguyenLieu,
                    nl.TenNguyenLieu,
                    nl.DonViTinh,
                    nl.TenDanhMucNguyenLieu,

                    DuBaoBOM =
                        duBaoBOM.HasValue
                            ? Math.Round(
                                duBaoBOM.Value, 4)
                            : (double?)null,

                    DuBaoTrucTiep =
                        duBaoTrucTiep.HasValue
                            ? Math.Round(
                                duBaoTrucTiep.Value, 4)
                            : (double?)null,

                    ChenhLech =
                        chenhLech.HasValue
                            ? Math.Round(
                                chenhLech.Value, 4)
                            : (double?)null,

                    TyLeChenhLech =
                        tyLeChenhLech.HasValue
                            ? Math.Round(
                                tyLeChenhLech.Value, 2)
                            : (double?)null,

                    TonHienTai = tonHienTai,

                    MucTonToiThieu =
                        tonToiThieu,

                    DeXuatNhap = deXuatNhap,

                    DonGiaNhap = donGiaNhap,

                    ChiPhiNhapDuKien =
                        chiPhiNhap,

                    NguonDeXuat =
                        nguonDeXuat,

                    TrangThai = trangThai,

                    CoDinhMucGiaDinh =
                        nguyenLieuGiaDinh.Contains(id),

                    MoHinhTrucTiep =
                        moHinhTrucTiep,

                    WapeTrucTiep =
                        wapeTrucTiep,

                    ChiTietNgay =
                        chiTietNgay
                });
            }

            // ========================================
            // 10. TRẢ KẾT QUẢ
            // ========================================

            return Ok(new
            {
                DuDuLieu = true,

                MaChiNhanh = maChiNhanh,

                chiNhanh.TenChiNhanh,

                SoNgayLichSu =
                    soNgayLichSu,

                SoNgayDuBao =
                    soNgay,

                TuNgayDuBao =
                    ketThuc.ToString("yyyy-MM-dd"),

                DenNgayDuBao =
                    ketThuc.AddDays(soNgay - 1)
                    .ToString("yyyy-MM-dd"),

                TongMonDangBan =
                    monAns.Count,

                SoMonDuocDuBao =
                    soMonDuocDuBao,

                SoMonDuocQuyDoiBOM =
                    soMonDuocQuyDoiBOM,

                MonChuaCoBOM =
                    monChuaCoBOM,

                MonThieuLichSu =
                    monThieuLichSu,

                SoNguyenLieuCoBOM =
                    nhuCauBOM.Count,

                SoNguyenLieuCoHaiNguon =
                    soCoHaiNguon,

                SoNguyenLieuCanNhap =
                    soCanNhap,

                SoNguyenLieuThieuGia =
                    soThieuGia,

                TongChiPhiNhapDuKien =
                    tongChiPhiNhap,

                DanhSachMon =
                    danhSachMon,

                DanhSachNguyenLieu =
                    danhSachNguyenLieu,

                GhiChu =
                    "Kết quả BOM phụ thuộc định mức " +
                    "và số lượng món dự báo. " +
                    "Ưu tiên BOM khi có dữ liệu, " +
                    "nếu không thì sử dụng lịch sử tiêu dùng. " +
                    "Ngày thiếu ghi nhận được giả định bằng 0. " +
                    "Chênh lệch hai phương pháp không đồng nghĩa " +
                    "với hao hụt nguyên liệu thực tế. " +
                    "Chi phí chỉ tính các mặt hàng có giá nhập. " +
                    "Cần xác nhận đề xuất trước khi nhập hàng."
            });
        }
    }
}
