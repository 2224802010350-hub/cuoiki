using System.ComponentModel.DataAnnotations;

namespace RestoRevenue.API.Models
{
    public class NguyenLieu
    {
        [Key]
        public int MaNguyenLieu { get; set; }

        [Required]
        [MaxLength(150)]
        public string TenNguyenLieu { get; set; } = string.Empty;

        [Required]
        [MaxLength(50)]
        public string DonViTinh { get; set; } = string.Empty;

        public int? MaDanhMucNguyenLieu { get; set; }

        public DanhMucNguyenLieu? DanhMucNguyenLieu { get; set; }

        public bool TrangThai { get; set; } = true;

        public DateTime NgayTao { get; set; } = DateTime.Now;
    }
}