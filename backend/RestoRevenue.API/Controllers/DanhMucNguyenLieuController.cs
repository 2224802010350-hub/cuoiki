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
    public class DanhMucNguyenLieuController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public DanhMucNguyenLieuController(
            ApplicationDbContext context)
        {
            _context = context;
        }

        [HttpGet]
        public async Task<IActionResult> GetAll()
        {
            var danhSach = await _context.DanhMucNguyenLieus
                .AsNoTracking()
                .OrderBy(d => d.MaDanhMucNguyenLieu)
                .Select(d => new
                {
                    d.MaDanhMucNguyenLieu,
                    d.TenDanhMuc,
                    d.MoTa,
                    d.TrangThai,

                    SoNguyenLieu = _context.NguyenLieus
                        .Count(n =>
                            n.MaDanhMucNguyenLieu ==
                            d.MaDanhMucNguyenLieu)
                })
                .ToListAsync();

            return Ok(danhSach);
        }

        [Authorize(Roles = "ChuQuan")]
        [HttpPost]
        public async Task<IActionResult> Create(
            TaoDanhMucNguyenLieuDTO dto)
        {
            var ten = dto.TenDanhMuc.Trim();

            if (string.IsNullOrWhiteSpace(ten))
            {
                return BadRequest(new
                {
                    message = "Tên danh mục không được để trống."
                });
            }

            if (await _context.DanhMucNguyenLieus
                .AnyAsync(d => d.TenDanhMuc == ten))
            {
                return BadRequest(new
                {
                    message = "Danh mục đã tồn tại."
                });
            }

            var danhMuc = new DanhMucNguyenLieu
            {
                TenDanhMuc = ten,
                MoTa = dto.MoTa?.Trim(),
                TrangThai = true
            };

            _context.DanhMucNguyenLieus.Add(danhMuc);
            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "Thêm danh mục thành công.",
                maDanhMucNguyenLieu =
                    danhMuc.MaDanhMucNguyenLieu
            });
        }

        [Authorize(Roles = "ChuQuan")]
        [HttpPut("{id}")]
        public async Task<IActionResult> Update(
            int id,
            CapNhatDanhMucNguyenLieuDTO dto)
        {
            var danhMuc = await _context
                .DanhMucNguyenLieus.FindAsync(id);

            if (danhMuc == null)
            {
                return NotFound(new
                {
                    message = "Không tìm thấy danh mục."
                });
            }

            var ten = dto.TenDanhMuc.Trim();

            if (string.IsNullOrWhiteSpace(ten))
            {
                return BadRequest(new
                {
                    message = "Tên danh mục không được để trống."
                });
            }

            if (await _context.DanhMucNguyenLieus
                .AnyAsync(d =>
                    d.TenDanhMuc == ten &&
                    d.MaDanhMucNguyenLieu != id))
            {
                return BadRequest(new
                {
                    message = "Tên danh mục đã tồn tại."
                });
            }

            if (!dto.TrangThai &&
                await _context.NguyenLieus.AnyAsync(n =>
                    n.MaDanhMucNguyenLieu == id &&
                    n.TrangThai))
            {
                return BadRequest(new
                {
                    message =
                        "Danh mục vẫn còn nguyên liệu đang sử dụng."
                });
            }

            danhMuc.TenDanhMuc = ten;
            danhMuc.MoTa = dto.MoTa?.Trim();
            danhMuc.TrangThai = dto.TrangThai;

            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "Cập nhật danh mục thành công."
            });
        }
    }
}