
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace RestoRevenue.API.Models
{
    public class PhieuNhap
    {
        [Key]
        public int MaPhieuNhap { get; set; }

        public int MaNhaCungCap { get; set; }

        public int MaChiNhanh { get; set; }

        public int MaNhanVien { get; set; }

        public DateTime NgayNhap { get; set; } = DateTime.Now;

        [Column(TypeName = "decimal(18,2)")]
        public decimal TongTien { get; set; } = 0;

        [MaxLength(500)]
        public string? GhiChu { get; set; }

        [Required]
        [MaxLength(30)]
        public string TrangThai { get; set; } = "DaNhap";

        [ForeignKey("MaNhaCungCap")]
        public NhaCungCap? NhaCungCap { get; set; }

        [ForeignKey("MaChiNhanh")]
        public ChiNhanh? ChiNhanh { get; set; }

        [ForeignKey("MaNhanVien")]
        public NhanVien? NhanVien { get; set; }
    }
}