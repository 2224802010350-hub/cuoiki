using System;
using System.ComponentModel.DataAnnotations;

namespace RestoRevenue.API.DTOs
{
    public class TaoThanhToanVnPayDTO
    {
        [Range(1, int.MaxValue)]
        public int MaDonHang { get; set; }
    }

    public class VnPayThanhToanResponseDTO
    {
        public int MaGiaoDich { get; set; }

        public int MaDonHang { get; set; }

        public string MaThamChieu { get; set; }
            = string.Empty;

        public decimal SoTien { get; set; }

        public string TrangThai { get; set; }
            = string.Empty;

        public string PaymentUrl { get; set; }
            = string.Empty;

        public DateTime ThoiGianHetHan { get; set; }
    }

    public class VnPayTrangThaiResponseDTO
    {
        public int MaGiaoDich { get; set; }

        public int MaDonHang { get; set; }

        public int? MaHoaDon { get; set; }

        public string MaThamChieu { get; set; }
            = string.Empty;

        public decimal SoTien { get; set; }

        public string TrangThai { get; set; }
            = string.Empty;

        public string? MaPhanHoi { get; set; }

        public string? MaNganHang { get; set; }

        public string? MaGiaoDichVnpay { get; set; }

        public DateTime ThoiGianTao { get; set; }

        public DateTime ThoiGianHetHan { get; set; }

        public DateTime? ThoiGianThanhToan { get; set; }

        public string? GhiChu { get; set; }
    }

    public class VnPayIpnResponseDTO
    {
        public string RspCode { get; set; }
            = string.Empty;

        public string Message { get; set; }
            = string.Empty;
    }
}