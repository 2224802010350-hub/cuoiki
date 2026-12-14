
using System.ComponentModel.DataAnnotations;

namespace RestoRevenue.API.DTOs
{
    public class TaoTaiKhoanDTO
    {
        [Required]
        [MaxLength(100)]
        public string TenDangNhap { get; set; } = string.Empty;

        [Required]
        [MinLength(6)]
        [MaxLength(72)]
        public string MatKhau { get; set; } = string.Empty;

        [Required]
        [MaxLength(30)]
        public string VaiTro { get; set; } = string.Empty;
    }

    public class DangNhapDTO
    {
        [Required]
        public string TenDangNhap { get; set; } = string.Empty;

        [Required]
        public string MatKhau { get; set; } = string.Empty;
    }

    public class TaiKhoanResponseDTO
    {
        public int MaTaiKhoan { get; set; }

        public string TenDangNhap { get; set; } = string.Empty;

        public string VaiTro { get; set; } = string.Empty;

        public bool TrangThai { get; set; }
    }

    public class DatLaiMatKhauDTO
    {
        [Required]
        [MinLength(6,
            ErrorMessage = "Mật khẩu phải có ít nhất 6 ký tự.")]
        [MaxLength(72)]
        public string MatKhauMoi { get; set; } = string.Empty;
    }
}
