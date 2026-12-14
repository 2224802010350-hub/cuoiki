using System.ComponentModel.DataAnnotations;

namespace RestoRevenue.API.DTOs
{
    public class TaoDanhMucNguyenLieuDTO
    {
        [Required]
        [MaxLength(100)]
        public string TenDanhMuc { get; set; } = string.Empty;

        [MaxLength(255)]
        public string? MoTa { get; set; }
    }

    public class CapNhatDanhMucNguyenLieuDTO
        : TaoDanhMucNguyenLieuDTO
    {
        public bool TrangThai { get; set; } = true;
    }
}