using System.ComponentModel.DataAnnotations;

namespace RestoRevenue.API.Models
{
    public class TaiKhoan
    {
        [Key]
        public int MaTaiKhoan { get; set; }

        [Required]
        [MaxLength(100)]
        public string TenDangNhap { get; set; } = string.Empty;

        [Required]
        public string MatKhau { get; set; } = string.Empty;

        [Required]
        [MaxLength(30)]
        public string VaiTro { get; set; } = string.Empty;

        public bool TrangThai { get; set; } = true;

        public DateTime NgayTao { get; set; } = DateTime.Now;
    }
}