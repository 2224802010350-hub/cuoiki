using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace RestoRevenue.API.Models
{
    public class ChiTietPhieuXuat
    {
        [Key]
        public int MaChiTietXuat { get; set; }

        public int MaPhieuXuat { get; set; }

        public int MaNguyenLieu { get; set; }

        [Column(TypeName = "decimal(18,2)")]
        public decimal SoLuong { get; set; }

        [ForeignKey("MaPhieuXuat")]
        public PhieuXuat? PhieuXuat { get; set; }

        [ForeignKey("MaNguyenLieu")]
        public NguyenLieu? NguyenLieu { get; set; }
    }
}