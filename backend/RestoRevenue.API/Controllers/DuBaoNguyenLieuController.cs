
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using RestoRevenue.API.Data;
using RestoRevenue.API.Services;

namespace RestoRevenue.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize(Roles = "ChuQuan,QuanLyChiNhanh")]
    public class DuBaoNguyenLieuController : ControllerBase
    {
        private readonly ApplicationDbContext _context;
        private readonly ForecastService _forecast;

        public DuBaoNguyenLieuController(
            ApplicationDbContext context,
            ForecastService forecast)
        {
            _context = context;
            _forecast = forecast;
        }

        // =============================================
        // KIỂM TRA QUYỀN CHI NHÁNH
        // =============================================

        private async Task<bool> CoQuyenChiNhanh(
            int maChiNhanh)
        {
            if (User.IsInRole("ChuQuan"))
                return true;

            var claim = User.FindFirstValue(
                ClaimTypes.NameIdentifier);

            if (!int.TryParse(claim, out var maTaiKhoan))
                return false;

            return await _context.NhanViens.AnyAsync(n =>
                n.MaTaiKhoan == maTaiKhoan &&
                n.MaChiNhanh == maChiNhanh &&
                n.TrangThai);
        }

        // =============================================
        // DỰ BÁO NHU CẦU NGUYÊN LIỆU
        // =============================================

        [HttpGet("du-bao")]
        public async Task<IActionResult> DuBao(
            [FromQuery] int maChiNhanh,
            [FromQuery] int soNgay = 7,
            [FromQuery] int lichSu = 90)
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

            if (!await CoQuyenChiNhanh(maChiNhanh))
                return Forbid();

            var chiNhanh = await _context.ChiNhanhs
                .AsNoTracking()
                .FirstOrDefaultAsync(c =>
                    c.MaChiNhanh == maChiNhanh);

            if (chiNhanh == null || !chiNhanh.TrangThai)
            {
                return NotFound(new
                {
                    message =
                        "Chi nhánh không tồn tại hoặc đã ngừng hoạt động."
                });
            }

            // Không sử dụng dữ liệu tiêu dùng
            // của ngày hôm nay để huấn luyện.

            var ketThuc = DateTime.Today;
            var batDau = ketThuc.AddDays(-lichSu);

            // =========================================
            // 1. DANH SÁCH NGUYÊN LIỆU
            // =========================================

            var nguyenLieus = await _context.NguyenLieus
                .AsNoTracking()
                .Where(n => n.TrangThai &&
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
                .ToListAsync();

            // =========================================
            // 2. TỒN KHO HIỆN TẠI
            // =========================================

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
                .ToListAsync();

            // =========================================
            // 3. LỊCH SỬ TIÊU DÙNG
            // =========================================

            var tieuDungRaw = await (
                from p in _context.PhieuXuats.AsNoTracking()

                join ct in _context.ChiTietPhieuXuats
                    .AsNoTracking()
                    on p.MaPhieuXuat equals ct.MaPhieuXuat

                where
                    p.MaChiNhanh == maChiNhanh &&
                    p.TrangThai == "DaXuat" &&
                    p.LyDoXuat == "Tiêu dùng hằng ngày" &&
                    p.NgayXuat >= batDau &&
                    p.NgayXuat < ketThuc

                select new
                {
                    ct.MaNguyenLieu,

                    Ngay = (DateTime?)p.NgayXuat,

                    ct.SoLuong
                })
                .ToListAsync();

            // Tổng hợp theo ngày sau khi tải dữ liệu,
            // tương thích DateTime và DateTime?.

            var tieuDungNgay = tieuDungRaw
                .Where(x => x.Ngay.HasValue)
                .GroupBy(x => new
                {
                    x.MaNguyenLieu,
                    Ngay = x.Ngay.GetValueOrDefault().Date
                })
                .Select(g => new
                {
                    g.Key.MaNguyenLieu,
                    g.Key.Ngay,

                    SoLuong = g.Sum(x =>
                        (double)x.SoLuong)
                })
                .ToList();

            // =========================================
            // 4. ĐƠN GIÁ NHẬP GẦN NHẤT
            // =========================================

            var giaNhapRaw = await (
                from p in _context.PhieuNhaps.AsNoTracking()

                join ct in _context.ChiTietPhieuNhaps
                    .AsNoTracking()
                    on p.MaPhieuNhap equals ct.MaPhieuNhap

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
                    ct.DonGiaNhap,
                    p.NgayNhap
                })
                .ToListAsync();

            var giaNhapMap = giaNhapRaw
                .GroupBy(g => g.MaNguyenLieu)
                .ToDictionary(
                    g => g.Key,
                    g => g.First());

            var ketQua = new List<object>();

            int soDuDuLieu = 0;
            int soCanNhap = 0;
            int soChuaDuDuLieu = 0;
            int soChuaCoTonKho = 0;
            int soChuaCoGiaNhap = 0;

            decimal tongChiPhiNhapDuKien = 0;

            // =========================================
            // 5. DỰ BÁO TỪNG NGUYÊN LIỆU
            // =========================================

            foreach (var nl in nguyenLieus)
            {
                var kho = tonKhos.FirstOrDefault(t =>
                    t.MaNguyenLieu == nl.MaNguyenLieu);

                var coTonKho = kho != null;

                double? tonHienTai = kho != null
                    ? (double)kho.SoLuongTon
                    : null;

                double? mucToiThieu = kho != null
                    ? (double)kho.MucTonToiThieu
                    : null;

                giaNhapMap.TryGetValue(
                    nl.MaNguyenLieu,
                    out var giaNhap);

                decimal? donGiaGanNhat =
                    giaNhap != null
                        ? (decimal)giaNhap.DonGiaNhap
                        : null;

                var raw = tieuDungNgay
                    .Where(t =>
                        t.MaNguyenLieu ==
                        nl.MaNguyenLieu)
                    .OrderBy(t => t.Ngay)
                    .ToList();

                var history = new List<ForecastPoint>();

                if (raw.Count > 0)
                {
                    var map = raw.ToDictionary(
                        t => t.Ngay,
                        t => t.SoLuong);

                    // Bắt đầu từ ngày tiêu dùng
                    // đầu tiên đã ghi nhận.

                    for (
                        var date = raw.First().Ngay;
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
                }

                var soNgayCoTieuDung = history.Count(
                    x => x.GiaTri > 0);

                // =====================================
                // KIỂM TRA ĐỦ DỮ LIỆU
                // =====================================

                bool duDuLieu =
                    history.Count >= 28 &&
                    soNgayCoTieuDung >= 14;

                if (!duDuLieu)
                {
                    soChuaDuDuLieu++;

                    ketQua.Add(new
                    {
                        nl.MaNguyenLieu,
                        nl.TenNguyenLieu,
                        nl.DonViTinh,
                        nl.MaDanhMucNguyenLieu,
                        nl.TenDanhMucNguyenLieu,

                        DuDuLieu = false,

                        SoNgayLichSu = history.Count,

                        SoNgayCoTieuDung =
                            soNgayCoTieuDung,

                        TonHienTai = tonHienTai,

                        MucTonToiThieu = mucToiThieu,

                        DonGiaNhapGanNhat =
                            donGiaGanNhat,

                        TrangThai = "ChuaDuDuLieu"
                    });

                    continue;
                }

                soDuDuLieu++;

                // =====================================
                // LỰA CHỌN MÔ HÌNH
                // =====================================

                var soSanh = _forecast.SoSanhMoHinh(
                    history,
                    soNgay);

                var totNhat = soSanh.FirstOrDefault(
                    m => m.TotNhat);

                var maMoHinh =
                    totNhat?.MaMoHinh ?? "Hybrid";

                var tenMoHinh =
                    totNhat?.TenMoHinh ??
                    "Hybrid Forecast";

                var duBao = _forecast.DuBaoTheoMoHinh(
                    history,
                    soNgay,
                    maMoHinh);

                double tongNhuCau =
                    duBao.Sum(x => x.GiaTri);

                double trungBinhNgay =
                    tongNhuCau / soNgay;

                // =====================================
                // ĐỀ XUẤT NHẬP HÀNG
                // =====================================

                double? deXuatNhap = null;
                double? soNgayDuTon = null;
                decimal? chiPhiNhap = null;
                string? ngayDuKienHetHang = null;

                string trangThai = "DuTon";

                if (!coTonKho)
                {
                    soChuaCoTonKho++;

                    trangThai = "ChuaCoTonKho";
                }
                else
                {
                    var ton = tonHienTai ?? 0;
                    var toiThieu = mucToiThieu ?? 0;

                    // Làm tròn lên 2 chữ số thập phân.

                    deXuatNhap = Math.Ceiling(
                        Math.Max(
                            0,
                            tongNhuCau + toiThieu - ton
                        ) * 100
                    ) / 100;

                    // Thời gian duy trì tồn kho
                    // theo mức tiêu dùng trung bình.

                    if (trungBinhNgay > 0)
                    {
                        soNgayDuTon = Math.Round(
                            Math.Max(0, ton) /
                            trungBinhNgay, 1);
                    }

                    // Dự kiến ngày hết hàng
                    // dựa trên nhu cầu từng ngày.

                    double tonConLai = ton;

                    foreach (var ngay in duBao)
                    {
                        tonConLai -= ngay.GiaTri;

                        if (tonConLai <= 0)
                        {
                            ngayDuKienHetHang =
                                ngay.Ngay.ToString(
                                    "yyyy-MM-dd");

                            break;
                        }
                    }

                    if (deXuatNhap.GetValueOrDefault() > 0)
                    {
                        soCanNhap++;

                        trangThai =
                            ton <= 0
                                ? "HetHang"
                                : "CanNhap";

                        if (donGiaGanNhat.HasValue)
                        {
                            chiPhiNhap = Math.Round(
                                (decimal)deXuatNhap.Value *
                                donGiaGanNhat.Value, 0);

                            tongChiPhiNhapDuKien +=
                                chiPhiNhap.Value;
                        }
                        else
                        {
                            soChuaCoGiaNhap++;
                        }
                    }
                    else
                    {
                        chiPhiNhap = 0;
                    }
                }

                // =====================================
                // KẾT QUẢ CỦA NGUYÊN LIỆU
                // =====================================

                ketQua.Add(new
                {
                    nl.MaNguyenLieu,
                    nl.TenNguyenLieu,
                    nl.DonViTinh,
                    nl.MaDanhMucNguyenLieu,
                    nl.TenDanhMucNguyenLieu,

                    DuDuLieu = true,

                    SoNgayLichSu = history.Count,

                    SoNgayCoTieuDung =
                        soNgayCoTieuDung,

                    MoHinh = tenMoHinh,

                    WAPE = totNhat?.WAPE,

                    TonHienTai = tonHienTai,

                    MucTonToiThieu = mucToiThieu,

                    NhuCauDuBao =
                        Math.Round(tongNhuCau, 2),

                    TieuDungTrungBinhNgay =
                        Math.Round(trungBinhNgay, 2),

                    DeXuatNhap = deXuatNhap,

                    SoNgayDuTon = soNgayDuTon,

                    NgayDuKienHetHang =
                        ngayDuKienHetHang,

                    DonGiaNhapGanNhat =
                        donGiaGanNhat,

                    ChiPhiNhapDuKien = chiPhiNhap,

                    TrangThai = trangThai,

                    SoSanhMoHinh = soSanh,

                    LichSu = history.Select(h => new
                    {
                        Ngay = h.Ngay.ToString(
                            "yyyy-MM-dd"),

                        h.GiaTri
                    }),

                    DuBao = duBao.Select(d => new
                    {
                        Ngay = d.Ngay.ToString(
                            "yyyy-MM-dd"),

                        d.GiaTri
                    })
                });
            }

            // =========================================
            // 6. TRẢ KẾT QUẢ
            // =========================================

            return Ok(new
            {
                MaChiNhanh = maChiNhanh,

                chiNhanh.TenChiNhanh,

                SoNgayDuBao = soNgay,

                TuNgayDuBao =
                    ketThuc.ToString("yyyy-MM-dd"),

                DenNgayDuBao =
                    ketThuc.AddDays(soNgay - 1)
                        .ToString("yyyy-MM-dd"),

                TongNguyenLieu = nguyenLieus.Count,

                SoDuDuLieu = soDuDuLieu,

                SoChuaDuDuLieu =
                    soChuaDuDuLieu,

                SoCanNhap = soCanNhap,

                SoChuaCoTonKho =
                    soChuaCoTonKho,

                SoChuaCoGiaNhap =
                    soChuaCoGiaNhap,

                TongChiPhiNhapDuKien =
                    tongChiPhiNhapDuKien,

                DanhSach = ketQua,

                GhiChu =
                    "Dự báo dựa trên lịch sử tiêu dùng đã ghi nhận. " +
                    "Ngày không có phiếu tiêu dùng được giả định bằng 0. " +
                    "Chi phí nhập chỉ tính các mặt hàng có đơn giá. " +
                    "Cần xem xét hạn sử dụng và kế hoạch giao hàng."
            });
        }
    }
}
