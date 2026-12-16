using Microsoft.EntityFrameworkCore;
using RestoRevenue.API.Models;

namespace RestoRevenue.API.Data
{
    public class ApplicationDbContext : DbContext
    {
        public ApplicationDbContext(
            DbContextOptions<ApplicationDbContext> options)
            : base(options)
        {
        }

        // =====================================================
        // DBSET
        // =====================================================

        // Chi nhánh - tài khoản - nhân viên
        public DbSet<ChiNhanh> ChiNhanhs { get; set; }
        public DbSet<TaiKhoan> TaiKhoans { get; set; }
        public DbSet<NhanVien> NhanViens { get; set; }

        // Chấm công - ca làm
        public DbSet<ChamCong> ChamCongs { get; set; }
        public DbSet<CaLam> CaLams { get; set; }

        // Bàn - món ăn
        public DbSet<Ban> Bans { get; set; }
        public DbSet<DanhMucMon> DanhMucMons { get; set; }
        public DbSet<MonAn> MonAns { get; set; }
        public DbSet<MonAnChiNhanh> MonAnChiNhanhs { get; set; }

        // Đơn hàng - hóa đơn
        public DbSet<DonHang> DonHangs { get; set; }
        public DbSet<ChiTietDonHang> ChiTietDonHangs { get; set; }
        public DbSet<HoaDon> HoaDons { get; set; }

        // Thanh toán trực tuyến VNPAY
        public DbSet<GiaoDichVnPay> GiaoDichVnPays { get; set; }

        // Kho
        public DbSet<NguyenLieu> NguyenLieus { get; set; }
        public DbSet<DanhMucNguyenLieu> DanhMucNguyenLieus { get; set; }
        public DbSet<NhaCungCap> NhaCungCaps { get; set; }
        public DbSet<TonKho> TonKhos { get; set; }
        public DbSet<PhieuNhap> PhieuNhaps { get; set; }
        public DbSet<ChiTietPhieuNhap> ChiTietPhieuNhaps { get; set; }
        public DbSet<PhieuXuat> PhieuXuats { get; set; }
        public DbSet<ChiTietPhieuXuat> ChiTietPhieuXuats { get; set; }

        // Báo cáo - vấn đề - phản ánh khách hàng
        public DbSet<BaoCaoCuoiNgay> BaoCaoCuoiNgays { get; set; }
        public DbSet<VanDe> VanDes { get; set; }
        public DbSet<PhanAnhKhachHang> PhanAnhKhachHangs { get; set; }

        // Hệ thống thông báo
        public DbSet<ThongBao> ThongBaos { get; set; }

        public DbSet<NguoiNhanThongBao>
            NguoiNhanThongBaos { get; set; }

        public DbSet<CanhBaoTonKho>
            CanhBaoTonKhos { get; set; }

        // Định mức nguyên liệu
        public DbSet<DinhMucNguyenLieu>
            DinhMucNguyenLieus { get; set; }

        // Điều chỉnh lương: thưởng - phạt - hỗ trợ
        public DbSet<DieuChinhLuongNhanVien>
            DieuChinhLuongNhanViens { get; set; }

        // =====================================================
        // MODEL CONFIGURATION
        // =====================================================

