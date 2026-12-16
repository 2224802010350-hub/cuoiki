using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace RestoRevenue.API.Models
{
    public class PhieuXuat
    {
        [Key]
        public int MaPhieuXuat { get; set; }

        public int MaChiNhanh { get; set; }

        public int? MaNhanVien { get; set; }
        public int? MaTaiKhoanNguoiTao { get; set; }

[ForeignKey(nameof(MaTaiKhoanNguoiTao))]
public TaiKhoan? TaiKhoanNguoiTao { get; set; }

        public DateTime NgayXuat { get; set; } = DateTime.Now;

        [Required]
        [MaxLength(100)]
        public string LyDoXuat { get; set; } = string.Empty;

        [MaxLength(500)]
        public string? GhiChu { get; set; }

        [Required]
        [MaxLength(30)]
        public string TrangThai { get; set; } = "DaXuat";

        [ForeignKey("MaChiNhanh")]
        public ChiNhanh? ChiNhanh { get; set; }

        [ForeignKey("MaNhanVien")]
        public NhanVien? NhanVien { get; set; }
    }
}