using System.ComponentModel.DataAnnotations;

namespace RestoRevenue.API.DTOs
{
    public class TaoGhiNhanNhanVienDTO
    {
        [Range(1, int.MaxValue)]
        public int MaNhanVien { get; set; }

        [Required]
        public string LoaiGhiNhan { get; set; }
            = string.Empty;

        [Required]
        public DateTime? NgaySuViec { get; set; }

        [Required]
        [MaxLength(2000)]
        public string NoiDung { get; set; }
            = string.Empty;

        [MaxLength(1000)]
        public string? HuongXuLy { get; set; }

        [Range(0, 100000000)]
        public decimal TienThuongDeXuat { get; set; }
    }

    public class DuyetGhiNhanNhanVienDTO
    {
        [Required]
        public string TrangThai { get; set; }
            = string.Empty;

        [Range(0, 100000000)]
        public decimal? TienThuongDuocDuyet { get; set; }

        [MaxLength(1000)]
        public string? PhanHoiChuQuan { get; set; }
    }

    public class GhiNhanNhanVienResponseDTO
    {
        public int MaGhiNhan { get; set; }

        public int MaNhanVien { get; set; }

        public int MaChiNhanh { get; set; }

        public string HoTen { get; set; }
            = string.Empty;

        public string TenChiNhanh { get; set; }
            = string.Empty;

        public string NguoiTao { get; set; }
            = string.Empty;

        public string LoaiGhiNhan { get; set; }
            = string.Empty;

        public DateTime NgaySuViec { get; set; }

        public string NoiDung { get; set; }
            = string.Empty;

        public string? HuongXuLy { get; set; }

        public decimal TienThuongDeXuat { get; set; }

        public decimal? TienThuongDuocDuyet { get; set; }

        public string TrangThai { get; set; }
            = string.Empty;

        public DateTime NgayTao { get; set; }

        public DateTime? NgayDuyet { get; set; }

        public string? NguoiDuyet { get; set; }

        public string? PhanHoiChuQuan { get; set; }
    }
}