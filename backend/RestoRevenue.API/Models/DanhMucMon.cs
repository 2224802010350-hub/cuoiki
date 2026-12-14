using System.ComponentModel.DataAnnotations;

namespace RestoRevenue.API.Models
{
    public class DanhMucMon
    {
        [Key]
        public int MaDanhMuc { get; set; }

        [Required]
        [MaxLength(100)]
        public string TenDanhMuc { get; set; } = string.Empty;

        [MaxLength(255)]
        public string? MoTa { get; set; }

        public bool TrangThai { get; set; } = true;
    }
}