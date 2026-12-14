using System.ComponentModel.DataAnnotations;

namespace RestoRevenue.API.DTOs
{
    // Dữ liệu khi nhân viên mở ca
    public class MoCaDTO
    {
        [Range(0, double.MaxValue,
            ErrorMessage = "Tiền đầu ca không được âm.")]
        public decimal TienDauCa { get; set; }
    }

    // Dữ liệu khi nhân viên đóng ca
    public class DongCaDTO
    {
        [Range(0, double.MaxValue,
            ErrorMessage = "Tiền cuối ca không được âm.")]
        public decimal TienCuoiCa { get; set; }
    }

    // Dữ liệu trả về frontend
    public class CaLamResponseDTO
    {
        public int MaCa { get; set; }

        public int MaNhanVien { get; set; }

        public string HoTen { get; set; } = string.Empty;

        public int MaChiNhanh { get; set; }

        public string TenChiNhanh { get; set; } = string.Empty;

        public DateTime ThoiGianMo { get; set; }

        public DateTime? ThoiGianDong { get; set; }

        public decimal TienDauCa { get; set; }

        public decimal? TienCuoiCa { get; set; }

        public decimal TongDoanhThu { get; set; }

        public string TrangThai { get; set; } = string.Empty;
    }
}