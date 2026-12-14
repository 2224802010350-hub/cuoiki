
using System.ComponentModel.DataAnnotations;

namespace RestoRevenue.API.DTOs
{
    public class LuuDinhMucDTO
    {
        [Range(1, int.MaxValue)]
        public int MaNguyenLieu { get; set; }

        [Range(typeof(decimal), "0.0001", "999999")]
        public decimal SoLuong { get; set; }

        [MaxLength(255)]
        public string? GhiChu { get; set; }

        public bool LaGiaDinh { get; set; } = true;
    }
}
