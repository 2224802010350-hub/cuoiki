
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
    [Authorize(Roles = "ChuQuan")]
    public class DinhMucNguyenLieuController
        : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public DinhMucNguyenLieuController(
            ApplicationDbContext context)
        {
            _context = context;
        }

        // ==========================================
        // DANH SÁCH MÓN VÀ SỐ LƯỢNG ĐỊNH MỨC
        // ==========================================

        [HttpGet("mon-an")]
        public async Task<IActionResult> GetMonAn()
        {
            var data = await _context.MonAns
                .AsNoTracking()
                .Where(m => m.TrangThai)
                .OrderBy(m => m.MaDanhMuc)
                .ThenBy(m => m.TenMon)
                .Select(m => new
                {
                    m.MaMon,
                    m.TenMon,
                    m.GiaBan,
                    m.MaDanhMuc,

                    SoNguyenLieu =
                        _context.DinhMucNguyenLieus
                        .Count(d =>
                            d.MaMon == m.MaMon &&
                            d.TrangThai),

                    CoDinhMucGiaDinh =
                        _context.DinhMucNguyenLieus
                        .Any(d =>
                            d.MaMon == m.MaMon &&
                            d.TrangThai &&
                            d.LaGiaDinh)
                })
                .ToListAsync();

            return Ok(data);
        }

        // ==========================================
        // CHI TIẾT ĐỊNH MỨC THEO MÓN
        // ==========================================

        [HttpGet("mon-an/{maMon}")]
        public async Task<IActionResult> GetDinhMuc(
            int maMon,
            [FromQuery] int maChiNhanh = 1)
        {
            var mon = await _context.MonAns
                .AsNoTracking()
                .FirstOrDefaultAsync(m =>
                    m.MaMon == maMon);

            if (mon == null)
            {
                return NotFound(new
                {
                    message = "Không tìm thấy món ăn."
                });
            }

            if (!await _context.ChiNhanhs.AnyAsync(c =>
                c.MaChiNhanh == maChiNhanh))
            {
                return NotFound(new
                {
                    message = "Không tìm thấy chi nhánh."
                });
            }

            var dinhMucs =
                await _context.DinhMucNguyenLieus
                .AsNoTracking()
                .Where(d =>
                    d.MaMon == maMon &&
                    d.TrangThai)
                .Select(d => new
                {
                    d.MaDinhMuc,
                    d.MaMon,
                    d.MaNguyenLieu,

                    d.NguyenLieu.TenNguyenLieu,
                    d.NguyenLieu.DonViTinh,

                    NguyenLieuHoatDong =
                        d.NguyenLieu.TrangThai,

                    d.SoLuong,
                    d.GhiChu,
                    d.LaGiaDinh,
                    d.TrangThai
                })
                .ToListAsync();

            var ids = dinhMucs
                .Select(d => d.MaNguyenLieu)
                .ToList();

            // ======================================
            // LẤY ĐƠN GIÁ NHẬP GẦN NHẤT
            // ======================================

            var giaRaw = await (
                from p in _context.PhieuNhaps
                    .AsNoTracking()

                join ct in _context.ChiTietPhieuNhaps
                    .AsNoTracking()
                    on p.MaPhieuNhap
                    equals ct.MaPhieuNhap

                where
                    p.MaChiNhanh == maChiNhanh &&
                    p.TrangThai == "DaNhap" &&
                    p.NgayNhap <= DateTime.Now &&
                    ct.DonGiaNhap > 0 &&
                    ids.Contains(ct.MaNguyenLieu)

                orderby
                    p.NgayNhap descending,
                    p.MaPhieuNhap descending

                select new
                {
                    ct.MaNguyenLieu,
                    ct.DonGiaNhap
                })
                .ToListAsync();

            var giaMap = giaRaw
                .GroupBy(x => x.MaNguyenLieu)
                .ToDictionary(
                    g => g.Key,
                    g => g.First().DonGiaNhap);

            decimal tongChiPhiDaBiet = 0;

            int soThieuGia = 0;

            bool coGiaDinh = false;
            bool coNguyenLieuNgungHoatDong = false;

            var chiTiet = new List<object>();

            foreach (var d in dinhMucs)
            {
                decimal? donGia = null;
                decimal? thanhTien = null;

                if (giaMap.TryGetValue(
                    d.MaNguyenLieu,
                    out var gia))
                {
                    donGia = gia;

                    thanhTien = Math.Round(
                        d.SoLuong * gia,
                        2);

                    tongChiPhiDaBiet +=
                        thanhTien.Value;
                }
                else
                {
                    soThieuGia++;
                }

                if (d.LaGiaDinh)
                    coGiaDinh = true;

                if (!d.NguyenLieuHoatDong)
                    coNguyenLieuNgungHoatDong = true;

                chiTiet.Add(new
                {
                    d.MaDinhMuc,
                    d.MaMon,
                    d.MaNguyenLieu,

                    d.TenNguyenLieu,
                    d.DonViTinh,
                    d.NguyenLieuHoatDong,

                    d.SoLuong,
                    d.GhiChu,
                    d.LaGiaDinh,

                    DonGiaNhap = donGia,

                    ThanhTien = thanhTien
                });
            }

            // Chỉ tính giá vốn khi tất cả
            // nguyên liệu trong định mức có giá.

            bool duGia =
                dinhMucs.Count > 0 &&
                soThieuGia == 0 &&
                !coNguyenLieuNgungHoatDong;

            decimal? giaVon = duGia
                ? tongChiPhiDaBiet
                : null;

            decimal? loiNhuanLyThuyet = duGia
                ? mon.GiaBan - giaVon
                : null;

            decimal? tyLeGiaVon =
                duGia && mon.GiaBan > 0
                    ? Math.Round(
                        giaVon!.Value /
                        mon.GiaBan * 100,
                        2)
                    : null;

            return Ok(new
            {
                mon.MaMon,
                mon.TenMon,
                mon.GiaBan,

                MaChiNhanh = maChiNhanh,

                SoNguyenLieu = dinhMucs.Count,

                CoDinhMucGiaDinh = coGiaDinh,

                CoNguyenLieuNgungHoatDong =
                    coNguyenLieuNgungHoatDong,

                SoNguyenLieuThieuGia = soThieuGia,

                TongChiPhiDaBiet =
                    tongChiPhiDaBiet,

                GiaVonNguyenLieu = giaVon,

                LoiNhuanLyThuyet =
                    loiNhuanLyThuyet,

                TyLeGiaVon = tyLeGiaVon,

                ChiTiet = chiTiet,

                GhiChu =
                    "Chi phí nguyên liệu theo định mức " +
                    "và giá nhập gần nhất. " +
                    "Chưa bao gồm nhân công, mặt bằng, " +
                    "điện nước và chi phí khác."
            });
        }

        // ==========================================
        // THÊM HOẶC CẬP NHẬT ĐỊNH MỨC
        // ==========================================

        [HttpPost("mon-an/{maMon}")]
        public async Task<IActionResult> LuuDinhMuc(
            int maMon,
            [FromBody] LuuDinhMucDTO dto)
        {
            if (dto.SoLuong !=
                Math.Round(dto.SoLuong, 4))
            {
                return BadRequest(new
                {
                    message =
                        "Số lượng chỉ được tối đa 4 chữ số thập phân."
                });
            }

            await using var transaction =
                await _context.Database
                    .BeginTransactionAsync(
                        IsolationLevel.Serializable);

            var mon = await _context.MonAns
                .FirstOrDefaultAsync(m =>
                    m.MaMon == maMon &&
                    m.TrangThai);

            if (mon == null)
            {
                return BadRequest(new
                {
                    message =
                        "Món ăn không tồn tại hoặc ngừng bán."
                });
            }

            var nguyenLieu =
                await _context.NguyenLieus
                .FirstOrDefaultAsync(n =>
                    n.MaNguyenLieu ==
                        dto.MaNguyenLieu &&
                    n.TrangThai);

            if (nguyenLieu == null ||
                nguyenLieu.DonViTinh ==
                    "Chưa xác định")
            {
                return BadRequest(new
                {
                    message =
                        "Nguyên liệu không hợp lệ."
                });
            }

            var dinhMuc =
                await _context.DinhMucNguyenLieus
                .FirstOrDefaultAsync(d =>
                    d.MaMon == maMon &&
                    d.MaNguyenLieu ==
                        dto.MaNguyenLieu);

            if (dinhMuc == null)
            {
                dinhMuc = new DinhMucNguyenLieu
                {
                    MaMon = maMon,

                    MaNguyenLieu =
                        dto.MaNguyenLieu
                };

                _context.DinhMucNguyenLieus
                    .Add(dinhMuc);
            }

            dinhMuc.SoLuong = dto.SoLuong;

            dinhMuc.GhiChu =
                dto.GhiChu?.Trim();

            dinhMuc.LaGiaDinh = dto.LaGiaDinh;

            dinhMuc.TrangThai = true;

            await _context.SaveChangesAsync();

            await transaction.CommitAsync();

            return Ok(new
            {
                message = "Lưu định mức thành công.",

                dinhMuc.MaDinhMuc
            });
        }

        // ==========================================
        // NGỪNG SỬ DỤNG ĐỊNH MỨC
        // ==========================================

        [HttpDelete("{maDinhMuc}")]
        public async Task<IActionResult> NgungDinhMuc(
            int maDinhMuc)
        {
            var dinhMuc =
                await _context.DinhMucNguyenLieus
                .FirstOrDefaultAsync(d =>
                    d.MaDinhMuc == maDinhMuc);

            if (dinhMuc == null)
            {
                return NotFound(new
                {
                    message =
                        "Không tìm thấy định mức."
                });
            }

            dinhMuc.TrangThai = false;

            await _context.SaveChangesAsync();

            return Ok(new
            {
                message =
                    "Đã ngừng sử dụng định mức."
            });
        }
    }
}
