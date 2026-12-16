using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;

namespace RestoRevenue.API.DTOs
{
    // =====================================================
    // REQUEST DTOs
    // =====================================================

    public class TaoMucLuongDTO
    {
        [Range(1, int.MaxValue)]
        public int MaNhanVien { get; set; }

        [Range(typeof(decimal), "1", "100000000")]
        public decimal LuongTheoGio { get; set; }

        [Required]
        public DateTime? NgayApDung { get; set; }

        [MaxLength(500)]
        public string? GhiChu { get; set; }
    }

    public class TaoXacNhanGioCongDTO
    {
        [Range(1, int.MaxValue)]
        public int MaNhanVien { get; set; }

        [Range(1, int.MaxValue)]
        public int MaChiNhanh { get; set; }

        public int? MaChamCongVao { get; set; }

        public int? MaChamCongRa { get; set; }

        [Required]
        public DateTime? GioVaoDeXuat { get; set; }

        [Required]
        public DateTime? GioRaDeXuat { get; set; }

        [Required]
        [MaxLength(1000)]
        public string LyDo { get; set; }
            = string.Empty;
    }

    public class DuyetGioCongDTO
    {
        [Required]
        public string TrangThai { get; set; }
            = string.Empty;

        public DateTime? GioVaoDuocDuyet { get; set; }

        public DateTime? GioRaDuocDuyet { get; set; }

        [MaxLength(1000)]
        public string? PhanHoi { get; set; }
    }

    public class TaoBangLuongDTO
    {
        [Range(1, int.MaxValue)]
        public int MaNhanVien { get; set; }

        [Range(1, 12)]
        public int Thang { get; set; }

        [Range(2000, 2100)]
        public int Nam { get; set; }

        [MaxLength(1000)]
        public string? GhiChu { get; set; }
    }

    public class TaoDieuChinhLuongDTO
    {
        [Range(1, int.MaxValue)]
        public int MaNhanVien { get; set; }

        [Range(1, 12)]
        public int Thang { get; set; }

        [Range(2000, 2100)]
        public int Nam { get; set; }

        [Required]
        [RegularExpression("^(Thuong|Phat|HoTro)$")]
        public string LoaiKhoan { get; set; }
            = string.Empty;

        [Range(typeof(decimal), "0.01", "1000000000")]
        public decimal SoTien { get; set; }

        [Required]
        [MaxLength(500)]
        public string NoiDung { get; set; }
            = string.Empty;
    }

    // =====================================================
    // MỨC LƯƠNG
    // =====================================================

    public class MucLuongResponseDTO
    {
        public int MaMucLuong { get; set; }

        public int MaNhanVien { get; set; }

        public decimal LuongTheoGio { get; set; }

        public DateTime NgayApDung { get; set; }

        public string? GhiChu { get; set; }

        public int MaTaiKhoanNguoiTao { get; set; }

        public DateTime NgayTao { get; set; }
    }

    // =====================================================
    // XÁC NHẬN GIỜ CÔNG
    // =====================================================

    public class XacNhanGioCongResponseDTO
    {
        public int MaXacNhan { get; set; }

        public int MaNhanVien { get; set; }

        public int MaChiNhanh { get; set; }

        public int? MaChamCongVao { get; set; }

        public int? MaChamCongRa { get; set; }

        public DateTime? GioVaoThucTe { get; set; }

        public DateTime? GioRaThucTe { get; set; }

        public DateTime GioVaoDeXuat { get; set; }

        public DateTime GioRaDeXuat { get; set; }

        public DateTime? GioVaoDuocDuyet { get; set; }

        public DateTime? GioRaDuocDuyet { get; set; }

        public string LyDo { get; set; }
            = string.Empty;

        public string TrangThai { get; set; }
            = string.Empty;

        public int MaTaiKhoanNguoiTao { get; set; }

        public DateTime NgayTao { get; set; }

        public int? MaTaiKhoanNguoiDuyet { get; set; }

        public DateTime? NgayDuyet { get; set; }

        public string? PhanHoi { get; set; }
    }

    // =====================================================
    // CHẤM CÔNG CHƯA XÁC NHẬN - MỚI
    // =====================================================

    public class ChamCongChuaXacNhanResponseDTO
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

        // =====================================
        // MINH CHỨNG CHẤM CÔNG
        // =====================================

        public bool CoHinhAnh { get; set; }

        public double? ViDo { get; set; }

        public double? KinhDo { get; set; }

        public double? KhoangCach { get; set; }

        public double? DoChinhXacGPS { get; set; }

        public string PhuongThuc { get; set; }
            = string.Empty;

        // =====================================
        // THÔNG TIN CA LÀM VIỆC
        // =====================================

        public int? MaChamCongVao { get; set; }

        public int? MaChamCongRa { get; set; }

        public DateTime? GioVaoThucTe { get; set; }

        public DateTime? GioRaThucTe { get; set; }

        // =====================================
        // THÔNG TIN XÁC NHẬN
        // =====================================

        public int? MaXacNhan { get; set; }

        public string TrangThai { get; set; }
            = "ChuaXacNhan";

