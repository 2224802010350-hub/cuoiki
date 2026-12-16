using System;
using System.Data;
using System.Linq;
using System.Security.Claims;
using System.Text.Json.Serialization;
using System.Threading.Tasks;

using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

using RestoRevenue.API.Data;
using RestoRevenue.API.DTOs;
using RestoRevenue.API.Models;
using RestoRevenue.API.Services;

namespace RestoRevenue.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class VnPayController : ControllerBase
    {
        private readonly ApplicationDbContext _context;
        private readonly VnPayService _vnPayService;
        private readonly ILogger<VnPayController> _logger;

        private const string ChoThanhToan = "ChoThanhToan";
        private const string ThanhCong = "ThanhCong";
        private const string ThatBai = "ThatBai";
        private const string CanDoiSoat = "CanDoiSoat";

        public VnPayController(
            ApplicationDbContext context,
            VnPayService vnPayService,
            ILogger<VnPayController> logger)
        {
            _context = context;
            _vnPayService = vnPayService;
            _logger = logger;
        }

        // =====================================================
        // LẤY NHÂN VIÊN ĐANG ĐĂNG NHẬP
        // =====================================================

        private async Task<NhanVien?> LayNhanVienDangNhap()
        {
            var claim = User.FindFirstValue(
                ClaimTypes.NameIdentifier
            );

            if (!int.TryParse(claim, out var maTaiKhoan))
            {
                return null;
            }

            return await _context.NhanViens
                .FirstOrDefaultAsync(n =>
                    n.MaTaiKhoan == maTaiKhoan &&
                    n.TrangThai
                );
        }

        // =====================================================
        // KIỂM TRA QUYỀN CHI NHÁNH
        // =====================================================

        private async Task<bool> CoQuyenChiNhanh(
            int maChiNhanh)
        {
            if (User.IsInRole("ChuQuan"))
            {
                return true;
            }

            var nhanVien = await LayNhanVienDangNhap();

            return nhanVien != null &&
                   nhanVien.MaChiNhanh == maChiNhanh;
        }

        // =====================================================
        // TẠO THANH TOÁN VNPAY
        // POST: api/VnPay/tao-thanh-toan
        // =====================================================

        [HttpPost("tao-thanh-toan")]
        public async Task<IActionResult> TaoThanhToan(
            [FromBody] TaoThanhToanVnPayDTO dto)
        {
            await using var transaction =
                await _context.Database
                    .BeginTransactionAsync(
                        IsolationLevel.Serializable
                    );

            try
            {
                // =============================================
                // KIỂM TRA NHÂN VIÊN
                // =============================================

                var nhanVien =
                    await LayNhanVienDangNhap();

                if (nhanVien == null)
                {
                    return Unauthorized(new
                    {
                        message =
                            "Nhân viên không hợp lệ."
                    });
                }

                // =============================================
                // KIỂM TRA CHI NHÁNH
                // =============================================

                var chiNhanh =
                    await _context.ChiNhanhs
                        .FirstOrDefaultAsync(c =>
                            c.MaChiNhanh ==
                                nhanVien.MaChiNhanh &&
                            c.TrangThai
                        );

                if (chiNhanh == null)
                {
                    return BadRequest(new
                    {
                        message =
                            "Chi nhánh đang ngừng hoạt động."
                    });
                }

                // =============================================
                // KIỂM TRA CA LÀM
                // =============================================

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

                // =============================================
                // KIỂM TRA ĐƠN HÀNG
                // =============================================

                var donHang =
                    await _context.DonHangs
                        .FirstOrDefaultAsync(d =>
                            d.MaDonHang == dto.MaDonHang
                        );

                if (donHang == null)
                {
                    return NotFound(new
                    {
                        message =
                            "Không tìm thấy đơn hàng."
                    });
                }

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

                // =============================================
                // KIỂM TRA HÓA ĐƠN
                // =============================================

                var daCoHoaDon =
                    await _context.HoaDons.AnyAsync(h =>
                        h.MaDonHang == donHang.MaDonHang
                    );

                if (daCoHoaDon)
                {
                    return Conflict(new
                    {
                        message =
                            "Đơn hàng đã được thanh toán."
                    });
                }

                // =============================================
                // KIỂM TRA GIAO DỊCH ĐANG CHỜ
                // =============================================

                var giaoDichCu =
                    await _context.GiaoDichVnPays
                        .FirstOrDefaultAsync(g =>
                            g.MaDonHang ==
                                donHang.MaDonHang &&
                            (
                                g.TrangThai ==
                                    ChoThanhToan ||
                                g.TrangThai ==
                                    CanDoiSoat
                            )
                        );

                if (giaoDichCu != null)
                {
                    return Conflict(new
                    {
                        message =
                            "Đơn hàng đang có giao dịch VNPAY chưa được xác nhận.",

                        maGiaoDich =
                            giaoDichCu.MaGiaoDich,

                        maThamChieu =
                            giaoDichCu.MaThamChieu,

                        trangThai =
                            giaoDichCu.TrangThai
                    });
                }

                // =============================================
                // TÍNH TỔNG TIỀN TỪ DATABASE
                // =============================================

                var chiTiet =
                    await _context.ChiTietDonHangs
                        .AsNoTracking()
                        .Where(ct =>
                            ct.MaDonHang ==
                                donHang.MaDonHang
                        )
                        .ToListAsync();

                if (chiTiet.Count == 0)
                {
                    return BadRequest(new
                    {
                        message =
                            "Đơn hàng chưa có món."
                    });
                }

                if (chiTiet.Any(ct =>
                    ct.SoLuong <= 0 ||
                    ct.DonGia < 0))
                {
                    return BadRequest(new
                    {
                        message =
                            "Chi tiết đơn hàng không hợp lệ."
                    });
                }

                var tongTien = chiTiet.Sum(ct =>
                    ct.DonGia * ct.SoLuong
                );

                if (tongTien <= 0 ||
                    tongTien != decimal.Truncate(tongTien))
                {
                    return BadRequest(new
                    {
                        message =
                            "Số tiền thanh toán không hợp lệ."
                    });
                }

                // =============================================
                // KIỂM TRA BÀN
                // =============================================

                var ban =
                    await _context.Bans
                        .FirstOrDefaultAsync(b =>
                            b.MaBan == donHang.MaBan
                        );

                if (ban == null ||
                    ban.MaChiNhanh != donHang.MaChiNhanh)
                {
                    return BadRequest(new
                    {
                        message =
                            "Bàn của đơn hàng không hợp lệ."
                    });
                }

                var coDonKhac =
                    await _context.DonHangs.AnyAsync(d =>
                        d.MaBan == ban.MaBan &&
                        d.MaDonHang != donHang.MaDonHang &&
                        d.TrangThai == "DangPhucVu"
                    );

                if (coDonKhac)
                {
                    return Conflict(new
                    {
                        message =
                            "Bàn có nhiều đơn đang phục vụ."
                    });
                }

                // =============================================
                // TẠO GIAO DỊCH
                // =============================================

                var now = DateTime.UtcNow;

                var giaoDich = new GiaoDichVnPay
                {
                    MaDonHang = donHang.MaDonHang,

                    MaNhanVien = nhanVien.MaNhanVien,

                    MaChiNhanh = donHang.MaChiNhanh,

                    MaCa = caLam.MaCa,

                    MaThamChieu =
                        _vnPayService.TaoMaThamChieu(
                            donHang.MaDonHang
                        ),

                    SoTien = tongTien,

                    TrangThai = ChoThanhToan,

                    NoiDungThanhToan =
                        $"Thanh toan don hang {donHang.MaDonHang}",

                    ThoiGianTao = now,

                    ThoiGianHetHan =
                        now.AddMinutes(
                            _vnPayService.ExpireMinutes
                        )
                };

                // =============================================
                // TẠO PAYMENT URL
                // =============================================

                var paymentUrl =
                    _vnPayService.TaoUrlThanhToan(
                        giaoDich,
                        _vnPayService.LayIpAddress(
                            HttpContext
                        )
                    );

                _context.GiaoDichVnPays.Add(giaoDich);

                await _context.SaveChangesAsync();

                await transaction.CommitAsync();

                return Ok(
                    new VnPayThanhToanResponseDTO
                    {
                        MaGiaoDich =
                            giaoDich.MaGiaoDich,

                        MaDonHang =
                            giaoDich.MaDonHang,

                        MaThamChieu =
                            giaoDich.MaThamChieu,

                        SoTien =
                            giaoDich.SoTien,

                        TrangThai =
                            giaoDich.TrangThai,

                        PaymentUrl =
                            paymentUrl,

                        ThoiGianHetHan =
                            giaoDich.ThoiGianHetHan
                    }
                );
            }
            catch (Exception ex)
            {
                await transaction.RollbackAsync();

                _logger.LogError(
                    ex,
                    "Lỗi tạo giao dịch VNPAY."
                );

                return StatusCode(500, new
                {
                    message =
                        "Không thể tạo giao dịch VNPAY."
                });
            }
        }

        // =====================================================
        // KIỂM TRA TRẠNG THÁI GIAO DỊCH
        // GET: api/VnPay/trang-thai/{maThamChieu}
        // =====================================================

        [HttpGet("trang-thai/{maThamChieu}")]
        public async Task<IActionResult> GetTrangThai(
            string maThamChieu)
        {
            var giaoDich =
                await _context.GiaoDichVnPays
                    .AsNoTracking()
                    .FirstOrDefaultAsync(g =>
                        g.MaThamChieu == maThamChieu
                    );

            if (giaoDich == null)
            {
                return NotFound(new
                {
                    message =
                        "Không tìm thấy giao dịch."
                });
            }

            if (!await CoQuyenChiNhanh(
                giaoDich.MaChiNhanh))
            {
                return Forbid();
            }

            return Ok(TaoResponse(giaoDich));
        }

        // =====================================================
        // LẤY GIAO DỊCH GẦN NHẤT THEO ĐƠN HÀNG
        // GET: api/VnPay/don-hang/1
        // =====================================================

        [HttpGet("don-hang/{maDonHang:int}")]
        public async Task<IActionResult> GetTheoDonHang(
            int maDonHang)
        {
            var donHang =
                await _context.DonHangs
                    .AsNoTracking()
                    .FirstOrDefaultAsync(d =>
                        d.MaDonHang == maDonHang
                    );

            if (donHang == null)
            {
                return NotFound(new
                {
                    message =
                        "Không tìm thấy đơn hàng."
                });
            }

            if (!await CoQuyenChiNhanh(
                donHang.MaChiNhanh))
            {
                return Forbid();
            }

            var giaoDich =
                await _context.GiaoDichVnPays
                    .AsNoTracking()
                    .Where(g =>
                        g.MaDonHang == maDonHang
                    )
                    .OrderByDescending(g =>
                        g.MaGiaoDich
                    )
                    .FirstOrDefaultAsync();

            if (giaoDich == null)
            {
                return NotFound(new
                {
                    message =
                        "Đơn hàng chưa có giao dịch VNPAY."
                });
            }

            return Ok(TaoResponse(giaoDich));
        }

        // =====================================================
        // RETURN URL
        //
        // CHỈ CHUYỂN HƯỚNG VỀ FRONTEND.
        // KHÔNG TẠO HÓA ĐƠN TẠI ĐÂY.
        // =====================================================

        [AllowAnonymous]
        [HttpGet("return")]
        public IActionResult ReturnUrl()
        {
            var frontend =
                _vnPayService.FrontendUrl.TrimEnd('/');

            try
            {
                var data =
                    _vnPayService.LayDuLieuPhanHoi(
                        Request.Query
                    );

                if (!_vnPayService.KiemTraChuKy(data) ||
                    !_vnPayService.KiemTraTmnCode(data))
                {
                    return Redirect(
                        $"{frontend}/thanh-toan" +
                        "?vnpay=invalid"
                    );
                }

                var maThamChieu =
                    _vnPayService.LayGiaTri(
                        data,
                        "vnp_TxnRef"
                    );

                if (string.IsNullOrWhiteSpace(maThamChieu))
                {
                    return Redirect(
                        $"{frontend}/thanh-toan" +
                        "?vnpay=invalid"
                    );
                }

                var encodedRef =
                    Uri.EscapeDataString(maThamChieu);

                return Redirect(
                    $"{frontend}/thanh-toan" +
                    $"?vnpay=returned&txnRef={encodedRef}"
                );
            }
            catch (Exception ex)
            {
                _logger.LogWarning(
                    ex,
                    "Return URL VNPAY không hợp lệ."
                );

                return Redirect(
                    $"{frontend}/thanh-toan" +
                    "?vnpay=invalid"
                );
            }
        }

        // =====================================================
        // IPN - VNPAY GỌI TRỰC TIẾP BACKEND
        //
        // GET: api/VnPay/ipn
        // =====================================================

        [AllowAnonymous]
        [HttpGet("ipn")]
        public async Task<IActionResult> Ipn()
        {
            Dictionary<string, string> data;

            try
            {
                data =
                    _vnPayService.LayDuLieuPhanHoi(
                        Request.Query
                    );

                if (!_vnPayService.KiemTraChuKy(data) ||
                    !_vnPayService.KiemTraTmnCode(data))
                {
                    return TraVeIpn(
                        "97",
                        "Invalid signature"
                    );
                }
            }
            catch
            {
                return TraVeIpn(
                    "97",
                    "Invalid signature"
                );
            }

            var maThamChieu =
                _vnPayService.LayGiaTri(
                    data,
                    "vnp_TxnRef"
                );

            if (string.IsNullOrWhiteSpace(maThamChieu))
            {
                return TraVeIpn(
                    "01",
                    "Order not found"
                );
            }

            await using var transaction =
                await _context.Database
                    .BeginTransactionAsync(
                        IsolationLevel.Serializable
                    );

            try
            {
                // =============================================
                // TÌM GIAO DỊCH
                // =============================================

                var giaoDich =
                    await _context.GiaoDichVnPays
                        .FirstOrDefaultAsync(g =>
                            g.MaThamChieu == maThamChieu
                        );

                if (giaoDich == null)
                {
                    return TraVeIpn(
                        "01",
                        "Order not found"
                    );
                }

                // =============================================
                // KIỂM TRA SỐ TIỀN
                // =============================================

                if (!_vnPayService.KiemTraSoTien(
                    data,
                    giaoDich.SoTien))
                {
                    return TraVeIpn(
                        "04",
                        "Invalid amount"
                    );
                }

                // =============================================
                // CHỐNG XỬ LÝ IPN TRÙNG
                // =============================================

                if (giaoDich.TrangThai == ThanhCong &&
                    giaoDich.MaHoaDon.HasValue)
                {
                    return TraVeIpn(
                        "02",
                        "Order already confirmed"
                    );
                }

                // =============================================
                // LƯU THÔNG TIN PHẢN HỒI
                // =============================================

                giaoDich.MaPhanHoi =
                    _vnPayService.LayGiaTri(
                        data,
                        "vnp_ResponseCode"
                    );

                giaoDich.TrangThaiGiaoDich =
                    _vnPayService.LayGiaTri(
                        data,
                        "vnp_TransactionStatus"
                    );

                giaoDich.MaGiaoDichVnpay =
                    _vnPayService.LayGiaTri(
                        data,
                        "vnp_TransactionNo"
                    );

                giaoDich.MaNganHang =
                    _vnPayService.LayGiaTri(
                        data,
                        "vnp_BankCode"
                    );

                giaoDich.MaGiaoDichNganHang =
                    _vnPayService.LayGiaTri(
                        data,
                        "vnp_BankTranNo"
                    );

                giaoDich.LoaiThe =
                    _vnPayService.LayGiaTri(
                        data,
                        "vnp_CardType"
                    );

                giaoDich.ThoiGianNhanIpn =
                    DateTime.UtcNow;

                giaoDich.ThoiGianCapNhat =
                    DateTime.UtcNow;

                // =============================================
                // THANH TOÁN KHÔNG THÀNH CÔNG
                // =============================================

                if (!_vnPayService.ThanhToanThanhCong(data))
                {
                    // Chỉ xác nhận thất bại khi cả mã phản hồi
                    // và trạng thái giao dịch cho thấy kết quả
                    // thất bại hoặc hủy rõ ràng.

                    var maPhanHoi =
                        giaoDich.MaPhanHoi;

                    var trangThai =
                        giaoDich.TrangThaiGiaoDich;

                    bool thatBaiRoRang =
                        trangThai == "02" &&
                        maPhanHoi != null &&
                        maPhanHoi != "00";

                    giaoDich.TrangThai =
                        thatBaiRoRang
                            ? ThatBai
                            : CanDoiSoat;

                    giaoDich.GhiChu =
                        thatBaiRoRang
                            ? "VNPAY xác nhận giao dịch thất bại."
                            : "Kết quả chưa rõ ràng, cần đối soát.";

                    await _context.SaveChangesAsync();

                    await transaction.CommitAsync();

                    return TraVeIpn(
                        thatBaiRoRang ? "00" : "99",
                        thatBaiRoRang
                            ? "Confirm success"
                            : "Reconciliation required"
                    );
                }

                // =============================================
                // THANH TOÁN THÀNH CÔNG
                // =============================================

                giaoDich.ThoiGianThanhToan =
                    _vnPayService.LayThoiGianThanhToan(
                        data
                    ) ?? DateTime.UtcNow;

                if (string.IsNullOrWhiteSpace(
                        giaoDich.MaGiaoDichVnpay) ||
                    giaoDich.MaGiaoDichVnpay == "0")
                {
                    return await LuuCanDoiSoat(
                        giaoDich,
                        transaction,
                        "Thiếu mã giao dịch VNPAY hợp lệ."
                    );
                }

                var trungMaGiaoDich =
                    await _context.GiaoDichVnPays
                        .AnyAsync(g =>
                            g.MaGiaoDich !=
                                giaoDich.MaGiaoDich &&
                            g.MaGiaoDichVnpay ==
                                giaoDich.MaGiaoDichVnpay &&
                            g.TrangThai == ThanhCong
                        );

                if (trungMaGiaoDich)
                {
                    return await LuuCanDoiSoat(
                        giaoDich,
                        transaction,
                        "Mã giao dịch VNPAY đã được sử dụng."
                    );
                }

                // =============================================
                // KIỂM TRA HÓA ĐƠN ĐÃ TỒN TẠI
                // =============================================

                var hoaDonCu =
                    await _context.HoaDons
                        .FirstOrDefaultAsync(h =>
                            h.MaDonHang ==
                                giaoDich.MaDonHang
                        );

                if (hoaDonCu != null)
                {
                    return await LuuCanDoiSoat(
                        giaoDich,
                        transaction,
                        "Đơn hàng đã có hóa đơn khác."
                    );
                }

                // =============================================
                // KIỂM TRA ĐƠN HÀNG
                // =============================================

                var donHang =
                    await _context.DonHangs
                        .FirstOrDefaultAsync(d =>
                            d.MaDonHang ==
                                giaoDich.MaDonHang
                        );

                if (donHang == null ||
                    donHang.TrangThai != "DangPhucVu" ||
                    donHang.MaChiNhanh !=
                        giaoDich.MaChiNhanh)
                {
                    return await LuuCanDoiSoat(
                        giaoDich,
                        transaction,
                        "Trạng thái đơn hàng không hợp lệ."
                    );
                }

                // =============================================
                // KIỂM TRA LẠI TỔNG TIỀN ĐƠN HÀNG
                // =============================================

                var chiTiet =
                    await _context.ChiTietDonHangs
                        .Where(ct =>
                            ct.MaDonHang ==
                                donHang.MaDonHang
                        )
                        .ToListAsync();

                if (chiTiet.Count == 0 ||
                    chiTiet.Any(ct =>
                        ct.SoLuong <= 0 ||
                        ct.DonGia < 0))
                {
                    return await LuuCanDoiSoat(
                        giaoDich,
                        transaction,
                        "Chi tiết đơn hàng không hợp lệ."
                    );
                }

                var tongTien = chiTiet.Sum(ct =>
                    ct.SoLuong * ct.DonGia
                );

                if (tongTien != giaoDich.SoTien)
                {
                    return await LuuCanDoiSoat(
                        giaoDich,
                        transaction,
                        "Giá trị đơn hàng đã thay đổi."
                    );
                }

                // =============================================
                // KIỂM TRA CA THANH TOÁN
                // =============================================

                var caLam =
                    await _context.CaLams
                        .FirstOrDefaultAsync(c =>
                            c.MaCa == giaoDich.MaCa
                        );

                if (caLam == null ||
                    caLam.MaChiNhanh !=
                        giaoDich.MaChiNhanh ||
                    caLam.MaNhanVien !=
                        giaoDich.MaNhanVien ||
                    caLam.TrangThai != "DangMo")
                {
                    return await LuuCanDoiSoat(
                        giaoDich,
                        transaction,
                        "Ca thanh toán không còn hợp lệ hoặc đã đóng."
                    );
                }

                // =============================================
                // KIỂM TRA BÀN
                // =============================================

                var ban =
                    await _context.Bans
                        .FirstOrDefaultAsync(b =>
                            b.MaBan == donHang.MaBan
                        );

                if (ban == null ||
                    ban.MaChiNhanh !=
                        giaoDich.MaChiNhanh)
                {
                    return await LuuCanDoiSoat(
                        giaoDich,
                        transaction,
                        "Bàn của đơn hàng không hợp lệ."
                    );
                }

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
                    return await LuuCanDoiSoat(
                        giaoDich,
                        transaction,
                        "Bàn có nhiều đơn đang phục vụ."
                    );
                }

                // =============================================
                // TẠO HÓA ĐƠN VNPAY
                // =============================================

                var hoaDon = new HoaDon
                {
                    MaDonHang =
                        donHang.MaDonHang,

                    MaCa =
                        giaoDich.MaCa,

                    TongTien =
                        giaoDich.SoTien,

                    ThoiGianThanhToan =
                        _vnPayService.ChuyenGioVietNam(
                            giaoDich.ThoiGianThanhToan.Value
                        ),

                    PhuongThucThanhToan =
                        "VnPay",

                    TrangThai =
                        "DaThanhToan"
                };

                _context.HoaDons.Add(hoaDon);

                // =============================================
                // HOÀN TẤT ĐƠN HÀNG
                // =============================================

                donHang.TrangThai = "HoanTat";

                // =============================================
                // GIẢI PHÓNG BÀN
                // =============================================

                ban.TrangThai = "Trong";

                await _context.SaveChangesAsync();

                // =============================================
                // CẬP NHẬT GIAO DỊCH
                // =============================================

                giaoDich.MaHoaDon =
                    hoaDon.MaHoaDon;

                giaoDich.TrangThai =
                    ThanhCong;

                giaoDich.GhiChu =
                    "Thanh toán VNPAY thành công.";

                giaoDich.ThoiGianCapNhat =
                    DateTime.UtcNow;

                // =============================================
                // CẬP NHẬT DOANH THU CA
                // =============================================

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

                return TraVeIpn(
                    "00",
                    "Confirm success"
                );
            }
            catch (Exception ex)
            {
                await transaction.RollbackAsync();

                _logger.LogError(
                    ex,
                    "Lỗi xử lý IPN VNPAY."
                );

                return TraVeIpn(
                    "99",
                    "Unknown error"
                );
            }
        }

        // =====================================================
        // LƯU GIAO DỊCH CẦN ĐỐI SOÁT
        // =====================================================

        private async Task<IActionResult> LuuCanDoiSoat(
            GiaoDichVnPay giaoDich,
            Microsoft.EntityFrameworkCore.Storage
                .IDbContextTransaction transaction,
            string ghiChu)
        {
            giaoDich.TrangThai = CanDoiSoat;

            giaoDich.GhiChu = ghiChu;

            giaoDich.ThoiGianCapNhat =
                DateTime.UtcNow;

            await _context.SaveChangesAsync();

            await transaction.CommitAsync();

            _logger.LogWarning(
                "Giao dịch {MaThamChieu} cần đối soát: {GhiChu}",
                giaoDich.MaThamChieu,
                ghiChu
            );

            return TraVeIpn(
                "99",
                "Reconciliation required"
            );
        }

        // =====================================================
        // TẠO RESPONSE GIAO DỊCH
        // =====================================================

        private VnPayTrangThaiResponseDTO TaoResponse(
            GiaoDichVnPay giaoDich)
        {
            return new VnPayTrangThaiResponseDTO
            {
                MaGiaoDich =
                    giaoDich.MaGiaoDich,

                MaDonHang =
                    giaoDich.MaDonHang,

                MaHoaDon =
                    giaoDich.MaHoaDon,

                MaThamChieu =
                    giaoDich.MaThamChieu,

                SoTien =
                    giaoDich.SoTien,

                TrangThai =
                    giaoDich.TrangThai,

                MaPhanHoi =
                    giaoDich.MaPhanHoi,

                MaNganHang =
                    giaoDich.MaNganHang,

                MaGiaoDichVnpay =
                    giaoDich.MaGiaoDichVnpay,

                ThoiGianTao =
                    DateTime.SpecifyKind(
                        giaoDich.ThoiGianTao,
                        DateTimeKind.Utc
                    ),

                ThoiGianHetHan =
                    DateTime.SpecifyKind(
                        giaoDich.ThoiGianHetHan,
                        DateTimeKind.Utc
                    ),

                ThoiGianThanhToan =
                    giaoDich.ThoiGianThanhToan.HasValue
                        ? DateTime.SpecifyKind(
                            giaoDich.ThoiGianThanhToan.Value,
                            DateTimeKind.Utc
                        )
                        : null,

                GhiChu =
                    giaoDich.GhiChu
            };
        }

        // =====================================================
        // RESPONSE CHUẨN VNPAY
        //
        // Giữ đúng tên RspCode và Message.
        // Không để JSON tự đổi thành camelCase.
        // =====================================================

        private sealed class IpnResult
        {
            [JsonPropertyName("RspCode")]
            public string RspCode { get; set; }
                = string.Empty;

            [JsonPropertyName("Message")]
            public string Message { get; set; }
                = string.Empty;
        }

        private IActionResult TraVeIpn(
            string code,
            string message)
        {
            return Ok(new IpnResult
            {
                RspCode = code,
                Message = message
            });
        }
    }
}