        protected override void OnModelCreating(
            ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            // =====================================================
            // HỆ THỐNG THÔNG BÁO
            // =====================================================

            modelBuilder.Entity<ThongBao>()
                .HasIndex(t => t.KhoaSuKien)
                .IsUnique();

            modelBuilder.Entity<NguoiNhanThongBao>()
                .HasIndex(n => new
                {
                    n.MaThongBao,
                    n.MaTaiKhoan
                })
                .IsUnique();

            modelBuilder.Entity<NguoiNhanThongBao>()
                .HasOne(n => n.ThongBao)
                .WithMany()
                .HasForeignKey(n => n.MaThongBao)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<CanhBaoTonKho>()
                .HasIndex(c => c.MaTonKho)
                .IsUnique();

            // =====================================================
            // DANH MỤC NGUYÊN LIỆU
            // =====================================================

            modelBuilder.Entity<DanhMucNguyenLieu>()
                .HasIndex(dm => dm.TenDanhMuc)
                .IsUnique();

            modelBuilder.Entity<NguyenLieu>()
                .HasOne(nl => nl.DanhMucNguyenLieu)
                .WithMany()
                .HasForeignKey(nl => nl.MaDanhMucNguyenLieu)
                .OnDelete(DeleteBehavior.Restrict);

            // =====================================================
            // TÀI KHOẢN
            // =====================================================

            modelBuilder.Entity<TaiKhoan>()
                .HasIndex(tk => tk.TenDangNhap)
                .IsUnique();

            // =====================================================
            // NHÂN VIÊN
            // =====================================================

            modelBuilder.Entity<NhanVien>()
                .HasIndex(nv => nv.MaTaiKhoan)
                .IsUnique();

            modelBuilder.Entity<NhanVien>()
                .HasOne(nv => nv.TaiKhoan)
                .WithOne()
                .HasForeignKey<NhanVien>(nv => nv.MaTaiKhoan)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<NhanVien>()
                .HasOne(nv => nv.ChiNhanh)
                .WithMany()
                .HasForeignKey(nv => nv.MaChiNhanh)
                .OnDelete(DeleteBehavior.Restrict);

            // =====================================================
            // CHẤM CÔNG
            // =====================================================

            modelBuilder.Entity<ChamCong>()
                .HasOne(cc => cc.NhanVien)
                .WithMany()
                .HasForeignKey(cc => cc.MaNhanVien)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<ChamCong>()
                .HasOne(cc => cc.ChiNhanh)
                .WithMany()
                .HasForeignKey(cc => cc.MaChiNhanh)
                .OnDelete(DeleteBehavior.Restrict);

            // =====================================================
            // CA LÀM
            // =====================================================

            modelBuilder.Entity<CaLam>()
                .HasOne(c => c.NhanVien)
                .WithMany()
                .HasForeignKey(c => c.MaNhanVien)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<CaLam>()
                .HasOne(c => c.ChiNhanh)
                .WithMany()
                .HasForeignKey(c => c.MaChiNhanh)
                .OnDelete(DeleteBehavior.Restrict);

            // =====================================================
            // BÀN
            // =====================================================

            modelBuilder.Entity<Ban>()
                .HasOne(b => b.ChiNhanh)
                .WithMany()
                .HasForeignKey(b => b.MaChiNhanh)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<Ban>()
                .HasIndex(b => new
                {
                    b.MaChiNhanh,
                    b.TenBan
                })
                .IsUnique();

            // =====================================================
            // MÓN ĂN
            // =====================================================

            modelBuilder.Entity<MonAn>()
                .HasOne(m => m.DanhMucMon)
                .WithMany()
                .HasForeignKey(m => m.MaDanhMuc)
                .OnDelete(DeleteBehavior.Restrict);

            // =====================================================
            // MÓN ĂN - CHI NHÁNH
            // =====================================================

            modelBuilder.Entity<MonAnChiNhanh>()
                .HasOne(mc => mc.MonAn)
                .WithMany()
                .HasForeignKey(mc => mc.MaMon)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<MonAnChiNhanh>()
                .HasOne(mc => mc.ChiNhanh)
                .WithMany()
                .HasForeignKey(mc => mc.MaChiNhanh)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<MonAnChiNhanh>()
                .HasIndex(mc => new
                {
                    mc.MaMon,
                    mc.MaChiNhanh
                })
                .IsUnique();

            // =====================================================
            // ĐƠN HÀNG
            // =====================================================

            modelBuilder.Entity<DonHang>()
                .HasOne(dh => dh.Ban)
                .WithMany()
                .HasForeignKey(dh => dh.MaBan)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<DonHang>()
                .HasOne(dh => dh.NhanVien)
                .WithMany()
                .HasForeignKey(dh => dh.MaNhanVien)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<DonHang>()
                .HasOne(dh => dh.ChiNhanh)
                .WithMany()
                .HasForeignKey(dh => dh.MaChiNhanh)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<DonHang>()
                .HasOne(dh => dh.CaLam)
                .WithMany()
                .HasForeignKey(dh => dh.MaCa)
                .OnDelete(DeleteBehavior.Restrict);

            // =====================================================
            // CHI TIẾT ĐƠN HÀNG
            // =====================================================

            modelBuilder.Entity<ChiTietDonHang>()
                .HasOne(ct => ct.DonHang)
                .WithMany()
                .HasForeignKey(ct => ct.MaDonHang)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<ChiTietDonHang>()
                .HasOne(ct => ct.MonAn)
                .WithMany()
                .HasForeignKey(ct => ct.MaMon)
                .OnDelete(DeleteBehavior.Restrict);

            // =====================================================
            // HÓA ĐƠN
            // =====================================================

            modelBuilder.Entity<HoaDon>()
                .HasOne(hd => hd.DonHang)
                .WithOne()
                .HasForeignKey<HoaDon>(hd => hd.MaDonHang)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<HoaDon>()
                .HasOne(hd => hd.CaLam)
                .WithMany()
                .HasForeignKey(hd => hd.MaCa)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<HoaDon>()
                .HasIndex(hd => hd.MaDonHang)
                .IsUnique();

            // =====================================================
            // GIAO DỊCH THANH TOÁN VNPAY
            // =====================================================

            modelBuilder.Entity<GiaoDichVnPay>(entity =>
            {
                entity.ToTable("GiaoDichVnPays");

                entity.HasKey(g => g.MaGiaoDich);

                // Mã tham chiếu gửi sang VNPAY.
                entity.Property(g => g.MaThamChieu)
                    .HasMaxLength(100)
                    .IsRequired();

                entity.HasIndex(g => g.MaThamChieu)
                    .IsUnique();

                // Số tiền được tính từ Backend.
                entity.Property(g => g.SoTien)
                    .HasPrecision(18, 2);

                entity.Property(g => g.TrangThai)
                    .HasMaxLength(30)
                    .IsRequired()
                    .HasDefaultValue("ChoThanhToan");

                entity.Property(g => g.NoiDungThanhToan)
                    .HasMaxLength(255);

                entity.Property(g => g.MaGiaoDichVnpay)
                    .HasMaxLength(100);

                entity.Property(g => g.MaNganHang)
                    .HasMaxLength(50);

                entity.Property(g => g.MaGiaoDichNganHang)
                    .HasMaxLength(100);

                entity.Property(g => g.LoaiThe)
                    .HasMaxLength(30);

                entity.Property(g => g.MaPhanHoi)
                    .HasMaxLength(10);

                entity.Property(g => g.TrangThaiGiaoDich)
                    .HasMaxLength(10);

                entity.Property(g => g.GhiChu)
                    .HasMaxLength(500);

                // Tìm kiếm lịch sử giao dịch theo đơn hàng.
                entity.HasIndex(g => new
                {
                    g.MaDonHang,
                    g.TrangThai
                });

                // Mỗi đơn chỉ được có một giao dịch
                // đang chờ hoặc cần đối soát.
                entity.HasIndex(g => g.MaDonHang)
                    .IsUnique()
                    .HasFilter(
                        "[TrangThai] IN " +
                        "('ChoThanhToan', 'CanDoiSoat')"
                    );

                // Một giao dịch thành công chỉ được
                // liên kết với một hóa đơn.
                entity.HasIndex(g => g.MaHoaDon)
                    .IsUnique()
                    .HasFilter("[MaHoaDon] IS NOT NULL");

                // Không trùng mã giao dịch thành công
                // do VNPAY cung cấp.
                entity.HasIndex(g => g.MaGiaoDichVnpay)
                    .IsUnique()
                    .HasFilter(
                        "[MaGiaoDichVnpay] IS NOT NULL " +
                        "AND [TrangThai] = 'ThanhCong'"
                    );

                // Hỗ trợ thống kê theo chi nhánh.
                entity.HasIndex(g => new
                {
                    g.MaChiNhanh,
                    g.ThoiGianTao
                });

                // Hỗ trợ truy vấn giao dịch chờ xử lý.
                entity.HasIndex(g => new
                {
                    g.TrangThai,
                    g.ThoiGianHetHan
                });

                // Liên kết đơn hàng.
                entity.HasOne(g => g.DonHang)
                    .WithMany()
                    .HasForeignKey(g => g.MaDonHang)
                    .OnDelete(DeleteBehavior.Restrict);

                // Nhân viên thực hiện thanh toán.
                entity.HasOne(g => g.NhanVien)
                    .WithMany()
                    .HasForeignKey(g => g.MaNhanVien)
                    .OnDelete(DeleteBehavior.Restrict);

                // Chi nhánh thanh toán.
                entity.HasOne(g => g.ChiNhanh)
                    .WithMany()
                    .HasForeignKey(g => g.MaChiNhanh)
                    .OnDelete(DeleteBehavior.Restrict);

                // Ca làm thực hiện thanh toán.
                entity.HasOne(g => g.CaLam)
                    .WithMany()
                    .HasForeignKey(g => g.MaCa)
                    .OnDelete(DeleteBehavior.Restrict);

                // Hóa đơn được tạo sau khi IPN thành công.
                entity.HasOne(g => g.HoaDon)
                    .WithMany()
                    .HasForeignKey(g => g.MaHoaDon)
                    .OnDelete(DeleteBehavior.Restrict);
            });

            // =====================================================
            // TỒN KHO
            // =====================================================

            modelBuilder.Entity<TonKho>()
                .HasOne(tk => tk.NguyenLieu)
                .WithMany()
                .HasForeignKey(tk => tk.MaNguyenLieu)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<TonKho>()
                .HasOne(tk => tk.ChiNhanh)
                .WithMany()
                .HasForeignKey(tk => tk.MaChiNhanh)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<TonKho>()
                .HasIndex(tk => new
                {
                    tk.MaNguyenLieu,
                    tk.MaChiNhanh
                })
                .IsUnique();

            // =====================================================
            // PHIẾU NHẬP
            // =====================================================

            modelBuilder.Entity<PhieuNhap>()
                .HasOne(pn => pn.NhaCungCap)
                .WithMany()
                .HasForeignKey(pn => pn.MaNhaCungCap)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<PhieuNhap>()
                .HasOne(pn => pn.ChiNhanh)
                .WithMany()
                .HasForeignKey(pn => pn.MaChiNhanh)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<PhieuNhap>()
                .HasOne(pn => pn.NhanVien)
                .WithMany()
                .HasForeignKey(pn => pn.MaNhanVien)
                .OnDelete(DeleteBehavior.Restrict);

            // =====================================================
            // CHI TIẾT PHIẾU NHẬP
            // =====================================================

            modelBuilder.Entity<ChiTietPhieuNhap>()
                .HasOne(ct => ct.PhieuNhap)
                .WithMany()
                .HasForeignKey(ct => ct.MaPhieuNhap)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<ChiTietPhieuNhap>()
                .HasOne(ct => ct.NguyenLieu)
                .WithMany()
                .HasForeignKey(ct => ct.MaNguyenLieu)
                .OnDelete(DeleteBehavior.Restrict);

            // =====================================================
            // PHIẾU XUẤT
            // =====================================================

            modelBuilder.Entity<PhieuXuat>()
                .HasOne(px => px.ChiNhanh)
                .WithMany()
                .HasForeignKey(px => px.MaChiNhanh)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<PhieuXuat>()
                .HasOne(px => px.NhanVien)
                .WithMany()
                .HasForeignKey(px => px.MaNhanVien)
                .OnDelete(DeleteBehavior.Restrict);

            // =====================================================
            // CHI TIẾT PHIẾU XUẤT
            // =====================================================

            modelBuilder.Entity<ChiTietPhieuXuat>()
                .HasOne(ct => ct.PhieuXuat)
                .WithMany()
                .HasForeignKey(ct => ct.MaPhieuXuat)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<ChiTietPhieuXuat>()
                .HasOne(ct => ct.NguyenLieu)
                .WithMany()
                .HasForeignKey(ct => ct.MaNguyenLieu)
                .OnDelete(DeleteBehavior.Restrict);

            // =====================================================
            // BÁO CÁO CUỐI NGÀY
            // =====================================================

            modelBuilder.Entity<BaoCaoCuoiNgay>()
                .HasOne(bc => bc.ChiNhanh)
                .WithMany()
                .HasForeignKey(bc => bc.MaChiNhanh)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<BaoCaoCuoiNgay>()
                .HasOne(bc => bc.NhanVien)
                .WithMany()
                .HasForeignKey(bc => bc.MaNhanVien)
                .OnDelete(DeleteBehavior.Restrict);

            // =====================================================
            // VẤN ĐỀ
            // =====================================================

            modelBuilder.Entity<VanDe>()
                .HasOne(vd => vd.ChiNhanh)
                .WithMany()
                .HasForeignKey(vd => vd.MaChiNhanh)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<VanDe>()
                .HasOne(vd => vd.NhanVien)
                .WithMany()
                .HasForeignKey(vd => vd.MaNhanVien)
                .OnDelete(DeleteBehavior.Restrict);

            // =====================================================
            // PHẢN ÁNH KHÁCH HÀNG
            // =====================================================

            modelBuilder.Entity<PhanAnhKhachHang>()
                .HasOne(pa => pa.ChiNhanh)
                .WithMany()
                .HasForeignKey(pa => pa.MaChiNhanh)
                .OnDelete(DeleteBehavior.Restrict);

            // =====================================================
            // ĐỊNH MỨC NGUYÊN LIỆU
            // =====================================================

            modelBuilder.Entity<DinhMucNguyenLieu>(entity =>
            {
                entity.ToTable("DinhMucNguyenLieus");

                entity.HasIndex(d => new
                {
                    d.MaMon,
                    d.MaNguyenLieu
                }).IsUnique();

                entity.Property(d => d.SoLuong)
                    .HasPrecision(18, 4);

                entity.HasOne(d => d.MonAn)
                    .WithMany()
                    .HasForeignKey(d => d.MaMon)
                    .OnDelete(DeleteBehavior.Restrict);

                entity.HasOne(d => d.NguyenLieu)
                    .WithMany()
                    .HasForeignKey(d => d.MaNguyenLieu)
                    .OnDelete(DeleteBehavior.Restrict);
            });

            // =====================================================
            // ĐIỀU CHỈNH LƯƠNG NHÂN VIÊN
            // =====================================================

            modelBuilder.Entity<DieuChinhLuongNhanVien>(entity =>
            {
                entity.ToTable("DieuChinhLuongNhanViens");

                entity.HasKey(x => x.MaDieuChinh);

                entity.Property(x => x.LoaiKhoan)
                    .HasMaxLength(20)
                    .IsRequired();

                entity.Property(x => x.SoTien)
                    .HasPrecision(18, 2);

                entity.Property(x => x.NoiDung)
                    .HasMaxLength(500)
                    .IsRequired();

                entity.HasIndex(x => new
                {
                    x.MaNhanVien,
                    x.Thang,
                    x.Nam
                });

                entity.HasOne(x => x.NhanVien)
                    .WithMany()
                    .HasForeignKey(x => x.MaNhanVien)
                    .OnDelete(DeleteBehavior.Restrict);
            });
        }
    }
}