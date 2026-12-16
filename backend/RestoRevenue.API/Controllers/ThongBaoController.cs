using System;
using System.Linq;
using System.Security.Claims;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using RestoRevenue.API.Data;
using RestoRevenue.API.Models;

namespace RestoRevenue.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize(Roles = "ChuQuan,QuanLyChiNhanh,NhanVien")]
    public class ThongBaoController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public ThongBaoController(
            ApplicationDbContext context)
        {
            _context = context;
        }

        // =====================================================
        // KIỂM TRA TÀI KHOẢN VÀ PHÂN QUYỀN
        // =====================================================

        private async Task<IQueryable<NguoiNhanThongBao>?>
            LayThongBaoCuaToi()
        {
            var claim = User.FindFirstValue(
                ClaimTypes.NameIdentifier
            );

            if (!int.TryParse(
                claim,
                out var maTaiKhoan))
            {
                return null;
            }

            var taiKhoan = await _context.TaiKhoans
                .AsNoTracking()
                .FirstOrDefaultAsync(t =>
                    t.MaTaiKhoan == maTaiKhoan &&
                    t.TrangThai
                );

            if (taiKhoan == null)
                return null;

            if (!User.IsInRole(taiKhoan.VaiTro))
                return null;

            var query = _context.NguoiNhanThongBaos
                .Where(n =>
                    n.MaTaiKhoan == maTaiKhoan
                );

            // =================================================
            // CHỦ QUÁN
            // =================================================

            if (taiKhoan.VaiTro == "ChuQuan")
            {
                return query;
            }

            // =================================================
            // QUẢN LÝ VÀ NHÂN VIÊN
            // =================================================

            if (taiKhoan.VaiTro == "QuanLyChiNhanh" ||
                taiKhoan.VaiTro == "NhanVien")
            {
                var maChiNhanh = await _context.NhanViens
                    .AsNoTracking()
                    .Where(n =>
                        n.MaTaiKhoan == maTaiKhoan &&
                        n.TrangThai &&
                        n.ChiNhanh != null &&
                        n.ChiNhanh.TrangThai
                    )
                    .Select(n => (int?)n.MaChiNhanh)
                    .FirstOrDefaultAsync();

                if (!maChiNhanh.HasValue)
                    return null;

                return query.Where(n =>
                    n.ThongBao != null &&
                    n.ThongBao.MaChiNhanh ==
                        maChiNhanh.Value
                );
            }

            return null;
        }

        // =====================================================
        // DANH SÁCH THÔNG BÁO
        // GET: api/ThongBao
        // =====================================================

        [HttpGet]
        public async Task<IActionResult> GetDanhSach(
            [FromQuery] bool chuaDoc = false,
            [FromQuery] int trang = 1,
            [FromQuery] int soLuong = 30)
        {
            var query = await LayThongBaoCuaToi();

            if (query == null)
                return Forbid();

            trang = Math.Clamp(trang, 1, 100000);

            soLuong = Math.Clamp(soLuong, 1, 100);

            var soChuaDoc = await query
                .CountAsync(n => !n.DaDoc);

            if (chuaDoc)
            {
                query = query.Where(n => !n.DaDoc);
            }

            var tongSo = await query.CountAsync();

            var danhSach = await query
                .AsNoTracking()
                .OrderByDescending(n =>
                    n.ThongBao!.NgayTao
                )
                .ThenByDescending(n =>
                    n.MaThongBao
                )
                .Skip((trang - 1) * soLuong)
                .Take(soLuong)
                .Select(n => new
                {
                    n.MaThongBao,

                    n.ThongBao!.MaChiNhanh,

                    TenChiNhanh = _context.ChiNhanhs
                        .Where(c =>
                            c.MaChiNhanh ==
                                n.ThongBao.MaChiNhanh
                        )
                        .Select(c => c.TenChiNhanh)
                        .FirstOrDefault(),

                    n.ThongBao.LoaiThongBao,

                    n.ThongBao.TieuDe,

                    n.ThongBao.NoiDung,

                    n.ThongBao.MucDo,

                    n.ThongBao.MaThamChieu,

                    n.ThongBao.NgayTao,

                    n.DaDoc,

                    n.NgayDoc
                })
                .ToListAsync();

            return Ok(new
            {
                soChuaDoc,

                tongSo,

                trang,

                soLuong,

                danhSach = danhSach.Select(n => new
                {
                    n.MaThongBao,

                    n.MaChiNhanh,

                    n.TenChiNhanh,

                    n.LoaiThongBao,

                    n.TieuDe,

                    n.NoiDung,

                    n.MucDo,

                    n.MaThamChieu,

                    NgayTao = DateTime.SpecifyKind(
                        n.NgayTao,
                        DateTimeKind.Utc
                    ),

                    n.DaDoc,

                    NgayDoc = n.NgayDoc.HasValue

                        ? DateTime.SpecifyKind(
                            n.NgayDoc.Value,
                            DateTimeKind.Utc
                        )

                        : (DateTime?)null
                })
            });
        }

        // =====================================================
        // ĐẾM THÔNG BÁO CHƯA ĐỌC
        // GET: api/ThongBao/chua-doc
        // =====================================================

        [HttpGet("chua-doc")]
        public async Task<IActionResult> GetSoChuaDoc()
        {
            var query = await LayThongBaoCuaToi();

            if (query == null)
                return Forbid();

            var soChuaDoc = await query
                .CountAsync(n => !n.DaDoc);

            return Ok(new
            {
                soChuaDoc
            });
        }

        // =====================================================
        // ĐÁNH DẤU MỘT THÔNG BÁO ĐÃ ĐỌC
        // PATCH: api/ThongBao/{id}/da-doc
        // =====================================================

        [HttpPatch("{id:int}/da-doc")]
        public async Task<IActionResult> DanhDauDaDoc(
            int id)
        {
            var query = await LayThongBaoCuaToi();

            if (query == null)
                return Forbid();

            var thongBao = await query
                .FirstOrDefaultAsync(n =>
                    n.MaThongBao == id
                );

            if (thongBao == null)
            {
                return NotFound(new
                {
                    message =
                        "Không tìm thấy thông báo."
                });
            }

            if (!thongBao.DaDoc)
            {
                thongBao.DaDoc = true;

                thongBao.NgayDoc = DateTime.UtcNow;

                await _context.SaveChangesAsync();
            }

            return Ok(new
            {
                message =
                    "Đã đánh dấu thông báo là đã đọc."
            });
        }

        // =====================================================
        // ĐÁNH DẤU TẤT CẢ ĐÃ ĐỌC
        // PATCH: api/ThongBao/doc-tat-ca
        // =====================================================

        [HttpPatch("doc-tat-ca")]
        public async Task<IActionResult> DocTatCa()
        {
            var query = await LayThongBaoCuaToi();

            if (query == null)
                return Forbid();

            var now = DateTime.UtcNow;

            var soLuong = await query
                .Where(n => !n.DaDoc)
                .ExecuteUpdateAsync(setters =>
                    setters
                        .SetProperty(
                            n => n.DaDoc,
                            true
                        )
                        .SetProperty(
                            n => n.NgayDoc,
                            (DateTime?)now
                        )
                );

            return Ok(new
            {
                message = "Đã đọc tất cả thông báo.",

                soLuong
            });
        }
    }
}