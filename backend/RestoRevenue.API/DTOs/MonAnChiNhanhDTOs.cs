using System.ComponentModel.DataAnnotations;

namespace RestoRevenue.API.DTOs
{
    // Gán món ăn vào chi nhánh
    public class TaoMonAnChiNhanhDTO
    {
        [Required]
        public int MaMon { get; set; }

        [Required]
        public int MaChiNhanh { get; set; }
    }


    // Dữ liệu trả về frontend
    public class MonAnChiNhanhResponseDTO
    {
        public int MaMonChiNhanh { get; set; }

        public int MaMon { get; set; }

        public string TenMon { get; set; } = string.Empty;

        public decimal GiaBan { get; set; }

        public int MaChiNhanh { get; set; }

        public string TenChiNhanh { get; set; } = string.Empty;

        public bool DangBan { get; set; }
    }
}