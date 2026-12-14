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
    public class MonAnChiNhanhController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public MonAnChiNhanhController(
            ApplicationDbContext context)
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
        // LẤY DANH SÁCH MÓN THEO CHI NHÁNH
        //
        // Nhân viên:
        // - Chỉ xem chi nhánh mình
        //
        // Quản lý:
        // - Chỉ xem chi nhánh mình
        //
        // Chủ quán:
        // - Xem mọi chi nhánh
        //
        // GET: api/MonAnChiNhanh/chi-nhanh/1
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
                    .AnyAsync(cn =>
                        cn.MaChiNhanh == maChiNhanh);

            if (!chiNhanhTonTai)
            {
                return NotFound(new
                {
                    message =
                        "Không tìm thấy chi nhánh."
                });
            }

            var danhSach =
                await _context.MonAnChiNhanhs
                    .Where(mc =>
                        mc.MaChiNhanh == maChiNhanh)
                    .OrderBy(mc =>
                        mc.MonAn!.TenMon)
                    .Select(mc =>
                        new MonAnChiNhanhResponseDTO
                        {
                            MaMonChiNhanh =
                                mc.MaMonChiNhanh,

                            MaMon =
                                mc.MaMon,

                            TenMon =
                                mc.MonAn != null
                                    ? mc.MonAn.TenMon
                                    : string.Empty,

                            GiaBan =
                                mc.MonAn != null
                                    ? mc.MonAn.GiaBan
                                    : 0,

                            MaChiNhanh =
                                mc.MaChiNhanh,

                            TenChiNhanh =
                                mc.ChiNhanh != null
                                    ? mc.ChiNhanh.TenChiNhanh
                                    : string.Empty,

                            DangBan =
                                mc.DangBan
                        })
                    .ToListAsync();

            return Ok(danhSach);
        }


        // =====================================================
        // GÁN MÓN VÀO CHI NHÁNH
        //
        // ChuQuan:
        // - Gán vào mọi chi nhánh
        //
        // QuanLyChiNhanh:
        // - Chỉ gán vào chi nhánh mình
        //
        // POST: api/MonAnChiNhanh
        // =====================================================

        [Authorize(
            Roles = "ChuQuan,QuanLyChiNhanh")]
        [HttpPost]
        public async Task<IActionResult> Create(
            [FromBody] TaoMonAnChiNhanhDTO dto)
        {
            if (!await CoQuyenChiNhanh(
                dto.MaChiNhanh))
            {
                return Forbid();
            }

            var monAn =
                await _context.MonAns
                    .FirstOrDefaultAsync(mon =>
                        mon.MaMon == dto.MaMon);

            if (monAn == null)
            {
                return BadRequest(new
                {
                    message =
                        "Món ăn không tồn tại."
                });
            }

            if (!monAn.TrangThai)
            {
                return BadRequest(new
                {
                    message =
                        "Món ăn đang ngừng hoạt động."
                });
            }

            var chiNhanh =
                await _context.ChiNhanhs
                    .FirstOrDefaultAsync(cn =>
                        cn.MaChiNhanh ==
                        dto.MaChiNhanh);

            if (chiNhanh == null)
            {
                return BadRequest(new
                {
                    message =
                        "Chi nhánh không tồn tại."
                });
            }

            if (!chiNhanh.TrangThai)
            {
                return BadRequest(new
                {
                    message =
                        "Chi nhánh đang ngừng hoạt động."
                });
            }

            var daTonTai =
                await _context.MonAnChiNhanhs
                    .AnyAsync(mc =>
                        mc.MaMon == dto.MaMon &&
                        mc.MaChiNhanh ==
                            dto.MaChiNhanh);

            if (daTonTai)
            {
                return BadRequest(new
                {
                    message =
                        "Món ăn đã được gán cho chi nhánh này."
                });
            }

            var monChiNhanh =
                new MonAnChiNhanh
                {
                    MaMon =
                        dto.MaMon,

                    MaChiNhanh =
                        dto.MaChiNhanh,

                    DangBan =
                        true
                };

            _context.MonAnChiNhanhs.Add(
                monChiNhanh);

            await _context.SaveChangesAsync();

            return Ok(new
            {
                message =
                    "Gán món ăn vào chi nhánh thành công.",

                maMonChiNhanh =
                    monChiNhanh.MaMonChiNhanh
            });
        }


        // =====================================================
        // BẬT / TẮT BÁN MÓN TẠI CHI NHÁNH
        //
        // ChuQuan:
        // - Mọi chi nhánh
        //
        // QuanLyChiNhanh:
        // - Chỉ chi nhánh mình
        //
        // PATCH: api/MonAnChiNhanh/{id}/dang-ban
        // =====================================================

        
[Authorize(Roles = "ChuQuan,QuanLyChiNhanh")]
[HttpPatch("{id}/dang-ban")]
public async Task<IActionResult> UpdateDangBan(
    int id,
    [FromBody] bool dangBan)
{
    var monChiNhanh =
        await _context.MonAnChiNhanhs
            .FirstOrDefaultAsync(mc =>
                mc.MaMonChiNhanh == id);

    if (monChiNhanh == null)
    {
        return NotFound(new
        {
            message =
                "Không tìm thấy món ăn tại chi nhánh."
        });
    }

    // Kiểm tra quyền truy cập chi nhánh
    if (!await CoQuyenChiNhanh(
        monChiNhanh.MaChiNhanh))
    {
        return Forbid();
    }

    // Kiểm tra điều kiện khi mở bán
    if (dangBan)
    {
        var monAn = await _context.MonAns
            .FirstOrDefaultAsync(m =>
                m.MaMon == monChiNhanh.MaMon);

        if (monAn == null || !monAn.TrangThai)
        {
            return BadRequest(new
            {
                message =
                    "Không thể mở bán vì món ăn đang ngừng hoạt động toàn hệ thống."
            });
        }

        var chiNhanh = await _context.ChiNhanhs
            .FirstOrDefaultAsync(cn =>
                cn.MaChiNhanh == monChiNhanh.MaChiNhanh);

        if (chiNhanh == null || !chiNhanh.TrangThai)
        {
            return BadRequest(new
            {
                message =
                    "Không thể mở bán vì chi nhánh đang ngừng hoạt động."
            });
        }
    }

    // Cập nhật trạng thái bán tại chi nhánh
    monChiNhanh.DangBan = dangBan;

    await _context.SaveChangesAsync();

    return Ok(new
    {
        message = dangBan
            ? "Đã mở bán món tại chi nhánh."
            : "Đã ngừng bán món tại chi nhánh."
    });

        }
    }
}