using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace RestoRevenue.API.Models
{
    public class BaoCaoCuoiNgay
    {
        [Key]
        public int MaBaoCao { get; set; }

        public int MaChiNhanh { get; set; }

        public int MaNhanVien { get; set; }

        public DateTime NgayBaoCao { get; set; } = DateTime.Now;

        [Column(TypeName = "decimal(18,2)")]
        public decimal DoanhThu { get; set; }

        public int SoDonHang { get; set; }

        [MaxLength(2000)]
        public string? NoiDung { get; set; }

        [Required]
        [MaxLength(30)]
        public string TrangThai { get; set; } = "DaTao";

        [ForeignKey("MaChiNhanh")]
        public ChiNhanh? ChiNhanh { get; set; }

        [ForeignKey("MaNhanVien")]
        public NhanVien? NhanVien { get; set; }
    }
}