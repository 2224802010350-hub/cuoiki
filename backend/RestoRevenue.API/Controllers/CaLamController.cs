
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
    [Authorize]
    public class CaLamController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public CaLamController(ApplicationDbContext context)
        {
            _context = context;
        }

        // ==========================================
        // LẤY NHÂN VIÊN ĐANG ĐĂNG NHẬP
        // ==========================================

        private async Task<NhanVien?> LayNhanVienDangNhap()
        {
            var maTaiKhoanClaim = User.FindFirstValue(
                ClaimTypes.NameIdentifier
            );

            if (!int.TryParse(
                maTaiKhoanClaim,
                out var maTaiKhoan))
            {
                return null;
            }

            return await _context.NhanViens
                .Include(nv => nv.ChiNhanh)
                .FirstOrDefaultAsync(nv =>
                    nv.MaTaiKhoan == maTaiKhoan
                );
        }

        // ==========================================
        // MỞ CA LÀM VIỆC
        // POST: api/CaLam/mo-ca
        // ==========================================

        [HttpPost("mo-ca")]
        public async Task<IActionResult> MoCa(
            [FromBody] MoCaDTO dto)
        {
            await using var transaction =
                await _context.Database
                    .BeginTransactionAsync(
                        IsolationLevel.Serializable
                    );

            var nhanVien =
                await LayNhanVienDangNhap();

            if (nhanVien == null)
            {
                return BadRequest(new
                {
                    message =
                        "Tài khoản chưa được gắn với nhân viên."
                });
            }

            if (!nhanVien.TrangThai)
            {
                return BadRequest(new
                {
                    message =
                        "Nhân viên đã ngừng hoạt động."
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

            if (dto.TienDauCa < 0)
            {
                return BadRequest(new
                {
                    message =
                        "Tiền đầu ca không được âm."
                });
            }

            // Phải chấm công vào ca trước

            var chamCongGanNhat =
                await _context.ChamCongs
                    .Where(cc =>
                        cc.MaNhanVien ==
                            nhanVien.MaNhanVien
                    )
                    .OrderByDescending(cc =>
                        cc.ThoiGian
                    )
                    .ThenByDescending(cc =>
                        cc.MaChamCong
                    )
                    .FirstOrDefaultAsync();

            if (chamCongGanNhat == null ||
                chamCongGanNhat.LoaiChamCong != "VaoCa")
            {
                return BadRequest(new
                {
                    message =
                        "Bạn phải chấm công vào ca trước khi mở ca."
                });
            }

            // Không mở hai ca cùng lúc

            var coCaDangMo =
                await _context.CaLams
                    .AnyAsync(ca =>
                        ca.MaNhanVien ==
                            nhanVien.MaNhanVien &&
                        ca.TrangThai == "DangMo"
                    );

            if (coCaDangMo)
            {
                return BadRequest(new
                {
                    message =
                        "Bạn đang có một ca chưa đóng."
                });
            }

            // Tạo ca mới.
            // Không cần các bàn phải trống.

            var caLam = new CaLam
            {
                MaNhanVien =
                    nhanVien.MaNhanVien,

                MaChiNhanh =
                    nhanVien.MaChiNhanh,

                ThoiGianMo =
                    DateTime.Now,

                TienDauCa =
                    dto.TienDauCa,

                TienCuoiCa =
                    null,

                TongDoanhThu =
                    0,

                TrangThai =
                    "DangMo"
            };

            _context.CaLams.Add(caLam);

            await _context.SaveChangesAsync();

            await transaction.CommitAsync();

            return Ok(new
            {
                message =
                    "Mở ca thành công.",

                maCa =
                    caLam.MaCa,

                thoiGianMo =
                    caLam.ThoiGianMo,

                tienDauCa =
                    caLam.TienDauCa
            });
        }

        // ==========================================
        // LẤY CA ĐANG MỞ
        // GET: api/CaLam/dang-mo
        // ==========================================

        [HttpGet("dang-mo")]
        public async Task<IActionResult> GetCaDangMo()
        {
            var nhanVien =
                await LayNhanVienDangNhap();

            if (nhanVien == null)
            {
                return BadRequest(new
                {
                    message =
                        "Tài khoản chưa được gắn với nhân viên."
                });
            }

            var caLam =
                await _context.CaLams
                    .AsNoTracking()
                    .Where(ca =>
                        ca.MaNhanVien ==
                            nhanVien.MaNhanVien &&
                        ca.TrangThai == "DangMo"
                    )
                    .OrderByDescending(ca =>
                        ca.ThoiGianMo
                    )
                    .FirstOrDefaultAsync();

            if (caLam == null)
            {
                return NotFound(new
                {
                    message =
                        "Hiện tại bạn không có ca đang mở."
                });
            }

            // Doanh thu tính theo ca thanh toán,
            // không tính theo ca tạo đơn hàng.

            var tongDoanhThuHienTai =
                await _context.HoaDons
                    .Where(h =>
                        h.MaCa == caLam.MaCa &&
                        h.TrangThai == "DaThanhToan"
                    )
                    .SumAsync(h =>
                        (decimal?)h.TongTien
                    ) ?? 0;

            return Ok(new CaLamResponseDTO
            {
                MaCa =
                    caLam.MaCa,

                MaNhanVien =
                    nhanVien.MaNhanVien,

                HoTen =
                    nhanVien.HoTen,

                MaChiNhanh =
                    caLam.MaChiNhanh,

                TenChiNhanh =
                    nhanVien.ChiNhanh?.TenChiNhanh
                    ?? string.Empty,

                ThoiGianMo =
                    caLam.ThoiGianMo,

                ThoiGianDong =
                    caLam.ThoiGianDong,

                TienDauCa =
                    caLam.TienDauCa,

                TienCuoiCa =
                    caLam.TienCuoiCa,

                GhiChuChenhLech = caLam.GhiChuChenhLech,

                TongDoanhThu =
                    tongDoanhThuHienTai,

                DoanhThuTienMat = await _context.HoaDons.Where(h => h.MaCa == caLam.MaCa && h.TrangThai == "DaThanhToan" && h.PhuongThucThanhToan == "TienMat").SumAsync(h => (decimal?)h.TongTien) ?? 0,

                DoanhThuChuyenKhoan = await _context.HoaDons.Where(h => h.MaCa == caLam.MaCa && h.TrangThai == "DaThanhToan" && h.PhuongThucThanhToan == "ChuyenKhoan").SumAsync(h => (decimal?)h.TongTien) ?? 0,

                DoanhThuVnPay = await _context.HoaDons.Where(h => h.MaCa == caLam.MaCa && h.TrangThai == "DaThanhToan" && h.PhuongThucThanhToan == "VnPay").SumAsync(h => (decimal?)h.TongTien) ?? 0,

                SoGiaoDichVnPayChoXuLy = await _context.GiaoDichVnPays.CountAsync(g => g.MaCa == caLam.MaCa && (g.TrangThai == "ChoThanhToan" || g.TrangThai == "CanDoiSoat")),

                TrangThai =
                    caLam.TrangThai
            });
        }

        // ==========================================
        // LỊCH SỬ CA LÀM VIỆC
        // GET: api/CaLam/cua-toi
        // ==========================================

        [HttpGet("cua-toi")]
        public async Task<IActionResult> GetCuaToi()
        {
            var nhanVien =
                await LayNhanVienDangNhap();

            if (nhanVien == null)
            {
                return BadRequest(new
                {
                    message =
                        "Tài khoản chưa được gắn với nhân viên."
                });
            }

            var danhSach =
                await _context.CaLams
                    .AsNoTracking()
                    .Where(ca =>
                        ca.MaNhanVien ==
                            nhanVien.MaNhanVien
                    )
                    .OrderByDescending(ca =>
                        ca.ThoiGianMo
                    )
                    .Select(ca =>
                        new CaLamResponseDTO
                        {
                            MaCa =
                                ca.MaCa,

                            MaNhanVien =
                                ca.MaNhanVien,

                            HoTen =
                                nhanVien.HoTen,

                            MaChiNhanh =
                                ca.MaChiNhanh,

                            TenChiNhanh =
                                nhanVien.ChiNhanh != null
                                    ? nhanVien.ChiNhanh.TenChiNhanh
                                    : string.Empty,

                            ThoiGianMo =
                                ca.ThoiGianMo,

                            ThoiGianDong =
                                ca.ThoiGianDong,

                            TienDauCa =
                                ca.TienDauCa,

                            TienCuoiCa =
                                ca.TienCuoiCa,

                            GhiChuChenhLech = ca.GhiChuChenhLech,

                            TongDoanhThu =
                                ca.TrangThai == "DangMo"
                                    ? (_context.HoaDons
                                        .Where(h =>
                                            h.MaCa == ca.MaCa &&
                                            h.TrangThai == "DaThanhToan"
                                        )
                                        .Sum(h =>
                                            (decimal?)h.TongTien
                                        ) ?? 0)
                                    : ca.TongDoanhThu,

                            DoanhThuTienMat = _context.HoaDons.Where(h => h.MaCa == ca.MaCa && h.TrangThai == "DaThanhToan" && h.PhuongThucThanhToan == "TienMat").Sum(h => (decimal?)h.TongTien) ?? 0,

                            DoanhThuChuyenKhoan = _context.HoaDons.Where(h => h.MaCa == ca.MaCa && h.TrangThai == "DaThanhToan" && h.PhuongThucThanhToan == "ChuyenKhoan").Sum(h => (decimal?)h.TongTien) ?? 0,

                            DoanhThuVnPay = _context.HoaDons.Where(h => h.MaCa == ca.MaCa && h.TrangThai == "DaThanhToan" && h.PhuongThucThanhToan == "VnPay").Sum(h => (decimal?)h.TongTien) ?? 0,

                            SoGiaoDichVnPayChoXuLy = _context.GiaoDichVnPays.Count(g => g.MaCa == ca.MaCa && (g.TrangThai == "ChoThanhToan" || g.TrangThai == "CanDoiSoat")),

                            TrangThai =
                                ca.TrangThai
                        }
                    )
                    .ToListAsync();

            return Ok(danhSach);
        }

        // ==========================================
        // ĐÓNG CA LÀM VIỆC
        // POST: api/CaLam/dong-ca
        //
        // Cho phép đóng ca khi vẫn còn
        // bàn hoặc đơn chưa thanh toán.
        // ==========================================

        [HttpPost("dong-ca")]
        public async Task<IActionResult> DongCa(
            [FromBody] DongCaDTO dto)
        {
            await using var transaction =
                await _context.Database
                    .BeginTransactionAsync(
                        IsolationLevel.Serializable
                    );

            var nhanVien =
                await LayNhanVienDangNhap();

            if (nhanVien == null ||
                !nhanVien.TrangThai)
            {
                return BadRequest(new
                {
                    message =
                        "Không xác định được nhân viên hoặc nhân viên đã ngừng hoạt động."
                });
            }

            if (dto.TienCuoiCa < 0 || decimal.Round(dto.TienCuoiCa, 2) != dto.TienCuoiCa || dto.TienCuoiCa > 9999999999999999.99m)
            {
                return BadRequest(new
                {
                    message =
                        "Tiền cuối ca phải không âm, có tối đa 2 chữ số thập phân và nằm trong giới hạn lưu trữ."
                });
            }

            var caDangMo =
                await _context.CaLams
                    .Where(c =>
                        c.MaNhanVien ==
                            nhanVien.MaNhanVien &&
                        c.TrangThai == "DangMo"
                    )
                    .OrderByDescending(c =>
                        c.ThoiGianMo
                    )
                    .FirstOrDefaultAsync();

            if (caDangMo == null)
            {
                return BadRequest(new
                {
                    message =
                        "Bạn không có ca nào đang mở."
                });
            }

            // Chặn đóng ca nếu VNPAY chưa có kết quả cuối cùng.
            var soGiaoDichVnPayChuaXuLy =
                await _context.GiaoDichVnPays
                    .CountAsync(g =>
                        g.MaCa == caDangMo.MaCa &&
                        (g.TrangThai == "ChoThanhToan" ||
                         g.TrangThai == "CanDoiSoat")
                    );

            if (soGiaoDichVnPayChuaXuLy > 0)
            {
                return Conflict(new
                {
                    message = "Ca còn giao dịch VNPAY đang chờ hoặc cần đối soát. Vui lòng xử lý trước khi đóng ca.",
                    soGiaoDichVnPayChuaXuLy
                });
            }

            // ======================================
            // THỐNG KÊ ĐƠN CHƯA THANH TOÁN
            //
            // Chỉ dùng để thông báo.
            // Không dùng để chặn đóng ca.
            // ======================================

            var donChuaThanhToan =
                _context.DonHangs
                    .Where(d =>
                        d.MaChiNhanh ==
                            caDangMo.MaChiNhanh &&
                        d.TrangThai == "DangPhucVu"
                    );

            var soDonChuaThanhToan =
                await donChuaThanhToan.CountAsync();

            var soBanDangPhucVu =
                await donChuaThanhToan
                    .Select(d => d.MaBan)
                    .Distinct()
                    .CountAsync();

            var tongTienChuaThanhToan =
                await _context.ChiTietDonHangs
                    .Where(ct =>
                        donChuaThanhToan.Any(d =>
                            d.MaDonHang ==
                                ct.MaDonHang
                        )
                    )
                    .SumAsync(ct =>
                        (decimal?)(
                            ct.DonGia * ct.SoLuong
                        )
                    ) ?? 0;

            // ======================================
            // CHỐT DOANH THU CA HIỆN TẠI
            //
            // Chỉ tính các hóa đơn đã thanh toán
            // thuộc ca đang đóng.
            // ======================================

            var tongDoanhThu =
                await _context.HoaDons
                    .Where(h =>
                        h.MaCa == caDangMo.MaCa &&
                        h.TrangThai == "DaThanhToan"
                    )
                    .SumAsync(h =>
                        (decimal?)h.TongTien
                    ) ?? 0;

            // Doanh thu tiền mặt

            var doanhThuTienMat =
                await _context.HoaDons
                    .Where(h =>
                        h.MaCa == caDangMo.MaCa &&
                        h.TrangThai == "DaThanhToan" &&
                        h.PhuongThucThanhToan == "TienMat"
                    )
                    .SumAsync(h =>
                        (decimal?)h.TongTien
                    ) ?? 0;

            // Doanh thu chuyển khoản

            var doanhThuChuyenKhoan =
                await _context.HoaDons
                    .Where(h =>
                        h.MaCa == caDangMo.MaCa &&
                        h.TrangThai == "DaThanhToan" &&
                        h.PhuongThucThanhToan == "ChuyenKhoan"
                    )
                    .SumAsync(h =>
                        (decimal?)h.TongTien
                    ) ?? 0;

            // Doanh thu VNPAY (không tính vào tiền mặt).
            var doanhThuVnPay =
                await _context.HoaDons
                    .Where(h =>
                        h.MaCa == caDangMo.MaCa &&
                        h.TrangThai == "DaThanhToan" &&
                        h.PhuongThucThanhToan == "VnPay"
                    )
                    .SumAsync(h => (decimal?)h.TongTien) ?? 0;

            // Đối soát lại trên máy chủ trong cùng giao dịch.
            var tienMatDuKien = caDangMo.TienDauCa + doanhThuTienMat;
            var chenhLechTienMat = dto.TienCuoiCa - tienMatDuKien;
            var ghiChu = dto.GhiChuChenhLech?.Trim();

            if (chenhLechTienMat != 0 && string.IsNullOrWhiteSpace(ghiChu))
            {
                return BadRequest(new
                {
                    message = "Tiền mặt cuối ca có chênh lệch. Vui lòng nhập lý do trước khi đóng ca.",
                    tienMatDuKien,
                    chenhLechTienMat
                });
            }

            // ======================================
            // ĐÓNG CA
            // ======================================

            caDangMo.TongDoanhThu =
                tongDoanhThu;

            caDangMo.TienCuoiCa =
                dto.TienCuoiCa;

            caDangMo.GhiChuChenhLech = chenhLechTienMat != 0 ? ghiChu : null;

            caDangMo.ThoiGianDong =
                DateTime.Now;

            caDangMo.TrangThai =
                "DaDong";

            // QUAN TRỌNG:
            //
            // Không thay đổi trạng thái bàn.
            // Không hoàn tất đơn hàng.
            // Không thay đổi MaCa của đơn hàng.
            // Không xóa món đã gọi.
            //
            // Ca tiếp theo sẽ tiếp tục phục vụ.

            await _context.SaveChangesAsync();

            await transaction.CommitAsync();

            return Ok(new
            {
                message =
                    soDonChuaThanhToan > 0
                        ? "Đóng ca thành công. Các đơn chưa thanh toán được giữ lại cho nhân viên ca tiếp theo."
                        : "Đóng ca thành công.",

                maCa =
                    caDangMo.MaCa,

                tienDauCa =
                    caDangMo.TienDauCa,

                tienCuoiCa =
                    caDangMo.TienCuoiCa,

                tongDoanhThu =
                    caDangMo.TongDoanhThu,

                doanhThuTienMat =
                    doanhThuTienMat,

                doanhThuChuyenKhoan =
                    doanhThuChuyenKhoan,

                doanhThuVnPay =
                    doanhThuVnPay,

                tienMatDuKien,
                chenhLechTienMat,
                ghiChuChenhLech = caDangMo.GhiChuChenhLech,
                soGiaoDichVnPayChoXuLy = 0,

                thoiGianMo =
                    caDangMo.ThoiGianMo,

                thoiGianDong =
                    caDangMo.ThoiGianDong,

                soDonChuaThanhToan =
                    soDonChuaThanhToan,

                soBanDangPhucVu =
                    soBanDangPhucVu,

                tongTienChuaThanhToan =
                    tongTienChuaThanhToan
            });
        }
    }
}
