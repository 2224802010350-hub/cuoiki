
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
    public class HoaDonController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public HoaDonController(
            ApplicationDbContext context)
        {
            _context = context;
        }

        // ==========================================
        // LẤY NHÂN VIÊN ĐANG ĐĂNG NHẬP
        // ==========================================

        private async Task<NhanVien?> LayNhanVienDangNhap()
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

            return await _context.NhanViens
                .FirstOrDefaultAsync(n =>
                    n.MaTaiKhoan == maTaiKhoan
                );
        }

        // ==========================================
        // KIỂM TRA QUYỀN CHI NHÁNH
        // ==========================================

        private async Task<bool> CoQuyenChiNhanh(
            int maChiNhanh)
        {
            // Chủ quán xem toàn chuỗi

            if (User.IsInRole("ChuQuan"))
            {
                return true;
            }

            // Quản lý và nhân viên
            // chỉ được xem chi nhánh của mình

            var nhanVien =
                await LayNhanVienDangNhap();

            return nhanVien != null &&
                   nhanVien.TrangThai &&
                   nhanVien.MaChiNhanh == maChiNhanh;
        }

        // ==========================================
        // THANH TOÁN ĐƠN HÀNG
        // POST: api/HoaDon/thanh-toan/1
        //
        // Cho phép thanh toán đơn từ ca trước.
        // Doanh thu thuộc ca của người thu tiền.
        // ==========================================

        [HttpPost("thanh-toan/{maDonHang}")]
        public async Task<IActionResult> ThanhToan(
            int maDonHang,
            [FromBody] ThanhToanDTO dto)
        {
            // Kiểm tra phương thức thanh toán

            if (string.IsNullOrWhiteSpace(
                dto.PhuongThucThanhToan))
            {
                return BadRequest(new
                {
                    message =
                        "Phương thức thanh toán không được để trống."
                });
            }

            var phuongThuc =
                dto.PhuongThucThanhToan.Trim();

            if (phuongThuc != "TienMat" &&
                phuongThuc != "ChuyenKhoan")
            {
                return BadRequest(new
                {
                    message =
                        "Phương thức thanh toán chỉ nhận TienMat hoặc ChuyenKhoan."
                });
            }

            // ======================================
            // TRANSACTION
            //
            // Bắt đầu trước khi đọc ca, đơn hàng
            // và chi tiết để hạn chế xung đột.
            // ======================================

            await using var transaction =
                await _context.Database
                    .BeginTransactionAsync(
                        IsolationLevel.Serializable
                    );

            try
            {
                // ==================================
                // KIỂM TRA NHÂN VIÊN
                // ==================================

                var nhanVien =
                    await LayNhanVienDangNhap();

                if (nhanVien == null ||
                    !nhanVien.TrangThai)
                {
                    return BadRequest(new
                    {
                        message =
                            "Nhân viên không tồn tại hoặc đã ngừng hoạt động."
                    });
                }

                var chiNhanh =
                    await _context.ChiNhanhs
                        .AsNoTracking()
                        .FirstOrDefaultAsync(cn =>
                            cn.MaChiNhanh ==
                                nhanVien.MaChiNhanh
                        );

                if (chiNhanh == null ||
                    !chiNhanh.TrangThai)
                {
                    return BadRequest(new
                    {
                        message =
                            "Chi nhánh đang ngừng hoạt động."
                    });
                }

                // ==================================
                // LẤY CA ĐANG MỞ CỦA NGƯỜI
                // THỰC HIỆN THANH TOÁN
                // ==================================

                var caLam =
                    await _context.CaLams
                        .Where(c =>
                            c.MaNhanVien ==
                                nhanVien.MaNhanVien &&
                            c.MaChiNhanh ==
                                nhanVien.MaChiNhanh &&
                            c.TrangThai == "DangMo"
                        )
                        .OrderByDescending(c =>
                            c.ThoiGianMo
                        )
                        .FirstOrDefaultAsync();

                if (caLam == null)
                {
                    return BadRequest(new
                    {
                        message =
                            "Bạn phải mở ca trước khi thanh toán."
                    });
                }

                // ==================================
                // LẤY ĐƠN HÀNG
                // ==================================

                var donHang =
                    await _context.DonHangs
                        .FirstOrDefaultAsync(d =>
                            d.MaDonHang ==
                                maDonHang
                        );

                if (donHang == null)
                {
                    return NotFound(new
                    {
                        message =
                            "Không tìm thấy đơn hàng."
                    });
                }

                // Không được thanh toán
                // đơn hàng của chi nhánh khác.

                if (donHang.MaChiNhanh !=
                    nhanVien.MaChiNhanh)
                {
                    return Forbid();
                }

                if (donHang.TrangThai != "DangPhucVu")
                {
                    return Conflict(new
                    {
                        message =
                            "Đơn hàng không còn ở trạng thái phục vụ."
                    });
                }

                // Khóa thay đổi đơn hàng khi VNPAY chưa có kết quả cuối cùng.
                var dangChoVnPay = await _context.GiaoDichVnPays.AnyAsync(g =>
                    g.MaDonHang == donHang.MaDonHang &&
                    (g.TrangThai == "ChoThanhToan" ||
                     g.TrangThai == "CanDoiSoat"));

                if (dangChoVnPay)
                {
                    return Conflict(new
                    {
                        message = "Không thể thanh toán bằng phương thức khác khi giao dịch VNPAY chưa được xác nhận."
                    });
                }

                // ==================================
                // KIỂM TRA CA VÀ CHI NHÁNH
                // ==================================

                if (caLam.MaChiNhanh !=
                    donHang.MaChiNhanh)
                {
                    return BadRequest(new
                    {
                        message =
                            "Ca làm không thuộc chi nhánh của đơn hàng."
                    });
                }

                // LƯU Ý:
                //
                // Không kiểm tra ca tạo đơn
                // còn mở hay đã đóng.
                //
                // Nhân viên ca sau vẫn thanh toán
                // được đơn của ca trước.

                // ==================================
                // CHỐNG THANH TOÁN TRÙNG
                // ==================================

                var daCoHoaDon =
                    await _context.HoaDons
                        .AnyAsync(h =>
                            h.MaDonHang == maDonHang
                        );

                if (daCoHoaDon)
                {
                    return Conflict(new
                    {
                        message =
                            "Đơn hàng này đã có hóa đơn."
                    });
                }

                // ==================================
                // LẤY CHI TIẾT ĐƠN HÀNG
                // ==================================

                var chiTiet =
                    await _context.ChiTietDonHangs
                        .AsNoTracking()
                        .Where(ct =>
                            ct.MaDonHang ==
                                maDonHang
                        )
                        .ToListAsync();

                if (chiTiet.Count == 0)
                {
                    return BadRequest(new
                    {
                        message =
                            "Đơn hàng chưa có món nên không thể thanh toán."
                    });
                }

                if (chiTiet.Any(ct =>
                    ct.SoLuong <= 0 ||
                    ct.DonGia < 0))
                {
                    return BadRequest(new
                    {
                        message =
                            "Đơn hàng có số lượng hoặc đơn giá không hợp lệ."
                    });
                }

                // ==================================
                // BACKEND TỰ TÍNH TỔNG TIỀN
                //
                // Bao gồm món ban đầu và
                // toàn bộ các lượt gọi thêm.
                // ==================================

                var tongTien =
                    chiTiet.Sum(ct =>
                        ct.DonGia * ct.SoLuong
                    );

                // ==================================
                // KIỂM TRA BÀN ĂN
                // ==================================

                var ban =
                    await _context.Bans
                        .FirstOrDefaultAsync(b =>
                            b.MaBan ==
                                donHang.MaBan
                        );

                if (ban == null)
                {
                    return BadRequest(new
                    {
                        message =
                            "Không tìm thấy bàn của đơn hàng."
                    });
                }

                if (ban.MaChiNhanh !=
                    donHang.MaChiNhanh)
                {
                    return BadRequest(new
                    {
                        message =
                            "Bàn không thuộc chi nhánh của đơn hàng."
                    });
                }

                // Kiểm tra bàn không có
                // nhiều đơn đang phục vụ bất thường.

                var coDonKhac =
                    await _context.DonHangs
                        .AnyAsync(d =>
                            d.MaBan == ban.MaBan &&
                            d.MaDonHang !=
                                donHang.MaDonHang &&
                            d.TrangThai == "DangPhucVu"
                        );

                if (coDonKhac)
                {
                    return Conflict(new
                    {
                        message =
                            "Bàn có nhiều đơn đang phục vụ. Vui lòng kiểm tra dữ liệu."
                    });
                }

                // ==================================
                // TẠO HÓA ĐƠN
                // ==================================

                var hoaDon = new HoaDon
                {
                    MaDonHang =
                        donHang.MaDonHang,

                    // QUAN TRỌNG:
                    // Ghi nhận vào ca thanh toán,
                    // KHÔNG phải ca tạo đơn.

                    MaCa =
                        caLam.MaCa,

                    ThoiGianThanhToan =
                        DateTime.Now,

                    TongTien =
                        tongTien,

                    PhuongThucThanhToan =
                        phuongThuc,

                    TrangThai =
                        "DaThanhToan"
                };

                _context.HoaDons.Add(hoaDon);

                // ==================================
                // HOÀN TẤT ĐƠN HÀNG
                // ==================================

                donHang.TrangThai =
                    "HoanTat";

                // Không thay đổi:
                // donHang.MaCa
                // donHang.MaNhanVien
                //
                // Giữ nguyên lịch sử tạo đơn.

                // ==================================
                // GIẢI PHÓNG BÀN
                // ==================================

                ban.TrangThai =
                    "Trong";

                await _context.SaveChangesAsync();

                // ==================================
                // CẬP NHẬT DOANH THU CA
                //
                // Tính từ các hóa đơn thực tế
                // để không cộng trùng doanh thu.
                // ==================================

                caLam.TongDoanhThu =
                    await _context.HoaDons
                        .Where(h =>
                            h.MaCa == caLam.MaCa &&
                            h.TrangThai == "DaThanhToan"
                        )
                        .SumAsync(h =>
                            (decimal?)h.TongTien
                        ) ?? 0;

                await _context.SaveChangesAsync();

                await transaction.CommitAsync();

                return Ok(new
                {
                    message =
                        "Thanh toán thành công.",

                    maHoaDon =
                        hoaDon.MaHoaDon,

                    maDonHang =
                        donHang.MaDonHang,

                    tongTien =
                        hoaDon.TongTien,

                    phuongThucThanhToan =
                        hoaDon.PhuongThucThanhToan,

                    maCaTaoDon =
                        donHang.MaCa,

                    maCaThanhToan =
                        caLam.MaCa,

                    maNhanVienTaoDon =
                        donHang.MaNhanVien,

                    maNhanVienThanhToan =
                        nhanVien.MaNhanVien,

                    hoTenNhanVienThanhToan =
                        nhanVien.HoTen,

                    thanhToanKhacCa =
                        donHang.MaCa != caLam.MaCa,

                    tongDoanhThuCa =
                        caLam.TongDoanhThu,

                    thoiGianThanhToan =
                        hoaDon.ThoiGianThanhToan
                });
            }
            catch
            {
                await transaction.RollbackAsync();
                throw;
            }
        }

        // ==========================================
        // LẤY CHI TIẾT HÓA ĐƠN
        // GET: api/HoaDon/1
        // ==========================================

        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(
            int id)
        {
            var hoaDon =
                await _context.HoaDons
                    .AsNoTracking()
                    .Where(h =>
                        h.MaHoaDon == id
                    )
                    .Select(h => new
                    {
                        Response =
                            new HoaDonResponseDTO
                            {
                                MaHoaDon =
                                    h.MaHoaDon,

                                MaDonHang =
                                    h.MaDonHang,

                                MaCa =
                                    h.MaCa,

                                ThoiGianThanhToan =
                                    h.ThoiGianThanhToan,

                                TongTien =
                                    h.TongTien,

                                PhuongThucThanhToan =
                                    h.PhuongThucThanhToan,

                                TrangThai =
                                    h.TrangThai
                            },

                        MaChiNhanh =
                            h.DonHang != null
                                ? h.DonHang.MaChiNhanh
                                : 0
                    })
                    .FirstOrDefaultAsync();

            if (hoaDon == null)
            {
                return NotFound(new
                {
                    message =
                        "Không tìm thấy hóa đơn."
                });
            }

            if (!await CoQuyenChiNhanh(
                hoaDon.MaChiNhanh))
            {
                return Forbid();
            }

            return Ok(hoaDon.Response);
        }

        // ==========================================
        // DANH SÁCH HÓA ĐƠN THEO CA
        // GET: api/HoaDon/ca/1
        //
        // Lấy hóa đơn theo ca thanh toán.
        // ==========================================

        [HttpGet("ca/{maCa}")]
        public async Task<IActionResult> GetTheoCa(
            int maCa)
        {
            var caLam =
                await _context.CaLams
                    .AsNoTracking()
                    .FirstOrDefaultAsync(c =>
                        c.MaCa == maCa
                    );

            if (caLam == null)
            {
                return NotFound(new
                {
                    message =
                        "Không tìm thấy ca làm."
                });
            }

            if (!await CoQuyenChiNhanh(
                caLam.MaChiNhanh))
            {
                return Forbid();
            }

            var danhSach =
                await _context.HoaDons
                    .AsNoTracking()
                    .Where(h =>
                        h.MaCa == maCa
                    )
                    .OrderByDescending(h =>
                        h.ThoiGianThanhToan
                    )
                    .Select(h =>
                        new HoaDonResponseDTO
                        {
                            MaHoaDon =
                                h.MaHoaDon,

                            MaDonHang =
                                h.MaDonHang,

                            MaCa =
                                h.MaCa,

                            ThoiGianThanhToan =
                                h.ThoiGianThanhToan,

                            TongTien =
                                h.TongTien,

                            PhuongThucThanhToan =
                                h.PhuongThucThanhToan,

                            TrangThai =
                                h.TrangThai
                        })
                    .ToListAsync();

            return Ok(danhSach);
        }
    }
}
