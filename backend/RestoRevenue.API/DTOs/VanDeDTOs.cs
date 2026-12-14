using System.ComponentModel.DataAnnotations;

namespace RestoRevenue.API.DTOs
{
    // ==========================================
    // GHI NHẬN VẤN ĐỀ
    // ==========================================

    public class TaoVanDeDTO
    {
        [Required]
        [MaxLength(100)]
        public string LoaiVanDe { get; set; }
            = string.Empty;

        [Required]
        [MaxLength(1000)]
        public string MoTa { get; set; }
            = string.Empty;

        [Range(1, int.MaxValue)]
        public int? MaBan { get; set; }

        public DateTime? ThoiGianBatDau { get; set; }

        public DateTime? ThoiGianKetThuc { get; set; }
    }

    // ==========================================
    // XỬ LÝ VẤN ĐỀ
    // ==========================================

    public class XuLyVanDeDTO
    {
        [Required]
        [MaxLength(1000)]
        public string HuongXuLy { get; set; }
            = string.Empty;

        [Required]
        [MaxLength(30)]
        public string TrangThai { get; set; }
            = "DangXuLy";
    }

    // ==========================================
    // GHI NHẬN PHẢN ÁNH KHÁCH HÀNG
    // ==========================================

    public class TaoPhanAnhKhachHangDTO
    {
        [Required]
        [MaxLength(100)]
        public string LoaiPhanAnh { get; set; }
            = string.Empty;

        [Required]
        [MaxLength(1000)]
        public string NoiDung { get; set; }
            = string.Empty;

        [Range(1, 5)]
        public int? MucDanhGia { get; set; }

        [Range(1, int.MaxValue)]
        public int? MaBan { get; set; }

        public DateTime? ThoiGianBatDau { get; set; }

        public DateTime? ThoiGianKetThuc { get; set; }
    }

    // ==========================================
    // XỬ LÝ PHẢN ÁNH KHÁCH HÀNG
    // ==========================================

    public class XuLyPhanAnhDTO
    {
        [Required]
        [MaxLength(1000)]
        public string HuongXuLy { get; set; }
            = string.Empty;

        [Required]
        [MaxLength(30)]
        public string TrangThai { get; set; }
            = "DangXuLy";
    }
}