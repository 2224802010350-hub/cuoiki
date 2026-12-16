using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using RestoRevenue.API.Data;
using RestoRevenue.API.DTOs;
using RestoRevenue.API.Models;

namespace RestoRevenue.API.Services
{
    public class BangLuongService
    {
        private readonly ApplicationDbContext _context;

        public BangLuongService(ApplicationDbContext context)
        {
            _context = context;
        }

        // =====================================================
        // THỜI GIAN VÀ KỲ LƯƠNG
        // =====================================================

        public static DateTime GioVietNam()
        {
            return DateTime.SpecifyKind(
                DateTime.UtcNow.AddHours(7),
                DateTimeKind.Unspecified);
        }

        public static bool KyHopLe(int thang, int nam)
        {
            return thang >= 1 && thang <= 12 &&
                   nam >= 2000 && nam <= 2100;
        }

        public static DateTime ChuanHoaGio(DateTime value)
        {
            return new DateTime(
                value.Year,
                value.Month,
                value.Day,
                value.Hour,
                value.Minute,
                value.Second,
                DateTimeKind.Unspecified);
        }

        // =====================================================
        // LỊCH SỬ MỨC LƯƠNG
        // =====================================================

        public async Task<List<MucLuongResponseDTO>>
            LayMucLuong(int maNhanVien)
        {
            return await _context.Database
                .SqlQuery<MucLuongResponseDTO>(
                    $"""
                    SELECT
                        MaMucLuong,
                        MaNhanVien,
                        LuongTheoGio,
                        NgayApDung,
                        GhiChu,
                        MaTaiKhoanNguoiTao,
                        NgayTao
                    FROM dbo.MucLuongNhanViens
                    WHERE MaNhanVien = {maNhanVien}
                    """)
                .OrderByDescending(x => x.NgayApDung)
                .ToListAsync();
        }

        // =====================================================
        // XÁC NHẬN GIỜ CÔNG
        // =====================================================

        public IQueryable<XacNhanGioCongResponseDTO>
            TruyVanGioCong()
        {
            return _context.Database
                .SqlQuery<XacNhanGioCongResponseDTO>(
                    $"""
                    SELECT
                        MaXacNhan,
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
                    FROM dbo.XacNhanGioCongs
                    """);
        }

        // =====================================================
        // TRUY VẤN BẢNG LƯƠNG
        // =====================================================

        public IQueryable<BangLuongResponseDTO>
            TruyVanBangLuong()
        {
            return _context.Database
                .SqlQuery<BangLuongResponseDTO>(
                    $"""
                    SELECT
                        MaBangLuong,
                        MaNhanVien,
                        MaChiNhanh,
                        Thang,
                        Nam,
                        HoTenNhanVien,
                        TenChiNhanh,
                        TongSoGiayLam,
                        TongTienLuong,
                        TongTienThuong,
                        TongThanhToan,
                        TrangThai,
                        GhiChu,
                        MaTaiKhoanNguoiTao,
                        NgayTao,
                        MaTaiKhoanNguoiChot,
                        NgayChot
                    FROM dbo.BangLuongs
                    """);
        }

        // =====================================================
        // KIỂM TRA KỲ ĐÃ CHỐT
        // =====================================================

        public async Task<bool> CoKyDaChot(
            int maNhanVien,
            DateTime start,
            DateTime end)
        {
            var rows = await TruyVanBangLuong()
                .Where(x =>
                    x.MaNhanVien == maNhanVien &&
                    x.TrangThai == "DaChot")
                .ToListAsync();

            return rows.Any(x =>
            {
                var dauThang =
                    new DateTime(x.Nam, x.Thang, 1);

                var cuoiThang =
                    dauThang.AddMonths(1);

                return dauThang < end &&
                       cuoiThang > start;
            });
        }

        // =====================================================
        // KIỂM TRA TRÙNG GIỜ CÔNG
        // =====================================================

        public async Task<bool> TrungGioCong(
            int maNhanVien,
            DateTime start,
            DateTime end,
            int? maXacNhanBoQua = null)
        {
            var query = TruyVanGioCong()
                .Where(x =>
                    x.MaNhanVien == maNhanVien &&
                    x.TrangThai == "DaDuyet" &&
                    x.GioVaoDuocDuyet < end &&
                    x.GioRaDuocDuyet > start);

            if (maXacNhanBoQua.HasValue)
            {
                query = query.Where(x =>
                    x.MaXacNhan != maXacNhanBoQua.Value);
            }

            return await query.AnyAsync();
        }

        // =====================================================
        // CHẤM CÔNG CHƯA XÁC NHẬN - MỚI
        // =====================================================

