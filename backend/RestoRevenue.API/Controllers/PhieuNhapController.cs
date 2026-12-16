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
    public class PhieuNhapController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public PhieuNhapController(
            ApplicationDbContext context)
        {
            _context = context;
        }

        // ==========================================
        // LẤY TÀI KHOẢN ĐANG ĐĂNG NHẬP
        // ==========================================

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
            var maTaiKhoan = LayMaTaiKhoan();

            if (!maTaiKhoan.HasValue)
                return null;

            return await _context.TaiKhoans
                .AsNoTracking()
                .FirstOrDefaultAsync(t =>
                    t.MaTaiKhoan == maTaiKhoan.Value &&
                    t.TrangThai);
        }

        // ==========================================
        // LẤY NHÂN VIÊN ĐANG ĐĂNG NHẬP
        // ==========================================

        private async Task<NhanVien?>
            LayNhanVienDangNhap()
        {
            var maTaiKhoan = LayMaTaiKhoan();

            if (!maTaiKhoan.HasValue)
                return null;

            return await _context.NhanViens
                .AsNoTracking()
                .Include(n => n.ChiNhanh)
                .FirstOrDefaultAsync(n =>
                    n.MaTaiKhoan == maTaiKhoan.Value &&
                    n.TrangThai);
        }

        // ==========================================
        // PHÂN QUYỀN CHI NHÁNH
        // ==========================================

        private async Task<bool> CoQuyenChiNhanh(
            int maChiNhanh)
        {
            var taiKhoan =
                await LayTaiKhoanDangNhap();

            if (taiKhoan == null)
                return false;

            // Chủ quán được quyền toàn chuỗi.

            if (taiKhoan.VaiTro == "ChuQuan" &&
                User.IsInRole("ChuQuan"))
            {
                return true;
            }

            // Quản lý chỉ được quyền chi nhánh mình.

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
                   nhanVien.TrangThai &&
                   nhanVien.MaChiNhanh == maChiNhanh &&
                   nhanVien.ChiNhanh != null &&
                   nhanVien.ChiNhanh.TrangThai;
        }

        // ==========================================
        // GỢI Ý NHẬP HÀNG TỪ AI
        // GET: api/PhieuNhap/goi-y-nhap
        // ==========================================

        [HttpGet("goi-y-nhap")]
        public async Task<IActionResult> GetGoiYNhap(
            [FromQuery] int maChiNhanh,
            [FromQuery] int maNguyenLieu)
        {
            if (!await CoQuyenChiNhanh(maChiNhanh))
                return Forbid();

            var chiNhanh =
                await _context.ChiNhanhs
                    .AsNoTracking()
                    .FirstOrDefaultAsync(c =>
                        c.MaChiNhanh == maChiNhanh &&
                        c.TrangThai);

            if (chiNhanh == null)
            {
                return NotFound(new
                {
                    message =
                        "Chi nhánh không hoạt động."
                });
            }

            var nguyenLieu =
                await _context.NguyenLieus
                    .AsNoTracking()
                    .FirstOrDefaultAsync(n =>
                        n.MaNguyenLieu == maNguyenLieu &&
                        n.TrangThai);

            if (nguyenLieu == null)
            {
                return NotFound(new
                {
                    message =
                        "Không tìm thấy nguyên liệu."
                });
            }

            var tonKho =
                await _context.TonKhos
                    .AsNoTracking()
                    .FirstOrDefaultAsync(t =>
                        t.MaNguyenLieu == maNguyenLieu &&
                        t.MaChiNhanh == maChiNhanh);

            // ======================================
            // NHÀ CUNG CẤP ĐANG HOẠT ĐỘNG
            // ======================================

            var nhaCungCaps =
                await _context.NhaCungCaps
                    .AsNoTracking()
                    .Where(n => n.TrangThai)
                    .Select(n => new
                    {
                        n.MaNhaCungCap,
                        n.TenNhaCungCap
                    })
                    .ToListAsync();

            // ======================================
            // LỊCH SỬ NHẬP HÀNG
            // ======================================

            var tuNgay =
                DateTime.Now.AddDays(-365);

            var lichSu = await (
                from ct in _context.ChiTietPhieuNhaps

                join pn in _context.PhieuNhaps
                    on ct.MaPhieuNhap
                    equals pn.MaPhieuNhap

                join ncc in _context.NhaCungCaps
                    on pn.MaNhaCungCap
                    equals ncc.MaNhaCungCap

                where
                    ct.MaNguyenLieu == maNguyenLieu &&
                    pn.MaChiNhanh == maChiNhanh &&
                    pn.TrangThai == "DaNhap" &&
                    pn.NgayNhap >= tuNgay &&
                    ncc.TrangThai

                select new
                {
                    pn.MaNhaCungCap,
                    pn.MaPhieuNhap,
                    pn.NgayNhap,
                    ct.DonGiaNhap,
                    ct.SoLuong
                }
            )
            .AsNoTracking()
            .ToListAsync();

            // ======================================
            // XẾP HẠNG NHÀ CUNG CẤP
            // ======================================

            var danhSach = nhaCungCaps
                .Select(ncc =>
                {
                    var cacLanNhap = lichSu
                        .Where(x =>
                            x.MaNhaCungCap ==
                            ncc.MaNhaCungCap)
                        .OrderByDescending(x =>
                            x.NgayNhap)
                        .ThenByDescending(x =>
                            x.MaPhieuNhap)
                        .ToList();

                    var ganNhat =
                        cacLanNhap.FirstOrDefault();

                    return new
                    {
                        ncc.MaNhaCungCap,
                        ncc.TenNhaCungCap,

                        DonGiaNhapGanNhat =
                            ganNhat?.DonGiaNhap,

                        NgayNhapGanNhat =
                            ganNhat?.NgayNhap,

                        SoPhieuNhap = cacLanNhap
                            .Select(x =>
                                x.MaPhieuNhap)
                            .Distinct()
                            .Count(),

                        TongSoLuongNhap = cacLanNhap
                            .Sum(x => x.SoLuong)
                    };
                })
                .OrderByDescending(x =>
                    x.NgayNhapGanNhat.HasValue)
                .ThenByDescending(x =>
                    x.NgayNhapGanNhat)
                .ThenByDescending(x =>
                    x.SoPhieuNhap)
                .ThenBy(x =>
                    x.TenNhaCungCap)
                .ToList();

            var nhaCungCapDeXuat =
                danhSach.FirstOrDefault(x =>
                    x.SoPhieuNhap > 0);

            // ======================================
            // CẤP QUYỀN NHẬP HÀNG CHO CHỦ QUÁN
            // ======================================

            // Đã kiểm tra tài khoản và quyền
            // chi nhánh ở đầu phương thức.

            // Chủ quán không cần hồ sơ nhân viên.
            // Quản lý đã được kiểm tra hồ sơ
            // nhân viên trong CoQuyenChiNhanh.

            return Ok(new
            {
                maChiNhanh,
                chiNhanh.TenChiNhanh,

                maNguyenLieu,
                nguyenLieu.TenNguyenLieu,
                nguyenLieu.DonViTinh,

                TonHienTai =
                    tonKho?.SoLuongTon,

                MucTonToiThieu =
                    tonKho?.MucTonToiThieu,

                MaNhaCungCapDeXuat =
                    nhaCungCapDeXuat?.MaNhaCungCap,

                NhaCungCaps = danhSach,

                CoTheNhap = true,

                LyDoKhongTheNhap = (string?)null
            });
        }

        // ==========================================
        // TẠO PHIẾU NHẬP
        // POST: api/PhieuNhap
        // ==========================================

        [HttpPost]
        public async Task<IActionResult> Create(
            [FromBody] TaoPhieuNhapDTO dto,
            [FromQuery] int? maChiNhanh = null)
        {
            var taiKhoan =
                await LayTaiKhoanDangNhap();

            if (taiKhoan == null)
                return Forbid();

            var laChuQuan =
                taiKhoan.VaiTro == "ChuQuan" &&
                User.IsInRole("ChuQuan");

            var laQuanLy =
                taiKhoan.VaiTro == "QuanLyChiNhanh" &&
                User.IsInRole("QuanLyChiNhanh");

            if (!laChuQuan && !laQuanLy)
                return Forbid();

            var nhanVien =
                await LayNhanVienDangNhap();

            // Chỉ quản lý bắt buộc có hồ sơ nhân viên.

            if (
                laQuanLy &&
                (
                    nhanVien == null ||
                    nhanVien.ChiNhanh == null ||
                    !nhanVien.ChiNhanh.TrangThai
                )
            )
            {
                return BadRequest(new
                {
                    message =
                        "Quản lý chưa được gắn với nhân viên hoạt động."
                });
            }

            // Nếu chủ quán không có hồ sơ nhân viên,
            // sử dụng chi nhánh được chọn từ trang AI.

            var chiNhanhNhap =
                maChiNhanh ??
                nhanVien?.MaChiNhanh;

            if (!chiNhanhNhap.HasValue ||
                chiNhanhNhap.Value <= 0)
            {
                return BadRequest(new
                {
                    message =
                        "Vui lòng chọn chi nhánh nhập hàng."
                });
            }

            if (!await CoQuyenChiNhanh(
                chiNhanhNhap.Value))
            {
                return Forbid();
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
                        "Nguyên liệu trong phiếu nhập bị trùng."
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
                                chiNhanhNhap.Value &&
                            c.TrangThai);

                if (!chiNhanhHopLe)
                {
                    return BadRequest(new
                    {
                        message =
                            "Chi nhánh không hoạt động."
                    });
                }

                var nhaCungCapHopLe =
                    await _context.NhaCungCaps
                        .AnyAsync(n =>
                            n.MaNhaCungCap ==
                                dto.MaNhaCungCap &&
                            n.TrangThai);

                if (!nhaCungCapHopLe)
                {
                    return BadRequest(new
                    {
                        message =
                            "Nhà cung cấp không hoạt động."
                    });
                }

                var now = DateTime.Now;

                // ==================================
                // LẬP PHIẾU NHẬP
                // ==================================

                var phieuNhap = new PhieuNhap
                {
                    MaNhaCungCap =
                        dto.MaNhaCungCap,

                    MaChiNhanh =
                        chiNhanhNhap.Value,

                    // Không gán nhân viên giả
                    // khi chủ quán lập phiếu.

                    MaNhanVien =
                        nhanVien != null &&
                        nhanVien.MaChiNhanh ==
                            chiNhanhNhap.Value
                            ? nhanVien.MaNhanVien
                            : null,

                    // Lưu đúng tài khoản thực hiện.

                    MaTaiKhoanNguoiTao =
                        taiKhoan.MaTaiKhoan,

                    NgayNhap = now,

                    TongTien = 0,

                    GhiChu =
                        dto.GhiChu?.Trim(),

                    TrangThai = "DaNhap"
                };

                _context.PhieuNhaps.Add(
                    phieuNhap);

                await _context.SaveChangesAsync();

                decimal tongTien = 0;

                // ==================================
                // CHI TIẾT VÀ TỒN KHO
                // ==================================

                foreach (var item in dto.ChiTiet)
                {
                    if (item.SoLuong < 0.01m ||
                        item.DonGiaNhap < 0)
                    {
                        await transaction
                            .RollbackAsync();

                        return BadRequest(new
                        {
                            message =
                                "Số lượng hoặc đơn giá không hợp lệ."
                        });
                    }

                    var nguyenLieuHopLe =
                        await _context.NguyenLieus
                            .AnyAsync(n =>
                                n.MaNguyenLieu ==
                                    item.MaNguyenLieu &&
                                n.TrangThai);

                    if (!nguyenLieuHopLe)
                    {
                        await transaction
                            .RollbackAsync();

                        return BadRequest(new
                        {
                            message =
                                $"Nguyên liệu mã {item.MaNguyenLieu} không hoạt động."
                        });
                    }

                    tongTien +=
                        item.SoLuong *
                        item.DonGiaNhap;

                    _context.ChiTietPhieuNhaps.Add(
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
                        });

                    var tonKho =
                        await _context.TonKhos
                            .FirstOrDefaultAsync(t =>
                                t.MaNguyenLieu ==
                                    item.MaNguyenLieu &&
                                t.MaChiNhanh ==
                                    chiNhanhNhap.Value);

                    if (tonKho == null)
                    {
                        _context.TonKhos.Add(
                            new TonKho
                            {
                                MaNguyenLieu =
                                    item.MaNguyenLieu,

                                MaChiNhanh =
                                    chiNhanhNhap.Value,

                                SoLuongTon =
                                    item.SoLuong,

                                MucTonToiThieu = 0,

                                NgayCapNhat = now
                            });
                    }
                    else
                    {
                        tonKho.SoLuongTon +=
                            item.SoLuong;

                        tonKho.NgayCapNhat = now;
                    }
                }

                phieuNhap.TongTien = tongTien;

                await _context.SaveChangesAsync();

                await transaction.CommitAsync();

                return Ok(new
                {
                    message =
                        "Nhập hàng thành công.",

                    maPhieuNhap =
                        phieuNhap.MaPhieuNhap,

                    maChiNhanh =
                        phieuNhap.MaChiNhanh,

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

        // ==========================================
        // DANH SÁCH PHIẾU NHẬP
        // ==========================================

        [HttpGet("chi-nhanh/{maChiNhanh:int}")]
        public async Task<IActionResult> GetTheoChiNhanh(
            int maChiNhanh)
        {
            if (!await CoQuyenChiNhanh(maChiNhanh))
                return Forbid();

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

            var danhSach =
                await _context.PhieuNhaps
                    .AsNoTracking()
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
                        p.MaTaiKhoanNguoiTao,

                        TenNguoiLap =
                            p.NhanVien != null
                                ? p.NhanVien.HoTen
                                : p.TaiKhoanNguoiTao != null
                                    ? p.TaiKhoanNguoiTao.TenDangNhap
                                    : "Chưa xác định",

                        p.NgayNhap,
                        p.TongTien,
                        p.GhiChu,
                        p.TrangThai
                    })
                    .ToListAsync();

            return Ok(danhSach);
        }

        // ==========================================
        // CHI TIẾT PHIẾU NHẬP
        // ==========================================

        [HttpGet("{id:int}")]
        public async Task<IActionResult> GetById(
            int id)
        {
            var phieuNhap =
                await _context.PhieuNhaps
                    .AsNoTracking()
                    .Include(p => p.NhaCungCap)
                    .Include(p => p.ChiNhanh)
                    .Include(p => p.NhanVien)
                    .Include(p => p.TaiKhoanNguoiTao)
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
                    .AsNoTracking()
                    .Where(c =>
                        c.MaPhieuNhap == id)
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

            var tenNguoiLap =
                phieuNhap.NhanVien?.HoTen ??
                phieuNhap.TaiKhoanNguoiTao?.TenDangNhap ??
                "Chưa xác định";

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
                phieuNhap.MaTaiKhoanNguoiTao,

                HoTenNhanVien = tenNguoiLap,

                TenNguoiLap = tenNguoiLap,

                phieuNhap.NgayNhap,
                phieuNhap.TongTien,
                phieuNhap.GhiChu,
                phieuNhap.TrangThai,

                ChiTiet = chiTiet
            });
        }
    }
}