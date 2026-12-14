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
    public class PhieuNhapController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public PhieuNhapController(ApplicationDbContext context)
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
        // ChuQuan: toàn chuỗi
        // QuanLyChiNhanh: chỉ chi nhánh mình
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
        // TẠO PHIẾU NHẬP + CỘNG TỒN KHO
        // POST: api/PhieuNhap
        // =====================================================

        [HttpPost]
        public async Task<IActionResult> Create(
            [FromBody] TaoPhieuNhapDTO dto)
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

            var nhaCungCap = await _context.NhaCungCaps
                .FirstOrDefaultAsync(n =>
                    n.MaNhaCungCap == dto.MaNhaCungCap);

            if (nhaCungCap == null ||
                !nhaCungCap.TrangThai)
            {
                return BadRequest(new
                {
                    message =
                        "Nhà cung cấp không tồn tại hoặc đã ngừng hoạt động."
                });
            }

            if (dto.ChiTiet == null ||
                dto.ChiTiet.Count == 0)
            {
                return BadRequest(new
                {
                    message =
                        "Phiếu nhập phải có ít nhất một nguyên liệu."
                });
            }

            if (dto.ChiTiet
                .GroupBy(x => x.MaNguyenLieu)
                .Any(g => g.Count() > 1))
            {
                return BadRequest(new
                {
                    message =
                        "Một nguyên liệu không được xuất hiện nhiều lần trong phiếu nhập."
                });
            }

            await using var transaction =
    await _context.Database.BeginTransactionAsync(
        IsolationLevel.Serializable);

            try
            {
                decimal tongTien = 0;

                var phieuNhap = new PhieuNhap
                {
                    MaNhaCungCap = dto.MaNhaCungCap,
                    MaChiNhanh = nhanVien.MaChiNhanh,
                    MaNhanVien = nhanVien.MaNhanVien,
                    NgayNhap = DateTime.Now,
                    TongTien = 0,
                    GhiChu = dto.GhiChu?.Trim(),
                    TrangThai = "DaNhap"
                };

                _context.PhieuNhaps.Add(phieuNhap);

                await _context.SaveChangesAsync();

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

                    var thanhTien =
                        item.SoLuong * item.DonGiaNhap;

                    tongTien += thanhTien;

                    var chiTiet =
                        new ChiTietPhieuNhap
                        {
                            MaPhieuNhap =
                                phieuNhap.MaPhieuNhap,

                            MaNguyenLieu =
                                item.MaNguyenLieu,

                            SoLuong =
                                item.SoLuong,

                            DonGiaNhap =
                                item.DonGiaNhap
                        };

                    _context.ChiTietPhieuNhaps.Add(
                        chiTiet);

                    var tonKho =
                        await _context.TonKhos
                            .FirstOrDefaultAsync(t =>
                                t.MaNguyenLieu ==
                                    item.MaNguyenLieu &&
                                t.MaChiNhanh ==
                                    nhanVien.MaChiNhanh);

                    if (tonKho == null)
                    {
                        tonKho = new TonKho
                        {
                            MaNguyenLieu =
                                item.MaNguyenLieu,

                            MaChiNhanh =
                                nhanVien.MaChiNhanh,

                            SoLuongTon =
                                item.SoLuong,

                            MucTonToiThieu = 0,

                            NgayCapNhat =
                                DateTime.Now
                        };

                        _context.TonKhos.Add(tonKho);
                    }
                    else
                    {
                        tonKho.SoLuongTon +=
                            item.SoLuong;

                        tonKho.NgayCapNhat =
                            DateTime.Now;
                    }
                }

                phieuNhap.TongTien = tongTien;

                await _context.SaveChangesAsync();

                await transaction.CommitAsync();

                return Ok(new
                {
                    message =
                        "Nhập kho thành công.",

                    maPhieuNhap =
                        phieuNhap.MaPhieuNhap,

                    tongTien =
                        phieuNhap.TongTien
                });
            }
            catch
            {
                await transaction.RollbackAsync();
                throw;
            }
        }

        // =====================================================
        // DANH SÁCH PHIẾU NHẬP THEO CHI NHÁNH
        // GET: api/PhieuNhap/chi-nhanh/1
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
                await _context.PhieuNhaps
                    .Where(p =>
                        p.MaChiNhanh == maChiNhanh)
                    .OrderByDescending(p =>
                        p.NgayNhap)
                    .Select(p => new
                    {
                        p.MaPhieuNhap,
                        p.MaNhaCungCap,

                        TenNhaCungCap =
                            p.NhaCungCap != null
                                ? p.NhaCungCap.TenNhaCungCap
                                : string.Empty,

                        p.MaChiNhanh,
                        p.MaNhanVien,
                        p.NgayNhap,
                        p.TongTien,
                        p.GhiChu,
                        p.TrangThai
                    })
                    .ToListAsync();

            return Ok(danhSach);
        }

        // =====================================================
        // CHI TIẾT PHIẾU NHẬP
        // GET: api/PhieuNhap/1
        // =====================================================

        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(int id)
        {
            var phieuNhap =
                await _context.PhieuNhaps
                    .Include(p => p.NhaCungCap)
                    .Include(p => p.ChiNhanh)
                    .Include(p => p.NhanVien)
                    .FirstOrDefaultAsync(p =>
                        p.MaPhieuNhap == id);

            if (phieuNhap == null)
            {
                return NotFound(new
                {
                    message =
                        "Không tìm thấy phiếu nhập."
                });
            }

            if (!await CoQuyenChiNhanh(
                phieuNhap.MaChiNhanh))
            {
                return Forbid();
            }

            var chiTiet =
                await _context.ChiTietPhieuNhaps
                    .Where(c =>
                        c.MaPhieuNhap == id)
                    .Include(c => c.NguyenLieu)
                    .Select(c => new
                    {
                        c.MaChiTietNhap,
                        c.MaNguyenLieu,

                        TenNguyenLieu =
                            c.NguyenLieu != null
                                ? c.NguyenLieu.TenNguyenLieu
                                : string.Empty,

                        DonViTinh =
                            c.NguyenLieu != null
                                ? c.NguyenLieu.DonViTinh
                                : string.Empty,

                        c.SoLuong,
                        c.DonGiaNhap,

                        ThanhTien =
                            c.SoLuong *
                            c.DonGiaNhap
                    })
                    .ToListAsync();

            return Ok(new
            {
                phieuNhap.MaPhieuNhap,
                phieuNhap.MaNhaCungCap,

                TenNhaCungCap =
                    phieuNhap.NhaCungCap?.TenNhaCungCap,

                phieuNhap.MaChiNhanh,

                TenChiNhanh =
                    phieuNhap.ChiNhanh?.TenChiNhanh,

                phieuNhap.MaNhanVien,

                HoTenNhanVien =
                    phieuNhap.NhanVien?.HoTen,

                phieuNhap.NgayNhap,
                phieuNhap.TongTien,
                phieuNhap.GhiChu,
                phieuNhap.TrangThai,

                ChiTiet = chiTiet
            });
        }
    }
}