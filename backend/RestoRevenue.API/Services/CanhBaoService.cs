using Microsoft.EntityFrameworkCore;
using RestoRevenue.API.Data;
using RestoRevenue.API.Models;

namespace RestoRevenue.API.Services
{
    public class CanhBaoService : BackgroundService
    {
        private readonly IServiceScopeFactory _scopeFactory;

        private readonly ILogger<CanhBaoService> _logger;

        private static readonly DateTime MocBatDau =
            DateTime.Today;

        public CanhBaoService(
            IServiceScopeFactory scopeFactory,
            ILogger<CanhBaoService> logger)
        {
            _scopeFactory = scopeFactory;
            _logger = logger;
        }

        protected override async Task ExecuteAsync(
            CancellationToken stoppingToken)
        {
            while (!stoppingToken.IsCancellationRequested)
            {
                try
                {
                    await KiemTraSuKien();
                }
                catch (Exception ex)
                {
                    _logger.LogError(
                        ex,
                        "Lỗi kiểm tra thông báo tự động.");
                }

                await Task.Delay(
                    TimeSpan.FromSeconds(10),
                    stoppingToken);
            }
        }

        private async Task KiemTraSuKien()
        {
            using var scope =
                _scopeFactory.CreateScope();

            var context = scope.ServiceProvider
                .GetRequiredService<ApplicationDbContext>();

            var service = scope.ServiceProvider
                .GetRequiredService<ThongBaoService>();

            await KiemTraVanDe(context, service);

            await KiemTraBaoCao(context, service);

            await KiemTraKhenThuongViPham(
                context, service);

            await KiemTraTonKho(context, service);
        }

        // ==========================================
        // BÁO CÁO VẤN ĐỀ
        // ==========================================

        private async Task KiemTraVanDe(
            ApplicationDbContext context,
            ThongBaoService service)
        {
            var danhSach = await context.VanDes
                .AsNoTracking()

                .Where(v =>
                    v.ThoiGian >= MocBatDau)

                .Select(v => new
                {
                    v.MaVanDe,
                    v.MaChiNhanh,
                    v.LoaiVanDe,
                    v.MoTa,

                    HoTen = v.NhanVien != null
                        ? v.NhanVien.HoTen
                        : "Nhân viên"
                })

                .ToListAsync();

            foreach (var item in danhSach)
            {
                var key = $"VanDe-{item.MaVanDe}";

                if (await DaThongBao(context, key))
                    continue;

                await service.TaoThongBaoAsync(
                    maChiNhanh: item.MaChiNhanh,

                    loaiThongBao: "VanDe",

                    tieuDe: "Báo cáo vấn đề mới",

                    noiDung:
                        $"{item.HoTen}: " +
                        $"{item.LoaiVanDe}. " +
                        item.MoTa,

                    khoaSuKien: key,

                    mucDo: "CanhBao",

                    maThamChieu: item.MaVanDe,

                    guiChuQuan: true,

                    guiQuanLy: true);
            }
        }

        // ==========================================
        // BÁO CÁO CUỐI NGÀY
        // ==========================================

        private async Task KiemTraBaoCao(
            ApplicationDbContext context,
            ThongBaoService service)
        {
            var danhSach = await context.BaoCaoCuoiNgays
                .AsNoTracking()

                .Where(b =>
                    b.NgayBaoCao >= MocBatDau)

                .Select(b => new
                {
                    b.MaBaoCao,
                    b.MaChiNhanh,
                    b.DoanhThu,
                    b.SoDonHang,

                    HoTen = b.NhanVien != null
                        ? b.NhanVien.HoTen
                        : "Quản lý"
                })

                .ToListAsync();

            foreach (var item in danhSach)
            {
                var key =
                    $"BaoCao-{item.MaBaoCao}";

                if (await DaThongBao(context, key))
                    continue;

                await service.TaoThongBaoAsync(
                    maChiNhanh: item.MaChiNhanh,

                    loaiThongBao: "BaoCao",

                    tieuDe: "Báo cáo cuối ngày mới",

                    noiDung:
                        $"{item.HoTen} đã gửi báo cáo. " +
                        $"Doanh thu: " +
                        $"{item.DoanhThu:N0} đ. " +
                        $"Số đơn: {item.SoDonHang}.",

                    khoaSuKien: key,

                    maThamChieu: item.MaBaoCao,

                    guiChuQuan: true,

                    guiQuanLy: false);
            }
        }

