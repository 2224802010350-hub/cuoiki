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
    [Authorize(Roles = "ChuQuan,QuanLyChiNhanh")]
    public class DuBaoNguyenLieuController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        private readonly DuBaoNguyenLieuService _service;

        public DuBaoNguyenLieuController(
            ApplicationDbContext context,
            DuBaoNguyenLieuService service)
        {
            _context = context;
            _service = service;
        }

        // ==========================================
        // KIỂM TRA QUYỀN TRUY CẬP
        // ==========================================

        private async Task<bool> CoQuyenChiNhanh(
            int maChiNhanh,
            CancellationToken cancellationToken)
        {
            var claim = User.FindFirstValue(
                ClaimTypes.NameIdentifier);

            if (!int.TryParse(
                claim,
                out var maTaiKhoan))
            {
                return false;
            }

            var taiKhoan = await _context.TaiKhoans

                .AsNoTracking()

                .FirstOrDefaultAsync(
                    x =>

                        x.MaTaiKhoan == maTaiKhoan &&

                        x.TrangThai,

                    cancellationToken);

            if (taiKhoan == null)
                return false;

            if (
                taiKhoan.VaiTro == "ChuQuan" &&

                User.IsInRole("ChuQuan")
            )
            {
                return true;
            }

            if (
                taiKhoan.VaiTro != "QuanLyChiNhanh" ||

                !User.IsInRole("QuanLyChiNhanh")
            )
            {
                return false;
            }

            return await _context.NhanViens.AnyAsync(

                n =>

                    n.MaTaiKhoan == maTaiKhoan &&

                    n.MaChiNhanh == maChiNhanh &&

                    n.TrangThai &&

                    n.ChiNhanh != null &&

                    n.ChiNhanh.TrangThai,

                cancellationToken);
        }

        // ==========================================
        // DỰ BÁO NGUYÊN LIỆU
        // ==========================================

        [HttpGet("du-bao")]
        public async Task<IActionResult> DuBao(
            [FromQuery] int maChiNhanh,
            [FromQuery] int soNgay = 7,
            [FromQuery] int lichSu = 180,
            CancellationToken cancellationToken = default)
        {
            if (
                soNgay != 7 &&
                soNgay != 14 &&
                soNgay != 30
            )
            {
                return BadRequest(new
                {
                    message =
                        "Chỉ hỗ trợ dự báo 7, 14 hoặc 30 ngày."
                });
            }

            if (
                lichSu != 90 &&
                lichSu != 180 &&
                lichSu != 365
            )
            {
                return BadRequest(new
                {
                    message =
                        "Lịch sử phải là 90, 180 hoặc 365 ngày."
                });
            }

            if (!await CoQuyenChiNhanh(
                maChiNhanh,
                cancellationToken))
            {
                return Forbid();
            }

            var result = await _service.TinhAsync(

                maChiNhanh,

                soNgay,

                lichSu,

                true,

                cancellationToken);

            if (result == null)
            {
                return NotFound(new
                {
                    message =
                        "Chi nhánh không tồn tại hoặc đã ngừng hoạt động."
                });
            }

            return Ok(result);
        }

        // ==========================================
        // DANH SÁCH NGUYÊN LIỆU CẦN CẢNH BÁO
        // ==========================================

        [HttpGet("canh-bao")]
        public async Task<IActionResult> GetCanhBao(
            [FromQuery] int maChiNhanh,
            CancellationToken cancellationToken = default)
        {
            if (!await CoQuyenChiNhanh(
                maChiNhanh,
                cancellationToken))
            {
                return Forbid();
            }

            var result = await _service.TinhAsync(

                maChiNhanh,

                7,

                180,

                false,

                cancellationToken);

            if (result == null)
            {
                return NotFound(new
                {
                    message =
                        "Không tìm thấy chi nhánh."
                });
            }

            return Ok(new
            {
                result.MaChiNhanh,

                result.TenChiNhanh,

                result.SoHetHang,

                result.SoNguyCap,

                result.SoSapHet,

                DanhSach = result.DanhSach

                    .Where(x =>

                        x.MucCanhBao == "HetHang" ||

                        x.MucCanhBao == "NguyCap" ||

                        x.MucCanhBao == "SapHet")

                    .Select(x => new
                    {
                        x.MaNguyenLieu,

                        x.TenNguyenLieu,

                        x.DonViTinh,

                        x.TonHienTai,

                        x.MucTonToiThieu,

                        x.MucCanhBao,

                        x.LyDoCanhBao,

                        x.NgayHetHangCanhBao,

                        x.DeXuatNhap
                    })
            });
        }
    }
}