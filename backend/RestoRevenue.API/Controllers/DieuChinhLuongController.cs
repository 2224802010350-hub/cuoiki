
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
    [Authorize(Roles = "ChuQuan")]
    public class DieuChinhLuongController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public DieuChinhLuongController(
            ApplicationDbContext context)
        {
            _context = context;
        }

        // ==========================================
        // XÁC THỰC TÀI KHOẢN
        // ==========================================

        private async Task<int?> LayTaiKhoan()
        {
            var claim = User.FindFirstValue(
                ClaimTypes.NameIdentifier);

            if (!int.TryParse(claim, out int id))
                return null;

            var valid = await _context.TaiKhoans.AnyAsync(x =>
                x.MaTaiKhoan == id &&
                x.TrangThai &&
                x.VaiTro == "ChuQuan");

            return valid ? id : null;
        }

        // ==========================================
        // KIỂM TRA KỲ LƯƠNG ĐÃ CHỐT
        // ==========================================

        private async Task<bool> KyDaChot(
            int maNhanVien,
            int thang,
            int nam)
        {
            var count = await _context.Database
                .SqlQuery<int>(
                    $"""
                    SELECT COUNT(*) AS Value
                    FROM dbo.BangLuongs
                    WHERE MaNhanVien = {maNhanVien}
                      AND Thang = {thang}
                      AND Nam = {nam}
                      AND TrangThai = N'DaChot'
                    """)
                .SingleAsync();

            return count > 0;
        }

        // ==========================================
        // GET: DANH SÁCH ĐIỀU CHỈNH
        // ==========================================

        [HttpGet]
        public async Task<IActionResult> Get(
            [FromQuery] int maNhanVien,
            [FromQuery] int thang,
            [FromQuery] int nam)
        {
            var account = await LayTaiKhoan();

            if (!account.HasValue)
                return Forbid();

            if (maNhanVien <= 0 ||
                thang < 1 || thang > 12 ||
                nam < 2000 || nam > 2100)
            {
                return BadRequest(new
                {
                    message = "Thông tin kỳ lương không hợp lệ."
                });
            }

            var data = await _context.DieuChinhLuongNhanViens
                .AsNoTracking()
                .Where(x =>
                    x.MaNhanVien == maNhanVien &&
                    x.Thang == thang &&
                    x.Nam == nam)
                .OrderBy(x => x.NgayTao)
                .Select(x => new DieuChinhLuongResponseDTO
                {
                    MaDieuChinh = x.MaDieuChinh,
                    MaNhanVien = x.MaNhanVien,
                    Thang = x.Thang,
                    Nam = x.Nam,
                    LoaiKhoan = x.LoaiKhoan,
                    SoTien = x.SoTien,
                    NoiDung = x.NoiDung,
                    NgayTao = x.NgayTao
                })
                .ToListAsync();

            return Ok(data);
        }

        // ==========================================
        // POST: THÊM KHOẢN ĐIỀU CHỈNH
        // ==========================================

        [HttpPost]
        public async Task<IActionResult> Create(
            [FromBody] TaoDieuChinhLuongDTO dto)
        {
            var account = await LayTaiKhoan();

            if (!account.HasValue)
                return Forbid();

            if (dto.MaNhanVien <= 0 ||
                dto.Thang < 1 || dto.Thang > 12 ||
                dto.Nam < 2000 || dto.Nam > 2100)
            {
                return BadRequest(new
                {
                    message = "Thông tin nhân viên hoặc kỳ lương không hợp lệ."
                });
            }

            if (dto.LoaiKhoan != "Thuong" &&
                dto.LoaiKhoan != "Phat" &&
                dto.LoaiKhoan != "HoTro")
            {
                return BadRequest(new
                {
                    message = "Loại khoản không hợp lệ."
                });
            }

            if (dto.SoTien <= 0 ||
                dto.SoTien > 1000000000 ||
                decimal.Round(dto.SoTien, 2) != dto.SoTien)
            {
                return BadRequest(new
                {
                    message = "Số tiền không hợp lệ."
                });
            }

            if (string.IsNullOrWhiteSpace(dto.NoiDung))
            {
                return BadRequest(new
                {
                    message = "Vui lòng nhập nội dung."
                });
            }

            var nhanVien = await _context.NhanViens
                .Include(x => x.TaiKhoan)
                .FirstOrDefaultAsync(x =>
                    x.MaNhanVien == dto.MaNhanVien);

            if (nhanVien == null ||
                nhanVien.TaiKhoan == null ||
                nhanVien.TaiKhoan.VaiTro == "ChuQuan")
            {
                return NotFound(new
                {
                    message = "Không tìm thấy nhân viên."
                });
            }

            await using var transaction =
                await _context.Database.BeginTransactionAsync(
                    System.Data.IsolationLevel.Serializable);

            if (await KyDaChot(
                dto.MaNhanVien,
                dto.Thang,
                dto.Nam))
            {
                return Conflict(new
                {
                    message = "Kỳ lương đã chốt, không thể điều chỉnh."
                });
            }

            var item = new DieuChinhLuongNhanVien
            {
                MaNhanVien = dto.MaNhanVien,
                Thang = dto.Thang,
                Nam = dto.Nam,
                LoaiKhoan = dto.LoaiKhoan,
                SoTien = dto.SoTien,
                NoiDung = dto.NoiDung.Trim(),
                NgayTao = DateTime.Now,
                MaTaiKhoanNguoiTao = account.Value
            };

            _context.DieuChinhLuongNhanViens.Add(item);

            await _context.SaveChangesAsync();
            await transaction.CommitAsync();

            return Ok(new
            {
                message = "Đã thêm khoản điều chỉnh lương.",
                maDieuChinh = item.MaDieuChinh
            });
        }

        // ==========================================
        // DELETE: XÓA KHOẢN ĐIỀU CHỈNH
        // ==========================================

        [HttpDelete("{id:int}")]
        public async Task<IActionResult> Delete(int id)
        {
            var account = await LayTaiKhoan();

            if (!account.HasValue)
                return Forbid();

            var item = await _context.DieuChinhLuongNhanViens
                .FirstOrDefaultAsync(x =>
                    x.MaDieuChinh == id);

            if (item == null)
            {
                return NotFound(new
                {
                    message = "Không tìm thấy khoản điều chỉnh."
                });
            }

            await using var transaction =
                await _context.Database.BeginTransactionAsync(
                    System.Data.IsolationLevel.Serializable);

            if (await KyDaChot(
                item.MaNhanVien,
                item.Thang,
                item.Nam))
            {
                return Conflict(new
                {
                    message = "Kỳ lương đã chốt, không thể xóa."
                });
            }

            _context.DieuChinhLuongNhanViens.Remove(item);

            await _context.SaveChangesAsync();
            await transaction.CommitAsync();

            return Ok(new
            {
                message = "Đã xóa khoản điều chỉnh."
            });
        }
    }
}
