using System.ComponentModel.DataAnnotations;

namespace RestoRevenue.API.DTOs
{
    public class MoCaDTO
    {
        [Range(0, double.MaxValue,
            ErrorMessage = "Tiền đầu ca không được âm.")]
        public decimal TienDauCa { get; set; }
    }

    public class DongCaDTO
    {
        [Range(0, double.MaxValue,
            ErrorMessage = "Tiền cuối ca không được âm.")]
        public decimal TienCuoiCa { get; set; }

        [MaxLength(500, ErrorMessage = "Ghi chú không được vượt quá 500 ký tự.")]
        public string? GhiChuChenhLech { get; set; }
    }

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
        public decimal DoanhThuTienMat { get; set; }
        public decimal DoanhThuChuyenKhoan { get; set; }
        public decimal DoanhThuVnPay { get; set; }
        public int SoGiaoDichVnPayChoXuLy { get; set; }

        public decimal TienMatDuKien => TienDauCa + DoanhThuTienMat;

        public decimal? ChenhLechTienMat => TienCuoiCa.HasValue
            ? TienCuoiCa.Value - TienMatDuKien
            : null;

        public string? GhiChuChenhLech { get; set; }
        public string TrangThai { get; set; } = string.Empty;
    }
}
