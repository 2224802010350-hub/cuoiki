
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using RestoRevenue.API.Data;
using RestoRevenue.API.Models;
using RestoRevenue.API.DTOs;


namespace RestoRevenue.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize(Roles = "ChuQuan,QuanLyChiNhanh")]
    public class NhaCungCapController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public NhaCungCapController(
            ApplicationDbContext context)
        {
            _context = context;
        }

        // =====================================================
        // LẤY DANH SÁCH NHÀ CUNG CẤP
        // GET: api/NhaCungCap
        // =====================================================

        [HttpGet]
        public async Task<IActionResult> GetAll()
        {
            var danhSach = await _context.NhaCungCaps
                .AsNoTracking()
                .OrderBy(n => n.TenNhaCungCap)
                .Select(n => new
                {
                    n.MaNhaCungCap,
                    n.TenNhaCungCap,
                    n.DiaChi,
                    n.SoDienThoai,
                    n.Email,
                    n.TrangThai,
                    n.NgayTao
                })
                .ToListAsync();

            return Ok(danhSach);
        }

        // =====================================================
        // LẤY CHI TIẾT NHÀ CUNG CẤP
        // GET: api/NhaCungCap/1
        // =====================================================

        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(int id)
        {
            var nhaCungCap = await _context.NhaCungCaps
                .AsNoTracking()
                .Where(n => n.MaNhaCungCap == id)
                .Select(n => new
                {
                    n.MaNhaCungCap,
                    n.TenNhaCungCap,
                    n.DiaChi,
                    n.SoDienThoai,
                    n.Email,
                    n.TrangThai,
                    n.NgayTao
                })
                .FirstOrDefaultAsync();

            if (nhaCungCap == null)
            {
                return NotFound(new
                {
                    message =
                        "Không tìm thấy nhà cung cấp."
                });
            }

            return Ok(nhaCungCap);
        }

        // =====================================================
        // TẠO NHÀ CUNG CẤP
        // POST: api/NhaCungCap
        // =====================================================

        [Authorize(Roles = "ChuQuan")]
        [HttpPost]
        public async Task<IActionResult> Create(
            [FromBody] TaoNhaCungCapDTO dto)
        {
            var ten = dto.TenNhaCungCap.Trim();

            if (string.IsNullOrWhiteSpace(ten))
            {
                return BadRequest(new
                {
                    message =
                        "Tên nhà cung cấp không được để trống."
                });
            }

            var daTonTai = await _context.NhaCungCaps
                .AnyAsync(n => n.TenNhaCungCap == ten);

            if (daTonTai)
            {
                return BadRequest(new
                {
                    message =
                        "Tên nhà cung cấp đã tồn tại."
                });
            }

            var nhaCungCap = new NhaCungCap
            {
                TenNhaCungCap = ten,
                DiaChi = dto.DiaChi?.Trim(),
                SoDienThoai = dto.SoDienThoai?.Trim(),
                Email = dto.Email?.Trim(),
                TrangThai = true,
                NgayTao = DateTime.Now
            };

            _context.NhaCungCaps.Add(nhaCungCap);

            await _context.SaveChangesAsync();

            return CreatedAtAction(
                nameof(GetById),
                new { id = nhaCungCap.MaNhaCungCap },
                new
                {
                    message =
                        "Tạo nhà cung cấp thành công.",

                    maNhaCungCap =
                        nhaCungCap.MaNhaCungCap
                });
        }

        // =====================================================
        // CẬP NHẬT NHÀ CUNG CẤP
        // PUT: api/NhaCungCap/1
        // =====================================================

        [Authorize(Roles = "ChuQuan")]
        [HttpPut("{id}")]
        public async Task<IActionResult> Update(
            int id,
            [FromBody] CapNhatNhaCungCapDTO dto)
        {
            var nhaCungCap = await _context.NhaCungCaps
                .FirstOrDefaultAsync(n =>
                    n.MaNhaCungCap == id);

            if (nhaCungCap == null)
            {
                return NotFound(new
                {
                    message =
                        "Không tìm thấy nhà cung cấp."
                });
            }

            var ten = dto.TenNhaCungCap.Trim();

            if (string.IsNullOrWhiteSpace(ten))
            {
                return BadRequest(new
                {
                    message =
                        "Tên nhà cung cấp không được để trống."
                });
            }

            var trungTen = await _context.NhaCungCaps
                .AnyAsync(n =>
                    n.TenNhaCungCap == ten &&
                    n.MaNhaCungCap != id);

            if (trungTen)
            {
                return BadRequest(new
                {
                    message =
                        "Tên nhà cung cấp đã tồn tại."
                });
            }

            nhaCungCap.TenNhaCungCap = ten;
            nhaCungCap.DiaChi = dto.DiaChi?.Trim();
            nhaCungCap.SoDienThoai =
                dto.SoDienThoai?.Trim();
            nhaCungCap.Email = dto.Email?.Trim();
            nhaCungCap.TrangThai = dto.TrangThai;

            await _context.SaveChangesAsync();

            return Ok(new
            {
                message =
                    "Cập nhật nhà cung cấp thành công."
            });
        }

        // =====================================================
        // BẬT / TẮT TRẠNG THÁI NHÀ CUNG CẤP
        // PATCH: api/NhaCungCap/1/trang-thai
        // =====================================================

        [Authorize(Roles = "ChuQuan")]
        [HttpPatch("{id}/trang-thai")]
        public async Task<IActionResult> UpdateTrangThai(
            int id,
            [FromBody] bool trangThai)
        {
            var nhaCungCap = await _context.NhaCungCaps
                .FirstOrDefaultAsync(n =>
                    n.MaNhaCungCap == id);

            if (nhaCungCap == null)
            {
                return NotFound(new
                {
                    message =
                        "Không tìm thấy nhà cung cấp."
                });
            }

            nhaCungCap.TrangThai = trangThai;

            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = trangThai
                    ? "Đã kích hoạt nhà cung cấp."
                    : "Đã ngừng sử dụng nhà cung cấp."
            });
        }

        // =====================================================
        // DỮ LIỆU NHẬN TỪ FRONTEND
        // =====================================================

        
    }
}
