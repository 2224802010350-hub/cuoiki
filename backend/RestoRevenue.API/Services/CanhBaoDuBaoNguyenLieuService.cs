using System.Globalization;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using RestoRevenue.API.Data;

namespace RestoRevenue.API.Services
{
    public class CanhBaoDuBaoNguyenLieuService
        : BackgroundService
    {
        private readonly IServiceScopeFactory _scopeFactory;

        private readonly ILogger<CanhBaoDuBaoNguyenLieuService>
            _logger;

        private static readonly TimeSpan ChuKyKiemTra =
            TimeSpan.FromMinutes(30);

        private const string LoaiThongBao =
            "AIDuBaoNguyenLieu";

        public CanhBaoDuBaoNguyenLieuService(
            IServiceScopeFactory scopeFactory,
            ILogger<CanhBaoDuBaoNguyenLieuService> logger)
        {
            _scopeFactory = scopeFactory;

            _logger = logger;
        }

        protected override async Task ExecuteAsync(
            CancellationToken stoppingToken)
        {
            _logger.LogInformation(
                "Đã khởi động AI cảnh báo nguyên liệu.");

            // Kiểm tra ngay khi backend khởi động,
            // sau đó lặp lại mỗi 30 phút.

            while (!stoppingToken.IsCancellationRequested)
            {
                try
                {
                    await KiemTraTatCaChiNhanh(
                        stoppingToken);
                }
                catch (OperationCanceledException)
                    when (stoppingToken.IsCancellationRequested)
                {
                    break;
                }
                catch (Exception ex)
                {
                    _logger.LogError(
                        ex,
                        "Lỗi kiểm tra cảnh báo nguyên liệu AI.");
                }

                try
                {
                    await Task.Delay(
                        ChuKyKiemTra,
                        stoppingToken);
                }
                catch (OperationCanceledException)
                {
                    break;
                }
            }
        }

        // ==========================================
        // KIỂM TRA TẤT CẢ CHI NHÁNH
        // ==========================================

        private async Task KiemTraTatCaChiNhanh(
            CancellationToken cancellationToken)
        {
            List<int> chiNhanhs;

            await using (
                var scope =
                    _scopeFactory.CreateAsyncScope())
            {
                var context = scope.ServiceProvider
                    .GetRequiredService<ApplicationDbContext>();

                chiNhanhs = await context.ChiNhanhs

                    .AsNoTracking()

                    .Where(c => c.TrangThai)

                    .Select(c => c.MaChiNhanh)

                    .ToListAsync(cancellationToken);
            }

            // Tách scope từng chi nhánh để một lỗi
            // không ảnh hưởng toàn bộ chuỗi.

            foreach (var maChiNhanh in chiNhanhs)
            {
                cancellationToken.ThrowIfCancellationRequested();

                try
                {
                    await KiemTraChiNhanh(
                        maChiNhanh,
                        cancellationToken);
                }
                catch (OperationCanceledException)
                    when (cancellationToken.IsCancellationRequested)
                {
                    throw;
                }
                catch (Exception ex)
                {
                    _logger.LogError(
                        ex,
                        "Lỗi dự báo nguyên liệu tại chi nhánh {MaChiNhanh}.",
                        maChiNhanh);
                }
            }
        }

        // ==========================================
        // KIỂM TRA TỪNG CHI NHÁNH
        // ==========================================

        private async Task KiemTraChiNhanh(
            int maChiNhanh,
            CancellationToken cancellationToken)
        {
            await using var scope =
                _scopeFactory.CreateAsyncScope();

            var context = scope.ServiceProvider
                .GetRequiredService<ApplicationDbContext>();

            var duBaoService = scope.ServiceProvider
                .GetRequiredService<DuBaoNguyenLieuService>();

            var thongBaoService = scope.ServiceProvider
                .GetRequiredService<ThongBaoService>();

            var result = await duBaoService.TinhAsync(

                maChiNhanh,

                soNgay: 7,

                lichSu: 180,

                layChiPhi: false,

                cancellationToken: cancellationToken);

            if (result == null)
                return;

            var canhBaos = result.DanhSach

                .Where(n =>

                    n.MucCanhBao == "HetHang" ||

                    n.MucCanhBao == "NguyCap" ||

                    n.MucCanhBao == "SapHet")

                .OrderBy(n =>

                    n.MucCanhBao == "HetHang"

                        ? 0

                        : n.MucCanhBao == "NguyCap"

                            ? 1

                            : 2)

                .ToList();

            foreach (var nl in canhBaos)
            {
                cancellationToken.ThrowIfCancellationRequested();

                var now = DateTime.UtcNow;

                var nowVN =
                    DuBaoNguyenLieuService.GioVietNam();

                // Khóa riêng theo chi nhánh,
                // nguyên liệu và mức cảnh báo.

                var prefix =
                    $"AI_NL:{maChiNhanh}:" +
                    $"{nl.MaNguyenLieu}:" +
                    $"{nl.MucCanhBao}:";

                var khoaSuKien =
                    prefix +
                    nowVN.ToString("yyyyMMdd");

                // Chống gửi lại cùng cảnh báo
                // trong vòng 24 giờ.

                var moc24Gio = now.AddHours(-24);

                var daGuiGanDay = await context.ThongBaos

                    .AsNoTracking()

                    .AnyAsync(

                        t =>

                            t.MaChiNhanh == maChiNhanh &&

                            t.LoaiThongBao == LoaiThongBao &&

                            t.MaThamChieu == nl.MaNguyenLieu &&

                            t.KhoaSuKien.StartsWith(prefix) &&

                            t.NgayTao >= moc24Gio,

                        cancellationToken);

                if (daGuiGanDay)
                    continue;

                var capDo = nl.MucCanhBao switch
                {
                    "HetHang" => "Hết hàng",

                    "NguyCap" => "Nguy cấp",

                    _ => "Sắp hết"
                };

                var tieuDe =
                    $"AI - {capDo}: {nl.TenNguyenLieu}";

                var ton =
                    nl.TonHienTai?.ToString(
                        "0.##",
                        CultureInfo.GetCultureInfo("vi-VN"))
                        ?? "Chưa xác định";

                var noiDung =

                    $"{result.TenChiNhanh}. " +

                    $"Nguyên liệu {nl.TenNguyenLieu} " +

                    $"hiện còn {ton} {nl.DonViTinh}. " +

                    $"{nl.LyDoCanhBao} ";

                if (
                    nl.DeXuatNhap.HasValue &&

                    nl.DeXuatNhap.Value > 0
                )
                {
                    var soLuong =
                        nl.DeXuatNhap.Value.ToString(
                            "0.##",
                            CultureInfo.GetCultureInfo("vi-VN"));

                    noiDung +=

                        $"Đề xuất xem xét nhập thêm " +

                        $"{soLuong} {nl.DonViTinh} " +

                        "cho kỳ dự báo 7 ngày. ";
                }

                noiDung +=
                    "Vui lòng kiểm tra tồn kho và hạn sử dụng.";

                var mucDo =

                    nl.MucCanhBao == "HetHang" ||

                    nl.MucCanhBao == "NguyCap"

                        ? "KhanCap"

                        : "CanhBao";

                // Đây là service hiện có của dự án.
                // Thông báo được lưu DB và gửi SignalR.
                // Service cũng có chống trùng KhoaSuKien.

                await thongBaoService.TaoThongBaoAsync(

                    maChiNhanh: maChiNhanh,

                    loaiThongBao: LoaiThongBao,

                    tieuDe: tieuDe,

                    noiDung: noiDung,

                    khoaSuKien: khoaSuKien,

                    mucDo: mucDo,

                    maThamChieu: nl.MaNguyenLieu,

                    guiChuQuan: true,

                    guiQuanLy: true,

                    boQuaTaiKhoan: null);

                _logger.LogInformation(

                    "Đã xử lý cảnh báo AI {MucCanhBao} " +
                    "cho nguyên liệu {MaNguyenLieu} " +
                    "tại chi nhánh {MaChiNhanh}.",

                    nl.MucCanhBao,

                    nl.MaNguyenLieu,

                    maChiNhanh);
            }
        }
    }
}