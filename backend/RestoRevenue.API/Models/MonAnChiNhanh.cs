using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace RestoRevenue.API.Models
{
    public class MonAnChiNhanh
    {
        [Key]
        public int MaMonChiNhanh { get; set; }

        public int MaMon { get; set; }

        public int MaChiNhanh { get; set; }

        public bool DangBan { get; set; } = true;

        [ForeignKey("MaMon")]
        public MonAn? MonAn { get; set; }

        [ForeignKey("MaChiNhanh")]
        public ChiNhanh? ChiNhanh { get; set; }
    }
}