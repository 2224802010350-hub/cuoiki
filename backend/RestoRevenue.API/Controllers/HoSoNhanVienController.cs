using System.Data;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using RestoRevenue.API.Data;
using RestoRevenue.API.DTOs;
using RestoRevenue.API.Models;

namespace RestoRevenue.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize(Roles = "ChuQuan,QuanLyChiNhanh")]
    public class HoSoNhanVienController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public HoSoNhanVienController(
            ApplicationDbContext context)
        {
            _context = context;
        }

        // ==========================================
        // GIỜ VIỆT NAM
        // ==========================================

        private static DateTime GioVietNam()
        {
            return DateTime.SpecifyKind(
                DateTime.UtcNow.AddHours(7),
                DateTimeKind.Unspecified);
        }

        // ==========================================
        // KIỂM TRA TÀI KHOẢN
        // ==========================================

        private async Task<int?> LayTaiKhoan()
        {
            var claim = User.FindFirstValue(
                ClaimTypes.NameIdentifier);

            if (!int.TryParse(claim, out var id))
                return null;

            var hopLe = await _context.TaiKhoans
                .AnyAsync(t =>
                    t.MaTaiKhoan == id &&
                    t.TrangThai &&
                    (
                        (
                            t.VaiTro == "ChuQuan" &&
                            User.IsInRole("ChuQuan")
                        ) ||
                        (
                            t.VaiTro == "QuanLyChiNhanh" &&
                            User.IsInRole("QuanLyChiNhanh")
                        )
                    ));

            return hopLe ? id : null;
        }

        private async Task<int?> LayChiNhanhQuanLy(
            int maTaiKhoan)
        {
            return await _context.NhanViens
                .Where(n =>
                    n.MaTaiKhoan == maTaiKhoan &&
                    n.TrangThai &&
                    n.ChiNhanh != null &&
                    n.ChiNhanh.TrangThai)
                .Select(n => (int?)n.MaChiNhanh)
                .FirstOrDefaultAsync();
        }

        private async Task<bool> CoQuyenNhanVien(
            NhanVien nv,
            int maTaiKhoan)
        {
            if (User.IsInRole("ChuQuan"))
                return true;

            var cn = await LayChiNhanhQuanLy(
                maTaiKhoan);

            return cn.HasValue &&
                   cn.Value == nv.MaChiNhanh;
        }

        // ==========================================
        // KHOẢNG THỜI GIAN
        // ==========================================

        private static (DateTime Tu, DateTime Den)?
            LayKhoangNgay(string cheDo, DateTime ngay)
        {
            ngay = ngay.Date;

            if (ngay.Year < 2000 ||
                ngay.Year > 2100)
                return null;

            switch (cheDo)
            {
                case "ngay":
                    return (
                        ngay,
                        ngay.AddDays(1)
                    );

                case "tuan":

                    var offset =
                        ((int)ngay.DayOfWeek + 6) % 7;

                    var thuHai =
                        ngay.AddDays(-offset);

                    return (
                        thuHai,
                        thuHai.AddDays(7)
                    );

                case "thang":

                    var dauThang = new DateTime(
                        ngay.Year,
                        ngay.Month,
                        1
                    );

                    return (
                        dauThang,
                        dauThang.AddMonths(1)
                    );

                case "nam":

                    var dauNam = new DateTime(
                        ngay.Year,
                        1,
                        1
                    );

                    return (
                        dauNam,
                        dauNam.AddYears(1)
                    );

                default:
                    return null;
            }
        }

        // ==========================================
        // TỔNG HỢP CHẤM CÔNG THEO NHÂN VIÊN
        // ==========================================

        [HttpGet("{id:int}/cham-cong")]
        public async Task<IActionResult> GetChamCong(
            int id,
            [FromQuery] string cheDo = "thang",
            [FromQuery] DateTime? ngay = null)
        {
            var taiKhoan = await LayTaiKhoan();

            if (!taiKhoan.HasValue)
                return Forbid();

            var nv = await _context.NhanViens

                .AsNoTracking()

                .Include(n => n.ChiNhanh)

                .FirstOrDefaultAsync(n =>
                    n.MaNhanVien == id);

            if (nv == null ||
                !await CoQuyenNhanVien(
                    nv,
                    taiKhoan.Value))
            {
                return NotFound();
            }

            var khoang = LayKhoangNgay(
                cheDo,
                ngay ?? GioVietNam()
            );

            if (khoang == null)
            {
                return BadRequest(new
                {
                    message =
                        "Khoảng thời gian không hợp lệ."
                });
            }

            var tuNgay = khoang.Value.Tu;

            var denNgay = khoang.Value.Den;

            var query = _context.ChamCongs

                .AsNoTracking()

                .Where(c => c.MaNhanVien == id);

            if (!User.IsInRole("ChuQuan"))
            {
                query = query.Where(c =>
                    c.MaChiNhanh == nv.MaChiNhanh);
            }

            // ======================================
            // ĐỌC DỮ LIỆU TRƯỚC VÀ SAU KỲ
            // ======================================

            var truocKy = await query

                .Where(c =>
                    c.ThoiGian < tuNgay)

                .OrderByDescending(c =>
                    c.ThoiGian)

                .ThenByDescending(c =>
                    c.MaChamCong)

                .FirstOrDefaultAsync();

            var records = await query

                .Where(c =>
                    c.ThoiGian >= tuNgay &&
                    c.ThoiGian < denNgay)

                .OrderBy(c =>
                    c.ThoiGian)

                .ThenBy(c =>
                    c.MaChamCong)

                .ToListAsync();

            var sauKy = await query

                .Where(c =>
                    c.ThoiGian >= denNgay)

                .OrderBy(c =>
                    c.ThoiGian)

                .ThenBy(c =>
                    c.MaChamCong)

                .FirstOrDefaultAsync();

            if (truocKy?.LoaiChamCong == "VaoCa")
                records.Insert(0, truocKy);

            if (sauKy != null)
                records.Add(sauKy);

            var cacCa = new List<CaGioCong>();

            ChamCong? vao = null;

            // ======================================
            // KIỂM TRA MINH CHỨNG
            // ======================================

            bool CoMinhChung(ChamCong c)
            {
                return
                    c.PhuongThuc == "CameraGPS" &&

                    !string.IsNullOrWhiteSpace(
                        c.HinhAnh) &&

                    c.ViDo.HasValue &&

                    c.KinhDo.HasValue &&

                    c.KhoangCach.HasValue &&

                    c.DoChinhXacGPS.HasValue;
            }

            // ======================================
            // GHÉP CA LÀM VIỆC
            // ======================================

            void ThemCa(
                ChamCong? gioVao,
                ChamCong? gioRa,
                string? batThuong = null)
            {
                if (gioVao == null &&
                    gioRa == null)
                    return;

                var moc =
                    gioVao?.ThoiGian
                    ?? gioRa!.ThoiGian;

                double soGiay = 0;

                DateTime? batDauTrongKy = null;

                DateTime? ketThucTrongKy = null;

                string trangThai;

                if (gioVao != null &&
                    gioRa != null)
                {
                    var vaoLuc = gioVao.ThoiGian;

                    var raLuc = gioRa.ThoiGian;

                    if (
                        raLuc <= vaoLuc ||

                        gioVao.MaChiNhanh !=
                            gioRa.MaChiNhanh
                    )
                    {
                        if (moc < tuNgay ||
                            moc >= denNgay)
                            return;

                        trangThai = "CanXacMinh";

                        batThuong =
                            "Sai thứ tự giờ hoặc khác chi nhánh.";
                    }
                    else
                    {
                        var start = vaoLuc > tuNgay
                            ? vaoLuc
                            : tuNgay;

                        var end = raLuc < denNgay
                            ? raLuc
                            : denNgay;

                        if (end <= start)
                            return;

                        batDauTrongKy = start;

                        ketThucTrongKy = end;

                        soGiay =
                            (end - start).TotalSeconds;

                        if (
                            (raLuc - vaoLuc).TotalHours > 16
                        )
                        {
                            trangThai = "CanXacMinh";

                            batThuong =
                                "Ca dài hơn 16 giờ.";
                        }
                        else if (
                            !CoMinhChung(gioVao) ||

                            !CoMinhChung(gioRa)
                        )
                        {
                            trangThai = "CanXacMinh";

                            batThuong =
                                "Thiếu minh chứng Camera/GPS.";
                        }
                        else
                        {
                            trangThai = "DayDuDuLieu";
                        }
                    }
                }
                else
                {
                    if (gioVao == null)
                    {
                        if (moc < tuNgay ||
                            moc >= denNgay)
                            return;

                        trangThai = "CanXacMinh";

                        batThuong ??=
                            "Thiếu chấm công vào.";
                    }
                    else
                    {
                        if (moc >= denNgay)
                            return;

                        if (
                            moc < tuNgay &&

                            GioVietNam() < tuNgay
                        )
                            return;

                        bool dangLam =

                            batThuong == null &&

                            (GioVietNam() - moc)
                                .TotalHours
                                is >= 0 and <= 16;

                        trangThai = dangLam

                            ? "DangLam"

                            : "CanXacMinh";

                        batThuong ??= dangLam

                            ? "Chưa chấm công ra."

                            : "Thiếu chấm công ra.";
                    }
                }

                cacCa.Add(new CaGioCong
                {
                    MaChamCongVao =
                        gioVao?.MaChamCong,

                    MaChamCongRa =
                        gioRa?.MaChamCong,

                    MaChiNhanh =
                        gioVao?.MaChiNhanh
                        ?? gioRa!.MaChiNhanh,

                    GioVao =
                        gioVao?.ThoiGian,

                    GioRa =
                        gioRa?.ThoiGian,

                    BatDauTrongKy =
                        batDauTrongKy,

                    KetThucTrongKy =
                        ketThucTrongKy,

                    SoGiay =
                        soGiay,

                    TrangThai =
                        trangThai,

                    GhiChu =
                        batThuong,

                    CoAnhVao =
                        gioVao != null &&
                        CoMinhChung(gioVao),

                    CoAnhRa =
                        gioRa != null &&
                        CoMinhChung(gioRa),

                    KhoangCachVao =
                        gioVao?.KhoangCach,

                    KhoangCachRa =
                        gioRa?.KhoangCach
                });
            }

            // ======================================
            // XỬ LÝ DANH SÁCH CHẤM CÔNG
            // ======================================

            foreach (var record in records)
            {
                if (record.LoaiChamCong == "VaoCa")
                {
                    if (vao != null)
                    {
                        ThemCa(
                            vao,
                            null,
                            "Có lượt vào mới nhưng chưa ra ca."
                        );
                    }

                    vao = record;
                }
                else if (
                    record.LoaiChamCong == "RaCa")
                {
                    ThemCa(vao, record);

                    vao = null;
                }
            }

            if (vao != null)
                ThemCa(vao, null);

            var dayDu = cacCa

                .Where(c =>
                    c.TrangThai == "DayDuDuLieu")

                .ToList();

            var tongGiay = dayDu.Sum(
                c => c.SoGiay);

            // ======================================
            // TỔNG HỢP GIỜ LÀM THEO NGÀY
            // ======================================

            var gioTheoNgay =
                new Dictionary<DateTime, double>();

            foreach (var ca in dayDu)
            {
                var start =
                    ca.BatDauTrongKy!.Value;

                var end =
                    ca.KetThucTrongKy!.Value;

                while (start < end)
                {
                    var ngayTiep =
                        start.Date.AddDays(1);

                    var stop = end < ngayTiep

                        ? end

                        : ngayTiep;

                    var giay =
                        (stop - start).TotalSeconds;

                    gioTheoNgay.TryGetValue(
                        start.Date,
                        out var cu
                    );

                    gioTheoNgay[start.Date] =
                        cu + giay;

                    start = stop;
                }
            }

            var tongHopNgay = gioTheoNgay

                .OrderBy(x => x.Key)

                .Select(x => new
                {
                    ngay = x.Key,

                    soGiay = x.Value,

                    soGio = Math.Round(
                        x.Value / 3600,
                        4
                    )
                })

                .ToList();

            // ======================================
            // TỔNG HỢP GIỜ LÀM THEO THÁNG
            // ======================================

            var tongHopThang = gioTheoNgay

                .GroupBy(x => new
                {
                    x.Key.Year,

                    x.Key.Month
                })

                .OrderBy(g => g.Key.Year)

                .ThenBy(g => g.Key.Month)

                .Select(g => new
                {
                    nam = g.Key.Year,

                    thang = g.Key.Month,

                    soNgayLam = g.Count(),

                    soGiay =
                        g.Sum(x => x.Value),

                    soGio = Math.Round(
                        g.Sum(x => x.Value) / 3600,
                        4
                    )
                })

                .ToList();

            // ======================================
            // TRẢ VỀ KẾT QUẢ
            // ======================================

            return Ok(new
            {
                nv.MaNhanVien,

                nv.HoTen,

                nv.ChucVu,

                nv.MaChiNhanh,

                tenChiNhanh = nv.ChiNhanh != null

                    ? nv.ChiNhanh.TenChiNhanh

                    : string.Empty,

                cheDo,

                tuNgay,

                denNgay = denNgay.AddDays(-1),

                tongSoGiay = tongGiay,

                tongGio = Math.Round(
                    tongGiay / 3600,
                    4
                ),

                soNgayLam =
                    gioTheoNgay.Count,

                soCaDayDu =
                    dayDu.Count,

                soCaCanXacMinh =
                    cacCa.Count(c =>
                        c.TrangThai == "CanXacMinh"),

                soCaDangLam =
                    cacCa.Count(c =>
                        c.TrangThai == "DangLam"),

                danhSachCa = cacCa
                    .OrderByDescending(c =>
                        c.GioVao ?? c.GioRa),

                tongHopNgay,

                tongHopThang
            });
        }

        // ==========================================
        // DANH SÁCH KHEN THƯỞNG - VI PHẠM
        // ==========================================

        [HttpGet("ghi-nhan")]
        public async Task<IActionResult> GetGhiNhan(
            [FromQuery] int? maNhanVien,
            [FromQuery] int? maChiNhanh,
            [FromQuery] int? thang,
            [FromQuery] int? nam,
            [FromQuery] string? trangThai)
        {
            var taiKhoan = await LayTaiKhoan();

            if (!taiKhoan.HasValue)
                return Forbid();

            if (!User.IsInRole("ChuQuan"))
            {
                maChiNhanh =
                    await LayChiNhanhQuanLy(
                        taiKhoan.Value
                    );

                if (!maChiNhanh.HasValue)
                    return Forbid();
            }

            var now = GioVietNam();

            int y = nam ?? now.Year;

            int m = thang ?? now.Month;

            if (
                y < 2000 ||

                y > 2100 ||

                m < 1 ||

                m > 12
            )
            {
                return BadRequest(new
                {
                    message =
                        "Tháng hoặc năm không hợp lệ."
                });
            }

            var start = new DateTime(
                y,
                m,
                1
            );

            var end = start.AddMonths(1);

            var query = _context.Database

                .SqlQuery<GhiNhanNhanVienResponseDTO>(
                    $"""
                    SELECT
                        g.MaGhiNhan,
                        g.MaNhanVien,
                        g.MaChiNhanh,
                        nv.HoTen,
                        cn.TenChiNhanh,
                        t.TenDangNhap AS NguoiTao,
                        g.LoaiGhiNhan,
                        g.NgaySuViec,
                        g.NoiDung,
                        g.HuongXuLy,
                        g.TienThuongDeXuat,
                        g.TienThuongDuocDuyet,
                        g.TrangThai,
                        g.NgayTao,
                        g.NgayDuyet,
                        d.TenDangNhap AS NguoiDuyet,
                        g.PhanHoiChuQuan
                    FROM dbo.KhenThuongViPhams g
                    INNER JOIN dbo.NhanViens nv
                        ON nv.MaNhanVien = g.MaNhanVien
                    INNER JOIN dbo.ChiNhanhs cn
                        ON cn.MaChiNhanh = g.MaChiNhanh
                    INNER JOIN dbo.TaiKhoans t
                        ON t.MaTaiKhoan =
                           g.MaTaiKhoanNguoiTao
                    LEFT JOIN dbo.TaiKhoans d
                        ON d.MaTaiKhoan =
                           g.MaTaiKhoanNguoiDuyet
                    WHERE g.NgaySuViec >= {start}
                      AND g.NgaySuViec < {end}
                    """);

            if (maNhanVien.HasValue)
            {
                query = query.Where(g =>
                    g.MaNhanVien == maNhanVien.Value);
            }

            if (maChiNhanh.HasValue)
            {
                query = query.Where(g =>
                    g.MaChiNhanh == maChiNhanh.Value);
            }

            if (!string.IsNullOrWhiteSpace(trangThai))
            {
                query = query.Where(g =>
                    g.TrangThai == trangThai);
            }

            var result = await query

                .OrderByDescending(g =>
                    g.NgayTao)

                .ThenByDescending(g =>
                    g.MaGhiNhan)

                .ToListAsync();

            return Ok(result);
        }

        // ==========================================
        // GỬI ĐỀ XUẤT CHO CHỦ QUÁN
        // ==========================================

        [HttpPost("ghi-nhan")]
        public async Task<IActionResult> TaoGhiNhan(
            [FromBody] TaoGhiNhanNhanVienDTO dto)
        {
            var taiKhoan = await LayTaiKhoan();

            if (!taiKhoan.HasValue)
                return Forbid();

            await using var transaction =
                await _context.Database
                    .BeginTransactionAsync(
                        IsolationLevel.Serializable
                    );

            var nv = await _context.NhanViens

                .Include(n => n.TaiKhoan)

                .FirstOrDefaultAsync(n =>
                    n.MaNhanVien == dto.MaNhanVien);

            if (
                nv == null ||

                !await CoQuyenNhanVien(
                    nv,
                    taiKhoan.Value
                )
            )
            {
                return NotFound();
            }

            // ======================================
            // KIỂM TRA QUYỀN GỬI ĐỀ XUẤT
            // ======================================

            if (
                !User.IsInRole("ChuQuan") &&

                (
                    nv.TaiKhoan?.VaiTro != "NhanVien" ||

                    nv.MaTaiKhoan == taiKhoan.Value
                )
            )
            {
                return Forbid();
            }

            if (nv.TaiKhoan?.VaiTro == "ChuQuan")
                return Forbid();

            var loai = dto.LoaiGhiNhan.Trim();

            if (
                loai != "KhenThuong" &&

                loai != "ViPham"
            )
            {
                return BadRequest(new
                {
                    message =
                        "Loại ghi nhận không hợp lệ."
                });
            }

            if (
                string.IsNullOrWhiteSpace(
                    dto.NoiDung
                )
            )
            {
                return BadRequest(new
                {
                    message =
                        "Vui lòng nhập nội dung."
                });
            }

            var now = GioVietNam();

            if (
                !dto.NgaySuViec.HasValue ||

                dto.NgaySuViec.Value.Date > now.Date ||

                dto.NgaySuViec.Value.Year < 2000
            )
            {
                return BadRequest(new
                {
                    message =
                        "Ngày sự việc không hợp lệ."
                });
            }

            if (
                loai == "ViPham" &&

                string.IsNullOrWhiteSpace(
                    dto.HuongXuLy
                )
            )
            {
                return BadRequest(new
                {
                    message =
                        "Vui lòng nhập hướng xử lý đề xuất."
                });
            }

            if (
                loai == "ViPham" &&

                dto.TienThuongDeXuat != 0
            )
            {
                return BadRequest(new
                {
                    message =
                        "Vi phạm không được nhập tiền phạt."
                });
            }

            var tien = loai == "KhenThuong"

                ? dto.TienThuongDeXuat

                : 0;

            // ======================================
            // LƯU ĐỀ XUẤT
            // ======================================

            await _context.Database

                .ExecuteSqlInterpolatedAsync(
                    $"""
                    INSERT INTO dbo.KhenThuongViPhams
                    (
                        MaNhanVien,
                        MaChiNhanh,
                        MaTaiKhoanNguoiTao,
                        LoaiGhiNhan,
                        NgaySuViec,
                        NoiDung,
                        HuongXuLy,
                        TienThuongDeXuat,
                        TrangThai,
                        NgayTao
                    )
                    VALUES
                    (
                        {nv.MaNhanVien},
                        {nv.MaChiNhanh},
                        {taiKhoan.Value},
                        {loai},
                        {dto.NgaySuViec.Value.Date},
                        {dto.NoiDung.Trim()},
                        {dto.HuongXuLy?.Trim()},
                        {tien},
                        N'ChoDuyet',
                        {now}
                    )
                    """);

            await transaction.CommitAsync();

            return Ok(new
            {
                message =
                    "Đã gửi báo cáo cho chủ quán."
            });
        }

        // ==========================================
        // CHỦ QUÁN XÉT DUYỆT
        // ==========================================

        [Authorize(Roles = "ChuQuan")]
        [HttpPatch("ghi-nhan/{id:int}/duyet")]
        public async Task<IActionResult> Duyet(
            int id,
            [FromBody] DuyetGhiNhanNhanVienDTO dto)
        {
            var taiKhoan = await LayTaiKhoan();

            if (!taiKhoan.HasValue)
                return Forbid();

            var trangThai = dto.TrangThai.Trim();

            if (
                trangThai != "DaDuyet" &&

                trangThai != "TuChoi" &&

                trangThai != "CanBoSung"
            )
            {
                return BadRequest(new
                {
                    message =
                        "Trạng thái duyệt không hợp lệ."
                });
            }

            if (
                trangThai != "DaDuyet" &&

                string.IsNullOrWhiteSpace(
                    dto.PhanHoiChuQuan
                )
            )
            {
                return BadRequest(new
                {
                    message =
                        "Vui lòng nhập lý do hoặc yêu cầu bổ sung."
                });
            }

            var now = GioVietNam();

            // ======================================
            // CẬP NHẬT KẾT QUẢ XÉT DUYỆT
            // ======================================

            var affected = await _context.Database

                .ExecuteSqlInterpolatedAsync(
                    $"""
                    UPDATE dbo.KhenThuongViPhams
                    SET
                        TrangThai = {trangThai},
                        TienThuongDuocDuyet =
                            CASE
                                WHEN {trangThai} = N'DaDuyet'
                                 AND LoaiGhiNhan = N'KhenThuong'
                                THEN COALESCE(
                                    {dto.TienThuongDuocDuyet},
                                    TienThuongDeXuat)
                                ELSE NULL
                            END,
                        MaTaiKhoanNguoiDuyet = {taiKhoan.Value},
                        NgayDuyet = {now},
                        PhanHoiChuQuan = {dto.PhanHoiChuQuan?.Trim()}
                    WHERE MaGhiNhan = {id}
                      AND TrangThai IN (N'ChoDuyet', N'CanBoSung')
                    """);

            if (affected == 0)
            {
                return Conflict(new
                {
                    message =
                        "Báo cáo không tồn tại hoặc đã được xử lý."
                });
            }

            return Ok(new
            {
                message =
                    "Đã cập nhật kết quả xét duyệt."
            });
        }

        // ==========================================
        // MODEL TỔNG HỢP CA LÀM VIỆC
        // ==========================================

        private class CaGioCong
        {
            public int? MaChamCongVao { get; set; }

            public int? MaChamCongRa { get; set; }

            public int MaChiNhanh { get; set; }

            public DateTime? GioVao { get; set; }

            public DateTime? GioRa { get; set; }

            public DateTime? BatDauTrongKy { get; set; }

            public DateTime? KetThucTrongKy { get; set; }

            public double SoGiay { get; set; }

            public string TrangThai { get; set; }
                = string.Empty;

            public string? GhiChu { get; set; }

            public bool CoAnhVao { get; set; }

            public bool CoAnhRa { get; set; }

            public double? KhoangCachVao { get; set; }

            public double? KhoangCachRa { get; set; }
        }
    }
}