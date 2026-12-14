using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace RestoRevenue.API.Models
{
    [Table("CanhBaoTonKhos")]
    public class CanhBaoTonKho
    {
        [Key]
        public int MaCanhBao { get; set; }

        public int MaTonKho { get; set; }

        [Required]
        [MaxLength(20)]
        public string TrangThai { get; set; }
            = "BinhThuong";

        public int LanCanhBao { get; set; }

        public DateTime NgayCapNhat { get; set; }
            = DateTime.UtcNow;
    }
}