
using System.Security.Claims;
using System.Text;
using System.Linq.Expressions;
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
    public class NhanVienController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public NhanVienController(ApplicationDbContext context)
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
                    n.MaTaiKhoan == maTaiKhoan &&
                    n.TrangThai);
        }

        private async Task<int?> LayChiNhanhQuanLy()
        {
            var nv = await LayNhanVienDangNhap();

            if (nv == null ||
                nv.ChiNhanh == null ||
                !nv.ChiNhanh.TrangThai)
            {
                return null;
            }

            return nv.MaChiNhanh;
        }

        // =====================================================
        // RESPONSE DÙNG CHUNG
        // =====================================================

        private static readonly
            Expression<Func<NhanVien, NhanVienResponseDTO>>
            ResponseSelector = nv => new NhanVienResponseDTO
            {
                MaNhanVien = nv.MaNhanVien,
                HoTen = nv.HoTen,
                SoDienThoai = nv.SoDienThoai,
                Email = nv.Email,
                ChucVu = nv.ChucVu,
                NgayVaoLam = nv.NgayVaoLam,
                TrangThai = nv.TrangThai,
                MaTaiKhoan = nv.MaTaiKhoan,

                TenDangNhap = nv.TaiKhoan != null
                    ? nv.TaiKhoan.TenDangNhap
                    : string.Empty,

                VaiTro = nv.TaiKhoan != null
                    ? nv.TaiKhoan.VaiTro
                    : string.Empty,

                TrangThaiTaiKhoan = nv.TaiKhoan != null
                    && nv.TaiKhoan.TrangThai,

                MaChiNhanh = nv.MaChiNhanh,

                TenChiNhanh = nv.ChiNhanh != null
                    ? nv.ChiNhanh.TenChiNhanh
                    : string.Empty
            };

        // =====================================================
        // DANH SÁCH NHÂN VIÊN
        // =====================================================

        [HttpGet]
        public async Task<IActionResult> GetAll()
        {
            var query = _context.NhanViens
                .AsNoTracking()
                .AsQueryable();

            if (User.IsInRole("QuanLyChiNhanh"))
            {
                var maChiNhanh = await LayChiNhanhQuanLy();

                if (maChiNhanh == null)
                {
                    return Forbid();
                }

                query = query.Where(n =>
                    n.MaChiNhanh == maChiNhanh.Value);
            }

            var danhSach = await query
                .OrderBy(n => n.HoTen)
                .Select(ResponseSelector)
                .ToListAsync();

            return Ok(danhSach);
        }

        // =====================================================
        // CHI TIẾT NHÂN VIÊN
        // =====================================================

        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(int id)
        {
            var query = _context.NhanViens
                .AsNoTracking()
                .Where(n => n.MaNhanVien == id);

            if (User.IsInRole("QuanLyChiNhanh"))
            {
                var maChiNhanh = await LayChiNhanhQuanLy();

                if (maChiNhanh == null)
                {
                    return Forbid();
                }

                query = query.Where(n =>
                    n.MaChiNhanh == maChiNhanh.Value);
            }

            var nhanVien = await query
                .Select(ResponseSelector)
                .FirstOrDefaultAsync();

            if (nhanVien == null)
            {
                return NotFound(new
                {
                    message = "Không tìm thấy nhân viên."
                });
            }

            return Ok(nhanVien);
        }

        // =====================================================
        // TẠO NHÂN VIÊN TỪ TÀI KHOẢN ĐÃ CÓ
        // GIỮ LẠI API CŨ
        // =====================================================

        [HttpPost]
        public async Task<IActionResult> Create(
            [FromBody] TaoNhanVienDTO dto)
        {
            if (User.IsInRole("QuanLyChiNhanh"))
            {
                var maChiNhanh = await LayChiNhanhQuanLy();

                if (maChiNhanh == null ||
                    dto.MaChiNhanh != maChiNhanh.Value)
                {
                    return Forbid();
                }
            }

            var taiKhoan = await _context.TaiKhoans
                .FindAsync(dto.MaTaiKhoan);

            if (taiKhoan == null || !taiKhoan.TrangThai)
            {
                return BadRequest(new
                {
                    message = "Tài khoản không tồn tại hoặc đã bị khóa."
                });
            }

            if (User.IsInRole("QuanLyChiNhanh") &&
                taiKhoan.VaiTro != "NhanVien")
            {
                return Forbid();
            }

            var daSuDung = await _context.NhanViens
                .AnyAsync(n =>
                    n.MaTaiKhoan == dto.MaTaiKhoan);

            if (daSuDung)
            {
                return BadRequest(new
                {
                    message = "Tài khoản đã được gắn với nhân viên."
                });
            }

            var chiNhanh = await _context.ChiNhanhs
                .FindAsync(dto.MaChiNhanh);

            if (chiNhanh == null || !chiNhanh.TrangThai)
            {
                return BadRequest(new
                {
                    message = "Chi nhánh không tồn tại hoặc đã ngừng hoạt động."
                });
            }

            if (string.IsNullOrWhiteSpace(dto.HoTen))
            {
                return BadRequest(new
                {
                    message = "Họ tên không được để trống."
                });
            }

            var nhanVien = new NhanVien
            {
                HoTen = dto.HoTen.Trim(),
                SoDienThoai = dto.SoDienThoai?.Trim(),
                Email = dto.Email?.Trim(),
                ChucVu = dto.ChucVu?.Trim(),
                NgayVaoLam = dto.NgayVaoLam,
                TrangThai = true,
                MaTaiKhoan = dto.MaTaiKhoan,
                MaChiNhanh = dto.MaChiNhanh
            };

            _context.NhanViens.Add(nhanVien);
            await _context.SaveChangesAsync();

            return CreatedAtAction(
                nameof(GetById),
                new { id = nhanVien.MaNhanVien },
                new
                {
                    message = "Tạo nhân viên thành công.",
                    maNhanVien = nhanVien.MaNhanVien
                });
        }

        // =====================================================
        // TẠO NHÂN VIÊN KÈM TÀI KHOẢN
        // =====================================================

        [HttpPost("tao-kem-tai-khoan")]
        public async Task<IActionResult> TaoKemTaiKhoan(
            [FromBody] TaoNhanVienKemTaiKhoanDTO dto)
        {
            int maChiNhanh;
            string vaiTro;

            if (User.IsInRole("ChuQuan"))
            {
                if (!dto.MaChiNhanh.HasValue ||
                    dto.MaChiNhanh.Value <= 0)
                {
                    return BadRequest(new
                    {
                        message = "Vui lòng chọn chi nhánh."
                    });
                }

                maChiNhanh = dto.MaChiNhanh.Value;
                vaiTro = dto.VaiTro.Trim();

                if (vaiTro != "NhanVien" &&
                    vaiTro != "QuanLyChiNhanh")
                {
                    return BadRequest(new
                    {
                        message = "Vai trò chỉ nhận NhanVien hoặc QuanLyChiNhanh."
                    });
                }
            }
            else
            {
                var chiNhanhQuanLy =
                    await LayChiNhanhQuanLy();

                if (!chiNhanhQuanLy.HasValue)
                {
                    return Forbid();
                }

                maChiNhanh = chiNhanhQuanLy.Value;
                vaiTro = "NhanVien";
            }

            var chiNhanh = await _context.ChiNhanhs
                .FindAsync(maChiNhanh);

            if (chiNhanh == null || !chiNhanh.TrangThai)
            {
                return BadRequest(new
                {
                    message = "Chi nhánh không tồn tại hoặc đã ngừng hoạt động."
                });
            }

            var tenDangNhap = dto.TenDangNhap.Trim();

            if (string.IsNullOrWhiteSpace(tenDangNhap) ||
                string.IsNullOrWhiteSpace(dto.HoTen))
            {
                return BadRequest(new
                {
                    message = "Họ tên và tên đăng nhập không được để trống."
                });
            }

            if (Encoding.UTF8.GetByteCount(dto.MatKhau) > 72)
            {
                return BadRequest(new
                {
                    message = "Mật khẩu không được vượt quá 72 byte."
                });
            }

            await using var transaction =
                await _context.Database.BeginTransactionAsync(
                    System.Data.IsolationLevel.Serializable);

            try
            {
                var daTonTai = await _context.TaiKhoans
                    .AnyAsync(t =>
                        t.TenDangNhap == tenDangNhap);

                if (daTonTai)
                {
                    await transaction.RollbackAsync();

                    return BadRequest(new
                    {
                        message = "Tên đăng nhập đã tồn tại."
                    });
                }

                var taiKhoan = new TaiKhoan
                {
                    TenDangNhap = tenDangNhap,

                    MatKhau = BCrypt.Net.BCrypt.HashPassword(
                        dto.MatKhau),

                    VaiTro = vaiTro,
                    TrangThai = true,
                    NgayTao = DateTime.Now
                };

                _context.TaiKhoans.Add(taiKhoan);
                await _context.SaveChangesAsync();

                var nhanVien = new NhanVien
                {
                    HoTen = dto.HoTen.Trim(),
                    SoDienThoai = dto.SoDienThoai?.Trim(),
                    Email = dto.Email?.Trim(),

                    ChucVu = string.IsNullOrWhiteSpace(
                        dto.ChucVu)
                        ? (vaiTro == "QuanLyChiNhanh"
                            ? "Quản lý chi nhánh"
                            : "Nhân viên")
                        : dto.ChucVu.Trim(),

                    NgayVaoLam =
                        dto.NgayVaoLam ?? DateTime.Now,

                    TrangThai = true,
                    MaTaiKhoan = taiKhoan.MaTaiKhoan,
                    MaChiNhanh = maChiNhanh
                };

                _context.NhanViens.Add(nhanVien);
                await _context.SaveChangesAsync();

                await transaction.CommitAsync();

                return Ok(new
                {
                    message = "Tạo nhân viên và tài khoản thành công.",

                    nhanVien = new NhanVienResponseDTO
                    {
                        MaNhanVien = nhanVien.MaNhanVien,
                        HoTen = nhanVien.HoTen,
                        SoDienThoai = nhanVien.SoDienThoai,
                        Email = nhanVien.Email,
                        ChucVu = nhanVien.ChucVu,
                        NgayVaoLam = nhanVien.NgayVaoLam,
                        TrangThai = nhanVien.TrangThai,
                        MaTaiKhoan = taiKhoan.MaTaiKhoan,
                        TenDangNhap = taiKhoan.TenDangNhap,
                        VaiTro = taiKhoan.VaiTro,
                        TrangThaiTaiKhoan = taiKhoan.TrangThai,
                        MaChiNhanh = maChiNhanh,
                        TenChiNhanh = chiNhanh.TenChiNhanh
                    }
                });
            }
            catch
            {
                await transaction.RollbackAsync();
                throw;
            }
        }

        // =====================================================
        // KIỂM TRA QUYỀN SỬA NHÂN VIÊN
        // =====================================================

        private async Task<bool> CoQuyenSuaNhanVien(
            NhanVien nhanVien)
        {
            if (User.IsInRole("ChuQuan"))
            {
                return true;
            }

            var maChiNhanh = await LayChiNhanhQuanLy();

            if (maChiNhanh == null ||
                nhanVien.MaChiNhanh != maChiNhanh.Value)
            {
                return false;
            }

            var vaiTro = await _context.TaiKhoans
                .Where(t =>
                    t.MaTaiKhoan == nhanVien.MaTaiKhoan)
                .Select(t => t.VaiTro)
                .FirstOrDefaultAsync();

            return vaiTro == "NhanVien";
        }

        // =====================================================
        // CẬP NHẬT NHÂN VIÊN
        // =====================================================

        [HttpPut("{id}")]
        public async Task<IActionResult> Update(
            int id,
            [FromBody] CapNhatNhanVienDTO dto)
        {
            var nhanVien = await _context.NhanViens
                .Include(n => n.TaiKhoan)
                .FirstOrDefaultAsync(n =>
                    n.MaNhanVien == id);

            if (nhanVien == null)
            {
                return NotFound(new
                {
                    message = "Không tìm thấy nhân viên."
                });
            }

            if (!await CoQuyenSuaNhanVien(nhanVien))
            {
                return Forbid();
            }

            if (User.IsInRole("QuanLyChiNhanh") &&
                dto.MaChiNhanh != nhanVien.MaChiNhanh)
            {
                return Forbid();
            }

            if (nhanVien.TaiKhoan?.VaiTro == "ChuQuan")
            {
                return BadRequest(new
                {
                    message = "Không sửa hồ sơ Chủ quán tại đây."
                });
            }

            var chiNhanh = await _context.ChiNhanhs
                .FindAsync(dto.MaChiNhanh);

            if (chiNhanh == null ||
                (!chiNhanh.TrangThai &&
                 dto.MaChiNhanh != nhanVien.MaChiNhanh))
            {
                return BadRequest(new
                {
                    message = "Chi nhánh không hợp lệ."
                });
            }

            if (string.IsNullOrWhiteSpace(dto.HoTen))
            {
                return BadRequest(new
                {
                    message = "Họ tên không được để trống."
                });
            }

            // Không chuyển chi nhánh hoặc ngừng nhân viên
            // khi vẫn còn ca đang mở.

            if (dto.MaChiNhanh != nhanVien.MaChiNhanh ||
                !dto.TrangThai)
            {
                var conCa = await _context.CaLams
                    .AnyAsync(c =>
                        c.MaNhanVien == id &&
                        c.TrangThai == "DangMo");

                if (conCa)
                {
                    return BadRequest(new
                    {
                        message = "Nhân viên vẫn còn ca đang mở."
                    });
                }
            }

            nhanVien.HoTen = dto.HoTen.Trim();
            nhanVien.SoDienThoai = dto.SoDienThoai?.Trim();
            nhanVien.Email = dto.Email?.Trim();
            nhanVien.ChucVu = dto.ChucVu?.Trim();
            nhanVien.NgayVaoLam = dto.NgayVaoLam;
            nhanVien.MaChiNhanh = dto.MaChiNhanh;
            nhanVien.TrangThai = dto.TrangThai;

            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "Cập nhật nhân viên thành công."
            });
        }

        // =====================================================
        // ĐỔI TRẠNG THÁI NHÂN VIÊN
        // =====================================================

        [HttpPatch("{id}/trang-thai")]
        public async Task<IActionResult> UpdateTrangThai(
            int id,
            [FromBody] bool trangThai)
        {
            var nhanVien = await _context.NhanViens
                .Include(n => n.TaiKhoan)
                .Include(n => n.ChiNhanh)
                .FirstOrDefaultAsync(n =>
                    n.MaNhanVien == id);

            if (nhanVien == null)
            {
                return NotFound(new
                {
                    message = "Không tìm thấy nhân viên."
                });
            }

            if (!await CoQuyenSuaNhanVien(nhanVien))
            {
                return Forbid();
            }

            if (nhanVien.TaiKhoan?.VaiTro == "ChuQuan")
            {
                return BadRequest(new
                {
                    message = "Không thay đổi trạng thái Chủ quán."
                });
            }

            if (trangThai &&
                (nhanVien.ChiNhanh == null ||
                 !nhanVien.ChiNhanh.TrangThai))
            {
                return BadRequest(new
                {
                    message = "Chi nhánh đang ngừng hoạt động."
                });
            }

            if (!trangThai)
            {
                var conCa = await _context.CaLams
                    .AnyAsync(c =>
                        c.MaNhanVien == id &&
                        c.TrangThai == "DangMo");

                if (conCa)
                {
                    return BadRequest(new
                    {
                        message = "Nhân viên vẫn còn ca đang mở."
                    });
                }
            }

            nhanVien.TrangThai = trangThai;

            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = trangThai
                    ? "Đã kích hoạt nhân viên."
                    : "Đã ngừng hoạt động nhân viên."
            });
        }
    }
}
