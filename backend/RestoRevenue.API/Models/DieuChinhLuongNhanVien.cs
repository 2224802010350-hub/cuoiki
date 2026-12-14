
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace RestoRevenue.API.Models
{
    public class DieuChinhLuongNhanVien
    {
        [Key]
        public int MaDieuChinh { get; set; }

        [Required]
        public int MaNhanVien { get; set; }

        [Required]
        public int Thang { get; set; }

        [Required]
        public int Nam { get; set; }

        [Required]
        [MaxLength(20)]
        public string LoaiKhoan { get; set; } = string.Empty;
        // Thuong, Phat, HoTro

        [Required]
        [Column(TypeName = "decimal(18,2)")]
        public decimal SoTien { get; set; }

        [Required]
        [MaxLength(500)]
        public string NoiDung { get; set; } = string.Empty;

        public DateTime NgayTao { get; set; } = DateTime.Now;

        public int MaTaiKhoanNguoiTao { get; set; }

        public NhanVien? NhanVien { get; set; }
    }
}
