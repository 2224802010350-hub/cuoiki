
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace RestoRevenue.API.Models
{
    public class DinhMucNguyenLieu
    {
        [Key]
        public int MaDinhMuc { get; set; }

        public int MaMon { get; set; }

        public int MaNguyenLieu { get; set; }

        [Column(TypeName = "decimal(18,4)")]
        public decimal SoLuong { get; set; }

        [MaxLength(255)]
        public string? GhiChu { get; set; }

        public bool LaGiaDinh { get; set; } = true;

        public bool TrangThai { get; set; } = true;

        [ForeignKey(nameof(MaMon))]
        public MonAn MonAn { get; set; } = null!;

        [ForeignKey(nameof(MaNguyenLieu))]
        public NguyenLieu NguyenLieu { get; set; } = null!;
    }
}
