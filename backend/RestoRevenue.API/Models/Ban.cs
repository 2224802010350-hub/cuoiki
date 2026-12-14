using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace RestoRevenue.API.Models
{
    public class Ban
    {
        [Key]
        public int MaBan { get; set; }

        [Required]
        [MaxLength(50)]
        public string TenBan { get; set; } = string.Empty;

        public int MaChiNhanh { get; set; }

        [Required]
        [MaxLength(30)]
        public string TrangThai { get; set; } = "Trong";

        [ForeignKey("MaChiNhanh")]
        public ChiNhanh? ChiNhanh { get; set; }
    }
}
