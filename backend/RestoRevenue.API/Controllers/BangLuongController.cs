
using System.Data;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using RestoRevenue.API.Data;
using RestoRevenue.API.DTOs;
using RestoRevenue.API.Services;

namespace RestoRevenue.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize(Roles = "ChuQuan,QuanLyChiNhanh")]
    public class BangLuongController : ControllerBase
    {
        private readonly ApplicationDbContext _context;
        private readonly BangLuongService _service;

        public BangLuongController(ApplicationDbContext context)
        {
            _context = context;
            _service = new BangLuongService(context);
        }

        private bool LaChuQuan => User.IsInRole("ChuQuan");

        private static DateTime Now => BangLuongService.GioVietNam();

        private async Task<int?> LayTaiKhoan()
        {
            var claim = User.FindFirstValue(
                ClaimTypes.NameIdentifier);

            if (!int.TryParse(claim, out int id))
                return null;

            var valid = await _context.TaiKhoans.AnyAsync(t =>
                t.MaTaiKhoan == id &&
                t.TrangThai &&
                (
                    (t.VaiTro == "ChuQuan" && User.IsInRole("ChuQuan")) ||
                    (t.VaiTro == "QuanLyChiNhanh" &&
                     User.IsInRole("QuanLyChiNhanh"))
                ));

            return valid ? id : null;
        }

        private async Task<int?> LayChiNhanhQuanLy(int accountId)
        {
            return await _context.NhanViens
                .Where(n =>
                    n.MaTaiKhoan == accountId &&
                    n.TrangThai &&
                    n.ChiNhanh != null &&
                    n.ChiNhanh.TrangThai)
                .Select(n => (int?)n.MaChiNhanh)
                .FirstOrDefaultAsync();
        }

        private bool GioHopLe(DateTime start, DateTime end)
        {
            return start.Year >= 2000 &&
                   end > start &&
                   end <= Now &&
                   (end - start).TotalHours <= 24;
        }

        // =====================================================
        // 1. DANH SÁCH NHÂN VIÊN
        // =====================================================

        [Authorize(Roles = "ChuQuan")]
        [HttpGet("nhan-vien")]
        public async Task<IActionResult> GetNhanVien()
        {
            if (!(await LayTaiKhoan()).HasValue)
                return Forbid();

            var rows = await _context.NhanViens
                .AsNoTracking()
                .Where(n =>
                    n.TaiKhoan != null &&
                    n.TaiKhoan.VaiTro != "ChuQuan")
                .Select(n => new
                {
                    n.MaNhanVien,
                    n.HoTen,
                    n.MaChiNhanh,
                    tenChiNhanh = n.ChiNhanh != null
                        ? n.ChiNhanh.TenChiNhanh : "",
                    n.ChucVu,
                    n.TrangThai,
                    n.NgayVaoLam,
                    vaiTro = n.TaiKhoan!.VaiTro
                })
                .OrderBy(n => n.HoTen)
                .ToListAsync();

            return Ok(rows);
        }

        // =====================================================
        // 2. LỊCH SỬ MỨC LƯƠNG
        // =====================================================

        [Authorize(Roles = "ChuQuan")]
        [HttpGet("muc-luong/{id:int}")]
        public async Task<IActionResult> GetMucLuong(int id)
        {
            if (!(await LayTaiKhoan()).HasValue)
                return Forbid();

            var exists = await _context.NhanViens.AnyAsync(n =>
                n.MaNhanVien == id &&
                n.TaiKhoan != null &&
                n.TaiKhoan.VaiTro != "ChuQuan");

            if (!exists)
                return NotFound(new { message = "Không tìm thấy nhân viên." });

            return Ok(await _service.LayMucLuong(id));
        }

        // =====================================================
        // 3. THIẾT LẬP MỨC LƯƠNG
        // =====================================================

        [Authorize(Roles = "ChuQuan")]
        [HttpPost("muc-luong")]
        public async Task<IActionResult> TaoMucLuong(
            [FromBody] TaoMucLuongDTO dto)
        {
            var account = await LayTaiKhoan();

            if (!account.HasValue)
                return Forbid();

            if (!dto.NgayApDung.HasValue ||
                dto.NgayApDung.Value.Year < 2000 ||
                dto.NgayApDung.Value.Year > 2100 ||
                dto.LuongTheoGio <= 0 ||
                decimal.Round(dto.LuongTheoGio, 2) != dto.LuongTheoGio)
            {
                return BadRequest(new
                {
                    message = "Ngày áp dụng hoặc mức lương không hợp lệ."
                });
            }

            var ngayApDung = dto.NgayApDung.Value.Date;

            await using var transaction =
                await _context.Database.BeginTransactionAsync(
                    IsolationLevel.Serializable);

            var nv = await _context.NhanViens
                .Include(n => n.TaiKhoan)
                .FirstOrDefaultAsync(n =>
                    n.MaNhanVien == dto.MaNhanVien);

            if (nv == null ||
                nv.TaiKhoan == null ||
                nv.TaiKhoan.VaiTro == "ChuQuan")
                return NotFound();

            if (nv.NgayVaoLam.HasValue &&
                ngayApDung < nv.NgayVaoLam.Value.Date)
            {
                return BadRequest(new
                {
                    message = "Ngày áp dụng trước ngày vào làm."
                });
            }

            var history = await _service.LayMucLuong(dto.MaNhanVien);

            if (history.Any(x => x.NgayApDung.Date == ngayApDung))
            {
                return Conflict(new
                {
                    message = "Ngày này đã có mức lương."
                });
            }

            var next = history
                .Where(x => x.NgayApDung.Date > ngayApDung)
                .OrderBy(x => x.NgayApDung)
                .FirstOrDefault();

            var end = next?.NgayApDung.Date ??
                      new DateTime(2101, 1, 1);

            if (await _service.CoKyDaChot(
                dto.MaNhanVien, ngayApDung, end))
            {
                return Conflict(new
                {
                    message = "Mức lương ảnh hưởng đến kỳ đã chốt."
                });
            }

            await _context.Database.ExecuteSqlInterpolatedAsync(
                $"""
                INSERT INTO dbo.MucLuongNhanViens
                (
                    MaNhanVien, LuongTheoGio, NgayApDung,
                    GhiChu, MaTaiKhoanNguoiTao, NgayTao
                )
                VALUES
                (
                    {dto.MaNhanVien}, {dto.LuongTheoGio},
                    {ngayApDung}, {dto.GhiChu?.Trim()},
                    {account.Value}, {Now}
                )
                """);

            await transaction.CommitAsync();

            return Ok(new { message = "Đã thiết lập mức lương." });
        }

        // =====================================================
        // 4. DANH SÁCH XÁC NHẬN GIỜ CÔNG
        // =====================================================

        [HttpGet("gio-cong")]
        public async Task<IActionResult> GetGioCong(
            int? maNhanVien,
            int? maChiNhanh,
            int? thang,
            int? nam,
            string? trangThai)
        {
            var account = await LayTaiKhoan();

            if (!account.HasValue)
                return Forbid();

            int m = thang ?? Now.Month;
            int y = nam ?? Now.Year;

            if (!BangLuongService.KyHopLe(m, y))
                return BadRequest(new { message = "Tháng hoặc năm không hợp lệ." });

            if (!LaChuQuan)
            {
                maChiNhanh = await LayChiNhanhQuanLy(account.Value);

                if (!maChiNhanh.HasValue)
                    return Forbid();
            }

            var start = new DateTime(y, m, 1);
            var end = start.AddMonths(1);

            var query = _service.TruyVanGioCong()
                .Where(x =>
                    (x.GioVaoDeXuat < end &&
                     x.GioRaDeXuat > start) ||
                    (x.GioVaoDuocDuyet < end &&
                     x.GioRaDuocDuyet > start));

            if (maNhanVien.HasValue)
                query = query.Where(x =>
                    x.MaNhanVien == maNhanVien.Value);

            if (maChiNhanh.HasValue)
                query = query.Where(x =>
                    x.MaChiNhanh == maChiNhanh.Value);

            if (!string.IsNullOrWhiteSpace(trangThai))
                query = query.Where(x =>
                    x.TrangThai == trangThai);

            return Ok(await query
                .OrderByDescending(x => x.NgayTao)
                .ThenByDescending(x => x.MaXacNhan)
                .ToListAsync());
        }
// =====================================================
// DANH SÁCH CHẤM CÔNG CHƯA XÁC NHẬN
// =====================================================

[Authorize(Roles = "ChuQuan")]
[HttpGet("cham-cong-chua-xac-nhan")]
public async Task<IActionResult> GetChamCongChuaXacNhan(
    [FromQuery] int maNhanVien,
    [FromQuery] int thang,
    [FromQuery] int nam)
{
    if (!(await LayTaiKhoan()).HasValue)
        return Forbid();

    if (maNhanVien <= 0 ||
        !BangLuongService.KyHopLe(thang, nam))
    {
        return BadRequest(new
        {
            message = "Nhân viên hoặc kỳ lương không hợp lệ."
        });
    }

    var exists = await _context.NhanViens
        .AsNoTracking()
        .AnyAsync(n =>
            n.MaNhanVien == maNhanVien &&
            n.TaiKhoan != null &&
            n.TaiKhoan.VaiTro != "ChuQuan");

    if (!exists)
    {
        return NotFound(new
        {
            message = "Không tìm thấy nhân viên."
        });
    }

    var danhSach =
        await _service.LayChamCongChuaXacNhan(
            maNhanVien,
            thang,
            nam
        );

    return Ok(danhSach);
}

        // =====================================================
        // 5. TẠO ĐỀ XUẤT GIỜ CÔNG
        // =====================================================

        [HttpPost("gio-cong")]
        public async Task<IActionResult> TaoGioCong(
            [FromBody] TaoXacNhanGioCongDTO dto)
        {
            var account = await LayTaiKhoan();

            if (!account.HasValue)
                return Forbid();

            if (!dto.GioVaoDeXuat.HasValue ||
                !dto.GioRaDeXuat.HasValue ||
                string.IsNullOrWhiteSpace(dto.LyDo))
            {
                return BadRequest(new { message = "Vui lòng nhập đủ thông tin." });
            }

            var start = BangLuongService.ChuanHoaGio(dto.GioVaoDeXuat.Value);
            var end = BangLuongService.ChuanHoaGio(dto.GioRaDeXuat.Value);

            if (!GioHopLe(start, end))
                return BadRequest(new { message = "Giờ công không hợp lệ hoặc dài quá 24 giờ." });

            await using var transaction =
                await _context.Database.BeginTransactionAsync(
                    IsolationLevel.Serializable);

            var nv = await _context.NhanViens
                .Include(n => n.TaiKhoan)
                .FirstOrDefaultAsync(n =>
                    n.MaNhanVien == dto.MaNhanVien);

            if (nv == null ||
                nv.TaiKhoan == null ||
                nv.TaiKhoan.VaiTro == "ChuQuan")
                return NotFound();

            if (!LaChuQuan)
            {
                var branch = await LayChiNhanhQuanLy(account.Value);

                if (!branch.HasValue ||
                    branch.Value != dto.MaChiNhanh ||
                    branch.Value != nv.MaChiNhanh ||
                    nv.TaiKhoan.VaiTro != "NhanVien" ||
                    nv.MaTaiKhoan == account.Value)
                    return Forbid();
            }

            var cnExists = await _context.ChiNhanhs.AnyAsync(c =>
                c.MaChiNhanh == dto.MaChiNhanh);

            if (!cnExists)
                return BadRequest(new { message = "Chi nhánh không tồn tại." });

            if (nv.NgayVaoLam.HasValue &&
                start.Date < nv.NgayVaoLam.Value.Date)
                return BadRequest(new { message = "Giờ công trước ngày vào làm." });

            if (await _service.CoKyDaChot(nv.MaNhanVien, start, end))
                return Conflict(new { message = "Kỳ lương đã được chốt." });

            if (await _service.TrungGioCong(nv.MaNhanVien, start, end))
                return Conflict(new { message = "Thời gian bị trùng với ca đã duyệt." });

            var vao = dto.MaChamCongVao.HasValue
                ? await _context.ChamCongs.AsNoTracking().FirstOrDefaultAsync(c =>
                    c.MaChamCong == dto.MaChamCongVao.Value &&
                    c.MaNhanVien == nv.MaNhanVien &&
                    c.MaChiNhanh == dto.MaChiNhanh &&
                    c.LoaiChamCong == "VaoCa")
                : null;

            var ra = dto.MaChamCongRa.HasValue
                ? await _context.ChamCongs.AsNoTracking().FirstOrDefaultAsync(c =>
                    c.MaChamCong == dto.MaChamCongRa.Value &&
                    c.MaNhanVien == nv.MaNhanVien &&
                    c.MaChiNhanh == dto.MaChiNhanh &&
                    c.LoaiChamCong == "RaCa")
                : null;

            if ((dto.MaChamCongVao.HasValue && vao == null) ||
                (dto.MaChamCongRa.HasValue && ra == null))
                return BadRequest(new { message = "Bản ghi chấm công không hợp lệ." });

            if (vao != null && ra != null && ra.ThoiGian <= vao.ThoiGian)
                return BadRequest(new { message = "Chấm công ra phải sau chấm công vào." });

            var query = _service.TruyVanGioCong()
                .Where(x =>
                    x.MaNhanVien == nv.MaNhanVien &&
                    x.TrangThai != "TuChoi");

            var daTonTai = await query.AnyAsync(x =>
                (dto.MaChamCongVao.HasValue &&
                 x.MaChamCongVao == dto.MaChamCongVao) ||
                (dto.MaChamCongRa.HasValue &&
                 x.MaChamCongRa == dto.MaChamCongRa) ||
                (x.TrangThai == "ChoDuyet" &&
                 x.GioVaoDeXuat < end &&
                 x.GioRaDeXuat > start));

            if (daTonTai)
                return Conflict(new { message = "Ca này đã được gửi hoặc xác nhận trước đó." });

            if (vao == null && ra == null &&
                nv.MaChiNhanh != dto.MaChiNhanh)
                return BadRequest(new
                {
                    message = "Ca bổ sung phải thuộc chi nhánh hiện tại."
                });

            await _context.Database.ExecuteSqlInterpolatedAsync(
                $"""
                INSERT INTO dbo.XacNhanGioCongs
                (
                    MaNhanVien, MaChiNhanh, MaChamCongVao,
                    MaChamCongRa, GioVaoThucTe, GioRaThucTe,
                    GioVaoDeXuat, GioRaDeXuat, LyDo,
                    TrangThai, MaTaiKhoanNguoiTao, NgayTao
                )
                VALUES
                (
                    {dto.MaNhanVien}, {dto.MaChiNhanh},
                    {dto.MaChamCongVao}, {dto.MaChamCongRa},
                    {vao?.ThoiGian}, {ra?.ThoiGian},
                    {start}, {end}, {dto.LyDo.Trim()},
                    N'ChoDuyet', {account.Value}, {Now}
                )
                """);

            await transaction.CommitAsync();

            return Ok(new { message = "Đã gửi đề xuất xác nhận giờ công." });
        }

        // =====================================================
        // 6. DUYỆT GIỜ CÔNG
        // =====================================================

        [Authorize(Roles = "ChuQuan")]
        [HttpPatch("gio-cong/{id:int}/duyet")]
        public async Task<IActionResult> DuyetGioCong(
            int id,
            [FromBody] DuyetGioCongDTO dto,
            [FromServices] RestoRevenue.API.Services.ThongBaoCaNhanService thongBaoCaNhan)
        {
            var account = await LayTaiKhoan();

            if (!account.HasValue)
                return Forbid();

            var status = dto.TrangThai.Trim();

            if (status != "DaDuyet" && status != "TuChoi")
                return BadRequest(new { message = "Trạng thái không hợp lệ." });

            await using var transaction =
                await _context.Database.BeginTransactionAsync(
                    IsolationLevel.Serializable);

            var ca = await _service.TruyVanGioCong()
                .FirstOrDefaultAsync(x => x.MaXacNhan == id);

            if (ca == null)
                return NotFound();

            if (ca.TrangThai != "ChoDuyet")
                return Conflict(new { message = "Đề xuất đã được xử lý." });

            DateTime? start = null;
            DateTime? end = null;

            if (status == "DaDuyet")
            {
                start = BangLuongService.ChuanHoaGio(
                    dto.GioVaoDuocDuyet ?? ca.GioVaoDeXuat);

                end = BangLuongService.ChuanHoaGio(
                    dto.GioRaDuocDuyet ?? ca.GioRaDeXuat);

                if (!GioHopLe(start.Value, end.Value))
                    return BadRequest(new { message = "Giờ công được duyệt không hợp lệ." });

                var thayDoi =
                    start.Value != ca.GioVaoDeXuat ||
                    end.Value != ca.GioRaDeXuat;

                if (thayDoi && string.IsNullOrWhiteSpace(dto.PhanHoi))
                    return BadRequest(new { message = "Cần nhập lý do khi sửa giờ công." });

                var ngayVaoLam = await _context.NhanViens
                    .Where(n => n.MaNhanVien == ca.MaNhanVien)
                    .Select(n => n.NgayVaoLam)
                    .FirstOrDefaultAsync();

                if (ngayVaoLam.HasValue &&
                    start.Value.Date < ngayVaoLam.Value.Date)
                    return BadRequest(new { message = "Giờ công trước ngày vào làm." });

                if (await _service.CoKyDaChot(ca.MaNhanVien, start.Value, end.Value))
                    return Conflict(new { message = "Giờ công thuộc kỳ lương đã chốt." });

                if (await _service.TrungGioCong(ca.MaNhanVien, start.Value, end.Value, id))
                    return Conflict(new { message = "Giờ công trùng với ca đã duyệt." });

                var trungChamCong = await _service.TruyVanGioCong()
                    .AnyAsync(x =>
                        x.MaXacNhan != id &&
                        x.TrangThai == "DaDuyet" &&
                        (
                            (ca.MaChamCongVao.HasValue &&
                             x.MaChamCongVao == ca.MaChamCongVao) ||
                            (ca.MaChamCongRa.HasValue &&
                             x.MaChamCongRa == ca.MaChamCongRa)
                        ));

                if (trungChamCong)
                    return Conflict(new { message = "Lượt chấm công đã dùng cho ca khác." });
            }
            else if (string.IsNullOrWhiteSpace(dto.PhanHoi))
            {
                return BadRequest(new { message = "Vui lòng nhập lý do từ chối." });
            }

            var affected = await _context.Database.ExecuteSqlInterpolatedAsync(
                $"""
                UPDATE dbo.XacNhanGioCongs
                SET
                    TrangThai = {status},
                    GioVaoDuocDuyet = {start},
                    GioRaDuocDuyet = {end},
                    MaTaiKhoanNguoiDuyet = {account.Value},
                    NgayDuyet = {Now},
                    PhanHoi = {dto.PhanHoi?.Trim()}
                WHERE MaXacNhan = {id}
                  AND TrangThai = N'ChoDuyet'
                """);

            if (affected == 0)
                return Conflict();

            var nguoiNhanKetQua =
                await thongBaoCaNhan.LuuKetQuaGioCongAsync(
                    id,
                    ca.MaNhanVien,
                    ca.MaChiNhanh,
                    status
                );

            await transaction.CommitAsync();

            await thongBaoCaNhan.PhatAsync(
                nguoiNhanKetQua
            );

            return Ok(new
            {
                message = status == "DaDuyet"
                    ? "Đã duyệt giờ công."
                    : "Đã từ chối đề xuất."
            });
        }

        // =====================================================
        // 7. TẠM TÍNH LƯƠNG
        // =====================================================

        [Authorize(Roles = "ChuQuan")]
        [HttpGet("tam-tinh")]
        public async Task<IActionResult> TamTinh(
            int maNhanVien,
            int thang,
            int nam)
        {
            if (!(await LayTaiKhoan()).HasValue)
                return Forbid();

            if (!BangLuongService.KyHopLe(thang, nam))
                return BadRequest(new { message = "Kỳ lương không hợp lệ." });

            var daChot = await _service.TruyVanBangLuong()
                .FirstOrDefaultAsync(x =>
                    x.MaNhanVien == maNhanVien &&
                    x.Thang == thang &&
                    x.Nam == nam &&
                    x.TrangThai == "DaChot");

            if (daChot != null)
                return Conflict(new
                {
                    message = "Bảng lương đã chốt. Hãy xem bảng lương đã lưu.",
                    maBangLuong = daChot.MaBangLuong
                });

            await using var transaction =
                await _context.Database.BeginTransactionAsync(
                    IsolationLevel.Serializable);

            var result = await _service.TamTinh(
                maNhanVien, thang, nam);

            await transaction.CommitAsync();

            if (result == null)
                return NotFound();

            return Ok(result);
        }

        // =====================================================
        // 8. TẠO / CẬP NHẬT BẢNG LƯƠNG NHÁP
        // =====================================================

        [Authorize(Roles = "ChuQuan")]
        [HttpPost("tao-bang-luong")]
        public async Task<IActionResult> TaoBangLuong(
            [FromBody] TaoBangLuongDTO dto)
        {
            var account = await LayTaiKhoan();

            if (!account.HasValue)
                return Forbid();

            if (!BangLuongService.KyHopLe(dto.Thang, dto.Nam))
                return BadRequest(new { message = "Kỳ lương không hợp lệ." });

            await using var transaction =
                await _context.Database.BeginTransactionAsync(
                    IsolationLevel.Serializable);

            var old = await _service.TruyVanBangLuong()
                .FirstOrDefaultAsync(x =>
                    x.MaNhanVien == dto.MaNhanVien &&
                    x.Thang == dto.Thang &&
                    x.Nam == dto.Nam);

            if (old?.TrangThai == "DaChot")
                return Conflict(new { message = "Không được sửa bảng lương đã chốt." });

            var result = await _service.TamTinh(
                dto.MaNhanVien, dto.Thang, dto.Nam);

            if (result == null)
                return NotFound();

            if (!result.DuDieuKienLuu)
                return BadRequest(new
                {
                    message = "Chưa đủ điều kiện tạo bảng lương.",
                    canhBao = result.CanhBao
                });

            if (old == null)
            {
                await _context.Database.ExecuteSqlInterpolatedAsync(
                    $"""
                    INSERT INTO dbo.BangLuongs
                    (
                        MaNhanVien, MaChiNhanh, Thang, Nam,
                        HoTenNhanVien, TenChiNhanh,
                        TongSoGiayLam, TongTienLuong,
                        TongTienThuong, TongThanhToan,
                        TrangThai, GhiChu,
                        MaTaiKhoanNguoiTao, NgayTao
                    )
                    VALUES
                    (
                        {result.MaNhanVien}, {result.MaChiNhanh},
                        {result.Thang}, {result.Nam},
                        {result.HoTenNhanVien}, {result.TenChiNhanh},
                        {result.TongSoGiayLam}, {result.TongTienLuong},
                        {result.TongTienThuong}, {result.TongThanhToan},
                        N'BanNhap', {dto.GhiChu?.Trim()},
                        {account.Value}, {Now}
                    )
                    """);
            }
            else
            {
                await _context.Database.ExecuteSqlInterpolatedAsync(
                    $"""
                    UPDATE dbo.BangLuongs
                    SET
                        MaChiNhanh = {result.MaChiNhanh},
                        HoTenNhanVien = {result.HoTenNhanVien},
                        TenChiNhanh = {result.TenChiNhanh},
                        TongSoGiayLam = {result.TongSoGiayLam},
                        TongTienLuong = {result.TongTienLuong},
                        TongTienThuong = {result.TongTienThuong},
                        TongThanhToan = {result.TongThanhToan},
                        GhiChu = {dto.GhiChu?.Trim()}
                    WHERE MaBangLuong = {old.MaBangLuong}
                      AND TrangThai = N'BanNhap'
                    """);
            }

            var bangLuong = await _service.TruyVanBangLuong()
                .SingleAsync(x =>
                    x.MaNhanVien == dto.MaNhanVien &&
                    x.Thang == dto.Thang &&
                    x.Nam == dto.Nam);

            await _service.LuuChiTiet(
                bangLuong.MaBangLuong, result);

            await transaction.CommitAsync();

            return Ok(new
            {
                message = old == null
                    ? "Đã tạo bảng lương nháp."
                    : "Đã cập nhật bảng lương nháp.",
                maBangLuong = bangLuong.MaBangLuong,
                tongTienLuong = result.TongTienLuong,
                tongTienThuong = result.TongTienThuong,
                tongTienPhat = result.TongTienPhat,
                tongTienHoTro = result.TongTienHoTro,
                tongThanhToan = result.TongThanhToan,
                canhBao = result.CanhBao
            });
        }

        // =====================================================
        // 9. DANH SÁCH BẢNG LƯƠNG
        // =====================================================

        [Authorize(Roles = "ChuQuan")]
        [HttpGet]
        public async Task<IActionResult> GetBangLuong(
            int? thang,
            int? nam,
            int? maChiNhanh,
            int? maNhanVien,
            string? trangThai)
        {
            if (!(await LayTaiKhoan()).HasValue)
                return Forbid();

            int m = thang ?? Now.Month;
            int y = nam ?? Now.Year;

            if (!BangLuongService.KyHopLe(m, y))
                return BadRequest(new { message = "Kỳ lương không hợp lệ." });

            var query = _service.TruyVanBangLuong()
                .Where(x => x.Thang == m && x.Nam == y);

            if (maChiNhanh.HasValue)
                query = query.Where(x => x.MaChiNhanh == maChiNhanh.Value);

            if (maNhanVien.HasValue)
                query = query.Where(x => x.MaNhanVien == maNhanVien.Value);

            if (!string.IsNullOrWhiteSpace(trangThai))
                query = query.Where(x => x.TrangThai == trangThai);

            return Ok(await query.OrderBy(x => x.HoTenNhanVien).ToListAsync());
        }

        // =====================================================
        // 10. CHI TIẾT BẢNG LƯƠNG
        // =====================================================

        [Authorize(Roles = "ChuQuan")]
        [HttpGet("{id:int}")]
        public async Task<IActionResult> GetChiTiet(int id)
        {
            if (!(await LayTaiKhoan()).HasValue)
                return Forbid();

            var row = await _service.TruyVanBangLuong()
                .FirstOrDefaultAsync(x => x.MaBangLuong == id);

            if (row == null)
                return NotFound();

            var chiTiet = await _service.LayChiTietDaLuu(id);
            var tienThuong = await _service.LayThuongDaLuu(id);

            var dieuChinh = await _service.LayDieuChinhLuong(
                row.MaNhanVien, row.Thang, row.Nam);

            return Ok(new
            {
                bangLuong = row,
                tongGioLam = Math.Round(row.TongSoGiayLam / 3600m, 4),
                chiTiet,
                tienThuong,
                dieuChinh,
                tongTienPhat = dieuChinh
                    .Where(x => x.LoaiKhoan == "Phat")
                    .Sum(x => x.SoTien),
                tongTienHoTro = dieuChinh
                    .Where(x => x.LoaiKhoan == "HoTro")
                    .Sum(x => x.SoTien)
            });
        }

        // =====================================================
        // 11. CHỐT BẢNG LƯƠNG
        // =====================================================

        [Authorize(Roles = "ChuQuan")]
        [HttpPatch("{id:int}/chot")]
        public async Task<IActionResult> ChotBangLuong(int id)
        {
            var account = await LayTaiKhoan();

            if (!account.HasValue)
                return Forbid();

            await using var transaction =
                await _context.Database.BeginTransactionAsync(
                    IsolationLevel.Serializable);

            var row = await _service.TruyVanBangLuong()
                .FirstOrDefaultAsync(x => x.MaBangLuong == id);

            if (row == null)
                return NotFound();

            if (row.TrangThai == "DaChot")
                return Conflict(new { message = "Bảng lương đã được chốt." });

            var result = await _service.TamTinh(
                row.MaNhanVien, row.Thang, row.Nam);

            if (result == null)
                return NotFound();

            if (!result.DuDieuKienChot)
                return BadRequest(new
                {
                    message = "Chưa đủ điều kiện chốt bảng lương.",
                    canhBao = result.CanhBao
                });

            var conHopLe = await _service.BangLuongConHopLe(
                row, result);

            if (!conHopLe)
                return Conflict(new
                {
                    message = "Dữ liệu đã thay đổi. Hãy cập nhật bảng lương nháp."
                });

            var affected = await _context.Database
                .ExecuteSqlInterpolatedAsync(
                    $"""
                    UPDATE dbo.BangLuongs
                    SET
                        TongTienLuong = {result.TongTienLuong},
                        TongTienThuong = {result.TongTienThuong},
                        TongThanhToan = {result.TongThanhToan},
                        TrangThai = N'DaChot',
                        MaTaiKhoanNguoiChot = {account.Value},
                        NgayChot = {Now}
                    WHERE MaBangLuong = {id}
                      AND TrangThai = N'BanNhap'
                    """);

            if (affected == 0)
                return Conflict();

            await transaction.CommitAsync();

            return Ok(new
            {
                message = "Đã chốt bảng lương.",
                maBangLuong = id,
                tongTienLuong = result.TongTienLuong,
                tongTienThuong = result.TongTienThuong,
                tongTienPhat = result.TongTienPhat,
                tongTienHoTro = result.TongTienHoTro,
                tongThanhToan = result.TongThanhToan
            });
        }
    }
}
