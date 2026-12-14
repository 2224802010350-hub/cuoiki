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
    public class MonAnController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public MonAnController(ApplicationDbContext context)
        {
            _context = context;
        }

        // =====================================================
        // LẤY TẤT CẢ MÓN ĂN
        // GET: api/MonAn
        // =====================================================

        [HttpGet]
        public async Task<IActionResult> GetAll()
        {
            var danhSach = await _context.MonAns
                .OrderBy(mon => mon.TenMon)
                .Select(mon => new MonAnResponseDTO
                {
                    MaMon = mon.MaMon,
                    TenMon = mon.TenMon,

                    MaDanhMuc = mon.MaDanhMuc,
                    TenDanhMuc = mon.DanhMucMon != null
                        ? mon.DanhMucMon.TenDanhMuc
                        : string.Empty,

                    GiaBan = mon.GiaBan,
                    HinhAnh = mon.HinhAnh,
                    MoTa = mon.MoTa,
                    TrangThai = mon.TrangThai
                })
                .ToListAsync();

            return Ok(danhSach);
        }


        // =====================================================
        // LẤY MÓN THEO DANH MỤC
        // GET: api/MonAn/danh-muc/1
        // =====================================================

        [HttpGet("danh-muc/{maDanhMuc}")]
        public async Task<IActionResult> GetTheoDanhMuc(
            int maDanhMuc)
        {
            var danhMucTonTai = await _context.DanhMucMons
                .AnyAsync(dm => dm.MaDanhMuc == maDanhMuc);

            if (!danhMucTonTai)
            {
                return NotFound(new
                {
                    message = "Không tìm thấy danh mục món."
                });
            }

            var danhSach = await _context.MonAns
                .Where(mon => mon.MaDanhMuc == maDanhMuc)
                .OrderBy(mon => mon.TenMon)
                .Select(mon => new MonAnResponseDTO
                {
                    MaMon = mon.MaMon,
                    TenMon = mon.TenMon,

                    MaDanhMuc = mon.MaDanhMuc,
                    TenDanhMuc = mon.DanhMucMon != null
                        ? mon.DanhMucMon.TenDanhMuc
                        : string.Empty,

                    GiaBan = mon.GiaBan,
                    HinhAnh = mon.HinhAnh,
                    MoTa = mon.MoTa,
                    TrangThai = mon.TrangThai
                })
                .ToListAsync();

            return Ok(danhSach);
        }


        // =====================================================
        // CHI TIẾT MÓN
        // GET: api/MonAn/1
        // =====================================================

        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(int id)
        {
            var monAn = await _context.MonAns
                .Where(mon => mon.MaMon == id)
                .Select(mon => new MonAnResponseDTO
                {
                    MaMon = mon.MaMon,
                    TenMon = mon.TenMon,

                    MaDanhMuc = mon.MaDanhMuc,
                    TenDanhMuc = mon.DanhMucMon != null
                        ? mon.DanhMucMon.TenDanhMuc
                        : string.Empty,

                    GiaBan = mon.GiaBan,
                    HinhAnh = mon.HinhAnh,
                    MoTa = mon.MoTa,
                    TrangThai = mon.TrangThai
                })
                .FirstOrDefaultAsync();

            if (monAn == null)
            {
                return NotFound(new
                {
                    message = "Không tìm thấy món ăn."
                });
            }

            return Ok(monAn);
        }


        // =====================================================
        // TẠO MÓN ĂN
        // Chỉ Chủ quán / Quản lý
        // POST: api/MonAn
        // =====================================================

