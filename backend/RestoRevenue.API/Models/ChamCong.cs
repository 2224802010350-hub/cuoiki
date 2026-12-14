using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace RestoRevenue.API.Models
{
    public class ChamCong
    {
        [Key]
        public int MaChamCong { get; set; }

        public int MaNhanVien { get; set; }

        public int MaChiNhanh { get; set; }

        public DateTime ThoiGian { get; set; }
            = DateTime.Now;

        [Required]
        [MaxLength(50)]
        public string LoaiChamCong { get; set; }
            = string.Empty;

        // Tên file ảnh do Backend tạo
        [MaxLength(500)]
        public string? HinhAnh { get; set; }

        public double? ViDo { get; set; }

        public double? KinhDo { get; set; }

        // Khoảng cách đến nhà hàng (mét)
        public double? KhoangCach { get; set; }

        // Độ chính xác GPS (mét)
        public double? DoChinhXacGPS { get; set; }

        [Required]
        [MaxLength(30)]
        public string PhuongThuc { get; set; }
            = "ThuCong";

        [ForeignKey("MaNhanVien")]
        public NhanVien? NhanVien { get; set; }

        [ForeignKey("MaChiNhanh")]
        public ChiNhanh? ChiNhanh { get; set; }
    }
}