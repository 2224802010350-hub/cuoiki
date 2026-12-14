using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace RestoRevenue.API.Models
{
    public class ChiTietDonHang
    {
        [Key]
        public int MaChiTiet { get; set; }

        public int MaDonHang { get; set; }

        public int MaMon { get; set; }

        public int SoLuong { get; set; }

        [Column(TypeName = "decimal(18,2)")]
        public decimal DonGia { get; set; }

        [MaxLength(500)]
        public string? GhiChu { get; set; }

        // Thời điểm xác nhận gọi món
        public DateTime? ThoiGianGoiMon { get; set; }

        // Thời điểm món được phục vụ
        public DateTime? ThoiGianLenMon { get; set; }

        // ChuaLenMon, DaLenMon, ChuaXacDinh
        [Required]
        [MaxLength(30)]
        public string TrangThaiMon { get; set; }
            = "ChuaXacDinh";

        [ForeignKey("MaDonHang")]
        public DonHang? DonHang { get; set; }

        [ForeignKey("MaMon")]
        public MonAn? MonAn { get; set; }
    }
}