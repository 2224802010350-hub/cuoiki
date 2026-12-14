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
    public class PhanAnhKhachHangController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public PhanAnhKhachHangController(
            ApplicationDbContext context)
        {
            _context = context;
        }

        private async Task<NhanVien?> LayNhanVienDangNhap()
        {
            var claim = User.FindFirstValue(
                ClaimTypes.NameIdentifier);

            if (!int.TryParse(claim, out var maTaiKhoan))
                return null;

            return await _context.NhanViens
                .Include(n => n.ChiNhanh)
                .FirstOrDefaultAsync(n =>
                    n.MaTaiKhoan == maTaiKhoan);
        }

        private async Task<bool> CoQuyenChiNhanh(
            int maChiNhanh)
        {
            if (User.IsInRole("ChuQuan"))
                return true;

            var nv = await LayNhanVienDangNhap();

            return nv != null &&
                   nv.TrangThai &&
                   nv.MaChiNhanh == maChiNhanh;
        }

        // ==========================================
        // GHI NHẬN PHẢN ÁNH
        // ==========================================

        [HttpPost("chi-nhanh/{maChiNhanh}")]
        public async Task<IActionResult> Create(
            int maChiNhanh,
            [FromBody] TaoPhanAnhKhachHangDTO dto)
        {
            if (!await CoQuyenChiNhanh(maChiNhanh))
                return Forbid();

            var nv = await LayNhanVienDangNhap();

            if (!User.IsInRole("ChuQuan") &&
                (nv == null || !nv.TrangThai))
                return Forbid();

            var chiNhanh = await _context.ChiNhanhs
                .FirstOrDefaultAsync(c =>
                    c.MaChiNhanh == maChiNhanh);

            if (chiNhanh == null || !chiNhanh.TrangThai)
                return BadRequest(new
                {
                    message = "Chi nhánh không tồn tại hoặc đã ngừng hoạt động."
                });

            if (string.IsNullOrWhiteSpace(dto.LoaiPhanAnh) ||
                string.IsNullOrWhiteSpace(dto.NoiDung))
                return BadRequest(new
                {
                    message = "Vui lòng nhập đầy đủ loại và nội dung phản ánh."
                });

            if (dto.MucDanhGia.HasValue &&
                (dto.MucDanhGia < 1 || dto.MucDanhGia > 5))
                return BadRequest(new
                {
                    message = "Mức đánh giá phải từ 1 đến 5."
                });

            if (dto.MaBan.HasValue)
            {
                var hopLe = await _context.Bans
                    .AnyAsync(b =>
                        b.MaBan == dto.MaBan.Value &&
                        b.MaChiNhanh == maChiNhanh);

                if (!hopLe)
                    return BadRequest(new
                    {
                        message = "Bàn không thuộc chi nhánh."
                    });
            }

            var loiThoiGian = ThoiGianSuViec.KiemTra(
                dto.ThoiGianBatDau,
                dto.ThoiGianKetThuc);

            if (loiThoiGian != null)
                return BadRequest(new
                {
                    message = loiThoiGian
                });

            var phanAnh = new PhanAnhKhachHang
            {
                MaChiNhanh = maChiNhanh,

                // Lấy nhân viên từ tài khoản đăng nhập.
                // Không nhận mã nhân viên từ Frontend.
                MaNhanVien =
                    nv != null &&
                    nv.TrangThai &&
                    nv.MaChiNhanh == maChiNhanh
                        ? nv.MaNhanVien
                        : null,

                MaBan = dto.MaBan,

                ThoiGian = DateTime.Now,
                ThoiGianBatDau = dto.ThoiGianBatDau,
                ThoiGianKetThuc = dto.ThoiGianKetThuc,

                LoaiPhanAnh = dto.LoaiPhanAnh.Trim(),
                NoiDung = dto.NoiDung.Trim(),
                MucDanhGia = dto.MucDanhGia,

                HuongXuLy = null,
                TrangThai = "Moi"
            };

            _context.PhanAnhKhachHangs.Add(phanAnh);

            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "Ghi nhận phản ánh khách hàng thành công.",
                maPhanAnh = phanAnh.MaPhanAnh,
                maBan = phanAnh.MaBan,
                maNhanVien = phanAnh.MaNhanVien,
                thoiGian = phanAnh.ThoiGian,
                thoiGianBatDau = phanAnh.ThoiGianBatDau,
                thoiGianKetThuc = phanAnh.ThoiGianKetThuc
            });
        }

        // ==========================================
        // API MỚI: PHẢN ÁNH CỦA TÔI
        // GET: api/PhanAnhKhachHang/cua-toi
        // ==========================================

        [HttpGet("cua-toi")]
        public async Task<IActionResult> GetCuaToi()
        {
            var nv = await LayNhanVienDangNhap();

            if (nv == null || !nv.TrangThai)
                return Forbid();

            var danhSach = await _context.PhanAnhKhachHangs
                .AsNoTracking()
                .Where(p => p.MaNhanVien == nv.MaNhanVien)
                .OrderByDescending(p => p.ThoiGian)
                .ThenByDescending(p => p.MaPhanAnh)
                .Select(p => new
                {
                    p.MaPhanAnh,
                    p.MaChiNhanh,
                    p.MaNhanVien,

                    HoTenNhanVien = p.NhanVien != null
                        ? p.NhanVien.HoTen
                        : string.Empty,

                    TenChiNhanh = p.ChiNhanh != null
                        ? p.ChiNhanh.TenChiNhanh
                        : string.Empty,

                    p.MaBan,

                    TenBan = p.Ban != null
                        ? p.Ban.TenBan
                        : null,

                    p.ThoiGian,
                    p.ThoiGianBatDau,
                    p.ThoiGianKetThuc,

                    p.LoaiPhanAnh,
                    p.NoiDung,
                    p.MucDanhGia,
                    p.HuongXuLy,
                    p.TrangThai
                })
                .ToListAsync();

            return Ok(danhSach);
        }

        // ==========================================
        // DANH SÁCH THEO CHI NHÁNH
        // ==========================================

        [Authorize(Roles = "ChuQuan,QuanLyChiNhanh")]
        [HttpGet("chi-nhanh/{maChiNhanh}")]
        public async Task<IActionResult> GetTheoChiNhanh(
            int maChiNhanh)
        {
            if (!await CoQuyenChiNhanh(maChiNhanh))
                return Forbid();

            if (!await _context.ChiNhanhs.AnyAsync(
                c => c.MaChiNhanh == maChiNhanh))
                return NotFound(new
                {
                    message = "Không tìm thấy chi nhánh."
                });

            var danhSach = await _context.PhanAnhKhachHangs
                .AsNoTracking()
                .Where(p => p.MaChiNhanh == maChiNhanh)
                .OrderByDescending(p => p.ThoiGian)
                .ThenByDescending(p => p.MaPhanAnh)
                .Select(p => new
                {
                    p.MaPhanAnh,
                    p.MaChiNhanh,
                    p.MaNhanVien,

                    HoTenNhanVien = p.NhanVien != null
                        ? p.NhanVien.HoTen
                        : string.Empty,

                    TenChiNhanh = p.ChiNhanh != null
                        ? p.ChiNhanh.TenChiNhanh
                        : string.Empty,

                    p.MaBan,

                    TenBan = p.Ban != null
                        ? p.Ban.TenBan
                        : null,

                    p.ThoiGian,
                    p.ThoiGianBatDau,
                    p.ThoiGianKetThuc,

                    p.LoaiPhanAnh,
                    p.NoiDung,
                    p.MucDanhGia,
                    p.HuongXuLy,
                    p.TrangThai
                })
                .ToListAsync();

            return Ok(danhSach);
        }

        // ==========================================
        // QUẢN LÝ PHẢN HỒI KHÁCH HÀNG
        // ==========================================

        [Authorize(Roles = "ChuQuan,QuanLyChiNhanh")]
        [HttpPatch("{id}/xu-ly")]
        public async Task<IActionResult> XuLy(
            int id,
            [FromBody] XuLyPhanAnhDTO dto)
        {
            var phanAnh = await _context.PhanAnhKhachHangs
                .FirstOrDefaultAsync(p => p.MaPhanAnh == id);

            if (phanAnh == null)
                return NotFound(new
                {
                    message = "Không tìm thấy phản ánh."
                });

            if (!await CoQuyenChiNhanh(phanAnh.MaChiNhanh))
                return Forbid();

            var trangThai = dto.TrangThai.Trim();

            if (trangThai != "DangXuLy" &&
                trangThai != "DaXuLy")
                return BadRequest(new
                {
                    message = "Trạng thái không hợp lệ."
                });

            if (string.IsNullOrWhiteSpace(dto.HuongXuLy))
                return BadRequest(new
                {
                    message = "Vui lòng nhập nội dung phản hồi."
                });

            phanAnh.HuongXuLy = dto.HuongXuLy.Trim();
            phanAnh.TrangThai = trangThai;

            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "Cập nhật xử lý phản ánh thành công.",
                maPhanAnh = phanAnh.MaPhanAnh,
                huongXuLy = phanAnh.HuongXuLy,
                trangThai = phanAnh.TrangThai
            });
        }
    }
}