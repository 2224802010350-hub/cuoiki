using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace RestoRevenue.API.Models
{
    public class VanDe
    {
        [Key]
        public int MaVanDe { get; set; }

        public int MaChiNhanh { get; set; }

        public int MaNhanVien { get; set; }

        // Bàn xảy ra vấn đề.
        // Null nếu là vấn đề chung.
        public int? MaBan { get; set; }

        // Thời gian gửi báo cáo
        public DateTime ThoiGian { get; set; }
            = DateTime.Now;

        // Khung giờ xảy ra sự việc
        public DateTime? ThoiGianBatDau { get; set; }

        public DateTime? ThoiGianKetThuc { get; set; }

        [Required]
        [MaxLength(100)]
        public string LoaiVanDe { get; set; }
            = string.Empty;

        [Required]
        [MaxLength(1000)]
        public string MoTa { get; set; }
            = string.Empty;

        [MaxLength(1000)]
        public string? HuongXuLy { get; set; }

        [Required]
        [MaxLength(30)]
        public string TrangThai { get; set; }
            = "Moi";

        [ForeignKey(nameof(MaChiNhanh))]
        public ChiNhanh? ChiNhanh { get; set; }

        [ForeignKey(nameof(MaNhanVien))]
        public NhanVien? NhanVien { get; set; }

        [ForeignKey(nameof(MaBan))]
        public Ban? Ban { get; set; }
    }
}