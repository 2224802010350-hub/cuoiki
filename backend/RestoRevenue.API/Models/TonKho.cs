using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace RestoRevenue.API.Models
{
    public class TonKho
    {
        [Key]
        public int MaTonKho { get; set; }

        public int MaNguyenLieu { get; set; }

        public int MaChiNhanh { get; set; }

        [Column(TypeName = "decimal(18,2)")]
        public decimal SoLuongTon { get; set; } = 0;

        [Column(TypeName = "decimal(18,2)")]
        public decimal MucTonToiThieu { get; set; } = 0;

        public DateTime NgayCapNhat { get; set; } = DateTime.Now;

        [ForeignKey("MaNguyenLieu")]
        public NguyenLieu? NguyenLieu { get; set; }

        [ForeignKey("MaChiNhanh")]
        public ChiNhanh? ChiNhanh { get; set; }
    }
}