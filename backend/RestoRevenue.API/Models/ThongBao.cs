using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace RestoRevenue.API.Models
{
    [Table("ThongBaos")]
    public class ThongBao
    {
        [Key]
        public int MaThongBao { get; set; }

        public int MaChiNhanh { get; set; }

        [Required]
        [MaxLength(50)]
        public string LoaiThongBao { get; set; }
            = string.Empty;

        [Required]
        [MaxLength(200)]
        public string TieuDe { get; set; }
            = string.Empty;

        [Required]
        [MaxLength(1000)]
        public string NoiDung { get; set; }
            = string.Empty;

        [Required]
        [MaxLength(20)]
        public string MucDo { get; set; }
            = "ThongThuong";

        public int? MaThamChieu { get; set; }

        [Required]
        [MaxLength(200)]
        public string KhoaSuKien { get; set; }
            = string.Empty;

        public DateTime NgayTao { get; set; }
            = DateTime.UtcNow;
    }
}