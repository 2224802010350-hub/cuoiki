using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using RestoRevenue.API.Data;
using RestoRevenue.API.Hubs;
using RestoRevenue.API.Models;
using System.Data;

namespace RestoRevenue.API.Services
{
    public class ThongBaoService
    {
        private readonly ApplicationDbContext _context;

        private readonly IHubContext<ThongBaoHub> _hub;

        private readonly ILogger<ThongBaoService> _logger;

        public ThongBaoService(
            ApplicationDbContext context,
            IHubContext<ThongBaoHub> hub,
            ILogger<ThongBaoService> logger)
        {
            _context = context;
            _hub = hub;
            _logger = logger;
        }

        // ==========================================
        // TẠO THÔNG BÁO
        // ==========================================

        public async Task TaoThongBaoAsync(
            int maChiNhanh,
            string loaiThongBao,
            string tieuDe,
            string noiDung,
            string khoaSuKien,
            string mucDo = "ThongThuong",
            int? maThamChieu = null,
            bool guiChuQuan = true,
            bool guiQuanLy = true,
            int? boQuaTaiKhoan = null)
        {
            var nguoiNhan = new HashSet<int>();

            await using (
                var transaction =
                    await _context.Database.BeginTransactionAsync(
                        IsolationLevel.Serializable))
            {
                // Chống tạo trùng thông báo.

                var daTonTai = await _context.ThongBaos
                    .AnyAsync(t =>
                        t.KhoaSuKien == khoaSuKien);

                if (daTonTai)
                    return;

                // ======================================
                // CHỦ QUÁN
                // ======================================

                if (guiChuQuan)
                {
                    var chuQuans = await _context.TaiKhoans
                        .AsNoTracking()
                        .Where(t =>
                            t.VaiTro == "ChuQuan" &&
                            t.TrangThai)
                        .Select(t => t.MaTaiKhoan)
                        .ToListAsync();

                    foreach (var id in chuQuans)
                    {
                        nguoiNhan.Add(id);
                    }
                }

                // ======================================
                // QUẢN LÝ CÙNG CHI NHÁNH
                // ======================================

                if (guiQuanLy)
                {
                    var quanLys = await (
                        from nv in _context.NhanViens

                        join tk in _context.TaiKhoans
                            on nv.MaTaiKhoan
                            equals tk.MaTaiKhoan

                        join cn in _context.ChiNhanhs
                            on nv.MaChiNhanh
                            equals cn.MaChiNhanh

                        where
                            nv.MaChiNhanh == maChiNhanh &&
                            nv.TrangThai &&
                            tk.TrangThai &&
                            cn.TrangThai &&
                            tk.VaiTro == "QuanLyChiNhanh"

                        select tk.MaTaiKhoan
                    ).ToListAsync();

                    foreach (var id in quanLys)
                    {
                        nguoiNhan.Add(id);
                    }
                }

                if (boQuaTaiKhoan.HasValue)
                {
                    nguoiNhan.Remove(
                        boQuaTaiKhoan.Value);
                }

                // ======================================
                // LƯU THÔNG BÁO
                // ======================================

                var thongBao = new ThongBao
                {
                    MaChiNhanh = maChiNhanh,

                    LoaiThongBao = loaiThongBao,

                    TieuDe = tieuDe.Length > 200
                        ? tieuDe.Substring(0, 200)
                        : tieuDe,

                    NoiDung = noiDung.Length > 1000
                        ? noiDung.Substring(0, 1000)
                        : noiDung,

                    KhoaSuKien = khoaSuKien,

                    MucDo = mucDo,

                    MaThamChieu = maThamChieu,

                    NgayTao = DateTime.UtcNow
                };

                _context.ThongBaos.Add(thongBao);

                foreach (var id in nguoiNhan)
                {
                    _context.NguoiNhanThongBaos.Add(
                        new NguoiNhanThongBao
                        {
                            ThongBao = thongBao,

                            MaTaiKhoan = id,

                            DaDoc = false,

                            NgayDoc = null
                        });
                }

                await _context.SaveChangesAsync();

                await transaction.CommitAsync();
            }

            // ==========================================
            // GỬI SIGNALR SAU KHI ĐÃ COMMIT DATABASE
            // ==========================================

            if (nguoiNhan.Count == 0)
                return;

            try
            {
                var users = nguoiNhan
                    .Select(id => id.ToString())
                    .ToList();

                await _hub.Clients.Users(users)
                    .SendAsync("ThongBaoMoi");
            }
            catch (Exception ex)
            {
                // Thông báo vẫn được lưu trong database
                // ngay cả khi SignalR gửi thất bại.

                _logger.LogWarning(
                    ex,
                    "Không gửi được tín hiệu thông báo SignalR.");
            }
        }
    }
}