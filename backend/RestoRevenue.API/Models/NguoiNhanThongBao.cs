using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace RestoRevenue.API.Models
{
    [Table("NguoiNhanThongBaos")]
    public class NguoiNhanThongBao
    {
        [Key]
        public int MaNguoiNhan { get; set; }

        public int MaThongBao { get; set; }

        public int MaTaiKhoan { get; set; }

        public bool DaDoc { get; set; }

        public DateTime? NgayDoc { get; set; }

        [ForeignKey(nameof(MaThongBao))]
        public ThongBao? ThongBao { get; set; }
    }
}