
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Linq.Expressions;
using RestoRevenue.API.Data;
using RestoRevenue.API.DTOs;
using RestoRevenue.API.Models;

namespace RestoRevenue.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class NguyenLieuController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public NguyenLieuController(
            ApplicationDbContext context)
        {
            _context = context;
        }

        private static readonly Expression<
            Func<NguyenLieu, NguyenLieuResponseDTO>>
            Selector = n => new NguyenLieuResponseDTO
            {
                MaNguyenLieu = n.MaNguyenLieu,
                TenNguyenLieu = n.TenNguyenLieu,
                DonViTinh = n.DonViTinh,
                TrangThai = n.TrangThai,
                NgayTao = n.NgayTao,

                MaDanhMucNguyenLieu =
                    n.MaDanhMucNguyenLieu,

                TenDanhMucNguyenLieu =
                    n.DanhMucNguyenLieu != null
                        ? n.DanhMucNguyenLieu.TenDanhMuc
                        : "Chưa phân loại"
            };

        [HttpGet]
        public async Task<IActionResult> GetAll()
        {
            return Ok(await _context.NguyenLieus
                .AsNoTracking()
                .OrderBy(n => n.MaDanhMucNguyenLieu)
                .ThenBy(n => n.TenNguyenLieu)
                .Select(Selector)
                .ToListAsync());
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(int id)
        {
            var nguyenLieu = await _context.NguyenLieus
                .Where(n => n.MaNguyenLieu == id)
                .Select(Selector)
                .FirstOrDefaultAsync();

            if (nguyenLieu == null)
            {
                return NotFound(new
                {
                    message = "Không tìm thấy nguyên liệu."
                });
            }

            return Ok(nguyenLieu);
        }

        private async Task<bool> DanhMucHopLe(int? id)
        {
            if (!id.HasValue)
                return false;

            return await _context.DanhMucNguyenLieus
                .AnyAsync(d =>
                    d.MaDanhMucNguyenLieu == id.Value &&
                    d.TrangThai);
        }

        [Authorize(Roles = "ChuQuan")]
        [HttpPost]
        public async Task<IActionResult> Create(
            [FromBody] TaoNguyenLieuDTO dto)
        {
            var ten = dto.TenNguyenLieu.Trim();
            var donVi = dto.DonViTinh.Trim();

            if (string.IsNullOrWhiteSpace(ten) ||
                string.IsNullOrWhiteSpace(donVi))
            {
                return BadRequest(new
                {
                    message = "Tên và đơn vị tính không được để trống."
                });
            }

            if (!await DanhMucHopLe(
                dto.MaDanhMucNguyenLieu))
            {
                return BadRequest(new
                {
                    message = "Vui lòng chọn danh mục đang hoạt động."
                });
            }

            if (await _context.NguyenLieus.AnyAsync(n =>
                n.TenNguyenLieu == ten))
            {
                return BadRequest(new
                {
                    message = "Nguyên liệu đã tồn tại."
                });
            }

            var nguyenLieu = new NguyenLieu
            {
                TenNguyenLieu = ten,
                DonViTinh = donVi,
                MaDanhMucNguyenLieu =
                    dto.MaDanhMucNguyenLieu,
                TrangThai = true,
                NgayTao = DateTime.Now
            };

            _context.NguyenLieus.Add(nguyenLieu);
            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "Tạo nguyên liệu thành công.",
                maNguyenLieu = nguyenLieu.MaNguyenLieu
            });
        }

        [Authorize(Roles = "ChuQuan")]
        [HttpPut("{id}")]
        public async Task<IActionResult> Update(
            int id,
            [FromBody] CapNhatNguyenLieuDTO dto)
        {
            var n = await _context.NguyenLieus
                .FindAsync(id);

            if (n == null)
            {
                return NotFound(new
                {
                    message = "Không tìm thấy nguyên liệu."
                });
            }

            var ten = dto.TenNguyenLieu.Trim();
            var donVi = dto.DonViTinh.Trim();

            if (string.IsNullOrWhiteSpace(ten) ||
                string.IsNullOrWhiteSpace(donVi))
            {
                return BadRequest(new
                {
                    message = "Tên và đơn vị tính không được để trống."
                });
            }

            if (dto.TrangThai &&
                !await DanhMucHopLe(dto.MaDanhMucNguyenLieu))
            {
                return BadRequest(new
                {
                    message = "Danh mục không hợp lệ hoặc đã ngừng sử dụng."
                });
            }

            if (dto.MaDanhMucNguyenLieu.HasValue &&
                !await _context.DanhMucNguyenLieus.AnyAsync(d =>
                    d.MaDanhMucNguyenLieu ==
                    dto.MaDanhMucNguyenLieu.Value))
            {
                return BadRequest(new
                {
                    message = "Danh mục không tồn tại."
                });
            }

            if (await _context.NguyenLieus.AnyAsync(x =>
                x.TenNguyenLieu == ten &&
                x.MaNguyenLieu != id))
            {
                return BadRequest(new
                {
                    message = "Tên nguyên liệu đã tồn tại."
                });
            }

            if (n.DonViTinh != donVi)
            {
                var daSuDung =
                    await _context.TonKhos.AnyAsync(t =>
                        t.MaNguyenLieu == id) ||

                    await _context.ChiTietPhieuNhaps.AnyAsync(t =>
                        t.MaNguyenLieu == id) ||

                    await _context.ChiTietPhieuXuats.AnyAsync(t =>
                        t.MaNguyenLieu == id);

                if (daSuDung)
                {
                    return BadRequest(new
                    {
                        message =
                            "Không thể đổi đơn vị tính vì nguyên liệu đã có dữ liệu kho."
                    });
                }
            }

            n.TenNguyenLieu = ten;
            n.DonViTinh = donVi;
            n.MaDanhMucNguyenLieu =
                dto.MaDanhMucNguyenLieu;
            n.TrangThai = dto.TrangThai;

            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "Cập nhật nguyên liệu thành công."
            });
        }
    }
}
