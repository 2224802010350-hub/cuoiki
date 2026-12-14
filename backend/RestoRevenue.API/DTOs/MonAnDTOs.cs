using System.ComponentModel.DataAnnotations;

namespace RestoRevenue.API.DTOs
{
    // Tạo món ăn
    public class TaoMonAnDTO
    {
        [Required]
        [MaxLength(150)]
        public string TenMon { get; set; } = string.Empty;

        [Required]
        public int MaDanhMuc { get; set; }

        [Range(0, double.MaxValue,
            ErrorMessage = "Giá bán không được âm.")]
        public decimal GiaBan { get; set; }

        [MaxLength(500)]
        public string? HinhAnh { get; set; }

        [MaxLength(500)]
        public string? MoTa { get; set; }
    }


    // Cập nhật món ăn
    public class CapNhatMonAnDTO
    {
        [Required]
        [MaxLength(150)]
        public string TenMon { get; set; } = string.Empty;

        [Required]
        public int MaDanhMuc { get; set; }

        [Range(0, double.MaxValue,
            ErrorMessage = "Giá bán không được âm.")]
        public decimal GiaBan { get; set; }

        [MaxLength(500)]
        public string? HinhAnh { get; set; }

        [MaxLength(500)]
        public string? MoTa { get; set; }

        public bool TrangThai { get; set; }
    }


    // Dữ liệu trả về frontend
    public class MonAnResponseDTO
    {
        public int MaMon { get; set; }

        public string TenMon { get; set; } = string.Empty;

        public int MaDanhMuc { get; set; }

        public string TenDanhMuc { get; set; } = string.Empty;

        public decimal GiaBan { get; set; }

        public string? HinhAnh { get; set; }

        public string? MoTa { get; set; }

        public bool TrangThai { get; set; }
    }
}