        public async Task<List<ChamCongChuaXacNhanResponseDTO>>
            LayChamCongChuaXacNhan(
                int maNhanVien,
                int thang,
                int nam)
        {
            var result =
                new List<ChamCongChuaXacNhanResponseDTO>();

            if (maNhanVien <= 0 ||
                !KyHopLe(thang, nam))
            {
                return result;
            }

            var start = new DateTime(nam, thang, 1);
            var end = start.AddMonths(1);
            var now = GioVietNam();

            if (start > now)
                return result;

            // =====================================
            // LẤY DỮ LIỆU CHẤM CÔNG
            // =====================================

            var records = await _context.ChamCongs
                .AsNoTracking()
                .Include(x => x.NhanVien)
                .Include(x => x.ChiNhanh)
                .Where(x =>
                    x.MaNhanVien == maNhanVien &&
                    x.ThoiGian >= start &&
                    x.ThoiGian < end)
                .OrderBy(x => x.ThoiGian)
                .ThenBy(x => x.MaChamCong)
                .ToListAsync();

            // Lượt chấm công gần nhất trước kỳ lương.
            var truocKy = await _context.ChamCongs
                .AsNoTracking()
                .Include(x => x.NhanVien)
                .Include(x => x.ChiNhanh)
                .Where(x =>
                    x.MaNhanVien == maNhanVien &&
                    x.ThoiGian < start)
                .OrderByDescending(x => x.ThoiGian)
                .ThenByDescending(x => x.MaChamCong)
                .FirstOrDefaultAsync();

            // Lượt chấm công đầu tiên sau kỳ lương.
            var sauKy = await _context.ChamCongs
                .AsNoTracking()
                .Include(x => x.NhanVien)
                .Include(x => x.ChiNhanh)
                .Where(x =>
                    x.MaNhanVien == maNhanVien &&
                    x.ThoiGian >= end)
                .OrderBy(x => x.ThoiGian)
                .ThenBy(x => x.MaChamCong)
                .FirstOrDefaultAsync();

            // Giữ nguyên phạm vi kiểm tra của Service cũ.
            if (truocKy?.LoaiChamCong == "VaoCa" &&
                (
                    records.Count > 0 ||
                    sauKy?.LoaiChamCong == "RaCa" ||
                    sauKy == null
                ))
            {
                records.Add(truocKy);
            }

            // Các lượt thuộc phạm vi cảnh báo bảng lương.
            var idsTrongKy = records
                .Select(x => x.MaChamCong)
                .ToHashSet();

            // Lấy thêm lượt sau kỳ để ghép ca qua tháng.
            // Không tự động tăng số cảnh báo của kỳ hiện tại.
            if (sauKy != null)
            {
                records.Add(sauKy);
            }

            records = records
                .GroupBy(x => x.MaChamCong)
                .Select(x => x.First())
                .OrderBy(x => x.ThoiGian)
                .ThenBy(x => x.MaChamCong)
                .ToList();

            // =====================================
            // LẤY DANH SÁCH XÁC NHẬN GIỜ CÔNG
            // =====================================

            var xacNhans = await TruyVanGioCong()
                .Where(x =>
                    x.MaNhanVien == maNhanVien)
                .ToListAsync();

            var confirmedIds = new HashSet<int>();

            foreach (var x in xacNhans
                .Where(x => x.TrangThai == "DaDuyet"))
            {
                if (x.MaChamCongVao.HasValue)
                {
                    confirmedIds.Add(
                        x.MaChamCongVao.Value);
                }

                if (x.MaChamCongRa.HasValue)
                {
                    confirmedIds.Add(
                        x.MaChamCongRa.Value);
                }
            }

            // =====================================
            // GHÉP LƯỢT VÀO CA VÀ RA CA
            // =====================================

            var capChamCong =
                new Dictionary<int, ChamCong>();

            ChamCong? dangVaoCa = null;

            foreach (var record in records)
            {
                if (record.LoaiChamCong == "VaoCa")
                {
                    dangVaoCa = record;
                    continue;
                }

                if (record.LoaiChamCong == "RaCa")
                {
                    if (dangVaoCa != null)
                    {
                        capChamCong[
                            dangVaoCa.MaChamCong
                        ] = record;

                        capChamCong[
                            record.MaChamCong
                        ] = dangVaoCa;
                    }

                    dangVaoCa = null;
                    continue;
                }

                dangVaoCa = null;
            }

            // =====================================
            // KIỂM TRA TỪNG LƯỢT CHƯA XÁC NHẬN
            // =====================================

            foreach (var record in records)
            {
                if (!idsTrongKy.Contains(
                    record.MaChamCong))
                {
                    continue;
                }

                if (confirmedIds.Contains(
                    record.MaChamCong))
                {
                    continue;
                }

                var item =
                    new ChamCongChuaXacNhanResponseDTO
                    {
                        MaChamCong =
                            record.MaChamCong,

                        MaNhanVien =
                            record.MaNhanVien,

                        HoTen =
                            record.NhanVien?.HoTen ?? "",

                        MaChiNhanh =
                            record.MaChiNhanh,

                        TenChiNhanh =
                            record.ChiNhanh?.TenChiNhanh ?? "",

                        ThoiGian =
                            record.ThoiGian,

                        LoaiChamCong =
                            record.LoaiChamCong,

                        CoHinhAnh =
                            !string.IsNullOrWhiteSpace(
                                record.HinhAnh),

                        ViDo =
                            record.ViDo,

                        KinhDo =
                            record.KinhDo,

                        KhoangCach =
                            record.KhoangCach,

                        DoChinhXacGPS =
                            record.DoChinhXacGPS,

                        PhuongThuc =
                            record.PhuongThuc,

                        TrangThai =
                            "ChuaXacNhan",

                        MaVanDe =
                            "ChuaXacNhan",

                        NguyenNhan =
                            "Lượt chấm công chưa được xác nhận.",

                        CoTheTaoDeXuat =
                            false,

                        CoTheDuyet =
                            false
                    };

                // =====================================
                // XÁC ĐỊNH GIỜ VÀO VÀ GIỜ RA
                // =====================================

                ChamCong? caVao = null;
                ChamCong? caRa = null;

                capChamCong.TryGetValue(
                    record.MaChamCong,
                    out var cap);

                if (record.LoaiChamCong == "VaoCa")
                {
                    caVao = record;

                    if (cap?.LoaiChamCong == "RaCa")
                    {
                        caRa = cap;
                    }
                }
                else if (record.LoaiChamCong == "RaCa")
                {
                    caRa = record;

                    if (cap?.LoaiChamCong == "VaoCa")
                    {
                        caVao = cap;
                    }
                }

                item.MaChamCongVao =
                    caVao?.MaChamCong;

                item.MaChamCongRa =
                    caRa?.MaChamCong;

                item.GioVaoThucTe =
                    caVao?.ThoiGian;

                item.GioRaThucTe =
                    caRa?.ThoiGian;

                // =====================================
                // KIỂM TRA ĐỀ XUẤT ĐÃ TỒN TẠI
                // =====================================

                var deXuat = xacNhans
                    .Where(x =>
                        x.MaChamCongVao ==
                            record.MaChamCong ||
                        x.MaChamCongRa ==
                            record.MaChamCong)
                    .OrderByDescending(x =>
                        x.TrangThai == "ChoDuyet")
                    .ThenByDescending(x => x.NgayTao)
                    .ThenByDescending(x => x.MaXacNhan)
                    .FirstOrDefault();

                if (deXuat != null)
                {
                    item.MaXacNhan =
                        deXuat.MaXacNhan;

                    item.TrangThai =
                        deXuat.TrangThai;

                    if (deXuat.TrangThai == "ChoDuyet")
                    {
                        item.MaChamCongVao =
                            deXuat.MaChamCongVao;

                        item.MaChamCongRa =
                            deXuat.MaChamCongRa;

                        item.GioVaoThucTe =
                            deXuat.GioVaoThucTe;

                        item.GioRaThucTe =
                            deXuat.GioRaThucTe;

                        item.MaVanDe =
                            "ChoDuyet";

                        item.NguyenNhan =
                            "Đề xuất giờ công đang chờ duyệt.";

                        item.CoTheDuyet =
                            true;

                        result.Add(item);
                        continue;
                    }
                }

                // =====================================
                // KIỂM TRA KỲ LƯƠNG ĐÃ CHỐT
                // =====================================

                var thoiDiem =
                    record.ThoiGian;

                var kyBatDau = new DateTime(
                    thoiDiem.Year,
                    thoiDiem.Month,
                    1);

                var kyKetThuc =
                    kyBatDau.AddMonths(1);

                if (await CoKyDaChot(
                    maNhanVien,
                    kyBatDau,
                    kyKetThuc))
                {
                    item.MaVanDe =
                        "KyLuongDaChot";

                    item.NguyenNhan =
                        "Lượt chấm công thuộc kỳ lương đã chốt.";

                    result.Add(item);
                    continue;
                }

                // =====================================
                // THỜI GIAN TƯƠNG LAI
                // =====================================

                if (record.ThoiGian > now)
                {
                    item.MaVanDe =
                        "ThoiGianKhongHopLe";

                    item.NguyenNhan =
                        "Thời gian chấm công nằm trong tương lai.";

                    result.Add(item);
                    continue;
                }

                // =====================================
                // LOẠI CHẤM CÔNG KHÔNG HỢP LỆ
                // =====================================

                if (record.LoaiChamCong != "VaoCa" &&
                    record.LoaiChamCong != "RaCa")
                {
                    item.MaVanDe =
                        "LoaiChamCongKhongHopLe";

                    item.NguyenNhan =
                        "Loại chấm công không hợp lệ.";

                    result.Add(item);
                    continue;
                }

                // =====================================
                // KIỂM TRA LƯỢT ĐÃ ĐƯỢC LIÊN KẾT
                // =====================================

                if (cap != null &&
                    confirmedIds.Contains(
                        cap.MaChamCong))
                {
                    item.MaVanDe =
                        "CapChamCongDaXuLy";

                    item.NguyenNhan =
                        "Lượt chấm công tương ứng đã được xác nhận "
                        + "trong một ca khác. Cần kiểm tra trước "
                        + "khi tạo đề xuất mới.";

                    // Không tái sử dụng mã chấm công
                    // đã được duyệt.
                    if (caVao != null &&
                        confirmedIds.Contains(
                            caVao.MaChamCong))
                    {
                        item.MaChamCongVao = null;
                        item.GioVaoThucTe = null;
                    }

                    if (caRa != null &&
                        confirmedIds.Contains(
                            caRa.MaChamCong))
                    {
                        item.MaChamCongRa = null;
                        item.GioRaThucTe = null;
                    }

                    result.Add(item);
                    continue;
                }

                // =====================================
                // THIẾU GIỜ VÀO
                // =====================================

                if (caVao == null)
                {
                    item.MaVanDe =
                        "ThieuGioVao";

                    item.NguyenNhan =
                        "Không tìm thấy lượt chấm công vào "
                        + "tương ứng.";

                    item.CoTheTaoDeXuat =
                        true;

                    result.Add(item);
                    continue;
                }

                // =====================================
                // THIẾU GIỜ RA
                // =====================================

                if (caRa == null)
                {
                    item.MaVanDe =
                        "ThieuGioRa";

                    item.NguyenNhan =
                        "Không tìm thấy lượt chấm công ra "
                        + "tương ứng.";

                    item.CoTheTaoDeXuat =
                        true;

                    result.Add(item);
                    continue;
                }

                // =====================================
                // KHÁC CHI NHÁNH
                // =====================================

                if (caVao.MaChiNhanh !=
                    caRa.MaChiNhanh)
                {
                    item.MaVanDe =
                        "KhacChiNhanh";

                    item.NguyenNhan =
                        "Giờ vào và giờ ra thuộc "
                        + "hai chi nhánh khác nhau.";

                    // Không cho phép sử dụng đồng thời
                    // hai lượt thuộc hai chi nhánh.
                    if (record.LoaiChamCong == "VaoCa")
                    {
                        item.MaChamCongRa = null;
                        item.GioRaThucTe = null;
                    }
                    else
                    {
                        item.MaChamCongVao = null;
                        item.GioVaoThucTe = null;
                    }

                    item.CoTheTaoDeXuat =
                        true;

                    result.Add(item);
                    continue;
                }

                var gioVao =
                    ChuanHoaGio(caVao.ThoiGian);

                var gioRa =
                    ChuanHoaGio(caRa.ThoiGian);

                // =====================================
                // GIỜ CÔNG KHÔNG HỢP LỆ
                // =====================================

                if (gioRa <= gioVao ||
                    gioRa > now)
                {
                    item.MaVanDe =
                        "ThoiGianKhongHopLe";

                    item.NguyenNhan =
                        "Thời gian vào hoặc ra "
                        + "không hợp lệ.";

                    item.CoTheTaoDeXuat =
                        true;

                    result.Add(item);
                    continue;
                }

                // =====================================
                // KIỂM TRA CA QUA KỲ ĐÃ CHỐT
                // =====================================

                if (await CoKyDaChot(
                    maNhanVien,
                    gioVao,
                    gioRa))
                {
                    item.MaVanDe =
                        "KyLuongDaChot";

                    item.NguyenNhan =
                        "Ca làm việc giao với kỳ lương đã chốt.";

                    result.Add(item);
                    continue;
                }

                // =====================================
                // CA LÀM VIỆC QUÁ 24 GIỜ
                // =====================================

                if ((gioRa - gioVao).TotalHours > 24)
                {
                    item.MaVanDe =
                        "CaQuaDai";

                    item.NguyenNhan =
                        "Ca làm việc vượt quá 24 giờ. "
                        + "Cần kiểm tra và điều chỉnh thủ công.";

                    item.CoTheTaoDeXuat =
                        true;

                    result.Add(item);
                    continue;
                }

                // =====================================
                // TRÙNG GIỜ CÔNG ĐÃ DUYỆT
                // =====================================

                var trungGio = xacNhans.Any(x =>
                    x.TrangThai == "DaDuyet" &&
                    x.GioVaoDuocDuyet.HasValue &&
                    x.GioRaDuocDuyet.HasValue &&
                    x.GioVaoDuocDuyet.Value < gioRa &&
                    x.GioRaDuocDuyet.Value > gioVao);

                if (trungGio)
                {
                    item.MaVanDe =
                        "TrungGioCong";

                    item.NguyenNhan =
                        "Ca làm việc bị trùng với "
                        + "giờ công đã được duyệt.";

                    item.CoTheTaoDeXuat =
                        true;

                    result.Add(item);
                    continue;
                }

                // =====================================
                // TRÙNG ĐỀ XUẤT ĐANG CHỜ DUYỆT
                // =====================================

                var deXuatTrung = xacNhans
                    .FirstOrDefault(x =>
                        x.TrangThai == "ChoDuyet" &&
                        x.GioVaoDeXuat < gioRa &&
                        x.GioRaDeXuat > gioVao);

                if (deXuatTrung != null)
                {
                    item.MaVanDe =
                        "TrungDeXuat";

                    item.NguyenNhan =
                        "Khoảng thời gian này đang có "
                        + "đề xuất giờ công chờ duyệt.";

                    item.MaXacNhan =
                        deXuatTrung.MaXacNhan;

                    result.Add(item);
                    continue;
                }

                // =====================================
                // ĐỀ XUẤT TRƯỚC ĐÂY BỊ TỪ CHỐI
                // =====================================

                if (deXuat != null)
                {
                    item.MaVanDe =
                        "DeXuatCanKiemTra";

                    item.NguyenNhan =
                        "Lượt chấm công đã có đề xuất trước đó "
                        + "với trạng thái: "
                        + deXuat.TrangThai
                        + ". Cần kiểm tra lại đề xuất.";

                    result.Add(item);
                    continue;
                }

                // =====================================
                // ĐỦ GIỜ VÀO RA NHƯNG CHƯA XÁC NHẬN
                // =====================================

                item.MaVanDe =
                    "ChuaDongBo";

                item.NguyenNhan =
                    "Đã có giờ vào và giờ ra nhưng "
                    + "chưa được xác nhận giờ công.";

                item.CoTheTaoDeXuat =
                    true;

                result.Add(item);
            }

            return result
                .OrderByDescending(x => x.ThoiGian)
                .ThenByDescending(x => x.MaChamCong)
                .ToList();
        }

