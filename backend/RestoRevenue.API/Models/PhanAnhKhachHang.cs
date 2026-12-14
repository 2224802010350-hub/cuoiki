using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace RestoRevenue.API.Models
{
    public class PhanAnhKhachHang
    {
        [Key]
        public int MaPhanAnh { get; set; }

        public int MaChiNhanh { get; set; }

        public int? MaNhanVien { get; set; }

        public int? MaBan { get; set; }

        public DateTime ThoiGian { get; set; }
            = DateTime.Now;

        public DateTime? ThoiGianBatDau { get; set; }

        public DateTime? ThoiGianKetThuc { get; set; }

        [Required]
        [MaxLength(100)]
        public string LoaiPhanAnh { get; set; }
            = string.Empty;

        [Required]
        [MaxLength(1000)]
        public string NoiDung { get; set; }
            = string.Empty;

        public int? MucDanhGia { get; set; }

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