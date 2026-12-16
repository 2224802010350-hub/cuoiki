using System.Data;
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
    public class PhieuXuatController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public PhieuXuatController(
            ApplicationDbContext context)
        {
            _context = context;
        }

        private int? LayMaTaiKhoan()
        {
            var claim = User.FindFirstValue(
                ClaimTypes.NameIdentifier);

            return int.TryParse(claim, out var id)
                ? id
                : null;
        }

        private async Task<TaiKhoan?>
            LayTaiKhoanDangNhap()
        {
            var id = LayMaTaiKhoan();

            if (!id.HasValue)
                return null;

            return await _context.TaiKhoans
                .AsNoTracking()
                .FirstOrDefaultAsync(t =>
                    t.MaTaiKhoan == id.Value &&
                    t.TrangThai);
        }

        private async Task<NhanVien?>
            LayNhanVienDangNhap()
        {
            var id = LayMaTaiKhoan();

            if (!id.HasValue)
                return null;

            return await _context.NhanViens
                .AsNoTracking()
                .Include(n => n.ChiNhanh)
                .FirstOrDefaultAsync(n =>
                    n.MaTaiKhoan == id.Value &&
                    n.TrangThai);
        }

        // ======================================
        // PHÂN QUYỀN
        // ======================================

        private async Task<bool> CoQuyenChiNhanh(
            int maChiNhanh)
        {
            var taiKhoan =
                await LayTaiKhoanDangNhap();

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

            var nhanVien =
                await LayNhanVienDangNhap();

            return nhanVien != null &&
                   nhanVien.MaChiNhanh == maChiNhanh &&
                   nhanVien.ChiNhanh != null &&
                   nhanVien.ChiNhanh.TrangThai;
        }

        // ======================================
        // TẠO PHIẾU XUẤT
        // ======================================

        [HttpPost]
        public async Task<IActionResult> Create(
            [FromBody] TaoPhieuXuatDTO dto,
            [FromQuery] int? maChiNhanh = null)
        {
            var taiKhoan =
                await LayTaiKhoanDangNhap();

            if (taiKhoan == null)
                return Forbid();

            var nhanVien =
                await LayNhanVienDangNhap();

            var chiNhanhXuat =
                maChiNhanh ??
                nhanVien?.MaChiNhanh;

            if (!chiNhanhXuat.HasValue ||
                chiNhanhXuat.Value <= 0)
            {
                return BadRequest(new
                {
                    message =
                        "Vui lòng chọn chi nhánh xuất kho."
                });
            }

            if (!await CoQuyenChiNhanh(
                chiNhanhXuat.Value))
            {
                return Forbid();
            }

            if (string.IsNullOrWhiteSpace(
                dto.LyDoXuat))
            {
                return BadRequest(new
                {
                    message =
                        "Vui lòng nhập lý do xuất kho."
                });
            }

            if (dto.ChiTiet == null ||
                dto.ChiTiet.Count == 0)
            {
                return BadRequest(new
                {
                    message =
                        "Phiếu xuất chưa có nguyên liệu."
                });
            }

            if (dto.ChiTiet
                .GroupBy(x => x.MaNguyenLieu)
                .Any(g => g.Count() > 1))
            {
                return BadRequest(new
                {
                    message =
                        "Nguyên liệu trong phiếu xuất bị trùng."
                });
            }

            await using var transaction =
                await _context.Database
                    .BeginTransactionAsync(
                        IsolationLevel.Serializable);

            try
            {
                var chiNhanhHopLe =
                    await _context.ChiNhanhs
                        .AnyAsync(c =>
                            c.MaChiNhanh ==
                                chiNhanhXuat.Value &&
                            c.TrangThai);

                if (!chiNhanhHopLe)
                {
                    return BadRequest(new
                    {
                        message =
                            "Chi nhánh không hoạt động."
                    });
                }

                var danhSachTon =
                    new List<(
                        ChiTietXuatKhoDTO Item,
                        TonKho Ton
                    )>();

                // ==================================
                // KIỂM TRA TỒN KHO
                // ==================================

                foreach (var item in dto.ChiTiet)
                {
                    if (item.SoLuong < 0.01m)
                    {
                        return BadRequest(new
                        {
                            message =
                                "Số lượng xuất không hợp lệ."
                        });
                    }

                    var nguyenLieu =
                        await _context.NguyenLieus
                            .AsNoTracking()
                            .FirstOrDefaultAsync(n =>
                                n.MaNguyenLieu ==
                                    item.MaNguyenLieu &&
                                n.TrangThai);

                    if (nguyenLieu == null)
                    {
                        return BadRequest(new
                        {
                            message =
                                "Nguyên liệu không hoạt động."
                        });
                    }

                    var tonKho =
                        await _context.TonKhos
                            .FirstOrDefaultAsync(t =>
                                t.MaNguyenLieu ==
                                    item.MaNguyenLieu &&
                                t.MaChiNhanh ==
                                    chiNhanhXuat.Value);

                    if (tonKho == null)
                    {
                        return BadRequest(new
                        {
                            message =
                                $"{nguyenLieu.TenNguyenLieu} chưa có trong kho."
                        });
                    }

                    if (tonKho.SoLuongTon <
                        item.SoLuong)
                    {
                        return BadRequest(new
                        {
                            message =
                                $"{nguyenLieu.TenNguyenLieu} không đủ tồn kho. " +
                                $"Hiện còn {tonKho.SoLuongTon} " +
                                nguyenLieu.DonViTinh
                        });
                    }

                    danhSachTon.Add(
                        (item, tonKho));
                }

                // ==================================
                // TẠO PHIẾU
                // ==================================

                var now = DateTime.Now;

                var phieuXuat = new PhieuXuat
                {
                    MaChiNhanh =
                        chiNhanhXuat.Value,

                    MaNhanVien =
                        nhanVien != null &&
                        nhanVien.MaChiNhanh ==
                            chiNhanhXuat.Value
                            ? nhanVien.MaNhanVien
                            : null,

                    MaTaiKhoanNguoiTao =
                        taiKhoan.MaTaiKhoan,

                    NgayXuat = now,

                    LyDoXuat =
                        dto.LyDoXuat.Trim(),

                    GhiChu =
                        dto.GhiChu?.Trim(),

                    TrangThai = "DaXuat"
                };

                _context.PhieuXuats.Add(
                    phieuXuat);

                await _context.SaveChangesAsync();

                // ==================================
                // LƯU CHI TIẾT VÀ TRỪ TỒN
                // ==================================

                foreach (var dong in danhSachTon)
                {
                    _context.ChiTietPhieuXuats.Add(
                        new ChiTietPhieuXuat
                        {
                            MaPhieuXuat =
                                phieuXuat.MaPhieuXuat,

                            MaNguyenLieu =
                                dong.Item.MaNguyenLieu,

                            SoLuong =
                                dong.Item.SoLuong
                        });

                    dong.Ton.SoLuongTon -=
                        dong.Item.SoLuong;

                    dong.Ton.NgayCapNhat = now;
                }

                await _context.SaveChangesAsync();

                await transaction.CommitAsync();

                return Ok(new
                {
                    message =
                        "Xuất kho thành công.",

                    maPhieuXuat =
                        phieuXuat.MaPhieuXuat,

                    maChiNhanh =
                        phieuXuat.MaChiNhanh
                });
            }
            catch
            {
                await transaction.RollbackAsync();
                throw;
            }
        }

        // ======================================
        // DANH SÁCH PHIẾU XUẤT
        // ======================================

        [HttpGet("chi-nhanh/{maChiNhanh:int}")]
        public async Task<IActionResult>
            GetTheoChiNhanh(int maChiNhanh)
        {
            if (!await CoQuyenChiNhanh(maChiNhanh))
                return Forbid();

            if (!await _context.ChiNhanhs.AnyAsync(
                c => c.MaChiNhanh == maChiNhanh))
            {
                return NotFound(new
                {
                    message =
                        "Không tìm thấy chi nhánh."
                });
            }

            var danhSach =
                await _context.PhieuXuats
                    .AsNoTracking()
                    .Where(p =>
                        p.MaChiNhanh == maChiNhanh)
                    .OrderByDescending(p =>
                        p.NgayXuat)
                    .Select(p => new
                    {
                        p.MaPhieuXuat,
                        p.MaChiNhanh,
                        p.MaNhanVien,
                        p.MaTaiKhoanNguoiTao,

                        TenNguoiLap =
                            p.NhanVien != null
                                ? p.NhanVien.HoTen
                                : p.TaiKhoanNguoiTao != null
                                    ? p.TaiKhoanNguoiTao.TenDangNhap
                                    : "Chưa xác định",

                        p.NgayXuat,
                        p.LyDoXuat,
                        p.GhiChu,
                        p.TrangThai
                    })
                    .ToListAsync();

            return Ok(danhSach);
        }

        // ======================================
        // CHI TIẾT PHIẾU XUẤT
        // ======================================

        [HttpGet("{id:int}")]
        public async Task<IActionResult> GetById(
            int id)
        {
            var phieuXuat =
                await _context.PhieuXuats
                    .AsNoTracking()
                    .Include(p => p.ChiNhanh)
                    .Include(p => p.NhanVien)
                    .Include(p => p.TaiKhoanNguoiTao)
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
                    .AsNoTracking()
                    .Where(c =>
                        c.MaPhieuXuat == id)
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

            var tenNguoiLap =
                phieuXuat.NhanVien?.HoTen ??
                phieuXuat.TaiKhoanNguoiTao?.TenDangNhap ??
                "Chưa xác định";

            return Ok(new
            {
                phieuXuat.MaPhieuXuat,

                phieuXuat.MaChiNhanh,

                TenChiNhanh =
                    phieuXuat.ChiNhanh?.TenChiNhanh,

                phieuXuat.MaNhanVien,

                phieuXuat.MaTaiKhoanNguoiTao,

                HoTenNhanVien =
                    tenNguoiLap,

                TenNguoiLap =
                    tenNguoiLap,

                phieuXuat.NgayXuat,
                phieuXuat.LyDoXuat,
                phieuXuat.GhiChu,
                phieuXuat.TrangThai,

                ChiTiet = chiTiet
            });
        }
    }
}