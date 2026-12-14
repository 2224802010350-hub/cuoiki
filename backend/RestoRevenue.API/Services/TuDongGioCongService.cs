using Microsoft.EntityFrameworkCore;
using RestoRevenue.API.Data;
using RestoRevenue.API.DTOs;

namespace RestoRevenue.API.Services
{
    public class TuDongGioCongService
    {
        private readonly ApplicationDbContext _context;

        public TuDongGioCongService(
            ApplicationDbContext context)
        {
            _context = context;
        }

        public async Task<int> DongBo(
            int maNhanVien,
            int maTaiKhoan,
            int thang,
            int nam)
        {
            var service = new BangLuongService(_context);

            var now = BangLuongService.GioVietNam();

            var dauThang = new DateTime(nam, thang, 1);
            var cuoiThang = dauThang.AddMonths(1);

            // Đọc theo thứ tự thời gian để ghép chính xác
            // cả những ca bắt đầu từ tháng trước.
            var records = await _context.ChamCongs
                .AsNoTracking()
                .Where(c => c.MaNhanVien == maNhanVien)
                .OrderBy(c => c.ThoiGian)
                .ThenBy(c => c.MaChamCong)
                .ToListAsync();

            var xacNhans = await service.TruyVanGioCong()
                .Where(x => x.MaNhanVien == maNhanVien)
                .ToListAsync();

            RestoRevenue.API.Models.ChamCong? vao = null;

            int soCaMoi = 0;

            foreach (var record in records)
            {
                if (record.ThoiGian > now)
                    continue;

                // Ghi nhận thời điểm bắt đầu làm việc.
                if (record.LoaiChamCong == "VaoCa")
                {
                    vao = record;
                    continue;
                }

                // Chỉ tính khi có giờ ra tương ứng.
                if (record.LoaiChamCong != "RaCa")
                {
                    vao = null;
                    continue;
                }

                if (vao == null)
                    continue;

                var caVao = vao;
                var caRa = record;

                vao = null;

                // Hai lượt chấm công phải cùng chi nhánh.
                if (caVao.MaChiNhanh != caRa.MaChiNhanh)
                    continue;

                var start = caVao.ThoiGian;
                var end = caRa.ThoiGian;

                if (end <= start)
                    continue;

                // Chỉ xử lý ca giao với tháng đang tính.
                if (start >= cuoiThang || end <= dauThang)
                    continue;

                // Ca dài bất thường cần kiểm tra thủ công.
                if ((end - start).TotalHours > 24)
                    continue;

                start = BangLuongService.ChuanHoaGio(start);
                end = BangLuongService.ChuanHoaGio(end);

                if (end <= start)
                    continue;

                // Không ghi đè ca đã được xử lý hoặc đề xuất.
                var daXuLy = xacNhans.Any(x =>
                    x.MaChamCongVao == caVao.MaChamCong ||
                    x.MaChamCongRa == caRa.MaChamCong);

                if (daXuLy)
                    continue;

                // Kiểm tra trùng với giờ công thủ công
                // hoặc giờ công đã được điều chỉnh.
                var trungGio = xacNhans.Any(x =>
                    (
                        x.TrangThai == "DaDuyet" &&
                        x.GioVaoDuocDuyet < end &&
                        x.GioRaDuocDuyet > start
                    ) ||
                    (
                        x.TrangThai == "ChoDuyet" &&
                        x.GioVaoDeXuat < end &&
                        x.GioRaDeXuat > start
                    ));

                if (trungGio)
                    continue;

                // Không làm thay đổi kỳ lương đã chốt.
                if (await service.CoKyDaChot(
                    maNhanVien, start, end))
                    continue;

                const string lyDo =
                    "Hệ thống tự động tính từ giờ chấm công vào và ra.";

                const string phanHoi =
                    "Xác nhận tự động từ dữ liệu chấm công.";

                await _context.Database
                    .ExecuteSqlInterpolatedAsync(
                        $"""
                        INSERT INTO dbo.XacNhanGioCongs
                        (
                            MaNhanVien,
                            MaChiNhanh,
                            MaChamCongVao,
                            MaChamCongRa,
                            GioVaoThucTe,
                            GioRaThucTe,
                            GioVaoDeXuat,
                            GioRaDeXuat,
                            GioVaoDuocDuyet,
                            GioRaDuocDuyet,
                            LyDo,
                            TrangThai,
                            MaTaiKhoanNguoiTao,
                            NgayTao,
                            MaTaiKhoanNguoiDuyet,
                            NgayDuyet,
                            PhanHoi
                        )
                        VALUES
                        (
                            {maNhanVien},
                            {caVao.MaChiNhanh},
                            {caVao.MaChamCong},
                            {caRa.MaChamCong},
                            {caVao.ThoiGian},
                            {caRa.ThoiGian},
                            {start},
                            {end},
                            {start},
                            {end},
                            {lyDo},
                            N'DaDuyet',
                            {maTaiKhoan},
                            {now},
                            {maTaiKhoan},
                            {now},
                            {phanHoi}
                        )
                        """);

                // Bổ sung vào danh sách đang kiểm tra
                // để tránh tính trùng trong cùng lần đồng bộ.
                xacNhans.Add(new XacNhanGioCongResponseDTO
                {
                    MaNhanVien = maNhanVien,
                    MaChiNhanh = caVao.MaChiNhanh,
                    MaChamCongVao = caVao.MaChamCong,
                    MaChamCongRa = caRa.MaChamCong,
                    GioVaoDuocDuyet = start,
                    GioRaDuocDuyet = end,
                    TrangThai = "DaDuyet"
                });

                soCaMoi++;
            }

            return soCaMoi;
        }
    }
}