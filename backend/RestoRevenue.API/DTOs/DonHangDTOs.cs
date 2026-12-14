using System.ComponentModel.DataAnnotations;

namespace RestoRevenue.API.DTOs
{
    // Món được chọn trong đơn hàng
    public class TaoChiTietDonHangDTO
    {
        [Range(1, int.MaxValue)]
        public int MaMon { get; set; }

        [Range(1, int.MaxValue,
            ErrorMessage = "Số lượng phải lớn hơn 0.")]
        public int SoLuong { get; set; }

        [MaxLength(500)]
        public string? GhiChu { get; set; }
    }

    // Tạo đơn hàng mới
    public class TaoDonHangDTO
    {
        [Range(1, int.MaxValue)]
        public int MaBan { get; set; }

        [MaxLength(500)]
        public string? GhiChu { get; set; }

        [Required]
        [MinLength(1,
            ErrorMessage = "Đơn hàng phải có ít nhất một món.")]
        public List<TaoChiTietDonHangDTO> MonAn { get; set; }
            = new();
    }

    // Thêm một món vào đơn đã tồn tại
    public class ThemMonVaoDonDTO
    {
        [Range(1, int.MaxValue)]
        public int MaMon { get; set; }

        [Range(1, int.MaxValue,
            ErrorMessage = "Số lượng phải lớn hơn 0.")]
        public int SoLuong { get; set; }

        [MaxLength(500)]
        public string? GhiChu { get; set; }
    }

    // Thêm nhiều món trong một lượt gọi
    public class ThemNhieuMonVaoDonDTO
    {
        [Required]
        [MinLength(1,
            ErrorMessage = "Vui lòng chọn ít nhất một món.")]
        public List<TaoChiTietDonHangDTO> MonAn { get; set; }
            = new();
    }

    // Chi tiết món trong đơn hàng
    public class ChiTietDonHangResponseDTO
    {
        public int MaChiTiet { get; set; }

        public int MaMon { get; set; }

        public string TenMon { get; set; } = string.Empty;

        public string? HinhAnh { get; set; }

        public int SoLuong { get; set; }

        public decimal DonGia { get; set; }

        public decimal ThanhTien { get; set; }

        public string? GhiChu { get; set; }

        public DateTime? ThoiGianGoiMon { get; set; }

        public DateTime? ThoiGianLenMon { get; set; }

        public string TrangThaiMon { get; set; }
            = "ChuaXacDinh";

        // Null nếu không có dữ liệu thời gian
        public int? SoPhutCho { get; set; }
    }

    // Thông tin đơn hàng
    public class DonHangResponseDTO
    {
        public int MaDonHang { get; set; }

        public int MaBan { get; set; }

        public string TenBan { get; set; } = string.Empty;

        public int MaNhanVien { get; set; }

        public string HoTenNhanVien { get; set; }
            = string.Empty;

        public int MaChiNhanh { get; set; }

        public string TenChiNhanh { get; set; }
            = string.Empty;

        public int MaCa { get; set; }

        public DateTime ThoiGianTao { get; set; }

        public string TrangThai { get; set; }
            = string.Empty;

        public string? GhiChu { get; set; }

        public decimal TongTien { get; set; }

        public int TongSoLuongMon { get; set; }

        public int SoMonChuaLen { get; set; }

        public int SoMonDaLen { get; set; }

        public int SoMonChuaXacDinh { get; set; }

        public DateTime ThoiGianMayChu { get; set; }

        public List<ChiTietDonHangResponseDTO> ChiTiet
            { get; set; } = new();
    }
}