        // =====================================================
        // TIỀN THƯỞNG ĐÃ DUYỆT
        // =====================================================

        public async Task<List<ThuongLuongResponseDTO>>
            LayTienThuong(
                int maNhanVien,
                DateTime start,
                DateTime end)
        {
            return await _context.Database
                .SqlQuery<ThuongLuongResponseDTO>(
                    $"""
                    SELECT
                        MaGhiNhan,
                        NoiDung,
                        NgaySuViec,
                        CAST(
                            TienThuongDuocDuyet
                            AS DECIMAL(18,2)
                        ) AS SoTienThuong
                    FROM dbo.KhenThuongViPhams
                    WHERE MaNhanVien = {maNhanVien}
                      AND LoaiGhiNhan = N'KhenThuong'
                      AND TrangThai = N'DaDuyet'
                      AND TienThuongDuocDuyet IS NOT NULL
                      AND NgaySuViec >= {start}
                      AND NgaySuViec < {end}
                    """)
                .OrderBy(x => x.NgaySuViec)
                .ThenBy(x => x.MaGhiNhan)
                .ToListAsync();
        }

        // =====================================================
        // CÁC KHOẢN ĐIỀU CHỈNH LƯƠNG
        // =====================================================

        public async Task<List<DieuChinhLuongResponseDTO>>
            LayDieuChinhLuong(
                int maNhanVien,
                int thang,
                int nam)
        {
            return await _context.DieuChinhLuongNhanViens
                .AsNoTracking()
                .Where(x =>
                    x.MaNhanVien == maNhanVien &&
                    x.Thang == thang &&
                    x.Nam == nam)
                .OrderBy(x => x.NgayTao)
                .Select(x => new DieuChinhLuongResponseDTO
                {
                    MaDieuChinh =
                        x.MaDieuChinh,

                    MaNhanVien =
                        x.MaNhanVien,

                    Thang =
                        x.Thang,

                    Nam =
                        x.Nam,

                    LoaiKhoan =
                        x.LoaiKhoan,

                    SoTien =
                        x.SoTien,

                    NoiDung =
                        x.NoiDung,

                    NgayTao =
                        x.NgayTao
                })
                .ToListAsync();
        }

