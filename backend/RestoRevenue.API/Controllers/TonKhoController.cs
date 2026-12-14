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
[Authorize(Roles = "ChuQuan,QuanLyChiNhanh")]
public class TonKhoController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public TonKhoController(ApplicationDbContext context)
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
                .FirstOrDefaultAsync(nv =>
                    nv.MaTaiKhoan == maTaiKhoan);
        }


        // =====================================================
        // KIỂM TRA QUYỀN TRUY CẬP CHI NHÁNH
        //
        // ChuQuan:
        // - Được truy cập mọi chi nhánh
        //
        // QuanLyChiNhanh / NhanVien:
        // - Chỉ được truy cập chi nhánh của mình
        // =====================================================

        private async Task<bool> CoQuyenChiNhanh(
            int maChiNhanh)
        {
            if (User.IsInRole("ChuQuan"))
            {
                return true;
            }

            var nhanVien = await LayNhanVienDangNhap();

            if (nhanVien == null ||
                !nhanVien.TrangThai)
            {
                return false;
            }

            return nhanVien.MaChiNhanh == maChiNhanh;
        }


        // =====================================================
        // TỒN KHO THEO CHI NHÁNH
        // GET: api/TonKho/chi-nhanh/1
        // =====================================================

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

            var danhSach = await _context.TonKhos
                .Where(t =>
                    t.MaChiNhanh == maChiNhanh)
                .OrderBy(t =>
                    t.NguyenLieu!.TenNguyenLieu)
                .Select(t =>
                    new TonKhoResponseDTO
                    {
                        MaTonKho =
                            t.MaTonKho,

                        MaNguyenLieu =
                            t.MaNguyenLieu,

                        TenNguyenLieu =
                            t.NguyenLieu != null
                                ? t.NguyenLieu.TenNguyenLieu
                                : string.Empty,

                        DonViTinh =
                            t.NguyenLieu != null
                                ? t.NguyenLieu.DonViTinh
                                : string.Empty,

                                MaDanhMucNguyenLieu =
    t.NguyenLieu != null
        ? t.NguyenLieu.MaDanhMucNguyenLieu
        : null,

TenDanhMucNguyenLieu =
    t.NguyenLieu != null &&
    t.NguyenLieu.DanhMucNguyenLieu != null
        ? t.NguyenLieu.DanhMucNguyenLieu.TenDanhMuc
        : "Chưa phân loại",

                        MaChiNhanh =
                            t.MaChiNhanh,

                        TenChiNhanh =
                            t.ChiNhanh != null
                                ? t.ChiNhanh.TenChiNhanh
                                : string.Empty,

                        SoLuongTon =
                            t.SoLuongTon,

                        MucTonToiThieu =
                            t.MucTonToiThieu,

                        NgayCapNhat =
                            t.NgayCapNhat
                    })
                .ToListAsync();

            return Ok(danhSach);
        }


        // =====================================================
        // DANH SÁCH NGUYÊN LIỆU SẮP HẾT
        // GET: api/TonKho/chi-nhanh/1/sap-het
        // =====================================================

        [HttpGet("chi-nhanh/{maChiNhanh}/sap-het")]
        public async Task<IActionResult> GetSapHet(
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

            var danhSach = await _context.TonKhos
                .Where(t =>
                    t.MaChiNhanh == maChiNhanh &&
                    t.SoLuongTon <=
                        t.MucTonToiThieu)
                .OrderBy(t => t.SoLuongTon)
                .Select(t =>
                    new TonKhoResponseDTO
                    {
                        MaTonKho =
                            t.MaTonKho,

                        MaNguyenLieu =
                            t.MaNguyenLieu,

                        TenNguyenLieu =
                            t.NguyenLieu != null
                                ? t.NguyenLieu.TenNguyenLieu
                                : string.Empty,

                        DonViTinh =
                            t.NguyenLieu != null
                                ? t.NguyenLieu.DonViTinh
                                : string.Empty,

                        MaChiNhanh =
                            t.MaChiNhanh,

                        TenChiNhanh =
                            t.ChiNhanh != null
                                ? t.ChiNhanh.TenChiNhanh
                                : string.Empty,

                        SoLuongTon =
                            t.SoLuongTon,

                        MucTonToiThieu =
                            t.MucTonToiThieu,

                        NgayCapNhat =
                            t.NgayCapNhat
                    })
                .ToListAsync();

            return Ok(danhSach);
        }


        // =====================================================
        // CẬP NHẬT MỨC TỒN TỐI THIỂU
        //
        // ChuQuan:
        // - Mọi chi nhánh
        //
        // QuanLyChiNhanh:
        // - Chỉ chi nhánh mình
        //
        // Không cho sửa trực tiếp SoLuongTon
        // =====================================================

        [Authorize(
            Roles = "ChuQuan,QuanLyChiNhanh")]
        [HttpPatch("{id}/muc-toi-thieu")]
        public async Task<IActionResult> UpdateMucToiThieu(
            int id,
            [FromBody] CapNhatMucTonToiThieuDTO dto)
        {
            var tonKho = await _context.TonKhos
                .FirstOrDefaultAsync(t =>
                    t.MaTonKho == id);

            if (tonKho == null)
            {
                return NotFound(new
                {
                    message =
                        "Không tìm thấy dữ liệu tồn kho."
                });
            }

            if (!await CoQuyenChiNhanh(
                tonKho.MaChiNhanh))
            {
                return Forbid();
            }

            if (dto.MucTonToiThieu < 0)
            {
                return BadRequest(new
                {
                    message =
                        "Mức tồn tối thiểu không được âm."
                });
            }

            tonKho.MucTonToiThieu =
                dto.MucTonToiThieu;

            tonKho.NgayCapNhat =
                DateTime.Now;

            await _context.SaveChangesAsync();

            return Ok(new
            {
                message =
                    "Cập nhật mức tồn tối thiểu thành công."
            });
        }
    }
}