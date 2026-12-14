
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.AspNetCore.Authorization;
using RestoRevenue.API.Data;
using RestoRevenue.API.DTOs;
using RestoRevenue.API.Models;

namespace RestoRevenue.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class AuthController : ControllerBase
    {
        private readonly ApplicationDbContext _context;
        private readonly IConfiguration _configuration;

        public AuthController(
            ApplicationDbContext context,
            IConfiguration configuration)
        {
            _context = context;
            _configuration = configuration;
        }

        // =====================================================
        // DANH SÁCH TÀI KHOẢN
        // =====================================================

        [Authorize(Roles = "ChuQuan")]
        [HttpGet("tai-khoan")]
        public async Task<IActionResult> GetTaiKhoan()
        {
            var danhSach = await _context.TaiKhoans
                .AsNoTracking()
                .OrderBy(t => t.TenDangNhap)
                .Select(t => new TaiKhoanResponseDTO
                {
                    MaTaiKhoan = t.MaTaiKhoan,
                    TenDangNhap = t.TenDangNhap,
                    VaiTro = t.VaiTro,
                    TrangThai = t.TrangThai
                })
                .ToListAsync();

            return Ok(danhSach);
        }

        // =====================================================
        // TẠO TÀI KHOẢN
        // =====================================================

        [Authorize(Roles = "ChuQuan")]
        [HttpPost("tao-tai-khoan")]
        public async Task<IActionResult> TaoTaiKhoan(
            [FromBody] TaoTaiKhoanDTO dto)
        {
            var tenDangNhap = dto.TenDangNhap.Trim();

            if (string.IsNullOrWhiteSpace(tenDangNhap))
            {
                return BadRequest(new
                {
                    message = "Tên đăng nhập không được để trống."
                });
            }

            if (Encoding.UTF8.GetByteCount(dto.MatKhau) > 72)
            {
                return BadRequest(new
                {
                    message = "Mật khẩu không được vượt quá 72 byte."
                });
            }

            var daTonTai = await _context.TaiKhoans
                .AnyAsync(t =>
                    t.TenDangNhap == tenDangNhap);

            if (daTonTai)
            {
                return BadRequest(new
                {
                    message = "Tên đăng nhập đã tồn tại."
                });
            }

            var vaiTroHopLe = new[]
            {
                "NhanVien",
                "QuanLyChiNhanh",
                "ChuQuan"
            };

            if (!vaiTroHopLe.Contains(dto.VaiTro))
            {
                return BadRequest(new
                {
                    message = "Vai trò không hợp lệ."
                });
            }

            var taiKhoan = new TaiKhoan
            {
                TenDangNhap = tenDangNhap,

                MatKhau = BCrypt.Net.BCrypt.HashPassword(
                    dto.MatKhau),

                VaiTro = dto.VaiTro,
                TrangThai = true,
                NgayTao = DateTime.Now
            };

            _context.TaiKhoans.Add(taiKhoan);
            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "Tạo tài khoản thành công.",

                taiKhoan = new TaiKhoanResponseDTO
                {
                    MaTaiKhoan = taiKhoan.MaTaiKhoan,
                    TenDangNhap = taiKhoan.TenDangNhap,
                    VaiTro = taiKhoan.VaiTro,
                    TrangThai = taiKhoan.TrangThai
                }
            });
        }

        // =====================================================
        // KHÓA / MỞ KHÓA TÀI KHOẢN
        // =====================================================

        [Authorize(Roles = "ChuQuan")]
        [HttpPatch("tai-khoan/{id}/trang-thai")]
        public async Task<IActionResult> UpdateTrangThai(
            int id,
            [FromBody] bool trangThai)
        {
            var taiKhoan = await _context.TaiKhoans
                .FindAsync(id);

            if (taiKhoan == null)
            {
                return NotFound(new
                {
                    message = "Không tìm thấy tài khoản."
                });
            }

            // Không khóa tài khoản chủ quán
            // từ chức năng quản lý nhân sự.

            if (taiKhoan.VaiTro == "ChuQuan")
            {
                return BadRequest(new
                {
                    message = "Không được thay đổi trạng thái tài khoản Chủ quán."
                });
            }

            taiKhoan.TrangThai = trangThai;

            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = trangThai
                    ? "Đã mở khóa tài khoản."
                    : "Đã khóa tài khoản."
            });
        }

        // =====================================================
        // ĐẶT LẠI MẬT KHẨU
        // =====================================================

        [Authorize(Roles = "ChuQuan")]
        [HttpPatch("tai-khoan/{id}/mat-khau")]
        public async Task<IActionResult> DatLaiMatKhau(
            int id,
            [FromBody] DatLaiMatKhauDTO dto)
        {
            var taiKhoan = await _context.TaiKhoans
                .FindAsync(id);

            if (taiKhoan == null)
            {
                return NotFound(new
                {
                    message = "Không tìm thấy tài khoản."
                });
            }

            if (taiKhoan.VaiTro == "ChuQuan")
            {
                return BadRequest(new
                {
                    message = "Không được đặt lại mật khẩu Chủ quán tại đây."
                });
            }

            if (Encoding.UTF8.GetByteCount(dto.MatKhauMoi) > 72)
            {
                return BadRequest(new
                {
                    message = "Mật khẩu không được vượt quá 72 byte."
                });
            }

            taiKhoan.MatKhau =
                BCrypt.Net.BCrypt.HashPassword(
                    dto.MatKhauMoi);

            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "Đặt lại mật khẩu thành công."
            });
        }

        // =====================================================
        // ĐĂNG NHẬP
        // =====================================================

        [HttpPost("dang-nhap")]
        public async Task<IActionResult> DangNhap(
            [FromBody] DangNhapDTO dto)
        {
            var tenDangNhap = dto.TenDangNhap.Trim();

            var taiKhoan = await _context.TaiKhoans
                .FirstOrDefaultAsync(t =>
                    t.TenDangNhap == tenDangNhap);

            if (taiKhoan == null)
            {
                return Unauthorized(new
                {
                    message = "Tên đăng nhập hoặc mật khẩu không đúng."
                });
            }

            if (!taiKhoan.TrangThai)
            {
                return Unauthorized(new
                {
                    message = "Tài khoản đã bị khóa."
                });
            }

            var matKhauDung = BCrypt.Net.BCrypt.Verify(
                dto.MatKhau,
                taiKhoan.MatKhau);

            if (!matKhauDung)
            {
                return Unauthorized(new
                {
                    message = "Tên đăng nhập hoặc mật khẩu không đúng."
                });
            }

            if (taiKhoan.VaiTro != "ChuQuan")
            {
                var nhanVien = await _context.NhanViens
                    .Include(n => n.ChiNhanh)
                    .FirstOrDefaultAsync(n =>
                        n.MaTaiKhoan == taiKhoan.MaTaiKhoan);

                if (nhanVien == null || !nhanVien.TrangThai)
                {
                    return Unauthorized(new
                    {
                        message = "Hồ sơ nhân viên chưa được kích hoạt hoặc đã ngừng hoạt động."
                    });
                }

                if (nhanVien.ChiNhanh == null ||
                    !nhanVien.ChiNhanh.TrangThai)
                {
                    return Unauthorized(new
                    {
                        message = "Chi nhánh đang ngừng hoạt động."
                    });
                }
            }

            return Ok(new
            {
                message = "Đăng nhập thành công.",
                token = TaoJwtToken(taiKhoan),

                taiKhoan = new TaiKhoanResponseDTO
                {
                    MaTaiKhoan = taiKhoan.MaTaiKhoan,
                    TenDangNhap = taiKhoan.TenDangNhap,
                    VaiTro = taiKhoan.VaiTro,
                    TrangThai = taiKhoan.TrangThai
                }
            });
        }

        // =====================================================
        // THÔNG TIN TÀI KHOẢN HIỆN TẠI
        // =====================================================

        [Authorize]
        [HttpGet("me")]
        public async Task<IActionResult> Me()
        {
            var claim = User.FindFirstValue(
                ClaimTypes.NameIdentifier);

            if (!int.TryParse(claim, out var maTaiKhoan))
            {
                return Unauthorized(new
                {
                    message = "Token không hợp lệ."
                });
            }

            var taiKhoan = await _context.TaiKhoans
                .FindAsync(maTaiKhoan);

            if (taiKhoan == null || !taiKhoan.TrangThai)
            {
                return Unauthorized(new
                {
                    message = "Tài khoản không tồn tại hoặc đã bị khóa."
                });
            }

            return Ok(new TaiKhoanResponseDTO
            {
                MaTaiKhoan = taiKhoan.MaTaiKhoan,
                TenDangNhap = taiKhoan.TenDangNhap,
                VaiTro = taiKhoan.VaiTro,
                TrangThai = taiKhoan.TrangThai
            });
        }

        // =====================================================
        // TẠO JWT TOKEN
        // =====================================================

        private string TaoJwtToken(TaiKhoan taiKhoan)
        {
            var jwtKey = _configuration["Jwt:Key"]
                ?? throw new InvalidOperationException(
                    "Jwt:Key chưa được cấu hình.");

            var jwtIssuer = _configuration["Jwt:Issuer"]
                ?? throw new InvalidOperationException(
                    "Jwt:Issuer chưa được cấu hình.");

            var jwtAudience = _configuration["Jwt:Audience"]
                ?? throw new InvalidOperationException(
                    "Jwt:Audience chưa được cấu hình.");

            var expireMinutes =
                _configuration.GetValue<int>(
                    "Jwt:ExpireMinutes");

            var claims = new List<Claim>
            {
                new Claim(
                    ClaimTypes.NameIdentifier,
                    taiKhoan.MaTaiKhoan.ToString()),

                new Claim(
                    ClaimTypes.Name,
                    taiKhoan.TenDangNhap),

                new Claim(
                    ClaimTypes.Role,
                    taiKhoan.VaiTro)
            };

            var key = new SymmetricSecurityKey(
                Encoding.UTF8.GetBytes(jwtKey));

            var credentials = new SigningCredentials(
                key,
                SecurityAlgorithms.HmacSha256);

            var token = new JwtSecurityToken(
                issuer: jwtIssuer,
                audience: jwtAudience,
                claims: claims,
                expires: DateTime.UtcNow.AddMinutes(
                    expireMinutes),
                signingCredentials: credentials);

            return new JwtSecurityTokenHandler()
                .WriteToken(token);
        }
    }
}
