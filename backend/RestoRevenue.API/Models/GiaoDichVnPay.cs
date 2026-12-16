using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace RestoRevenue.API.Models
{
    [Table("GiaoDichVnPays")]
    public class GiaoDichVnPay
    {
        [Key]
        public int MaGiaoDich { get; set; }

        // =========================================
        // THÔNG TIN ĐƠN HÀNG
        // =========================================

        public int MaDonHang { get; set; }

        public int MaNhanVien { get; set; }

        public int MaChiNhanh { get; set; }

        public int MaCa { get; set; }

        public int? MaHoaDon { get; set; }

        // =========================================
        // THÔNG TIN THANH TOÁN
        // =========================================

        [Required]
        [MaxLength(100)]
        public string MaThamChieu { get; set; }
            = string.Empty;

        [Column(TypeName = "decimal(18,2)")]
        public decimal SoTien { get; set; }

        [Required]
        [MaxLength(30)]
        public string TrangThai { get; set; }
            = "ChoThanhToan";

        [MaxLength(255)]
        public string? NoiDungThanhToan { get; set; }

        // =========================================
        // THÔNG TIN PHẢN HỒI VNPAY
        // =========================================

        [MaxLength(100)]
        public string? MaGiaoDichVnpay { get; set; }

        [MaxLength(50)]
        public string? MaNganHang { get; set; }

        [MaxLength(100)]
        public string? MaGiaoDichNganHang { get; set; }

        [MaxLength(30)]
        public string? LoaiThe { get; set; }

        [MaxLength(10)]
        public string? MaPhanHoi { get; set; }

        [MaxLength(10)]
        public string? TrangThaiGiaoDich { get; set; }

        [MaxLength(500)]
        public string? GhiChu { get; set; }

        // =========================================
        // THỜI GIAN
        // =========================================

        public DateTime ThoiGianTao { get; set; }
            = DateTime.UtcNow;

        public DateTime ThoiGianHetHan { get; set; }

        public DateTime? ThoiGianThanhToan { get; set; }

        public DateTime? ThoiGianCapNhat { get; set; }

        public DateTime? ThoiGianNhanIpn { get; set; }

        // =========================================
        // NAVIGATION PROPERTIES
        // =========================================

        [ForeignKey(nameof(MaDonHang))]
        public DonHang? DonHang { get; set; }

        [ForeignKey(nameof(MaNhanVien))]
        public NhanVien? NhanVien { get; set; }

        [ForeignKey(nameof(MaChiNhanh))]
        public ChiNhanh? ChiNhanh { get; set; }

        [ForeignKey(nameof(MaCa))]
        public CaLam? CaLam { get; set; }

        [ForeignKey(nameof(MaHoaDon))]
        public HoaDon? HoaDon { get; set; }
    }
}