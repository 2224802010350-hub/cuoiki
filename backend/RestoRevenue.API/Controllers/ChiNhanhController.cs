
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Authorization;
using RestoRevenue.API.Data;
using RestoRevenue.API.Models;
using RestoRevenue.API.DTOs;

namespace RestoRevenue.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class ChiNhanhController : ControllerBase
    {
        private readonly ApplicationDbContext _context;
        private readonly IWebHostEnvironment _environment;

        private const long MaxImageSize = 5 * 1024 * 1024;

        private const string UploadFolder =
            "uploads/chi-nhanh";

        public ChiNhanhController(
            ApplicationDbContext context,
            IWebHostEnvironment environment)
        {
            _context = context;
            _environment = environment;
        }

        // ==========================================
        // HÀM LẤY ĐƯỜNG DẪN THƯ MỤC ẢNH
        // ==========================================

        private string GetUploadPath()
        {
            var webRoot = _environment.WebRootPath;

            if (string.IsNullOrWhiteSpace(webRoot))
            {
                webRoot = Path.Combine(
                    _environment.ContentRootPath,
                    "wwwroot"
                );
            }

            return Path.Combine(
                webRoot,
                "uploads",
                "chi-nhanh"
            );
        }

        // ==========================================
        // KIỂM TRA ĐỊNH DẠNG ẢNH THỰC TẾ
        // ==========================================

        private static async Task<string?> ValidateImage(
            IFormFile file)
        {
            if (file.Length <= 0 || file.Length > MaxImageSize)
                return null;

            var extension = Path.GetExtension(file.FileName)
                .ToLowerInvariant();

            if (extension is not ".jpg"
                and not ".jpeg"
                and not ".png"
                and not ".webp")
            {
                return null;
            }

            var header = new byte[12];

            await using var stream = file.OpenReadStream();

            var bytesRead = await stream.ReadAsync(
                header.AsMemory(0, header.Length)
            );

            // JPEG
            if (
                extension is ".jpg" or ".jpeg" &&
                bytesRead >= 3 &&
                header[0] == 0xFF &&
                header[1] == 0xD8 &&
                header[2] == 0xFF
            )
            {
                return ".jpg";
            }

            // PNG
            if (
                extension == ".png" &&
                bytesRead >= 8 &&
                header[0] == 0x89 &&
                header[1] == 0x50 &&
                header[2] == 0x4E &&
                header[3] == 0x47 &&
                header[4] == 0x0D &&
                header[5] == 0x0A &&
                header[6] == 0x1A &&
                header[7] == 0x0A
            )
            {
                return ".png";
            }

            // WEBP
            if (
                extension == ".webp" &&
                bytesRead >= 12 &&
                header[0] == (byte)'R' &&
                header[1] == (byte)'I' &&
                header[2] == (byte)'F' &&
                header[3] == (byte)'F' &&
                header[8] == (byte)'W' &&
                header[9] == (byte)'E' &&
                header[10] == (byte)'B' &&
                header[11] == (byte)'P'
            )
            {
                return ".webp";
            }

            return null;
        }

        // ==========================================
        // GET: DANH SÁCH CHI NHÁNH
        // ==========================================

        [HttpGet]
        public async Task<ActionResult<IEnumerable<ChiNhanh>>> GetAll()
        {
            var danhSach = await _context.ChiNhanhs
                .AsNoTracking()
                .OrderBy(cn => cn.TenChiNhanh)
                .ToListAsync();

            return Ok(danhSach);
        }

        // ==========================================
        // GET: CHI TIẾT CHI NHÁNH
        // ==========================================

        [HttpGet("{id:int}")]
        public async Task<ActionResult<ChiNhanh>> GetById(int id)
        {
            var chiNhanh = await _context.ChiNhanhs
                .AsNoTracking()
                .FirstOrDefaultAsync(cn =>
                    cn.MaChiNhanh == id);

            if (chiNhanh == null)
            {
                return NotFound(new
                {
                    message = "Không tìm thấy chi nhánh."
                });
            }

            return Ok(chiNhanh);
        }

        // ==========================================
        // POST: THÊM CHI NHÁNH
        // ==========================================

        [Authorize(Roles = "ChuQuan")]
        [HttpPost]
        public async Task<ActionResult<ChiNhanh>> Create(
            ChiNhanh chiNhanh)
        {
            if (string.IsNullOrWhiteSpace(chiNhanh.TenChiNhanh))
            {
                return BadRequest(new
                {
                    message = "Tên chi nhánh không được để trống."
                });
            }

            if (string.IsNullOrWhiteSpace(chiNhanh.DiaChi))
            {
                return BadRequest(new
                {
                    message = "Địa chỉ không được để trống."
                });
            }

            chiNhanh.MaChiNhanh = 0;
            chiNhanh.AnhDaiDien = null;

            // GPS được cấu hình bằng API riêng.
            chiNhanh.ViDo = null;
            chiNhanh.KinhDo = null;
            chiNhanh.BanKinhChamCong = 100;

            chiNhanh.NgayTao = DateTime.Now;

            _context.ChiNhanhs.Add(chiNhanh);

            await _context.SaveChangesAsync();

            return CreatedAtAction(
                nameof(GetById),
                new { id = chiNhanh.MaChiNhanh },
                chiNhanh
            );
        }

        // ==========================================
        // PUT: CẬP NHẬT THÔNG TIN CHI NHÁNH
        // ==========================================

        [Authorize(Roles = "ChuQuan")]
        [HttpPut("{id:int}")]
        public async Task<IActionResult> Update(
            int id,
            ChiNhanh chiNhanh)
        {
            var existing = await _context.ChiNhanhs
                .FindAsync(id);

            if (existing == null)
            {
                return NotFound(new
                {
                    message = "Không tìm thấy chi nhánh."
                });
            }

            if (
                string.IsNullOrWhiteSpace(chiNhanh.TenChiNhanh) ||
                string.IsNullOrWhiteSpace(chiNhanh.DiaChi)
            )
            {
                return BadRequest(new
                {
                    message = "Tên chi nhánh và địa chỉ không được để trống."
                });
            }

            existing.TenChiNhanh = chiNhanh.TenChiNhanh;
            existing.DiaChi = chiNhanh.DiaChi;
            existing.SoDienThoai = chiNhanh.SoDienThoai;
            existing.TrangThai = chiNhanh.TrangThai;

            // Không ghi đè:
            // - Ảnh đại diện
            // - Tọa độ GPS
            // - Bán kính chấm công

            await _context.SaveChangesAsync();

            return Ok(existing);
        }

        // ==========================================
        // POST: TẢI ẢNH ĐẠI DIỆN CHI NHÁNH
        // ==========================================

        [Authorize(Roles = "ChuQuan")]
        [HttpPost("{id:int}/anh-dai-dien")]
        [Consumes("multipart/form-data")]
        [RequestSizeLimit(6 * 1024 * 1024)]
        public async Task<IActionResult> UploadAnhDaiDien(
            int id,
            IFormFile file)
        {
            var chiNhanh = await _context.ChiNhanhs
                .FirstOrDefaultAsync(cn =>
                    cn.MaChiNhanh == id);

            if (chiNhanh == null)
            {
                return NotFound(new
                {
                    message = "Không tìm thấy chi nhánh."
                });
            }

            if (file == null || file.Length == 0)
            {
                return BadRequest(new
                {
                    message = "Vui lòng chọn ảnh."
                });
            }

            if (file.Length > MaxImageSize)
            {
                return BadRequest(new
                {
                    message = "Ảnh không được vượt quá 5 MB."
                });
            }

            var extension = await ValidateImage(file);

            if (extension == null)
            {
                return BadRequest(new
                {
                    message = "Ảnh không hợp lệ. Chỉ chấp nhận JPG, PNG hoặc WEBP."
                });
            }

            var uploadPath = GetUploadPath();

            Directory.CreateDirectory(uploadPath);

            // Tên file ngẫu nhiên, không sử dụng tên file người dùng.
            var fileName =
                $"chinhanh_{id}_{Guid.NewGuid():N}{extension}";

            var newFilePath = Path.Combine(
                uploadPath,
                fileName
            );

            var oldImagePath = chiNhanh.AnhDaiDien;

            try
            {
                // Ghi ảnh mới trước.
                await using (var stream = new FileStream(
                    newFilePath,
                    FileMode.CreateNew,
                    FileAccess.Write,
                    FileShare.None))
                {
                    await file.CopyToAsync(stream);
                }

                // Cập nhật đường dẫn trong Database.
                chiNhanh.AnhDaiDien =
                    $"/{UploadFolder}/{fileName}";

                await _context.SaveChangesAsync();

                // Chỉ xóa ảnh cũ sau khi lưu DB thành công.
                if (!string.IsNullOrWhiteSpace(oldImagePath))
                {
                    var oldFileName =
                        Path.GetFileName(oldImagePath);

                    if (
                        !string.IsNullOrWhiteSpace(oldFileName) &&
                        oldFileName.StartsWith(
                            $"chinhanh_{id}_",
                            StringComparison.OrdinalIgnoreCase
                        )
                    )
                    {
                        var oldFullPath = Path.Combine(
                            uploadPath,
                            oldFileName
                        );

                        if (
                            System.IO.File.Exists(oldFullPath) &&
                            !string.Equals(
                                oldFullPath,
                                newFilePath,
                                StringComparison.OrdinalIgnoreCase
                            )
                        )
                        {
                            try
                            {
                                System.IO.File.Delete(oldFullPath);
                            }
                            catch (IOException)
                            {
                                // Không ảnh hưởng ảnh mới đã lưu.
                            }
                        }
                    }
                }

                return Ok(new
                {
                    message = "Tải ảnh chi nhánh thành công.",
                    maChiNhanh = chiNhanh.MaChiNhanh,
                    tenChiNhanh = chiNhanh.TenChiNhanh,
                    anhDaiDien = chiNhanh.AnhDaiDien
                });
            }
            catch
            {
                // Nếu có lỗi, xóa ảnh mới chưa được ghi nhận.
                if (System.IO.File.Exists(newFilePath))
                {
                    try
                    {
                        System.IO.File.Delete(newFilePath);
                    }
                    catch (IOException)
                    {
                        // Giữ nguyên lỗi ban đầu.
                    }
                }

                throw;
            }
        }

        // ==========================================
        // DELETE: XÓA ẢNH ĐẠI DIỆN
        // ==========================================

        [Authorize(Roles = "ChuQuan")]
        [HttpDelete("{id:int}/anh-dai-dien")]
        public async Task<IActionResult> XoaAnhDaiDien(int id)
        {
            var chiNhanh = await _context.ChiNhanhs
                .FirstOrDefaultAsync(cn =>
                    cn.MaChiNhanh == id);

            if (chiNhanh == null)
            {
                return NotFound(new
                {
                    message = "Không tìm thấy chi nhánh."
                });
            }

            if (string.IsNullOrWhiteSpace(chiNhanh.AnhDaiDien))
            {
                return BadRequest(new
                {
                    message = "Chi nhánh chưa có ảnh đại diện."
                });
            }

            var oldImagePath = chiNhanh.AnhDaiDien;

            chiNhanh.AnhDaiDien = null;

            await _context.SaveChangesAsync();

            var oldFileName = Path.GetFileName(oldImagePath);

            if (
                !string.IsNullOrWhiteSpace(oldFileName) &&
                oldFileName.StartsWith(
                    $"chinhanh_{id}_",
                    StringComparison.OrdinalIgnoreCase
                )
            )
            {
                var oldFullPath = Path.Combine(
                    GetUploadPath(),
                    oldFileName
                );

                if (System.IO.File.Exists(oldFullPath))
                {
                    try
                    {
                        System.IO.File.Delete(oldFullPath);
                    }
                    catch (IOException)
                    {
                        // DB đã cập nhật; có thể dọn file sau.
                    }
                }
            }

            return Ok(new
            {
                message = "Đã xóa ảnh đại diện chi nhánh.",
                maChiNhanh = id
            });
        }

        // ==========================================
        // PATCH: CẬP NHẬT TRẠNG THÁI
        // ==========================================

        [Authorize(Roles = "ChuQuan")]
        [HttpPatch("{id:int}/trang-thai")]
        public async Task<IActionResult> UpdateTrangThai(
            int id,
            [FromBody] bool trangThai)
        {
            var chiNhanh = await _context.ChiNhanhs
                .FindAsync(id);

            if (chiNhanh == null)
            {
                return NotFound(new
                {
                    message = "Không tìm thấy chi nhánh."
                });
            }

            chiNhanh.TrangThai = trangThai;

            await _context.SaveChangesAsync();

            return Ok(chiNhanh);
        }

        // ==========================================
        // PATCH: CẤU HÌNH GPS CHẤM CÔNG
        // ==========================================

        [Authorize(Roles = "ChuQuan")]
        [HttpPatch("{id:int}/vi-tri-cham-cong")]
        public async Task<IActionResult> CapNhatViTriChamCong(
            int id,
            [FromBody] CauHinhViTriChamCongDTO dto)
        {
            var chiNhanh = await _context.ChiNhanhs
                .FindAsync(id);

            if (chiNhanh == null)
            {
                return NotFound(new
                {
                    message = "Không tìm thấy chi nhánh."
                });
            }

            if (
                !dto.ViDo.HasValue ||
                !dto.KinhDo.HasValue ||
                !double.IsFinite(dto.ViDo.Value) ||
                !double.IsFinite(dto.KinhDo.Value)
            )
            {
                return BadRequest(new
                {
                    message = "Tọa độ GPS không hợp lệ."
                });
            }

            if (dto.ViDo == 0 && dto.KinhDo == 0)
            {
                return BadRequest(new
                {
                    message = "Vui lòng nhập tọa độ thực tế của nhà hàng."
                });
            }

            chiNhanh.ViDo = dto.ViDo;
            chiNhanh.KinhDo = dto.KinhDo;
            chiNhanh.BanKinhChamCong = dto.BanKinhChamCong;

            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "Cập nhật vị trí chấm công thành công.",
                chiNhanh.MaChiNhanh,
                chiNhanh.TenChiNhanh,
                chiNhanh.ViDo,
                chiNhanh.KinhDo,
                chiNhanh.BanKinhChamCong
            });
        }
    }
}
