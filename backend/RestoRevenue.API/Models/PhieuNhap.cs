using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace RestoRevenue.API.Models
{
    public class PhieuNhap
    {
        [Key]
        public int MaPhieuNhap { get; set; }

        public int MaNhaCungCap { get; set; }

        public int MaChiNhanh { get; set; }

        // Chủ quán không bắt buộc có mã nhân viên.
        public int? MaNhanVien { get; set; }

        // Tài khoản thực hiện lập phiếu nhập.
        public int? MaTaiKhoanNguoiTao { get; set; }

        public DateTime NgayNhap { get; set; }
            = DateTime.Now;

        [Column(TypeName = "decimal(18,2)")]
        public decimal TongTien { get; set; }
            = 0;

        [MaxLength(500)]
        public string? GhiChu { get; set; }

        [Required]
        [MaxLength(30)]
        public string TrangThai { get; set; }
            = "DaNhap";

        // ==========================================
        // LIÊN KẾT NHÀ CUNG CẤP
        // ==========================================

        [ForeignKey(nameof(MaNhaCungCap))]
        public NhaCungCap? NhaCungCap { get; set; }

        // ==========================================
        // LIÊN KẾT CHI NHÁNH
        // ==========================================

        [ForeignKey(nameof(MaChiNhanh))]
        public ChiNhanh? ChiNhanh { get; set; }

        // ==========================================
        // LIÊN KẾT NHÂN VIÊN
        // ==========================================

        [ForeignKey(nameof(MaNhanVien))]
        public NhanVien? NhanVien { get; set; }

        // ==========================================
        // TÀI KHOẢN NGƯỜI LẬP PHIẾU
        // ==========================================

        [ForeignKey(nameof(MaTaiKhoanNguoiTao))]
        public TaiKhoan? TaiKhoanNguoiTao { get; set; }
    }
}