        // =====================================================
        // TỔNG HỢP ĐIỀU CHỈNH
        // =====================================================

        private async Task NapDieuChinh(
            TamTinhLuongResponseDTO result)
        {
            result.DieuChinh = await LayDieuChinhLuong(
                result.MaNhanVien,
                result.Thang,
                result.Nam);

            result.TongTienPhat = result.DieuChinh
                .Where(x => x.LoaiKhoan == "Phat")
                .Sum(x => x.SoTien);

            result.TongTienHoTro = result.DieuChinh
                .Where(x => x.LoaiKhoan == "HoTro")
                .Sum(x => x.SoTien);

            result.TongTienThuong =
                result.TienThuong.Sum(x => x.SoTienThuong)
                + result.DieuChinh
                    .Where(x => x.LoaiKhoan == "Thuong")
                    .Sum(x => x.SoTien);
        }

        // =====================================================
        // TẠM TÍNH LƯƠNG
        // =====================================================

        public async Task<TamTinhLuongResponseDTO?>
            TamTinh(
                int maNhanVien,
                int thang,
                int nam)
        {
            if (!KyHopLe(thang, nam))
                return null;

            var nv = await _context.NhanViens
                .AsNoTracking()
                .Include(n => n.ChiNhanh)
                .Include(n => n.TaiKhoan)
                .FirstOrDefaultAsync(n =>
                    n.MaNhanVien == maNhanVien);

            if (nv == null ||
                nv.TaiKhoan == null ||
                nv.TaiKhoan.VaiTro == "ChuQuan")
            {
                return null;
            }

            var start = new DateTime(nam, thang, 1);
            var end = start.AddMonths(1);
            var now = GioVietNam();

            var result = new TamTinhLuongResponseDTO
            {
                MaNhanVien =
                    nv.MaNhanVien,

                MaChiNhanh =
                    nv.MaChiNhanh,

                HoTenNhanVien =
                    nv.HoTen,

                TenChiNhanh =
                    nv.ChiNhanh?.TenChiNhanh ?? "",

                Thang =
                    thang,

                Nam =
                    nam
            };

            if (start > now)
            {
                result.CanhBao.Add(
                    "Không được tính lương cho tháng tương lai.");

                result.DuDieuKienLuu = false;

                return result;
            }

            var mucLuongs =
                await LayMucLuong(maNhanVien);

            var cacCa = await TruyVanGioCong()
                .Where(x =>
                    x.MaNhanVien == maNhanVien &&
                    x.TrangThai == "DaDuyet" &&
                    x.GioVaoDuocDuyet < end &&
                    x.GioRaDuocDuyet > start)
                .OrderBy(x => x.GioVaoDuocDuyet)
                .ThenBy(x => x.MaXacNhan)
                .ToListAsync();

            DateTime? ketThucCaTruoc = null;

            // =====================================
            // TÍNH LƯƠNG THEO CA ĐÃ DUYỆT
            // =====================================

            foreach (var ca in cacCa)
            {
                if (!ca.GioVaoDuocDuyet.HasValue ||
                    !ca.GioRaDuocDuyet.HasValue)
                {
                    result.DuDieuKienLuu = false;

                    result.CanhBao.Add(
                        $"Ca #{ca.MaXacNhan} thiếu giờ được duyệt.");

                    continue;
                }

                var gioVao =
                    ca.GioVaoDuocDuyet.Value;

                var gioRa =
                    ca.GioRaDuocDuyet.Value;

                if (gioRa <= gioVao ||
                    gioRa > now)
                {
                    result.DuDieuKienLuu = false;

                    result.CanhBao.Add(
                        $"Ca #{ca.MaXacNhan} có thời gian không hợp lệ.");

                    continue;
                }

                if (ketThucCaTruoc.HasValue &&
                    gioVao < ketThucCaTruoc.Value)
                {
                    result.DuDieuKienLuu = false;

                    result.CanhBao.Add(
                        $"Ca #{ca.MaXacNhan} bị trùng giờ công.");

                    continue;
                }

                ketThucCaTruoc = gioRa;

                var cursor =
                    gioVao > start
                        ? gioVao
                        : start;

                var stop =
                    gioRa < end
                        ? gioRa
                        : end;

                // Chia ca theo từng ngày.
                while (cursor < stop)
                {
                    var ngayTiepTheo =
                        cursor.Date.AddDays(1);

                    var ketThuc =
                        stop < ngayTiepTheo
                            ? stop
                            : ngayTiepTheo;

                    var soGiay = (long)(
                        ketThuc - cursor
                    ).TotalSeconds;

                    var mucLuong = mucLuongs
                        .Where(m =>
                            m.NgayApDung.Date <=
                            cursor.Date)
                        .OrderByDescending(m =>
                            m.NgayApDung)
                        .FirstOrDefault();

                    if (mucLuong == null)
                    {
                        result.DuDieuKienLuu = false;

                        result.CanhBao.Add(
                            "Chưa có mức lương áp dụng ngày "
                            + cursor.ToString("dd/MM/yyyy")
                            + ".");

                        cursor = ketThuc;
                        continue;
                    }

                    if (soGiay > 0)
                    {
                        decimal thanhTien = Math.Round(
                            soGiay *
                            mucLuong.LuongTheoGio /
                            3600m,
                            2,
                            MidpointRounding.AwayFromZero);

                        result.ChiTiet.Add(
                            new ChiTietLuongResponseDTO
                            {
                                MaXacNhan =
                                    ca.MaXacNhan,

                                MaMucLuong =
                                    mucLuong.MaMucLuong,

                                MaChiNhanh =
                                    ca.MaChiNhanh,

                                NgayLam =
                                    cursor.Date,

                                GioBatDau =
                                    cursor,

                                GioKetThuc =
                                    ketThuc,

                                SoGiayLam =
                                    soGiay,

                                LuongTheoGio =
                                    mucLuong.LuongTheoGio,

                                ThanhTien =
                                    thanhTien
                            });
                    }

                    cursor = ketThuc;
                }
            }

            // =====================================
            // TỔNG HỢP GIỜ CÔNG VÀ LƯƠNG CƠ BẢN
            // =====================================

            result.TongSoGiayLam =
                result.ChiTiet.Sum(x => x.SoGiayLam);

            result.TongTienLuong =
                result.ChiTiet.Sum(x => x.ThanhTien);

            // =====================================
            // THƯỞNG ĐÃ ĐƯỢC DUYỆT
            // =====================================

            result.TienThuong = await LayTienThuong(
                maNhanVien,
                start,
                end);

            // =====================================
            // THƯỞNG, PHẠT, HỖ TRỢ
            // =====================================

            await NapDieuChinh(result);

            // =====================================
            // KIỂM TRA GIỜ CÔNG CHỜ DUYỆT
            // =====================================

            result.SoCaChoDuyet =
                await TruyVanGioCong()
                    .CountAsync(x =>
                        x.MaNhanVien == maNhanVien &&
                        x.TrangThai == "ChoDuyet" &&
                        x.GioVaoDeXuat < end &&
                        x.GioRaDeXuat > start);

            // =====================================
            // CHẤM CÔNG CHƯA XÁC NHẬN - ĐÃ SỬA
            // =====================================

            result.DanhSachChamCongChuaXacNhan =
                await LayChamCongChuaXacNhan(
                    maNhanVien,
                    thang,
                    nam);

            // Số cảnh báo luôn khớp với danh sách.
            result.SoChamCongChuaXacNhan =
                result.DanhSachChamCongChuaXacNhan.Count;

            // =====================================
            // KIỂM TRA THƯỞNG CHƯA XỬ LÝ
            // =====================================

            result.SoThuongChoXuLy =
                await _context.Database
                    .SqlQuery<int>(
                        $"""
                        SELECT COUNT(*) AS Value
                        FROM dbo.KhenThuongViPhams
                        WHERE MaNhanVien = {maNhanVien}
                          AND LoaiGhiNhan = N'KhenThuong'
                          AND TrangThai IN
                              (N'ChoDuyet', N'CanBoSung')
                          AND NgaySuViec >= {start}
                          AND NgaySuViec < {end}
                        """)
                    .SingleAsync();

            // =====================================
            // TỔNG HỢP CẢNH BÁO
            // =====================================

            if (result.SoCaChoDuyet > 0)
            {
                result.CanhBao.Add(
                    $"Có {result.SoCaChoDuyet} "
                    + "đề xuất giờ công chưa duyệt.");
            }

            if (result.SoChamCongChuaXacNhan > 0)
            {
                result.CanhBao.Add(
                    $"Có {result.SoChamCongChuaXacNhan} "
                    + "lượt chấm công chưa xác nhận.");
            }

            if (result.SoThuongChoXuLy > 0)
            {
                result.CanhBao.Add(
                    $"Có {result.SoThuongChoXuLy} "
                    + "đề xuất thưởng chưa xử lý.");
            }

            if (end > now)
            {
                result.CanhBao.Add(
                    "Tháng chưa kết thúc, "
                    + "chỉ được lập bảng lương nháp.");
            }

            if (await CoKyDaChot(
                maNhanVien,
                start,
                end))
            {
                result.DuDieuKienLuu = false;

                result.CanhBao.Add(
                    "Bảng lương của tháng này đã được chốt.");
            }

            result.CanhBao = result.CanhBao
                .Distinct()
                .ToList();

            // =====================================
            // ĐIỀU KIỆN CHỐT LƯƠNG
            // =====================================

            result.DuDieuKienChot =
                result.DuDieuKienLuu &&
                end <= now &&
                result.SoCaChoDuyet == 0 &&
                result.SoChamCongChuaXacNhan == 0 &&
                result.SoThuongChoXuLy == 0;

            return result;
        }

