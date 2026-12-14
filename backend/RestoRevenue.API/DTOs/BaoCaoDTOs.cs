using System.ComponentModel.DataAnnotations;

namespace RestoRevenue.API.DTOs
{
    // =====================================================
    // BÁO CÁO CUỐI NGÀY
    // =====================================================

    public class TaoBaoCaoCuoiNgayDTO
    {
        [MaxLength(2000)]
        public string? NoiDung { get; set; }
    }

    public class BaoCaoCuoiNgayResponseDTO
    {
        public int MaBaoCao { get; set; }

        public int MaChiNhanh { get; set; }
        public string TenChiNhanh { get; set; } = string.Empty;

        public int MaNhanVien { get; set; }
        public string HoTenNhanVien { get; set; } = string.Empty;

        public DateTime NgayBaoCao { get; set; }

        public decimal DoanhThu { get; set; }

        public int SoDonHang { get; set; }

        public string? NoiDung { get; set; }

        public string TrangThai { get; set; } = string.Empty;
    }


    // =====================================================
    // VẤN ĐỀ PHÁT SINH
    // =====================================================

}