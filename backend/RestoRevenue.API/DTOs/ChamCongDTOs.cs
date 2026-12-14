using System.ComponentModel.DataAnnotations;

namespace RestoRevenue.API.DTOs
{
    public class TaoChamCongDTO
    {
        [Required]
        [MaxLength(50)]
        public string LoaiChamCong { get; set; }
            = string.Empty;

        // Ảnh JPEG dạng Base64 gửi từ camera.
        // Backend sẽ kiểm tra và lưu thành file.
        [Required]
        [MaxLength(2800000)]
        public string HinhAnh { get; set; }
            = string.Empty;

        [Required]
        [Range(-90, 90)]
        public double? ViDo { get; set; }

        [Required]
        [Range(-180, 180)]
        public double? KinhDo { get; set; }

        [Required]
        [Range(0.01, 10000)]
        public double? DoChinhXacGPS { get; set; }
    }

    public class ChamCongResponseDTO
    {
        public int MaChamCong { get; set; }

        public int MaNhanVien { get; set; }

        public string HoTen { get; set; }
            = string.Empty;

        public int MaChiNhanh { get; set; }

        public string TenChiNhanh { get; set; }
            = string.Empty;

        public DateTime ThoiGian { get; set; }

        public string LoaiChamCong { get; set; }
            = string.Empty;

        public string? HinhAnh { get; set; }

        public double? ViDo { get; set; }

        public double? KinhDo { get; set; }

        public double? KhoangCach { get; set; }

        public double? DoChinhXacGPS { get; set; }

        public string PhuongThuc { get; set; }
            = string.Empty;
    }

    public class CauHinhViTriChamCongDTO
    {
        [Required]
        [Range(-90, 90)]
        public double? ViDo { get; set; }

        [Required]
        [Range(-180, 180)]
        public double? KinhDo { get; set; }

        [Range(20, 500)]
        public int BanKinhChamCong { get; set; }
            = 100;
    }
}