        // =====================================================
        // CHI TIẾT BẢNG LƯƠNG ĐÃ LƯU
        // =====================================================

        public async Task<List<ChiTietLuongResponseDTO>>
            LayChiTietDaLuu(int maBangLuong)
        {
            return await _context.Database
                .SqlQuery<ChiTietLuongResponseDTO>(
                    $"""
                    SELECT
                        MaXacNhan,
                        MaMucLuong,
                        MaChiNhanh,
                        NgayLam,
                        GioBatDau,
                        GioKetThuc,
                        SoGiayLam,
                        LuongTheoGio,
                        ThanhTien
                    FROM dbo.ChiTietBangLuongs
                    WHERE MaBangLuong = {maBangLuong}
                    """)
                .OrderBy(x => x.GioBatDau)
                .ThenBy(x => x.MaXacNhan)
                .ToListAsync();
        }

        public async Task<List<ThuongLuongResponseDTO>>
            LayThuongDaLuu(int maBangLuong)
        {
            return await _context.Database
                .SqlQuery<ThuongLuongResponseDTO>(
                    $"""
                    SELECT
                        MaGhiNhan,
                        NoiDung,
                        NgaySuViec,
                        SoTienThuong
                    FROM dbo.ThuongBangLuongs
                    WHERE MaBangLuong = {maBangLuong}
                    """)
                .OrderBy(x => x.NgaySuViec)
                .ThenBy(x => x.MaGhiNhan)
                .ToListAsync();
        }

