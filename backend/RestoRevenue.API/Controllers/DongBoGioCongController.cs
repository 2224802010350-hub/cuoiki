using System.Data;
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
    [Authorize(Roles = "ChuQuan")]
    public class DongBoGioCongController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public DongBoGioCongController(
            ApplicationDbContext context)
        {
            _context = context;
        }

        [HttpPost]
        public async Task<IActionResult> DongBo(
            [FromBody] DongBoGioCongRequest dto)
        {
            var claim = User.FindFirstValue(
                ClaimTypes.NameIdentifier);

            if (!int.TryParse(claim, out int maTaiKhoan))
                return Forbid();

            var taiKhoanHopLe =
                await _context.TaiKhoans.AnyAsync(t =>
                    t.MaTaiKhoan == maTaiKhoan &&
                    t.TrangThai &&
                    t.VaiTro == "ChuQuan");

            if (!taiKhoanHopLe)
                return Forbid();

            if (!BangLuongService.KyHopLe(
                dto.Thang, dto.Nam))
            {
                return BadRequest(new
                {
                    message = "Tháng hoặc năm không hợp lệ."
                });
            }

            var query = _context.NhanViens
                .AsNoTracking()
                .Where(n =>
                    n.TaiKhoan != null &&
                    n.TaiKhoan.VaiTro != "ChuQuan");

            if (dto.MaNhanVien.HasValue)
            {
                query = query.Where(n =>
                    n.MaNhanVien == dto.MaNhanVien.Value);
            }

            var danhSachNhanVien = await query
                .Select(n => n.MaNhanVien)
                .OrderBy(id => id)
                .ToListAsync();

            if (dto.MaNhanVien.HasValue &&
                danhSachNhanVien.Count == 0)
            {
                return NotFound(new
                {
                    message = "Không tìm thấy nhân viên."
                });
            }

            await using var transaction =
                await _context.Database.BeginTransactionAsync(
                    IsolationLevel.Serializable);

            var service =
                new TuDongGioCongService(_context);

            int tongSoCaMoi = 0;

            foreach (var maNhanVien in danhSachNhanVien)
            {
                tongSoCaMoi += await service.DongBo(
                    maNhanVien,
                    maTaiKhoan,
                    dto.Thang,
                    dto.Nam);
            }

            await transaction.CommitAsync();

            return Ok(new
            {
                message = "Đã tự động đồng bộ giờ công.",
                soNhanVien = danhSachNhanVien.Count,
                soCaMoi = tongSoCaMoi,
                thang = dto.Thang,
                nam = dto.Nam
            });
        }
    }

    public class DongBoGioCongRequest
    {
        public int? MaNhanVien { get; set; }

        public int Thang { get; set; }

        public int Nam { get; set; }
    }
}