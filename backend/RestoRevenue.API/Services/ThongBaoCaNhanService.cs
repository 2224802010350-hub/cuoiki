using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using RestoRevenue.API.Data;
using RestoRevenue.API.Hubs;
using RestoRevenue.API.Models;

namespace RestoRevenue.API.Services
{
    public class ThongBaoCaNhanService
    {
        private readonly ApplicationDbContext _context;

        private readonly IHubContext<ThongBaoHub> _hub;

        private readonly ILogger<ThongBaoCaNhanService> _logger;

        public ThongBaoCaNhanService(
            ApplicationDbContext context,
            IHubContext<ThongBaoHub> hub,
            ILogger<ThongBaoCaNhanService> logger)
        {
            _context = context;
            _hub = hub;
            _logger = logger;
        }

        // =====================================================
        // LƯU THÔNG BÁO CÁ NHÂN
        // =====================================================

        public async Task<int[]> LuuAsync(
            int chiNhanh,
            IEnumerable<int> accounts,
            string loai,
            string tieuDe,
            string noiDung,
            string khoa,
            int? thamChieu = null)
        {
            var daTonTai = await _context.ThongBaos
                .AnyAsync(t => t.KhoaSuKien == khoa);

            if (daTonTai)
                return Array.Empty<int>();

            var ids = accounts
                .Where(x => x > 0)
                .Distinct()
                .ToArray();

            if (ids.Length == 0)
                return Array.Empty<int>();

            var nguoiNhans = await _context.TaiKhoans
                .AsNoTracking()
                .Where(t =>
                    ids.Contains(t.MaTaiKhoan) &&
                    t.TrangThai
                )
                .Select(t => t.MaTaiKhoan)
                .ToArrayAsync();

            if (nguoiNhans.Length == 0)
                return Array.Empty<int>();

            var thongBao = new ThongBao
            {
                MaChiNhanh = chiNhanh,

                LoaiThongBao = loai,

                TieuDe = tieuDe,

                NoiDung = noiDung,

                MucDo = "ThongThuong",

                KhoaSuKien = khoa,

                MaThamChieu = thamChieu,

                NgayTao = DateTime.UtcNow
            };

            _context.ThongBaos.Add(thongBao);

            foreach (var maTaiKhoan in nguoiNhans)
            {
                var nguoiNhan = new NguoiNhanThongBao
                {
                    ThongBao = thongBao,

                    MaTaiKhoan = maTaiKhoan,

                    DaDoc = false,

                    NgayDoc = null
                };

                _context.NguoiNhanThongBaos.Add(
                    nguoiNhan
                );
            }

            await _context.SaveChangesAsync();

            return nguoiNhans;
        }

        // =====================================================
        // THÔNG BÁO KẾT QUẢ ĐIỀU CHỈNH GIỜ CÔNG
        // =====================================================

        public async Task<int[]> LuuKetQuaGioCongAsync(
            int id,
            int maNhanVien,
            int maChiNhanh,
            string trangThai)
        {
            if (trangThai != "DaDuyet" &&
                trangThai != "TuChoi")
            {
                return Array.Empty<int>();
            }

            var maTaiKhoan = await _context.NhanViens
                .AsNoTracking()
                .Where(n =>
                    n.MaNhanVien == maNhanVien &&
                    n.MaChiNhanh == maChiNhanh &&
                    n.TrangThai &&
                    n.TaiKhoan != null &&
                    n.TaiKhoan.TrangThai &&
                    n.TaiKhoan.VaiTro == "NhanVien"
                )
                .Select(n => (int?)n.MaTaiKhoan)
                .FirstOrDefaultAsync();

            if (!maTaiKhoan.HasValue)
                return Array.Empty<int>();

            bool daDuyet = trangThai == "DaDuyet";

            string tieuDe = daDuyet

                ? "Yêu cầu giờ công đã được duyệt"

                : "Yêu cầu giờ công bị từ chối";

            string noiDung = daDuyet

                ? "Chủ quán đã xác nhận yêu cầu điều chỉnh giờ công của bạn. Nhấn để xem chi tiết."

                : "Yêu cầu điều chỉnh giờ công chưa được chấp nhận. Nhấn để xem lý do phản hồi.";

            return await LuuAsync(
                maChiNhanh,

                new[] { maTaiKhoan.Value },

                "KetQuaGioCong",

                tieuDe,

                noiDung,

                $"GioCong:{id}:KetQua:{trangThai}",

                id
            );
        }

        // =====================================================
        // PHÁT THÔNG BÁO REALTIME QUA SIGNALR
        // GỌI SAU KHI TRANSACTION ĐÃ COMMIT
        // =====================================================

        public async Task PhatAsync(
            IEnumerable<int> ids)
        {
            var users = ids
                .Where(x => x > 0)
                .Distinct()
                .Select(x => x.ToString())
                .ToList();

            if (users.Count == 0)
                return;

            try
            {
                await _hub.Clients
                    .Users(users)
                    .SendAsync("ThongBaoMoi");
            }
            catch (Exception ex)
            {
                _logger.LogWarning(
                    ex,
                    "Không thể phát thông báo cá nhân qua SignalR."
                );
            }
        }
    }
}