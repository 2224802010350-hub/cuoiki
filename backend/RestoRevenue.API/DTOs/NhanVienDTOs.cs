
using System.ComponentModel.DataAnnotations;

namespace RestoRevenue.API.DTOs
{
    // =====================================================
    // TẠO NHÂN VIÊN TỪ TÀI KHOẢN ĐÃ CÓ
    // =====================================================

    public class TaoNhanVienDTO
    {
        [Required]
        [MaxLength(100)]
        public string HoTen { get; set; } = string.Empty;

        [MaxLength(20)]
        public string? SoDienThoai { get; set; }

        [MaxLength(100)]
        [EmailAddress]
        public string? Email { get; set; }

        [MaxLength(100)]
        public string? ChucVu { get; set; }

        public DateTime? NgayVaoLam { get; set; }

        [Range(1, int.MaxValue)]
        public int MaTaiKhoan { get; set; }

        [Range(1, int.MaxValue)]
        public int MaChiNhanh { get; set; }
    }

    // =====================================================
    // TẠO NHÂN VIÊN KÈM TÀI KHOẢN
    // =====================================================

    public class TaoNhanVienKemTaiKhoanDTO
    {
        [Required]
        [MaxLength(100)]
        public string HoTen { get; set; } = string.Empty;

        [MaxLength(20)]
        public string? SoDienThoai { get; set; }

        [MaxLength(100)]
        [EmailAddress]
        public string? Email { get; set; }

        [MaxLength(100)]
        public string? ChucVu { get; set; }

        public DateTime? NgayVaoLam { get; set; }

        [Required]
        [MaxLength(100)]
        public string TenDangNhap { get; set; } = string.Empty;

        [Required]
        [MinLength(6,
            ErrorMessage = "Mật khẩu phải có ít nhất 6 ký tự.")]
        [MaxLength(72)]
        public string MatKhau { get; set; } = string.Empty;

        // Chủ quán được chọn chi nhánh.
        // Quản lý lấy chi nhánh từ tài khoản đăng nhập.

        public int? MaChiNhanh { get; set; }

        [MaxLength(30)]
        public string VaiTro { get; set; } = "NhanVien";
    }

    // =====================================================
    // CẬP NHẬT NHÂN VIÊN
    // =====================================================

    public class CapNhatNhanVienDTO
    {
        [Required]
        [MaxLength(100)]
        public string HoTen { get; set; } = string.Empty;

        [MaxLength(20)]
        public string? SoDienThoai { get; set; }

        [MaxLength(100)]
        [EmailAddress]
        public string? Email { get; set; }

        [MaxLength(100)]
        public string? ChucVu { get; set; }

        public DateTime? NgayVaoLam { get; set; }

        [Range(1, int.MaxValue)]
        public int MaChiNhanh { get; set; }

        public bool TrangThai { get; set; }
    }

    // =====================================================
    // RESPONSE
    // =====================================================

    public class NhanVienResponseDTO
    {
        public int MaNhanVien { get; set; }

        public string HoTen { get; set; } = string.Empty;

        public string? SoDienThoai { get; set; }

        public string? Email { get; set; }

        public string? ChucVu { get; set; }

        public DateTime? NgayVaoLam { get; set; }

        public bool TrangThai { get; set; }

        public int MaTaiKhoan { get; set; }

        public string TenDangNhap { get; set; } = string.Empty;

        public string VaiTro { get; set; } = string.Empty;

        public bool TrangThaiTaiKhoan { get; set; }

        public int MaChiNhanh { get; set; }

        public string TenChiNhanh { get; set; } = string.Empty;
    }
}
