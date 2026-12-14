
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

        // =====================================
        // LỊCH SỬ MỨC LƯƠNG
        // =====================================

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

        // =====================================
        // XÁC NHẬN GIỜ CÔNG
        // =====================================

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

        // =====================================
        // TRUY VẤN BẢNG LƯƠNG
        // =====================================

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

        // =====================================
        // KIỂM TRA KỲ ĐÃ CHỐT
        // =====================================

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
                var dauThang = new DateTime(x.Nam, x.Thang, 1);
                var cuoiThang = dauThang.AddMonths(1);

                return dauThang < end && cuoiThang > start;
            });
        }

        // =====================================
        // KIỂM TRA TRÙNG GIỜ CÔNG
        // =====================================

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

        // =====================================
        // TIỀN THƯỞNG ĐÃ DUYỆT
        // =====================================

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

        // =====================================
        // CÁC KHOẢN ĐIỀU CHỈNH LƯƠNG
        // =====================================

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
                    MaDieuChinh = x.MaDieuChinh,
                    MaNhanVien = x.MaNhanVien,
                    Thang = x.Thang,
                    Nam = x.Nam,
                    LoaiKhoan = x.LoaiKhoan,
                    SoTien = x.SoTien,
                    NoiDung = x.NoiDung,
                    NgayTao = x.NgayTao
                })
                .ToListAsync();
        }

        // =====================================
        // TỔNG HỢP ĐIỀU CHỈNH
        // =====================================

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

            // Thưởng đã duyệt từ hệ thống khen thưởng.
            // Không cộng trùng khoản Thuong nhập thủ công.
            result.TongTienThuong =
                result.TienThuong.Sum(x => x.SoTienThuong)
                + result.DieuChinh
                    .Where(x => x.LoaiKhoan == "Thuong")
                    .Sum(x => x.SoTien);

        }

        // =====================================
        // TẠM TÍNH LƯƠNG
        // =====================================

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
                return null;

            var start = new DateTime(nam, thang, 1);
            var end = start.AddMonths(1);
            var now = GioVietNam();

            var result = new TamTinhLuongResponseDTO
            {
                MaNhanVien = nv.MaNhanVien,
                MaChiNhanh = nv.MaChiNhanh,
                HoTenNhanVien = nv.HoTen,
                TenChiNhanh = nv.ChiNhanh?.TenChiNhanh ?? "",
                Thang = thang,
                Nam = nam
            };

            if (start > now)
            {
                result.CanhBao.Add(
                    "Không được tính lương cho tháng tương lai.");

                result.DuDieuKienLuu = false;
                return result;
            }

            var mucLuongs = await LayMucLuong(maNhanVien);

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

                var gioVao = ca.GioVaoDuocDuyet.Value;
                var gioRa = ca.GioRaDuocDuyet.Value;

                if (gioRa <= gioVao || gioRa > now)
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

                var cursor = gioVao > start ? gioVao : start;
                var stop = gioRa < end ? gioRa : end;

                // Chia ca theo từng ngày.
                while (cursor < stop)
                {
                    var ngayTiepTheo = cursor.Date.AddDays(1);

                    var ketThuc = stop < ngayTiepTheo
                        ? stop
                        : ngayTiepTheo;

                    var soGiay = (long)(
                        ketThuc - cursor
                    ).TotalSeconds;

                    var mucLuong = mucLuongs
                        .Where(m => m.NgayApDung.Date <= cursor.Date)
                        .OrderByDescending(m => m.NgayApDung)
                        .FirstOrDefault();

                    if (mucLuong == null)
                    {
                        result.DuDieuKienLuu = false;

                        result.CanhBao.Add(
                            "Chưa có mức lương áp dụng ngày " +
                            cursor.ToString("dd/MM/yyyy") + ".");

                        cursor = ketThuc;
                        continue;
                    }

                    if (soGiay > 0)
                    {
                        decimal thanhTien = Math.Round(
                            soGiay * mucLuong.LuongTheoGio / 3600m,
                            2,
                            MidpointRounding.AwayFromZero);

                        result.ChiTiet.Add(
                            new ChiTietLuongResponseDTO
                            {
                                MaXacNhan = ca.MaXacNhan,
                                MaMucLuong = mucLuong.MaMucLuong,
                                MaChiNhanh = ca.MaChiNhanh,
                                NgayLam = cursor.Date,
                                GioBatDau = cursor,
                                GioKetThuc = ketThuc,
                                SoGiayLam = soGiay,
                                LuongTheoGio = mucLuong.LuongTheoGio,
                                ThanhTien = thanhTien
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
            // ĐIỀU CHỈNH THƯỞNG, PHẠT, HỖ TRỢ
            // =====================================

            await NapDieuChinh(result);

            // =====================================
            // KIỂM TRA GIỜ CÔNG CHỜ DUYỆT
            // =====================================

            result.SoCaChoDuyet = await TruyVanGioCong()
                .CountAsync(x =>
                    x.MaNhanVien == maNhanVien &&
                    x.TrangThai == "ChoDuyet" &&
                    x.GioVaoDeXuat < end &&
                    x.GioRaDeXuat > start);

            // =====================================
            // KIỂM TRA CHẤM CÔNG CHƯA XÁC NHẬN
            // =====================================

            var records = await _context.ChamCongs
                .AsNoTracking()
                .Where(c =>
                    c.MaNhanVien == maNhanVien &&
                    c.ThoiGian >= start &&
                    c.ThoiGian < end)
                .ToListAsync();

            var truocKy = await _context.ChamCongs
                .AsNoTracking()
                .Where(c =>
                    c.MaNhanVien == maNhanVien &&
                    c.ThoiGian < start)
                .OrderByDescending(c => c.ThoiGian)
                .ThenByDescending(c => c.MaChamCong)
                .FirstOrDefaultAsync();

            var sauKy = await _context.ChamCongs
                .AsNoTracking()
                .Where(c =>
                    c.MaNhanVien == maNhanVien &&
                    c.ThoiGian >= end)
                .OrderBy(c => c.ThoiGian)
                .ThenBy(c => c.MaChamCong)
                .FirstOrDefaultAsync();

            if (truocKy?.LoaiChamCong == "VaoCa" &&
                (records.Count > 0 ||
                 sauKy?.LoaiChamCong == "RaCa" ||
                 sauKy == null))
            {
                records.Add(truocKy);
            }

            var allApproved = await TruyVanGioCong()
                .Where(x =>
                    x.MaNhanVien == maNhanVien &&
                    x.TrangThai == "DaDuyet")
                .ToListAsync();

            var confirmedIds = new HashSet<int>();

            foreach (var ca in allApproved)
            {
                if (ca.MaChamCongVao.HasValue)
                    confirmedIds.Add(ca.MaChamCongVao.Value);

                if (ca.MaChamCongRa.HasValue)
                    confirmedIds.Add(ca.MaChamCongRa.Value);
            }

            result.SoChamCongChuaXacNhan =
                records.Count(c =>
                    !confirmedIds.Contains(c.MaChamCong));

            result.SoThuongChoXuLy = await _context.Database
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

            if (result.SoCaChoDuyet > 0)
            {
                result.CanhBao.Add(
                    $"Có {result.SoCaChoDuyet} đề xuất giờ công chưa duyệt.");
            }

            if (result.SoChamCongChuaXacNhan > 0)
            {
                result.CanhBao.Add(
                    $"Có {result.SoChamCongChuaXacNhan} lượt chấm công chưa xác nhận.");
            }

            if (result.SoThuongChoXuLy > 0)
            {
                result.CanhBao.Add(
                    $"Có {result.SoThuongChoXuLy} đề xuất thưởng chưa xử lý.");
            }

            if (end > now)
            {
                result.CanhBao.Add(
                    "Tháng chưa kết thúc, chỉ được lập bảng lương nháp.");
            }

            if (await CoKyDaChot(maNhanVien, start, end))
            {
                result.DuDieuKienLuu = false;

                result.CanhBao.Add(
                    "Bảng lương của tháng này đã được chốt.");
            }

            result.CanhBao = result.CanhBao
                .Distinct()
                .ToList();

            result.DuDieuKienChot =
                result.DuDieuKienLuu &&
                end <= now &&
                result.SoCaChoDuyet == 0 &&
                result.SoChamCongChuaXacNhan == 0 &&
                result.SoThuongChoXuLy == 0;

            return result;
        }

        // =====================================
        // CHI TIẾT BẢNG LƯƠNG ĐÃ LƯU
        // =====================================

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

        // =====================================
        // LƯU CHI TIẾT BẢNG LƯƠNG
        // =====================================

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

        // =====================================
        // SO SÁNH DỮ LIỆU KHI CHỐT
        // =====================================

        public async Task<bool> BangLuongConHopLe(
            BangLuongResponseDTO bangLuong,
            TamTinhLuongResponseDTO result)
        {
            if (bangLuong.TongSoGiayLam != result.TongSoGiayLam ||
                bangLuong.TongTienLuong != result.TongTienLuong ||
                bangLuong.TongTienThuong != result.TongTienThuong ||
                bangLuong.TongThanhToan != result.TongThanhToan)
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

            var oldAdjustments = await LayDieuChinhLuong(
                bangLuong.MaNhanVien,
                bangLuong.Thang,
                bangLuong.Nam);

            var currentAdjustments = result.DieuChinh;

            bool sameAdjustments =
                oldAdjustments.Count == currentAdjustments.Count &&
                oldAdjustments.Zip(currentAdjustments).All(pair =>
                    pair.First.MaDieuChinh == pair.Second.MaDieuChinh &&
                    pair.First.LoaiKhoan == pair.Second.LoaiKhoan &&
                    pair.First.SoTien == pair.Second.SoTien &&
                    pair.First.NoiDung == pair.Second.NoiDung);

            return a.SequenceEqual(b) &&
                   c.SequenceEqual(d) &&
                   sameAdjustments;
        }
    }
}
