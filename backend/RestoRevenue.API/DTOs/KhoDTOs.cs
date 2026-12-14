using System.ComponentModel.DataAnnotations;

namespace RestoRevenue.API.DTOs
{
    // =====================================================
    // NGUYÊN LIỆU
    // =====================================================

    public class TaoNguyenLieuDTO
    {
        [Required]
        [MaxLength(150)]
        public string TenNguyenLieu { get; set; } = string.Empty;

        [Required]
        [MaxLength(50)]
        public string DonViTinh { get; set; } = string.Empty;

        [Range(1, int.MaxValue)]
public int? MaDanhMucNguyenLieu { get; set; }
    }

    public class CapNhatNguyenLieuDTO
    {
        [Required]
        [MaxLength(150)]
        public string TenNguyenLieu { get; set; } = string.Empty;

        [Required]
        [MaxLength(50)]
        public string DonViTinh { get; set; } = string.Empty;

        public bool TrangThai { get; set; }
        [Range(1, int.MaxValue)]
public int? MaDanhMucNguyenLieu { get; set; }
    }

    public class NguyenLieuResponseDTO
    {
        public int MaNguyenLieu { get; set; }
        public string TenNguyenLieu { get; set; } = string.Empty;
        public string DonViTinh { get; set; } = string.Empty;
        public bool TrangThai { get; set; }
        public DateTime NgayTao { get; set; }
        public int? MaDanhMucNguyenLieu { get; set; }

public string TenDanhMucNguyenLieu { get; set; }
    = "Chưa phân loại";
    }


    // =====================================================
    // NHÀ CUNG CẤP
    // =====================================================

    public class TaoNhaCungCapDTO
    {
        [Required]
        [MaxLength(150)]
        public string TenNhaCungCap { get; set; } = string.Empty;

        [MaxLength(255)]
        public string? DiaChi { get; set; }

        [MaxLength(20)]
        public string? SoDienThoai { get; set; }

        [MaxLength(100)]
        [EmailAddress]
        public string? Email { get; set; }
    }

    public class CapNhatNhaCungCapDTO
    {
        [Required]
        [MaxLength(150)]
        public string TenNhaCungCap { get; set; } = string.Empty;

        [MaxLength(255)]
        public string? DiaChi { get; set; }

        [MaxLength(20)]
        public string? SoDienThoai { get; set; }

        [MaxLength(100)]
        [EmailAddress]
        public string? Email { get; set; }

        public bool TrangThai { get; set; }
    }


    // =====================================================
    // TỒN KHO
    // =====================================================

    public class TonKhoResponseDTO
    {
        public int MaTonKho { get; set; }

        public int MaNguyenLieu { get; set; }
        public string TenNguyenLieu { get; set; } = string.Empty;
        public string DonViTinh { get; set; } = string.Empty;

        public int MaChiNhanh { get; set; }
        public string TenChiNhanh { get; set; } = string.Empty;

        public decimal SoLuongTon { get; set; }
        public decimal MucTonToiThieu { get; set; }

        public bool SapHet =>
            SoLuongTon <= MucTonToiThieu;

        public DateTime NgayCapNhat { get; set; }
        public int? MaDanhMucNguyenLieu { get; set; }

public string TenDanhMucNguyenLieu { get; set; }
    = "Chưa phân loại";
    }

    public class CapNhatMucTonToiThieuDTO
    {
        [Range(0, double.MaxValue,
            ErrorMessage = "Mức tồn tối thiểu không được âm.")]
        public decimal MucTonToiThieu { get; set; }
    }


    // =====================================================
    // NHẬP KHO
    // =====================================================

    public class ChiTietNhapKhoDTO
    {
        [Range(1, int.MaxValue,
    ErrorMessage = "Mã nguyên liệu không hợp lệ.")]
public int MaNguyenLieu { get; set; }

        [Range(0.01, double.MaxValue,
            ErrorMessage = "Số lượng nhập phải lớn hơn 0.")]
        public decimal SoLuong { get; set; }

        [Range(0, double.MaxValue,
            ErrorMessage = "Đơn giá nhập không được âm.")]
        public decimal DonGiaNhap { get; set; }
    }

    public class TaoPhieuNhapDTO
    {
       [Range(1, int.MaxValue,
    ErrorMessage = "Mã nhà cung cấp không hợp lệ.")]
public int MaNhaCungCap { get; set; }

        [MaxLength(500)]
        public string? GhiChu { get; set; }

        [Required]
        [MinLength(1,
            ErrorMessage = "Phiếu nhập phải có ít nhất một nguyên liệu.")]
        public List<ChiTietNhapKhoDTO> ChiTiet { get; set; } = new();
    }


    // =====================================================
    // XUẤT KHO
    // =====================================================

    public class ChiTietXuatKhoDTO
    {
        [Range(1, int.MaxValue,
    ErrorMessage = "Mã nguyên liệu không hợp lệ.")]
public int MaNguyenLieu { get; set; }
        [Range(0.01, double.MaxValue,
            ErrorMessage = "Số lượng xuất phải lớn hơn 0.")]
        public decimal SoLuong { get; set; }
    }

    public class TaoPhieuXuatDTO
    {
        [Required]
        [MaxLength(150)]
        public string LyDoXuat { get; set; } = string.Empty;

        [MaxLength(500)]
        public string? GhiChu { get; set; }

        [Required]
        [MinLength(1,
            ErrorMessage = "Phiếu xuất phải có ít nhất một nguyên liệu.")]
        public List<ChiTietXuatKhoDTO> ChiTiet { get; set; } = new();
    }
}