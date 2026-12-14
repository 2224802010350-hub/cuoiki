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
    public class BanController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public BanController(ApplicationDbContext context)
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
        // LẤY DANH SÁCH BÀN THEO CHI NHÁNH
        // GET: api/Ban/chi-nhanh/1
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

            var danhSach = await _context.Bans
                .Where(b =>
                    b.MaChiNhanh == maChiNhanh)
                .OrderBy(b => b.TenBan)
                .Select(b => new BanResponseDTO
                {
                    MaBan = b.MaBan,
                    TenBan = b.TenBan,
                    MaChiNhanh = b.MaChiNhanh,

                    TenChiNhanh =
                        b.ChiNhanh != null
                            ? b.ChiNhanh.TenChiNhanh
                            : string.Empty,

                    TrangThai = b.TrangThai
                })
                .ToListAsync();

            return Ok(danhSach);
        }


        // =====================================================
        // LẤY CHI TIẾT BÀN
        // GET: api/Ban/1
        // =====================================================

        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(int id)
        {
            var ban = await _context.Bans
                .Where(b => b.MaBan == id)
                .Select(b => new BanResponseDTO
                {
                    MaBan = b.MaBan,
                    TenBan = b.TenBan,
                    MaChiNhanh = b.MaChiNhanh,

                    TenChiNhanh =
                        b.ChiNhanh != null
                            ? b.ChiNhanh.TenChiNhanh
                            : string.Empty,

                    TrangThai = b.TrangThai
                })
                .FirstOrDefaultAsync();

            if (ban == null)
            {
                return NotFound(new
                {
                    message =
                        "Không tìm thấy bàn."
                });
            }

            if (!await CoQuyenChiNhanh(
                ban.MaChiNhanh))
            {
                return Forbid();
            }

            return Ok(ban);
        }


        // =====================================================
        // TẠO BÀN
        // Chủ quán: mọi chi nhánh
        // Quản lý: chỉ chi nhánh của mình
        // POST: api/Ban
        // =====================================================

        [Authorize(
            Roles = "ChuQuan,QuanLyChiNhanh")]
        [HttpPost]
        public async Task<IActionResult> Create(
            [FromBody] TaoBanDTO dto)
        {
            if (!await CoQuyenChiNhanh(
                dto.MaChiNhanh))
            {
                return Forbid();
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

            var tenBan = dto.TenBan.Trim();

            if (string.IsNullOrWhiteSpace(tenBan))
            {
                return BadRequest(new
                {
                    message =
                        "Tên bàn không được để trống."
                });
            }

            var daTonTai = await _context.Bans
                .AnyAsync(b =>
                    b.MaChiNhanh ==
                        dto.MaChiNhanh &&
                    b.TenBan == tenBan);

            if (daTonTai)
            {
                return BadRequest(new
                {
                    message =
                        "Tên bàn đã tồn tại trong chi nhánh này."
                });
            }

            var ban = new Ban
            {
                TenBan = tenBan,
                MaChiNhanh = dto.MaChiNhanh,
                TrangThai = "Trong"
            };

            _context.Bans.Add(ban);

            await _context.SaveChangesAsync();

            return CreatedAtAction(
                nameof(GetById),
                new
                {
                    id = ban.MaBan
                },
                new
                {
                    message =
                        "Tạo bàn thành công.",

                    maBan = ban.MaBan
                }
            );
        }


        // =====================================================
        // CẬP NHẬT BÀN
        // Chủ quán: mọi chi nhánh
        // Quản lý: chỉ chi nhánh của mình
        // PUT: api/Ban/1
        // =====================================================

        [Authorize(
            Roles = "ChuQuan,QuanLyChiNhanh")]
        [HttpPut("{id}")]
        public async Task<IActionResult> Update(
            int id,
            [FromBody] CapNhatBanDTO dto)
        {
            var ban = await _context.Bans
                .FirstOrDefaultAsync(b =>
                    b.MaBan == id);

            if (ban == null)
            {
                return NotFound(new
                {
                    message =
                        "Không tìm thấy bàn."
                });
            }

            if (!await CoQuyenChiNhanh(
                ban.MaChiNhanh))
            {
                return Forbid();
            }

            var trangThaiHopLe = new[]
            {
                "Trong",
                "DangPhucVu"
            };

            if (!trangThaiHopLe.Contains(
                dto.TrangThai))
            {
                return BadRequest(new
                {
                    message =
                        "Trạng thái bàn không hợp lệ."
                });
            }

            var tenBan = dto.TenBan.Trim();

            if (string.IsNullOrWhiteSpace(tenBan))
            {
                return BadRequest(new
                {
                    message =
                        "Tên bàn không được để trống."
                });
            }

            var trungTen = await _context.Bans
                .AnyAsync(b =>
                    b.MaChiNhanh ==
                        ban.MaChiNhanh &&
                    b.TenBan == tenBan &&
                    b.MaBan != id);

            if (trungTen)
            {
                return BadRequest(new
                {
                    message =
                        "Tên bàn đã tồn tại trong chi nhánh này."
                });
            }

            ban.TenBan = tenBan;
            ban.TrangThai = dto.TrangThai;

            await _context.SaveChangesAsync();

            return Ok(new
            {
                message =
                    "Cập nhật bàn thành công."
            });
        }
    }
}