        public string MaVanDe { get; set; }
            = "ChuaXacNhan";

        public string NguyenNhan { get; set; }
            = string.Empty;

        public bool CoTheTaoDeXuat { get; set; }

        public bool CoTheDuyet { get; set; }
    }

    // =====================================================
    // BẢNG LƯƠNG
    // =====================================================

    public class BangLuongResponseDTO
    {
        public int MaBangLuong { get; set; }

        public int MaNhanVien { get; set; }

        public int MaChiNhanh { get; set; }

        public int Thang { get; set; }

        public int Nam { get; set; }

        public string HoTenNhanVien { get; set; }
            = string.Empty;

        public string TenChiNhanh { get; set; }
            = string.Empty;

        public long TongSoGiayLam { get; set; }

        public decimal TongTienLuong { get; set; }

        public decimal TongTienThuong { get; set; }

        public decimal TongThanhToan { get; set; }

        public string TrangThai { get; set; }
            = string.Empty;

        public string? GhiChu { get; set; }

        public int MaTaiKhoanNguoiTao { get; set; }

        public DateTime NgayTao { get; set; }

        public int? MaTaiKhoanNguoiChot { get; set; }

        public DateTime? NgayChot { get; set; }
    }

    // =====================================================
    // CHI TIẾT LƯƠNG
    // =====================================================

    public class ChiTietLuongResponseDTO
    {
        public int MaXacNhan { get; set; }

        public int MaMucLuong { get; set; }

        public int MaChiNhanh { get; set; }

        public DateTime NgayLam { get; set; }

        public DateTime GioBatDau { get; set; }

        public DateTime GioKetThuc { get; set; }

        public long SoGiayLam { get; set; }

        public decimal LuongTheoGio { get; set; }

        public decimal ThanhTien { get; set; }
    }

    // =====================================================
    // THƯỞNG ĐÃ DUYỆT
    // =====================================================

    public class ThuongLuongResponseDTO
    {
        public int MaGhiNhan { get; set; }

        public string NoiDung { get; set; }
            = string.Empty;

        public DateTime NgaySuViec { get; set; }

        public decimal SoTienThuong { get; set; }
    }

    // =====================================================
    // ĐIỀU CHỈNH LƯƠNG
    // =====================================================

    public class DieuChinhLuongResponseDTO
    {
        public int MaDieuChinh { get; set; }

        public int MaNhanVien { get; set; }

        public int Thang { get; set; }

        public int Nam { get; set; }

        public string LoaiKhoan { get; set; }
            = string.Empty;

        public decimal SoTien { get; set; }

        public string NoiDung { get; set; }
            = string.Empty;

        public DateTime NgayTao { get; set; }
    }

    // =====================================================
    // TẠM TÍNH LƯƠNG
    // =====================================================

    public class TamTinhLuongResponseDTO
    {
        public int MaNhanVien { get; set; }

        public int MaChiNhanh { get; set; }

        public string HoTenNhanVien { get; set; }
            = string.Empty;

        public string TenChiNhanh { get; set; }
            = string.Empty;

        public int Thang { get; set; }

        public int Nam { get; set; }

        // =====================================
        // GIỜ CÔNG
        // =====================================

        public long TongSoGiayLam { get; set; }

        public decimal TongGioLam =>
            Math.Round(TongSoGiayLam / 3600m, 4);

        // =====================================
        // TỔNG TIỀN LƯƠNG
        // =====================================

        public decimal TongTienLuong { get; set; }

        public decimal TongTienThuong { get; set; }

        public decimal TongTienPhat { get; set; }

        public decimal TongTienHoTro { get; set; }

        public decimal TongThanhToan =>
            TongTienLuong +
            TongTienThuong +
            TongTienHoTro -
            TongTienPhat;

        // =====================================
        // THỐNG KÊ VẤN ĐỀ
        // =====================================

        public int SoCaChoDuyet { get; set; }

        public int SoChamCongChuaXacNhan { get; set; }

        public int SoThuongChoXuLy { get; set; }

        // =====================================
        // DANH SÁCH CHẤM CÔNG CẦN XỬ LÝ - MỚI
        // =====================================

        public List<ChamCongChuaXacNhanResponseDTO>
            DanhSachChamCongChuaXacNhan { get; set; }
                = new();

        // =====================================
        // DANH SÁCH CẢNH BÁO
        // =====================================

        public List<string> CanhBao { get; set; }
            = new();

        // =====================================
        // CHI TIẾT TÍNH LƯƠNG
        // =====================================

        public List<ChiTietLuongResponseDTO>
            ChiTiet { get; set; }
                = new();

        public List<ThuongLuongResponseDTO>
            TienThuong { get; set; }
                = new();

        public List<DieuChinhLuongResponseDTO>
            DieuChinh { get; set; }
                = new();

        // =====================================
        // ĐIỀU KIỆN LƯU VÀ CHỐT LƯƠNG
        // =====================================

        public bool DuDieuKienLuu { get; set; }
            = true;

        public bool DuDieuKienChot { get; set; }
    }
}