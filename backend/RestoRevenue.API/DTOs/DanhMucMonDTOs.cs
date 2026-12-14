using System.ComponentModel.DataAnnotations;

namespace RestoRevenue.API.DTOs
{
    // Tạo danh mục món
    public class TaoDanhMucMonDTO
    {
        [Required]
        [MaxLength(100)]
        public string TenDanhMuc { get; set; } = string.Empty;

        [MaxLength(255)]
        public string? MoTa { get; set; }
    }


    // Cập nhật danh mục món
    public class CapNhatDanhMucMonDTO
    {
        [Required]
        [MaxLength(100)]
        public string TenDanhMuc { get; set; } = string.Empty;

        [MaxLength(255)]
        public string? MoTa { get; set; }

        public bool TrangThai { get; set; }
    }


    // Dữ liệu trả về frontend
    public class DanhMucMonResponseDTO
    {
        public int MaDanhMuc { get; set; }

        public string TenDanhMuc { get; set; } = string.Empty;

        public string? MoTa { get; set; }

        public bool TrangThai { get; set; }
    }
}