using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace RestoRevenue.API.Models
{
    public class NhanVien
    {
        [Key]
        public int MaNhanVien { get; set; }

        [Required]
        [MaxLength(100)]
        public string HoTen { get; set; } = string.Empty;

        [MaxLength(20)]
        public string? SoDienThoai { get; set; }

        [MaxLength(100)]
        public string? Email { get; set; }

        [MaxLength(100)]
        public string? ChucVu { get; set; }

        public DateTime? NgayVaoLam { get; set; }

        public bool TrangThai { get; set; } = true;

        // Liên kết tài khoản
        public int MaTaiKhoan { get; set; }

        [ForeignKey("MaTaiKhoan")]
        public TaiKhoan? TaiKhoan { get; set; }

        // Liên kết chi nhánh
        public int MaChiNhanh { get; set; }

        [ForeignKey("MaChiNhanh")]
        public ChiNhanh? ChiNhanh { get; set; }
    }
}