        // =====================================================
        // LƯU CHI TIẾT BẢNG LƯƠNG
        // =====================================================

        public async Task LuuChiTiet(
            int maBangLuong,
            TamTinhLuongResponseDTO result)
        {
            await _context.Database
                .ExecuteSqlInterpolatedAsync(
                    $"""
                    DELETE FROM dbo.ChiTietBangLuongs
                    WHERE MaBangLuong = {maBangLuong}
                    """);

            await _context.Database
                .ExecuteSqlInterpolatedAsync(
                    $"""
                    DELETE FROM dbo.ThuongBangLuongs
                    WHERE MaBangLuong = {maBangLuong}
                    """);

            foreach (var ct in result.ChiTiet)
            {
                await _context.Database
                    .ExecuteSqlInterpolatedAsync(
                        $"""
                        INSERT INTO dbo.ChiTietBangLuongs
                        (
                            MaBangLuong,
                            MaXacNhan,
                            MaMucLuong,
                            MaChiNhanh,
                            NgayLam,
                            GioBatDau,
                            GioKetThuc,
                            SoGiayLam,
                            LuongTheoGio,
                            ThanhTien
                        )
                        VALUES
                        (
                            {maBangLuong},
                            {ct.MaXacNhan},
                            {ct.MaMucLuong},
                            {ct.MaChiNhanh},
                            {ct.NgayLam},
                            {ct.GioBatDau},
                            {ct.GioKetThuc},
                            {ct.SoGiayLam},
                            {ct.LuongTheoGio},
                            {ct.ThanhTien}
                        )
                        """);
            }

            foreach (var t in result.TienThuong)
            {
                await _context.Database
                    .ExecuteSqlInterpolatedAsync(
                        $"""
                        INSERT INTO dbo.ThuongBangLuongs
                        (
                            MaBangLuong,
                            MaGhiNhan,
                            NoiDung,
                            NgaySuViec,
                            SoTienThuong
                        )
                        VALUES
                        (
                            {maBangLuong},
                            {t.MaGhiNhan},
                            {t.NoiDung},
                            {t.NgaySuViec},
                            {t.SoTienThuong}
                        )
                        """);
            }
        }

