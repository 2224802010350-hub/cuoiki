using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace RestoRevenue.API.Models
{
    public class HoaDon
    {
        [Key]
        public int MaHoaDon { get; set; }

        public int MaDonHang { get; set; }

        public int MaCa { get; set; }

        public DateTime? ThoiGianThanhToan { get; set; }

        [Column(TypeName = "decimal(18,2)")]
        public decimal TongTien { get; set; }

        [Required]
        [MaxLength(50)]
        public string PhuongThucThanhToan { get; set; } = string.Empty;

        [Required]
        [MaxLength(30)]
        public string TrangThai { get; set; } = "ChuaThanhToan";

        [ForeignKey("MaDonHang")]
        public DonHang? DonHang { get; set; }

        [ForeignKey("MaCa")]
        public CaLam? CaLam { get; set; }
    }
}