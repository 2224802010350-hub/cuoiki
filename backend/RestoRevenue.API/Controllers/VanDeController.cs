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
    public class VanDeController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public VanDeController(ApplicationDbContext context)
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
        // THÔNG TIN NHÂN VIÊN VÀ DANH SÁCH BÀN
        // ==========================================

        [HttpGet("thong-tin-ghi-nhan")]
        public async Task<IActionResult> GetThongTinGhiNhan()
        {
            var nv = await LayNhanVienDangNhap();

            if (nv == null || !nv.TrangThai)
                return BadRequest(new
                {
                    message = "Không xác định được nhân viên hoạt động."
                });

            if (nv.ChiNhanh == null ||
                !nv.ChiNhanh.TrangThai)
                return BadRequest(new
                {
                    message = "Chi nhánh đang ngừng hoạt động."
                });

            var danhSachBan = await _context.Bans
                .AsNoTracking()
                .Where(b => b.MaChiNhanh == nv.MaChiNhanh)
                .OrderBy(b => b.MaBan)
                .Select(b => new
                {
                    b.MaBan,
                    b.TenBan,
                    b.TrangThai
                })
                .ToListAsync();

            return Ok(new
            {
                maNhanVien = nv.MaNhanVien,
                hoTenNhanVien = nv.HoTen,
                maChiNhanh = nv.MaChiNhanh,
                tenChiNhanh = nv.ChiNhanh.TenChiNhanh,
                thoiGianHienTai = ThoiGianSuViec.GioVietNam(),
                danhSachBan
            });
        }

        // ==========================================
        // GHI NHẬN VẤN ĐỀ
        // ==========================================

        [HttpPost]
        public async Task<IActionResult> Create(
            [FromBody] TaoVanDeDTO dto)
        {
            var nv = await LayNhanVienDangNhap();

            if (nv == null || !nv.TrangThai)
                return BadRequest(new
                {
                    message = "Không xác định được nhân viên hoạt động."
                });

            if (nv.ChiNhanh == null ||
                !nv.ChiNhanh.TrangThai)
                return BadRequest(new
                {
                    message = "Chi nhánh đang ngừng hoạt động."
                });

            if (string.IsNullOrWhiteSpace(dto.LoaiVanDe) ||
                string.IsNullOrWhiteSpace(dto.MoTa))
                return BadRequest(new
                {
                    message = "Vui lòng nhập đầy đủ loại và mô tả vấn đề."
                });

            if (dto.MaBan.HasValue)
            {
                var hopLe = await _context.Bans
                    .AnyAsync(b =>
                        b.MaBan == dto.MaBan.Value &&
                        b.MaChiNhanh == nv.MaChiNhanh);

                if (!hopLe)
                    return BadRequest(new
                    {
                        message = "Bàn không thuộc chi nhánh của bạn."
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

            var vanDe = new VanDe
            {
                MaChiNhanh = nv.MaChiNhanh,
                MaNhanVien = nv.MaNhanVien,
                MaBan = dto.MaBan,

                ThoiGian = DateTime.Now,
                ThoiGianBatDau = dto.ThoiGianBatDau,
                ThoiGianKetThuc = dto.ThoiGianKetThuc,

                LoaiVanDe = dto.LoaiVanDe.Trim(),
                MoTa = dto.MoTa.Trim(),

                HuongXuLy = null,
                TrangThai = "Moi"
            };

            _context.VanDes.Add(vanDe);

            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "Ghi nhận vấn đề thành công.",
                maVanDe = vanDe.MaVanDe,
                maBan = vanDe.MaBan,
                thoiGian = vanDe.ThoiGian,
                thoiGianBatDau = vanDe.ThoiGianBatDau,
                thoiGianKetThuc = vanDe.ThoiGianKetThuc
            });
        }

        // ==========================================
        // API MỚI: VẤN ĐỀ CỦA TÔI
        // GET: api/VanDe/cua-toi
        // ==========================================

        [HttpGet("cua-toi")]
        public async Task<IActionResult> GetCuaToi()
        {
            var nv = await LayNhanVienDangNhap();

            if (nv == null || !nv.TrangThai)
                return Forbid();

            var danhSach = await _context.VanDes
                .AsNoTracking()
                .Where(v => v.MaNhanVien == nv.MaNhanVien)
                .OrderByDescending(v => v.ThoiGian)
                .ThenByDescending(v => v.MaVanDe)
                .Select(v => new
                {
                    v.MaVanDe,
                    v.MaChiNhanh,
                    v.MaNhanVien,

                    HoTenNhanVien = v.NhanVien != null
                        ? v.NhanVien.HoTen
                        : string.Empty,

                    TenChiNhanh = v.ChiNhanh != null
                        ? v.ChiNhanh.TenChiNhanh
                        : string.Empty,

                    v.MaBan,

                    TenBan = v.Ban != null
                        ? v.Ban.TenBan
                        : null,

                    v.ThoiGian,
                    v.ThoiGianBatDau,
                    v.ThoiGianKetThuc,

                    v.LoaiVanDe,
                    v.MoTa,
                    v.HuongXuLy,
                    v.TrangThai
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

            var danhSach = await _context.VanDes
                .AsNoTracking()
                .Where(v => v.MaChiNhanh == maChiNhanh)
                .OrderByDescending(v => v.ThoiGian)
                .ThenByDescending(v => v.MaVanDe)
                .Select(v => new
                {
                    v.MaVanDe,
                    v.MaChiNhanh,
                    v.MaNhanVien,

                    HoTenNhanVien = v.NhanVien != null
                        ? v.NhanVien.HoTen
                        : string.Empty,

                    TenChiNhanh = v.ChiNhanh != null
                        ? v.ChiNhanh.TenChiNhanh
                        : string.Empty,

                    v.MaBan,

                    TenBan = v.Ban != null
                        ? v.Ban.TenBan
                        : null,

                    v.ThoiGian,
                    v.ThoiGianBatDau,
                    v.ThoiGianKetThuc,

                    v.LoaiVanDe,
                    v.MoTa,
                    v.HuongXuLy,
                    v.TrangThai
                })
                .ToListAsync();

            return Ok(danhSach);
        }

        // ==========================================
        // QUẢN LÝ PHẢN HỒI VÀ XỬ LÝ VẤN ĐỀ
        // ==========================================

        [Authorize(Roles = "ChuQuan,QuanLyChiNhanh")]
        [HttpPatch("{id}/xu-ly")]
        public async Task<IActionResult> XuLy(
            int id,
            [FromBody] XuLyVanDeDTO dto)
        {
            var vanDe = await _context.VanDes
                .FirstOrDefaultAsync(v => v.MaVanDe == id);

            if (vanDe == null)
                return NotFound(new
                {
                    message = "Không tìm thấy vấn đề."
                });

            if (!await CoQuyenChiNhanh(vanDe.MaChiNhanh))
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

            vanDe.HuongXuLy = dto.HuongXuLy.Trim();
            vanDe.TrangThai = trangThai;

            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "Cập nhật xử lý vấn đề thành công.",
                maVanDe = vanDe.MaVanDe,
                huongXuLy = vanDe.HuongXuLy,
                trangThai = vanDe.TrangThai
            });
        }
    }

    // ==========================================
    // KIỂM TRA THỜI GIAN DÙNG CHUNG
    // ==========================================

    internal static class ThoiGianSuViec
    {
        public static DateTime GioVietNam()
        {
            return DateTime.SpecifyKind(
                DateTime.UtcNow.AddHours(7),
                DateTimeKind.Unspecified);
        }

        public static string? KiemTra(
            DateTime? batDau,
            DateTime? ketThuc)
        {
            if (!batDau.HasValue &&
                !ketThuc.HasValue)
                return null;

            if (!batDau.HasValue ||
                !ketThuc.HasValue)
                return "Vui lòng nhập đầy đủ khung giờ xảy ra.";

            if (batDau.Value.Kind != DateTimeKind.Unspecified ||
                ketThuc.Value.Kind != DateTimeKind.Unspecified)
                return "Vui lòng gửi thời gian địa phương Việt Nam.";

            if (ketThuc.Value < batDau.Value)
                return "Thời gian kết thúc không được trước thời gian bắt đầu.";

            var now = GioVietNam();

            if (batDau.Value > now ||
                ketThuc.Value > now)
                return "Thời gian xảy ra không được ở tương lai.";

            return null;
        }
    }
}