[Authorize(Roles = "ChuQuan")]
        [HttpPost]
        public async Task<IActionResult> Create(
            [FromBody] TaoMonAnDTO dto)
        {
            var danhMuc = await _context.DanhMucMons
                .FirstOrDefaultAsync(
                    dm => dm.MaDanhMuc == dto.MaDanhMuc
                );

            if (danhMuc == null)
            {
                return BadRequest(new
                {
                    message = "Danh mục món không tồn tại."
                });
            }

            if (!danhMuc.TrangThai)
            {
                return BadRequest(new
                {
                    message =
                        "Danh mục món đang ngừng sử dụng."
                });
            }

            var tenMon = dto.TenMon.Trim();

            var daTonTai = await _context.MonAns
                .AnyAsync(mon =>
                    mon.MaDanhMuc == dto.MaDanhMuc &&
                    mon.TenMon == tenMon
                );

            if (daTonTai)
            {
                return BadRequest(new
                {
                    message =
                        "Món ăn đã tồn tại trong danh mục này."
                });
            }

            var monAn = new MonAn
            {
                TenMon = tenMon,
                MaDanhMuc = dto.MaDanhMuc,
                GiaBan = dto.GiaBan,
                HinhAnh = dto.HinhAnh?.Trim(),
                MoTa = dto.MoTa?.Trim(),
                TrangThai = true
            };

            _context.MonAns.Add(monAn);

            await _context.SaveChangesAsync();

            return CreatedAtAction(
                nameof(GetById),
                new { id = monAn.MaMon },
                new
                {
                    message = "Tạo món ăn thành công.",
                    maMon = monAn.MaMon
                }
            );
        }


        // =====================================================
        // CẬP NHẬT MÓN ĂN
        // PUT: api/MonAn/1
        // =====================================================

        [Authorize(Roles = "ChuQuan")]
        [HttpPut("{id}")]
        public async Task<IActionResult> Update(
            int id,
            [FromBody] CapNhatMonAnDTO dto)
        {
            var monAn = await _context.MonAns
                .FirstOrDefaultAsync(mon => mon.MaMon == id);

            if (monAn == null)
            {
                return NotFound(new
                {
                    message = "Không tìm thấy món ăn."
                });
            }

            var danhMuc = await _context.DanhMucMons
                .FirstOrDefaultAsync(
                    dm => dm.MaDanhMuc == dto.MaDanhMuc
                );

            if (danhMuc == null)
            {
                return BadRequest(new
                {
                    message = "Danh mục món không tồn tại."
                });
            }

            if (!danhMuc.TrangThai)
            {
                return BadRequest(new
                {
                    message =
                        "Danh mục món đang ngừng sử dụng."
                });
            }

            var tenMon = dto.TenMon.Trim();

            var trungTen = await _context.MonAns
                .AnyAsync(mon =>
                    mon.MaDanhMuc == dto.MaDanhMuc &&
                    mon.TenMon == tenMon &&
                    mon.MaMon != id
                );

            if (trungTen)
            {
                return BadRequest(new
                {
                    message =
                        "Món ăn đã tồn tại trong danh mục này."
                });
            }

            monAn.TenMon = tenMon;
            monAn.MaDanhMuc = dto.MaDanhMuc;
            monAn.GiaBan = dto.GiaBan;
            monAn.HinhAnh = dto.HinhAnh?.Trim();
            monAn.MoTa = dto.MoTa?.Trim();
            monAn.TrangThai = dto.TrangThai;

            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "Cập nhật món ăn thành công."
            });
        }


        // =====================================================
        // BẬT / TẮT MÓN ĂN
        // PATCH: api/MonAn/1/trang-thai
        // =====================================================

        [Authorize(Roles = "ChuQuan")]
        [HttpPatch("{id}/trang-thai")]
        public async Task<IActionResult> UpdateTrangThai(
            int id,
            [FromBody] bool trangThai)
        {
            var monAn = await _context.MonAns
                .FirstOrDefaultAsync(mon => mon.MaMon == id);

            if (monAn == null)
            {
                return NotFound(new
                {
                    message = "Không tìm thấy món ăn."
                });
            }

            monAn.TrangThai = trangThai;

            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = trangThai
                    ? "Đã kích hoạt món ăn."
                    : "Đã ngừng bán món ăn."
            });
        }
    }
}