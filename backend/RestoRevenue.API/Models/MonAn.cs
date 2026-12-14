using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace RestoRevenue.API.Models
{
    public class MonAn
    {
        [Key]
        public int MaMon { get; set; }

        [Required]
        [MaxLength(150)]
        public string TenMon { get; set; } = string.Empty;

        public int MaDanhMuc { get; set; }

        [Column(TypeName = "decimal(18,2)")]
        public decimal GiaBan { get; set; }

        [MaxLength(500)]
        public string? HinhAnh { get; set; }

        [MaxLength(500)]
        public string? MoTa { get; set; }

        public bool TrangThai { get; set; } = true;

        [ForeignKey("MaDanhMuc")]
        public DanhMucMon? DanhMucMon { get; set; }
    }
}