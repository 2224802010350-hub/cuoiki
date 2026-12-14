
using System.ComponentModel.DataAnnotations;

namespace RestoRevenue.API.Models
{
    public class ChiNhanh
    {
        [Key]
        public int MaChiNhanh { get; set; }

        [Required]
        [MaxLength(150)]
        public string TenChiNhanh { get; set; }
            = string.Empty;

        [Required]
        [MaxLength(255)]
        public string DiaChi { get; set; }
            = string.Empty;

        [MaxLength(20)]
        public string? SoDienThoai { get; set; }

        // Đường dẫn ảnh đại diện chi nhánh
        [MaxLength(500)]
        public string? AnhDaiDien { get; set; }

        public bool TrangThai { get; set; } = true;

        public DateTime NgayTao { get; set; }
            = DateTime.Now;

        [Range(-90, 90)]
        public double? ViDo { get; set; }

        [Range(-180, 180)]
        public double? KinhDo { get; set; }

        [Range(20, 500)]
        public int BanKinhChamCong { get; set; }
            = 100;
    }
}
