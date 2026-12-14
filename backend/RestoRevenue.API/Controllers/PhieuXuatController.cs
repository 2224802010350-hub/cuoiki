using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using RestoRevenue.API.Data;
using RestoRevenue.API.DTOs;
using RestoRevenue.API.Models;
using System.Data;

namespace RestoRevenue.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize(Roles = "ChuQuan,QuanLyChiNhanh")]
    public class PhieuXuatController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public PhieuXuatController(ApplicationDbContext context)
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
                .Include(n => n.ChiNhanh)
                .FirstOrDefaultAsync(n =>
                    n.MaTaiKhoan == maTaiKhoan);
        }

        // =====================================================
        // KIỂM TRA QUYỀN TRUY CẬP CHI NHÁNH
        // =====================================================

        private async Task<bool> CoQuyenChiNhanh(
            int maChiNhanh)
        {
            if (User.IsInRole("ChuQuan"))
            {
                return true;
            }

            var nhanVien = await LayNhanVienDangNhap();

            return nhanVien != null &&
                   nhanVien.TrangThai &&
                   nhanVien.MaChiNhanh == maChiNhanh;
        }

        // =====================================================
        // TẠO PHIẾU XUẤT + TRỪ TỒN KHO
        // POST: api/PhieuXuat
        // =====================================================

        [HttpPost]
        public async Task<IActionResult> Create(
            [FromBody] TaoPhieuXuatDTO dto)
        {
            var nhanVien = await LayNhanVienDangNhap();

            if (nhanVien == null || !nhanVien.TrangThai)
            {
                return BadRequest(new
                {
                    message =
                        "Tài khoản chưa được gắn với nhân viên hoạt động."
                });
            }

            if (nhanVien.ChiNhanh == null ||
                !nhanVien.ChiNhanh.TrangThai)
            {
                return BadRequest(new
                {
                    message =
                        "Chi nhánh không tồn tại hoặc đã ngừng hoạt động."
                });
            }

            if (string.IsNullOrWhiteSpace(
                dto.LyDoXuat))
            {
                return BadRequest(new
                {
                    message =
                        "Lý do xuất không được để trống."
                });
            }

            if (dto.ChiTiet == null ||
                dto.ChiTiet.Count == 0)
            {
                return BadRequest(new
                {
                    message =
                        "Phiếu xuất phải có ít nhất một nguyên liệu."
                });
            }

            if (dto.ChiTiet
                .GroupBy(x => x.MaNguyenLieu)
                .Any(g => g.Count() > 1))
            {
                return BadRequest(new
                {
                    message =
                        "Một nguyên liệu không được xuất hiện nhiều lần trong phiếu xuất."
                });
            }

            await using var transaction =
    await _context.Database
        .BeginTransactionAsync(
            IsolationLevel.Serializable);

            try
            {
                // Kiểm tra toàn bộ trước khi trừ tồn
                foreach (var item in dto.ChiTiet)
                {
                    var nguyenLieu =
                        await _context.NguyenLieus
                            .FirstOrDefaultAsync(n =>
                                n.MaNguyenLieu ==
                                item.MaNguyenLieu);

                    if (nguyenLieu == null ||
                        !nguyenLieu.TrangThai)
                    {
                        await transaction.RollbackAsync();

                        return BadRequest(new
                        {
                            message =
                                $"Nguyên liệu mã {item.MaNguyenLieu} không tồn tại hoặc đã ngừng hoạt động."
                        });
                    }

                    var tonKho =
                        await _context.TonKhos
                            .FirstOrDefaultAsync(t =>
                                t.MaNguyenLieu ==
                                    item.MaNguyenLieu &&
                                t.MaChiNhanh ==
                                    nhanVien.MaChiNhanh);

                    if (tonKho == null)
                    {
                        await transaction.RollbackAsync();

                        return BadRequest(new
                        {
                            message =
                                $"Nguyên liệu {nguyenLieu.TenNguyenLieu} chưa có trong kho của chi nhánh."
                        });
                    }

                    if (tonKho.SoLuongTon <
                        item.SoLuong)
                    {
                        await transaction.RollbackAsync();

                        return BadRequest(new
                        {
                            message =
                                $"Nguyên liệu {nguyenLieu.TenNguyenLieu} không đủ tồn kho. Hiện còn {tonKho.SoLuongTon} {nguyenLieu.DonViTinh}."
                        });
                    }
                }

                var phieuXuat = new PhieuXuat
                {
                    MaChiNhanh =
                        nhanVien.MaChiNhanh,

                    MaNhanVien =
                        nhanVien.MaNhanVien,

                    NgayXuat =
                        DateTime.Now,

                    LyDoXuat =
                        dto.LyDoXuat.Trim(),

                    GhiChu =
                        dto.GhiChu?.Trim(),

                    TrangThai =
                        "DaXuat"
                };

                _context.PhieuXuats.Add(phieuXuat);

                await _context.SaveChangesAsync();

                foreach (var item in dto.ChiTiet)
                {
                    var chiTiet =
                        new ChiTietPhieuXuat
                        {
                            MaPhieuXuat =
                                phieuXuat.MaPhieuXuat,

                            MaNguyenLieu =
                                item.MaNguyenLieu,

                            SoLuong =
                                item.SoLuong
                        };

                    _context.ChiTietPhieuXuats.Add(
                        chiTiet);

                    var tonKho =
                        await _context.TonKhos
                            .FirstAsync(t =>
                                t.MaNguyenLieu ==
                                    item.MaNguyenLieu &&
                                t.MaChiNhanh ==
                                    nhanVien.MaChiNhanh);

                    tonKho.SoLuongTon -=
                        item.SoLuong;

                    tonKho.NgayCapNhat =
                        DateTime.Now;
                }

                await _context.SaveChangesAsync();

                await transaction.CommitAsync();

                return Ok(new
                {
                    message =
                        "Xuất kho thành công.",

                    maPhieuXuat =
                        phieuXuat.MaPhieuXuat
                });
            }
            catch
            {
                await transaction.RollbackAsync();
                throw;
            }
        }

        // =====================================================
        // DANH SÁCH PHIẾU XUẤT THEO CHI NHÁNH
        // GET: api/PhieuXuat/chi-nhanh/1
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
                await _context.ChiNhanhs.AnyAsync(c =>
                    c.MaChiNhanh == maChiNhanh);

            if (!chiNhanhTonTai)
            {
                return NotFound(new
                {
                    message =
                        "Không tìm thấy chi nhánh."
                });
            }

            var danhSach =
                await _context.PhieuXuats
                    .Where(p =>
                        p.MaChiNhanh == maChiNhanh)
                    .OrderByDescending(p =>
                        p.NgayXuat)
                    .Select(p => new
                    {
                        p.MaPhieuXuat,
                        p.MaChiNhanh,
                        p.MaNhanVien,
                        p.NgayXuat,
                        p.LyDoXuat,
                        p.GhiChu,
                        p.TrangThai
                    })
                    .ToListAsync();

            return Ok(danhSach);
        }

        // =====================================================
        // CHI TIẾT PHIẾU XUẤT
        // GET: api/PhieuXuat/1
        // =====================================================

        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(int id)
        {
            var phieuXuat =
                await _context.PhieuXuats
                    .Include(p => p.ChiNhanh)
                    .Include(p => p.NhanVien)
                    .FirstOrDefaultAsync(p =>
                        p.MaPhieuXuat == id);

            if (phieuXuat == null)
            {
                return NotFound(new
                {
                    message =
                        "Không tìm thấy phiếu xuất."
                });
            }

            if (!await CoQuyenChiNhanh(
                phieuXuat.MaChiNhanh))
            {
                return Forbid();
            }

            var chiTiet =
                await _context.ChiTietPhieuXuats
                    .Where(c =>
                        c.MaPhieuXuat == id)
                    .Include(c => c.NguyenLieu)
                    .Select(c => new
                    {
                        c.MaChiTietXuat,
                        c.MaNguyenLieu,

                        TenNguyenLieu =
                            c.NguyenLieu != null
                                ? c.NguyenLieu.TenNguyenLieu
                                : string.Empty,

                        DonViTinh =
                            c.NguyenLieu != null
                                ? c.NguyenLieu.DonViTinh
                                : string.Empty,

                        c.SoLuong
                    })
                    .ToListAsync();

            return Ok(new
            {
                phieuXuat.MaPhieuXuat,
                phieuXuat.MaChiNhanh,

                TenChiNhanh =
                    phieuXuat.ChiNhanh?.TenChiNhanh,

                phieuXuat.MaNhanVien,

                HoTenNhanVien =
                    phieuXuat.NhanVien?.HoTen,

                phieuXuat.NgayXuat,
                phieuXuat.LyDoXuat,
                phieuXuat.GhiChu,
                phieuXuat.TrangThai,

                ChiTiet = chiTiet
            });
        }
    }
}