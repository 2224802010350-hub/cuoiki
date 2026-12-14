using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace RestoRevenue.API.Models
{
    public class DonHang
    {
        [Key]
        public int MaDonHang { get; set; }

        public int MaBan { get; set; }

        public int MaNhanVien { get; set; }

        public int MaChiNhanh { get; set; }

        public int MaCa { get; set; }

        public DateTime ThoiGianTao { get; set; } = DateTime.Now;

        [Required]
        [MaxLength(30)]
        public string TrangThai { get; set; } = "DangPhucVu";

        [MaxLength(500)]
        public string? GhiChu { get; set; }

        [ForeignKey("MaBan")]
        public Ban? Ban { get; set; }

        [ForeignKey("MaNhanVien")]
        public NhanVien? NhanVien { get; set; }

        [ForeignKey("MaChiNhanh")]
        public ChiNhanh? ChiNhanh { get; set; }

        [ForeignKey("MaCa")]
        public CaLam? CaLam { get; set; }
    }
}