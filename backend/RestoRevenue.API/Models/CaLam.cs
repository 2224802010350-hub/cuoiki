using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace RestoRevenue.API.Models
{
    public class CaLam
    {
        [Key]
        public int MaCa { get; set; }

        public int MaNhanVien { get; set; }

        public int MaChiNhanh { get; set; }

        public DateTime ThoiGianMo { get; set; } = DateTime.Now;

        public DateTime? ThoiGianDong { get; set; }

        [Column(TypeName = "decimal(18,2)")]
        public decimal TienDauCa { get; set; }

        [Column(TypeName = "decimal(18,2)")]
        public decimal? TienCuoiCa { get; set; }

        [Column(TypeName = "decimal(18,2)")]
        public decimal TongDoanhThu { get; set; } = 0;

        [MaxLength(500)]
        public string? GhiChuChenhLech { get; set; }

        [Required]
        [MaxLength(30)]
        public string TrangThai { get; set; } = "DangMo";

        [ForeignKey("MaNhanVien")]
        public NhanVien? NhanVien { get; set; }

        [ForeignKey("MaChiNhanh")]
        public ChiNhanh? ChiNhanh { get; set; }
    }
}
