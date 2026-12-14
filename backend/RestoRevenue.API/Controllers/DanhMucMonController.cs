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
    public class DanhMucMonController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public DanhMucMonController(ApplicationDbContext context)
        {
            _context = context;
        }

        // =====================================================
        // LẤY DANH SÁCH DANH MỤC
        // GET: api/DanhMucMon
        // =====================================================

        [HttpGet]
        public async Task<IActionResult> GetAll()
        {
            var danhSach = await _context.DanhMucMons
                .OrderBy(dm => dm.TenDanhMuc)
                .Select(dm => new DanhMucMonResponseDTO
                {
                    MaDanhMuc = dm.MaDanhMuc,
                    TenDanhMuc = dm.TenDanhMuc,
                    MoTa = dm.MoTa,
                    TrangThai = dm.TrangThai
                })
                .ToListAsync();

            return Ok(danhSach);
        }


        // =====================================================
        // LẤY CHI TIẾT DANH MỤC
        // GET: api/DanhMucMon/1
        // =====================================================

        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(int id)
        {
            var danhMuc = await _context.DanhMucMons
                .Where(dm => dm.MaDanhMuc == id)
                .Select(dm => new DanhMucMonResponseDTO
                {
                    MaDanhMuc = dm.MaDanhMuc,
                    TenDanhMuc = dm.TenDanhMuc,
                    MoTa = dm.MoTa,
                    TrangThai = dm.TrangThai
                })
                .FirstOrDefaultAsync();

            if (danhMuc == null)
            {
                return NotFound(new
                {
                    message = "Không tìm thấy danh mục món."
                });
            }

            return Ok(danhMuc);
        }


        // =====================================================
        // TẠO DANH MỤC
        // Chỉ Chủ quán / Quản lý
        // POST: api/DanhMucMon
        // =====================================================

        [Authorize(Roles = "ChuQuan")]
        [HttpPost]
        public async Task<IActionResult> Create(
            [FromBody] TaoDanhMucMonDTO dto)
        {
            var tenDanhMuc = dto.TenDanhMuc.Trim();

            var daTonTai = await _context.DanhMucMons
                .AnyAsync(dm => dm.TenDanhMuc == tenDanhMuc);

            if (daTonTai)
            {
                return BadRequest(new
                {
                    message = "Tên danh mục đã tồn tại."
                });
            }

            var danhMuc = new DanhMucMon
            {
                TenDanhMuc = tenDanhMuc,
                MoTa = dto.MoTa?.Trim(),
                TrangThai = true
            };

            _context.DanhMucMons.Add(danhMuc);

            await _context.SaveChangesAsync();

            return CreatedAtAction(
                nameof(GetById),
                new { id = danhMuc.MaDanhMuc },
                new
                {
                    message = "Tạo danh mục món thành công.",
                    maDanhMuc = danhMuc.MaDanhMuc
                }
            );
        }


        // =====================================================
        // CẬP NHẬT DANH MỤC
        // PUT: api/DanhMucMon/1
        // =====================================================

        [Authorize(Roles = "ChuQuan")]
        [HttpPut("{id}")]
        public async Task<IActionResult> Update(
            int id,
            [FromBody] CapNhatDanhMucMonDTO dto)
        {
            var danhMuc = await _context.DanhMucMons
                .FirstOrDefaultAsync(dm => dm.MaDanhMuc == id);

            if (danhMuc == null)
            {
                return NotFound(new
                {
                    message = "Không tìm thấy danh mục món."
                });
            }

            var tenDanhMuc = dto.TenDanhMuc.Trim();

            var trungTen = await _context.DanhMucMons
                .AnyAsync(dm =>
                    dm.TenDanhMuc == tenDanhMuc &&
                    dm.MaDanhMuc != id
                );

            if (trungTen)
            {
                return BadRequest(new
                {
                    message = "Tên danh mục đã tồn tại."
                });
            }

            danhMuc.TenDanhMuc = tenDanhMuc;
            danhMuc.MoTa = dto.MoTa?.Trim();
            danhMuc.TrangThai = dto.TrangThai;

            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "Cập nhật danh mục món thành công."
            });
        }


        // =====================================================
        // BẬT / TẮT DANH MỤC
        // PATCH: api/DanhMucMon/1/trang-thai
        // =====================================================

        [Authorize(Roles = "ChuQuan")]
        [HttpPatch("{id}/trang-thai")]
        public async Task<IActionResult> UpdateTrangThai(
            int id,
            [FromBody] bool trangThai)
        {
            var danhMuc = await _context.DanhMucMons
                .FirstOrDefaultAsync(dm => dm.MaDanhMuc == id);

            if (danhMuc == null)
            {
                return NotFound(new
                {
                    message = "Không tìm thấy danh mục món."
                });
            }

            danhMuc.TrangThai = trangThai;

            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = trangThai
                    ? "Đã kích hoạt danh mục món."
                    : "Đã ngừng sử dụng danh mục món."
            });
        }
    }
}