        // ==========================================
        // KHEN THƯỞNG - VI PHẠM
        // ==========================================

        public class GhiNhanCanhBao
        {
            public int MaGhiNhan { get; set; }

            public int MaChiNhanh { get; set; }

            public string HoTen { get; set; } = "";

            public string LoaiGhiNhan { get; set; } = "";

            public string NoiDung { get; set; } = "";

            public string TrangThai { get; set; } = "";

            public decimal TienThuongDeXuat { get; set; }

            public decimal? TienThuongDuocDuyet
            {
                get;
                set;
            }

            public DateTime NgayTao { get; set; }

            public DateTime? NgayDuyet { get; set; }

            public string? PhanHoiChuQuan
            {
                get;
                set;
            }
        }

        private async Task KiemTraKhenThuongViPham(
            ApplicationDbContext context,
            ThongBaoService service)
        {
            var danhSach = await context.Database
                .SqlQuery<GhiNhanCanhBao>(
                    $"""
                    SELECT
                        g.MaGhiNhan,
                        g.MaChiNhanh,
                        nv.HoTen,
                        g.LoaiGhiNhan,
                        g.NoiDung,
                        g.TrangThai,
                        g.TienThuongDeXuat,
                        g.TienThuongDuocDuyet,
                        g.NgayTao,
                        g.NgayDuyet,
                        g.PhanHoiChuQuan
                    FROM dbo.KhenThuongViPhams g
                    INNER JOIN dbo.NhanViens nv
                        ON nv.MaNhanVien =
                           g.MaNhanVien
                    WHERE g.NgayTao >= {MocBatDau}
                       OR g.NgayDuyet >= {MocBatDau}
                    """)
                .ToListAsync();

            foreach (var item in danhSach)
            {
                bool khenThuong =
                    item.LoaiGhiNhan == "KhenThuong";

                var key =
                    $"GhiNhan-{item.MaGhiNhan}";

                if (item.NgayTao >= MocBatDau &&
                    !await DaThongBao(context, key))
                {
                    await service.TaoThongBaoAsync(
                        maChiNhanh: item.MaChiNhanh,

                        loaiThongBao:
                            item.LoaiGhiNhan,

                        tieuDe: khenThuong
                            ? "Đề xuất khen thưởng"
                            : "Ghi nhận vi phạm",

                        noiDung: khenThuong
                            ? $"{item.HoTen}: " +
                              $"{item.NoiDung}. " +
                              $"Đề xuất thưởng " +
                              $"{item.TienThuongDeXuat:N0} đ."
                            : $"{item.HoTen}: " +
                              item.NoiDung,

                        khoaSuKien: key,

                        mucDo: khenThuong
                            ? "ThongThuong"
                            : "CanhBao",

                        maThamChieu: item.MaGhiNhan,

                        guiChuQuan: true,

                        guiQuanLy: false);
                }

                // ==================================
                // KẾT QUẢ XÉT DUYỆT
                // ==================================

                if (!item.NgayDuyet.HasValue ||
                    item.NgayDuyet.Value < MocBatDau ||
                    item.TrangThai == "ChoDuyet")
                {
                    continue;
                }

                var keyDuyet =
                    $"DuyetGhiNhan-" +
                    $"{item.MaGhiNhan}-" +
                    $"{item.TrangThai}";

                if (await DaThongBao(
                    context, keyDuyet))
                {
                    continue;
                }

                string trangThai = item.TrangThai switch
                {
                    "DaDuyet" => "Đã duyệt",
                    "TuChoi" => "Từ chối",
                    "CanBoSung" => "Yêu cầu bổ sung",
                    _ => item.TrangThai
                };

                await service.TaoThongBaoAsync(
                    maChiNhanh: item.MaChiNhanh,

                    loaiThongBao:
                        item.LoaiGhiNhan,

                    tieuDe: khenThuong
                        ? "Kết quả duyệt khen thưởng"
                        : "Kết quả xử lý vi phạm",

                    noiDung:
                        $"{item.HoTen}: " +
                        $"{trangThai}. " +
                        (
                            khenThuong &&
                            item.TrangThai == "DaDuyet"
                            ? $"Tiền thưởng: " +
                              $"{item.TienThuongDuocDuyet ?? 0:N0} đ. "
                            : ""
                        ) +
                        (item.PhanHoiChuQuan ?? ""),

                    khoaSuKien: keyDuyet,

                    maThamChieu: item.MaGhiNhan,

                    guiChuQuan: false,

                    guiQuanLy: true);
            }
        }

