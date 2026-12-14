using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using RestoRevenue.API.Data;
using RestoRevenue.API.DTOs;
using RestoRevenue.API.Models;

namespace RestoRevenue.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class BaoCaoCuoiNgayController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public BaoCaoCuoiNgayController(
            ApplicationDbContext context)
        {
            _context = context;
        }

        // =====================================================
        // LẤY NHÂN VIÊN ĐANG ĐĂNG NHẬP
        // =====================================================

        private async Task<NhanVien?> LayNhanVienDangNhap()
        {
            var claim = User.FindFirstValue(
                ClaimTypes.NameIdentifier);

            if (!int.TryParse(claim, out var maTaiKhoan))
            {
                return null;
            }

            return await _context.NhanViens
                .Include(n => n.ChiNhanh)
                .FirstOrDefaultAsync(n =>
                    n.MaTaiKhoan == maTaiKhoan);
        }

        // =====================================================
        // KIỂM TRA QUYỀN TRUY CẬP CHI NHÁNH
        // =====================================================

        private async Task<bool> CoQuyenChiNhanh(
            int maChiNhanh)
        {
            if (User.IsInRole("ChuQuan"))
            {
                return true;
            }

            var nhanVien = await LayNhanVienDangNhap();

            return nhanVien != null &&
                   nhanVien.TrangThai &&
                   nhanVien.MaChiNhanh == maChiNhanh;
        }

        [Authorize(Roles = "ChuQuan,QuanLyChiNhanh")]
        [HttpGet("tong-hop/{maChiNhanh}")]
        public async Task<IActionResult> TongHop(int maChiNhanh, [FromQuery] DateTime? ngay)
        {
            if (!await CoQuyenChiNhanh(maChiNhanh)) return Forbid();
            if (!await _context.ChiNhanhs.AnyAsync(c => c.MaChiNhanh == maChiNhanh))
                return NotFound(new { message = "Không tìm thấy chi nhánh." });
            var start = (ngay ?? DateTime.Today).Date;
            var end = start.AddDays(1);
            var hoaDon = from h in _context.HoaDons
                         join d in _context.DonHangs on h.MaDonHang equals d.MaDonHang
                         where d.MaChiNhanh == maChiNhanh && h.TrangThai == "DaThanhToan"
                            && h.ThoiGianThanhToan >= start && h.ThoiGianThanhToan < end
                         select h;
            var doanhThu = await hoaDon.SumAsync(h => (decimal?)h.TongTien) ?? 0;
            var soHoaDon = await hoaDon.CountAsync();
            var soDonHang = await _context.DonHangs.CountAsync(d => d.MaChiNhanh == maChiNhanh && d.ThoiGianTao >= start && d.ThoiGianTao < end);
            var chiPhiNhapKho = await _context.PhieuNhaps.Where(p => p.MaChiNhanh == maChiNhanh && p.NgayNhap >= start && p.NgayNhap < end && p.TrangThai == "DaNhap").SumAsync(p => (decimal?)p.TongTien) ?? 0;
            var theoCa = await hoaDon.GroupBy(h => h.MaCa).Select(g => new { MaCa = g.Key, DoanhThu = g.Sum(h => h.TongTien), SoHoaDon = g.Count() }).OrderBy(g => g.MaCa).ToListAsync();
            var monBan = await (from h in hoaDon
                                join ct in _context.ChiTietDonHangs on h.MaDonHang equals ct.MaDonHang
                                join m in _context.MonAns on ct.MaMon equals m.MaMon
                                group ct by new { m.MaMon, m.TenMon } into g
                                select new { g.Key.MaMon, g.Key.TenMon, SoLuong = g.Sum(ct => ct.SoLuong), DoanhThu = g.Sum(ct => ct.SoLuong * ct.DonGia) }).OrderByDescending(m => m.SoLuong).ToListAsync();
            return Ok(new { Ngay = start.ToString("yyyy-MM-dd"), NgayHienTai = DateTime.Today.ToString("yyyy-MM-dd"), DoanhThu = doanhThu, SoHoaDon = soHoaDon, SoDonHang = soDonHang, ChiPhiNhapKho = chiPhiNhapKho, TheoCa = theoCa, MonBan = monBan });
        }

        // =====================================================
        // TẠO BÁO CÁO CUỐI NGÀY
        // POST: api/BaoCaoCuoiNgay
        // =====================================================

        [Authorize(
            Roles = "ChuQuan,QuanLyChiNhanh")]
        [HttpPost]
        public async Task<IActionResult> Create(
            [FromBody] TaoBaoCaoCuoiNgayDTO dto)
        {
            var nhanVien =
                await LayNhanVienDangNhap();

            if (nhanVien == null ||
                !nhanVien.TrangThai)
            {
                return BadRequest(new
                {
                    message =
                        "Không xác định được nhân viên hoạt động."
                });
            }

            if (nhanVien.ChiNhanh == null ||
                !nhanVien.ChiNhanh.TrangThai)
            {
                return BadRequest(new
                {
                    message =
                        "Chi nhánh không tồn tại hoặc đã ngừng hoạt động."
                });
            }

            var batDauNgay =
                DateTime.Today;

            var ketThucNgay =
                batDauNgay.AddDays(1);

            // Không tạo trùng báo cáo
            // cùng chi nhánh, cùng ngày
            var daCoBaoCao =
                await _context.BaoCaoCuoiNgays
                    .AnyAsync(b =>
                        b.MaChiNhanh ==
                            nhanVien.MaChiNhanh &&
                        b.NgayBaoCao >=
                            batDauNgay &&
                        b.NgayBaoCao <
                            ketThucNgay);

            if (daCoBaoCao)
            {
                return BadRequest(new
                {
                    message =
                        "Chi nhánh đã có báo cáo cuối ngày hôm nay."
                });
            }

            // =================================================
            // DOANH THU THỰC TẾ
            // Chỉ tính hóa đơn đã thanh toán
            // =================================================

            var doanhThu = await (
                from h in _context.HoaDons
                join d in _context.DonHangs
                    on h.MaDonHang
                    equals d.MaDonHang
                where
                    d.MaChiNhanh ==
                        nhanVien.MaChiNhanh &&
                    h.TrangThai ==
                        "DaThanhToan" &&
                    h.ThoiGianThanhToan >=
                        batDauNgay &&
                    h.ThoiGianThanhToan <
                        ketThucNgay
                select (decimal?)h.TongTien
            ).SumAsync() ?? 0;

            // =================================================
            // SỐ ĐƠN HÀNG TRONG NGÀY
            // =================================================

            var soDonHang =
                await _context.DonHangs
                    .CountAsync(d =>
                        d.MaChiNhanh ==
                            nhanVien.MaChiNhanh &&
                        d.ThoiGianTao >=
                            batDauNgay &&
                        d.ThoiGianTao <
                            ketThucNgay);

            var baoCao =
                new BaoCaoCuoiNgay
                {
                    MaChiNhanh =
                        nhanVien.MaChiNhanh,

                    MaNhanVien =
                        nhanVien.MaNhanVien,

                    NgayBaoCao =
                        DateTime.Now,

                    DoanhThu =
                        doanhThu,

                    SoDonHang =
                        soDonHang,

                    NoiDung =
                        dto.NoiDung?.Trim(),

                    TrangThai =
                        "DaTao"
                };

            _context.BaoCaoCuoiNgays.Add(
                baoCao);

            await _context.SaveChangesAsync();

            return Ok(new
            {
                message =
                    "Tạo báo cáo cuối ngày thành công.",

                maBaoCao =
                    baoCao.MaBaoCao,

                doanhThu =
                    baoCao.DoanhThu,

                soDonHang =
                    baoCao.SoDonHang
            });
        }

        // =====================================================
        // DANH SÁCH BÁO CÁO THEO CHI NHÁNH
        // GET: api/BaoCaoCuoiNgay/chi-nhanh/1
        // =====================================================

        [Authorize(
            Roles = "ChuQuan,QuanLyChiNhanh")]
        [HttpGet("chi-nhanh/{maChiNhanh}")]
        public async Task<IActionResult> GetTheoChiNhanh(
            int maChiNhanh)
        {
            if (!await CoQuyenChiNhanh(maChiNhanh))
            {
                return Forbid();
            }

            var chiNhanhTonTai =
                await _context.ChiNhanhs
                    .AnyAsync(c =>
                        c.MaChiNhanh == maChiNhanh);

            if (!chiNhanhTonTai)
            {
                return NotFound(new
                {
                    message =
                        "Không tìm thấy chi nhánh."
                });
            }

            var danhSach =
                await _context.BaoCaoCuoiNgays
                    .Where(b =>
                        b.MaChiNhanh ==
                            maChiNhanh)
                    .OrderByDescending(b =>
                        b.NgayBaoCao)
                    .Select(b =>
                        new BaoCaoCuoiNgayResponseDTO
                        {
                            MaBaoCao =
                                b.MaBaoCao,

                            MaChiNhanh =
                                b.MaChiNhanh,

                            TenChiNhanh =
                                b.ChiNhanh != null
                                    ? b.ChiNhanh.TenChiNhanh
                                    : string.Empty,

                            MaNhanVien =
                                b.MaNhanVien,

                            HoTenNhanVien =
                                b.NhanVien != null
                                    ? b.NhanVien.HoTen
                                    : string.Empty,

                            NgayBaoCao =
                                b.NgayBaoCao,

                            DoanhThu =
                                b.DoanhThu,

                            SoDonHang =
                                b.SoDonHang,

                            NoiDung =
                                b.NoiDung,

                            TrangThai =
                                b.TrangThai
                        })
                    .ToListAsync();

            return Ok(danhSach);
        }

        // =====================================================
        // CHI TIẾT BÁO CÁO
        // GET: api/BaoCaoCuoiNgay/1
        // =====================================================

        [Authorize(
            Roles = "ChuQuan,QuanLyChiNhanh")]
        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(
            int id)
        {
            var baoCao =
                await _context.BaoCaoCuoiNgays
                    .Where(b =>
                        b.MaBaoCao == id)
                    .Select(b =>
                        new BaoCaoCuoiNgayResponseDTO
                        {
                            MaBaoCao =
                                b.MaBaoCao,

                            MaChiNhanh =
                                b.MaChiNhanh,

                            TenChiNhanh =
                                b.ChiNhanh != null
                                    ? b.ChiNhanh.TenChiNhanh
                                    : string.Empty,

                            MaNhanVien =
                                b.MaNhanVien,

                            HoTenNhanVien =
                                b.NhanVien != null
                                    ? b.NhanVien.HoTen
                                    : string.Empty,

                            NgayBaoCao =
                                b.NgayBaoCao,

                            DoanhThu =
                                b.DoanhThu,

                            SoDonHang =
                                b.SoDonHang,

                            NoiDung =
                                b.NoiDung,

                            TrangThai =
                                b.TrangThai
                        })
                    .FirstOrDefaultAsync();

            if (baoCao == null)
            {
                return NotFound(new
                {
                    message =
                        "Không tìm thấy báo cáo cuối ngày."
                });
            }

            if (!await CoQuyenChiNhanh(
                baoCao.MaChiNhanh))
            {
                return Forbid();
            }

            return Ok(baoCao);
        }
    }
}