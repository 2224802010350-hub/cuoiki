using System.ComponentModel.DataAnnotations;

namespace RestoRevenue.API.DTOs
{
    // Tạo bàn mới
    public class TaoBanDTO
    {
        [Required]
        [MaxLength(50)]
        public string TenBan { get; set; } = string.Empty;

        [Required]
        public int MaChiNhanh { get; set; }
    }


    // Cập nhật thông tin bàn
    public class CapNhatBanDTO
    {
        [Required]
        [MaxLength(50)]
        public string TenBan { get; set; } = string.Empty;

        [Required]
        [MaxLength(30)]
        public string TrangThai { get; set; } = string.Empty;
    }


    // Dữ liệu trả về frontend
    public class BanResponseDTO
    {
        public int MaBan { get; set; }

        public string TenBan { get; set; } = string.Empty;

        public int MaChiNhanh { get; set; }

        public string TenChiNhanh { get; set; } = string.Empty;

        public string TrangThai { get; set; } = string.Empty;
    }
}