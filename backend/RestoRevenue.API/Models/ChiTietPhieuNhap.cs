using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace RestoRevenue.API.Models
{
    public class ChiTietPhieuNhap
    {
        [Key]
        public int MaChiTietNhap { get; set; }

        public int MaPhieuNhap { get; set; }

        public int MaNguyenLieu { get; set; }

        [Column(TypeName = "decimal(18,2)")]
        public decimal SoLuong { get; set; }

        [Column(TypeName = "decimal(18,2)")]
        public decimal DonGiaNhap { get; set; }

        [ForeignKey("MaPhieuNhap")]
        public PhieuNhap? PhieuNhap { get; set; }

        [ForeignKey("MaNguyenLieu")]
        public NguyenLieu? NguyenLieu { get; set; }
    }
}