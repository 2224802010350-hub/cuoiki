using System.ComponentModel.DataAnnotations;

namespace RestoRevenue.API.DTOs
{
    // Thanh toán đơn hàng
    public class ThanhToanDTO
    {
        [Required]
        [MaxLength(50)]
        public string PhuongThucThanhToan { get; set; } = string.Empty;
    }

    // Hóa đơn trả về frontend
    public class HoaDonResponseDTO
    {
        public int MaHoaDon { get; set; }

        public int MaDonHang { get; set; }

        public int MaCa { get; set; }

        public DateTime? ThoiGianThanhToan { get; set; }

        public decimal TongTien { get; set; }

        public string PhuongThucThanhToan { get; set; } = string.Empty;

        public string TrangThai { get; set; } = string.Empty;
    }
}