        // ==========================================
        // CẢNH BÁO NGUYÊN LIỆU
        // ==========================================

        private async Task KiemTraTonKho(
            ApplicationDbContext context,
            ThongBaoService service)
        {
            var danhSach = await context.TonKhos
                .AsNoTracking()

                .Where(t =>
                    t.NguyenLieu != null &&
                    t.NguyenLieu.TrangThai &&
                    t.ChiNhanh != null &&
                    t.ChiNhanh.TrangThai)

                .Select(t => new
                {
                    t.MaTonKho,
                    t.MaNguyenLieu,
                    t.MaChiNhanh,
                    t.SoLuongTon,
                    t.MucTonToiThieu,

                    TenNguyenLieu =
                        t.NguyenLieu!.TenNguyenLieu,

                    DonViTinh =
                        t.NguyenLieu!.DonViTinh
                })

                .ToListAsync();

            foreach (var item in danhSach)
            {
                string trangThai =
                    item.SoLuongTon <= 0
                        ? "HetHang"
                        : item.SoLuongTon <=
                          item.MucTonToiThieu
                            ? "SapHet"
                            : "BinhThuong";

                var canhBao = await context.CanhBaoTonKhos
                    .FirstOrDefaultAsync(c =>
                        c.MaTonKho == item.MaTonKho);

                if (canhBao == null)
                {
                    canhBao = new CanhBaoTonKho
                    {
                        MaTonKho = item.MaTonKho,

                        TrangThai = "BinhThuong",

                        LanCanhBao = 0
                    };

                    context.CanhBaoTonKhos.Add(canhBao);

                    await context.SaveChangesAsync();
                }

                // Không gửi lặp nếu trạng thái
                // nguyên liệu không thay đổi.

                if (canhBao.TrangThai == trangThai)
                    continue;

                bool canThongBao =
                    trangThai != "BinhThuong" &&
                    (
                        canhBao.TrangThai == "BinhThuong" ||
                        trangThai == "HetHang"
                    );

                if (canThongBao)
                {
                    int lan = canhBao.LanCanhBao + 1;

                    var key =
                        $"TonKho-{item.MaTonKho}-{lan}";

                    await service.TaoThongBaoAsync(
                        maChiNhanh:
                            item.MaChiNhanh,

                        loaiThongBao: "TonKho",

                        tieuDe: trangThai == "HetHang"
                            ? "Nguyên liệu đã hết hàng"
                            : "Nguyên liệu sắp hết",

                        noiDung:
                            $"{item.TenNguyenLieu}: " +
                            $"Còn {item.SoLuongTon:0.##} " +
                            $"{item.DonViTinh}. " +
                            $"Mức tối thiểu: " +
                            $"{item.MucTonToiThieu:0.##} " +
                            $"{item.DonViTinh}.",

                        khoaSuKien: key,

                        mucDo: trangThai == "HetHang"
                            ? "KhanCap"
                            : "CanhBao",

                        maThamChieu:
                            item.MaTonKho,

                        guiChuQuan: true,

                        guiQuanLy: true);

                    canhBao.LanCanhBao = lan;
                }

                canhBao.TrangThai = trangThai;

                canhBao.NgayCapNhat =
                    DateTime.UtcNow;

                await context.SaveChangesAsync();
            }
        }

        // ==========================================
        // KIỂM TRA TRÙNG SỰ KIỆN
        // ==========================================

        private async Task<bool> DaThongBao(
            ApplicationDbContext context,
            string key)
        {
            return await context.ThongBaos
                .AnyAsync(t =>
                    t.KhoaSuKien == key);
        }
    }
}