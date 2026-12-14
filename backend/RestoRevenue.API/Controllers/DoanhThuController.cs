
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using RestoRevenue.API.Data;

namespace RestoRevenue.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize(Roles = "ChuQuan")]
    public class DoanhThuController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public DoanhThuController(
            ApplicationDbContext context)
        {
            _context = context;
        }

        // =====================================================
        // TỔNG QUAN DOANH THU
        // GET: api/DoanhThu/tong-quan
        // =====================================================

        [HttpGet("tong-quan")]
        public async Task<IActionResult> TongQuan(
            [FromQuery] DateTime? tuNgay,
            [FromQuery] DateTime? denNgay,
            [FromQuery] int? maChiNhanh)
        {
            var batDau = (tuNgay ??
                new DateTime(
                    DateTime.Today.Year,
                    DateTime.Today.Month,
                    1)).Date;

            var ngayCuoi =
                (denNgay ?? DateTime.Today).Date;

            if (batDau > ngayCuoi)
            {
                return BadRequest(new
                {
                    message = "Khoảng thời gian không hợp lệ."
                });
            }

            if (ngayCuoi > DateTime.Today)
            {
                return BadRequest(new
                {
                    message = "Ngày kết thúc không được vượt quá hôm nay."
                });
            }

            if ((ngayCuoi - batDau).TotalDays > 365)
            {
                return BadRequest(new
                {
                    message = "Chỉ được thống kê tối đa 366 ngày."
                });
            }

            var ketThuc = ngayCuoi.AddDays(1);

            if (maChiNhanh.HasValue)
            {
                var tonTai = await _context.ChiNhanhs
                    .AnyAsync(c =>
                        c.MaChiNhanh ==
                        maChiNhanh.Value);

                if (!tonTai)
                {
                    return NotFound(new
                    {
                        message = "Không tìm thấy chi nhánh."
                    });
                }
            }

            // =================================================
            // HÓA ĐƠN ĐÃ THANH TOÁN
            // =================================================

            var hoaDonQuery =
                from h in _context.HoaDons.AsNoTracking()
                join d in _context.DonHangs.AsNoTracking()
                    on h.MaDonHang equals d.MaDonHang
                where h.TrangThai == "DaThanhToan"
                    && h.ThoiGianThanhToan >= batDau
                    && h.ThoiGianThanhToan < ketThuc
                    && (!maChiNhanh.HasValue ||
                        d.MaChiNhanh == maChiNhanh.Value)
                select new
                {
                    h.MaHoaDon,
                    h.MaDonHang,
                    h.MaCa,
                    h.ThoiGianThanhToan,
                    h.TongTien,
                    h.PhuongThucThanhToan,
                    d.MaChiNhanh
                };

            // =================================================
            // TỔNG DOANH THU
            // =================================================

            var doanhThu = await hoaDonQuery
                .SumAsync(h => (decimal?)h.TongTien)
                ?? 0;

            var soHoaDon =
                await hoaDonQuery.CountAsync();

            var trungBinhHoaDon =
                soHoaDon > 0
                    ? Math.Round(
                        doanhThu / soHoaDon, 0)
                    : 0;

            // =================================================
            // ĐƠN HÀNG ĐƯỢC TẠO TRONG KỲ
            // =================================================

            var donHangQuery = _context.DonHangs
                .AsNoTracking()
                .Where(d =>
                    d.ThoiGianTao >= batDau &&
                    d.ThoiGianTao < ketThuc &&
                    (!maChiNhanh.HasValue ||
                     d.MaChiNhanh == maChiNhanh.Value));

            var soDonHang =
                await donHangQuery.CountAsync();

            // =================================================
            // CHI PHÍ NHẬP HÀNG
            // =================================================

            var phieuNhapQuery = _context.PhieuNhaps
                .AsNoTracking()
                .Where(p =>
                    p.TrangThai == "DaNhap" &&
                    p.NgayNhap >= batDau &&
                    p.NgayNhap < ketThuc &&
                    (!maChiNhanh.HasValue ||
                     p.MaChiNhanh == maChiNhanh.Value));

            var chiPhiNhapKho =
                await phieuNhapQuery
                    .SumAsync(p => (decimal?)p.TongTien)
                ?? 0;

            // =================================================
           // =================================================
// DOANH THU THEO NGÀY
// =================================================

var doanhThuNgay = await hoaDonQuery
    .GroupBy(h => h.ThoiGianThanhToan!.Value.Date)
    .Select(g => new
    {
        Ngay = g.Key,
        DoanhThu = g.Sum(h => h.TongTien),
        SoHoaDon = g.Count()
    })
    .ToListAsync();

var nhapKhoNgay = await phieuNhapQuery
    .GroupBy(p => p.NgayNhap.Date)
    .Select(g => new
    {
        Ngay = g.Key,
        ChiPhiNhapKho = g.Sum(p => p.TongTien)
    })
    .ToListAsync();

var theoNgay = Enumerable
    .Range(
        0,
        (ngayCuoi - batDau).Days + 1)
    .Select(i =>
    {
        var ngay = batDau.AddDays(i);

        var dt = doanhThuNgay
            .FirstOrDefault(x => x.Ngay == ngay);

        var nk = nhapKhoNgay
            .FirstOrDefault(x => x.Ngay == ngay);

        return new
        {
            Ngay = ngay.ToString("yyyy-MM-dd"),

            DoanhThu = dt?.DoanhThu ?? 0,

            SoHoaDon = dt?.SoHoaDon ?? 0,

            ChiPhiNhapKho = nk?.ChiPhiNhapKho ?? 0
        };
    })
    .ToList();

            // =================================================
            // DOANH THU THEO CHI NHÁNH
            // =================================================

            var danhSachChiNhanh =
                await _context.ChiNhanhs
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
                    .ToListAsync();

            var doanhThuChiNhanh =
                await hoaDonQuery
                    .GroupBy(h => h.MaChiNhanh)
                    .Select(g => new
                    {
                        MaChiNhanh = g.Key,
                        DoanhThu =
                            g.Sum(h => h.TongTien),
                        SoHoaDon = g.Count()
                    })
                    .ToListAsync();

            var nhapKhoChiNhanh =
                await phieuNhapQuery
                    .GroupBy(p => p.MaChiNhanh)
                    .Select(g => new
                    {
                        MaChiNhanh = g.Key,
                        ChiPhiNhapKho =
                            g.Sum(p => p.TongTien)
                    })
                    .ToListAsync();

            var theoChiNhanh = danhSachChiNhanh
                .Select(c =>
                {
                    var dt = doanhThuChiNhanh
                        .FirstOrDefault(x =>
                            x.MaChiNhanh ==
                            c.MaChiNhanh);

                    var nk = nhapKhoChiNhanh
                        .FirstOrDefault(x =>
                            x.MaChiNhanh ==
                            c.MaChiNhanh);

                    return new
                    {
                        c.MaChiNhanh,
                        c.TenChiNhanh,
                        c.TrangThai,

                        DoanhThu =
                            dt?.DoanhThu ?? 0,

                        SoHoaDon =
                            dt?.SoHoaDon ?? 0,

                        ChiPhiNhapKho =
                            nk?.ChiPhiNhapKho ?? 0
                    };
                })
                .OrderByDescending(c => c.DoanhThu)
                .ToList();

            // =================================================
            // PHƯƠNG THỨC THANH TOÁN
            // =================================================

            var theoThanhToan =
                await hoaDonQuery
                    .GroupBy(h =>
                        h.PhuongThucThanhToan)
                    .Select(g => new
                    {
                        PhuongThucThanhToan = g.Key,

                        DoanhThu =
                            g.Sum(h => h.TongTien),

                        SoHoaDon = g.Count()
                    })
                    .ToListAsync();

            // =================================================
            // THỐNG KÊ MÓN ĂN ĐÃ BÁN
            // =================================================

            var monBan = await (
                from h in hoaDonQuery
                join ct in _context.ChiTietDonHangs
                    on h.MaDonHang equals ct.MaDonHang
                join m in _context.MonAns
                    on ct.MaMon equals m.MaMon
                group ct by new
                {
                    m.MaMon,
                    m.TenMon
                }
                into g
                select new
                {
                    g.Key.MaMon,
                    g.Key.TenMon,

                    SoLuong =
                        g.Sum(ct => ct.SoLuong),

                    DoanhThu =
                        g.Sum(ct =>
                            ct.SoLuong * ct.DonGia)
                })
                .OrderByDescending(m => m.SoLuong)
                .ToListAsync();

            // =================================================
            // KẾT QUẢ
            // =================================================

            return Ok(new
            {
                TuNgay =
                    batDau.ToString("yyyy-MM-dd"),

                DenNgay =
                    ngayCuoi.ToString("yyyy-MM-dd"),

                MaChiNhanh = maChiNhanh,

                DoanhThu = doanhThu,
                SoHoaDon = soHoaDon,
                SoDonHang = soDonHang,

                TrungBinhHoaDon =
                    trungBinhHoaDon,

                ChiPhiNhapKho =
                    chiPhiNhapKho,

                TheoNgay = theoNgay,

                TheoChiNhanh =
                    theoChiNhanh,

                TheoThanhToan =
                    theoThanhToan,

                MonBan = monBan
            });
        }

        // =====================================================
        // BÁO CÁO CUỐI NGÀY TOÀN CHUỖI
        // GET: api/DoanhThu/bao-cao
        // =====================================================

        [HttpGet("bao-cao")]
        public async Task<IActionResult> BaoCao(
            [FromQuery] DateTime? tuNgay,
            [FromQuery] DateTime? denNgay,
            [FromQuery] int? maChiNhanh)
        {
            var batDau = (tuNgay ??
                new DateTime(
                    DateTime.Today.Year,
                    DateTime.Today.Month,
                    1)).Date;

            var ngayCuoi =
                (denNgay ?? DateTime.Today).Date;

            if (batDau > ngayCuoi ||
                ngayCuoi > DateTime.Today ||
                (ngayCuoi - batDau).TotalDays > 365)
            {
                return BadRequest(new
                {
                    message = "Khoảng thời gian không hợp lệ."
                });
            }

            var ketThuc = ngayCuoi.AddDays(1);

            var danhSach =
                await _context.BaoCaoCuoiNgays
                    .AsNoTracking()
                    .Where(b =>
                        b.NgayBaoCao >= batDau &&
                        b.NgayBaoCao < ketThuc &&
                        (!maChiNhanh.HasValue ||
                         b.MaChiNhanh ==
                            maChiNhanh.Value))
                    .OrderByDescending(b =>
                        b.NgayBaoCao)
                    .Select(b => new
                    {
                        b.MaBaoCao,
                        b.MaChiNhanh,

                        TenChiNhanh =
                            b.ChiNhanh != null
                                ? b.ChiNhanh.TenChiNhanh
                                : "",

                        b.MaNhanVien,

                        HoTenNhanVien =
                            b.NhanVien != null
                                ? b.NhanVien.HoTen
                                : "",

                        b.NgayBaoCao,
                        b.DoanhThu,
                        b.SoDonHang,
                        b.NoiDung,
                        b.TrangThai
                    })
                    .ToListAsync();

            return Ok(danhSach);
        }

        // =====================================================
        // VẤN ĐỀ VÀ PHẢN ÁNH TOÀN CHUỖI
        // GET: api/DoanhThu/van-de-phan-anh
        // =====================================================

        [HttpGet("van-de-phan-anh")]
        public async Task<IActionResult> VanDePhanAnh(
            [FromQuery] DateTime? tuNgay,
            [FromQuery] DateTime? denNgay,
            [FromQuery] int? maChiNhanh)
        {
            var batDau = (tuNgay ??
                new DateTime(
                    DateTime.Today.Year,
                    DateTime.Today.Month,
                    1)).Date;

            var ngayCuoi =
                (denNgay ?? DateTime.Today).Date;

            if (batDau > ngayCuoi ||
                ngayCuoi > DateTime.Today ||
                (ngayCuoi - batDau).TotalDays > 365)
            {
                return BadRequest(new
                {
                    message = "Khoảng thời gian không hợp lệ."
                });
            }

            var ketThuc = ngayCuoi.AddDays(1);

            var vanDe = await _context.VanDes
                .AsNoTracking()
                .Where(v =>
                    v.ThoiGian >= batDau &&
                    v.ThoiGian < ketThuc &&
                    (!maChiNhanh.HasValue ||
                     v.MaChiNhanh == maChiNhanh.Value))
                .OrderByDescending(v => v.ThoiGian)
                .Select(v => new
                {
                    v.MaVanDe,
                    v.MaChiNhanh,
                    v.ThoiGian,
                    v.LoaiVanDe,
                    v.MoTa,
                    v.HuongXuLy,
                    v.TrangThai
                })
                .ToListAsync();

            var phanAnh =
                await _context.PhanAnhKhachHangs
                    .AsNoTracking()
                    .Where(p =>
                        p.ThoiGian >= batDau &&
                        p.ThoiGian < ketThuc &&
                        (!maChiNhanh.HasValue ||
                         p.MaChiNhanh ==
                            maChiNhanh.Value))
                    .OrderByDescending(p => p.ThoiGian)
                    .Select(p => new
                    {
                        p.MaPhanAnh,
                        p.MaChiNhanh,
                        p.ThoiGian,
                        p.LoaiPhanAnh,
                        p.NoiDung,
                        p.MucDanhGia,
                        p.HuongXuLy,
                        p.TrangThai
                    })
                    .ToListAsync();

            return Ok(new
            {
                VanDe = vanDe,
                PhanAnh = phanAnh
            });
        }
    }
}