        // =====================================================
        // SO SÁNH DỮ LIỆU KHI CHỐT
        // =====================================================

        public async Task<bool> BangLuongConHopLe(
            BangLuongResponseDTO bangLuong,
            TamTinhLuongResponseDTO result)
        {
            if (bangLuong.TongSoGiayLam !=
                    result.TongSoGiayLam ||

                bangLuong.TongTienLuong !=
                    result.TongTienLuong ||

                bangLuong.TongTienThuong !=
                    result.TongTienThuong ||

                bangLuong.TongThanhToan !=
                    result.TongThanhToan)
            {
                return false;
            }

            var ct = await LayChiTietDaLuu(
                bangLuong.MaBangLuong);

            var thuong = await LayThuongDaLuu(
                bangLuong.MaBangLuong);

            var a = ct.Select(x => (
                x.MaXacNhan,
                x.MaMucLuong,
                x.MaChiNhanh,
                x.GioBatDau,
                x.GioKetThuc,
                x.SoGiayLam,
                x.LuongTheoGio,
                x.ThanhTien));

            var b = result.ChiTiet
                .OrderBy(x => x.GioBatDau)
                .ThenBy(x => x.MaXacNhan)
                .Select(x => (
                    x.MaXacNhan,
                    x.MaMucLuong,
                    x.MaChiNhanh,
                    x.GioBatDau,
                    x.GioKetThuc,
                    x.SoGiayLam,
                    x.LuongTheoGio,
                    x.ThanhTien));

            var c = thuong.Select(x => (
                x.MaGhiNhan,
                x.NoiDung,
                x.NgaySuViec,
                x.SoTienThuong));

            var d = result.TienThuong.Select(x => (
                x.MaGhiNhan,
                x.NoiDung,
                x.NgaySuViec,
                x.SoTienThuong));

            var oldAdjustments =
                await LayDieuChinhLuong(
                    bangLuong.MaNhanVien,
                    bangLuong.Thang,
                    bangLuong.Nam);

            var currentAdjustments =
                result.DieuChinh;

            bool sameAdjustments =
                oldAdjustments.Count ==
                    currentAdjustments.Count &&

                oldAdjustments
                    .Zip(currentAdjustments)
                    .All(pair =>
                        pair.First.MaDieuChinh ==
                            pair.Second.MaDieuChinh &&

                        pair.First.LoaiKhoan ==
                            pair.Second.LoaiKhoan &&

                        pair.First.SoTien ==
                            pair.Second.SoTien &&

                        pair.First.NoiDung ==
                            pair.Second.NoiDung);

            return a.SequenceEqual(b) &&
                   c.SequenceEqual(d) &&
                   sameAdjustments;
        }
    }
}