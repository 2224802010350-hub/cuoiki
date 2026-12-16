using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace RestoRevenue.API.Migrations
{
    /// <inheritdoc />
    public partial class AddGiaoDichVnPay : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "GiaoDichVnPays",
                columns: table => new
                {
                    MaGiaoDich = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    MaDonHang = table.Column<int>(type: "int", nullable: false),
                    MaNhanVien = table.Column<int>(type: "int", nullable: false),
                    MaChiNhanh = table.Column<int>(type: "int", nullable: false),
                    MaCa = table.Column<int>(type: "int", nullable: false),
                    MaHoaDon = table.Column<int>(type: "int", nullable: true),
                    MaThamChieu = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    SoTien = table.Column<decimal>(type: "decimal(18,2)", precision: 18, scale: 2, nullable: false),
                    TrangThai = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: false, defaultValue: "ChoThanhToan"),
                    NoiDungThanhToan = table.Column<string>(type: "nvarchar(255)", maxLength: 255, nullable: true),
                    MaGiaoDichVnpay = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: true),
                    MaNganHang = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: true),
                    MaGiaoDichNganHang = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: true),
                    LoaiThe = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: true),
                    MaPhanHoi = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: true),
                    TrangThaiGiaoDich = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: true),
                    GhiChu = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                    ThoiGianTao = table.Column<DateTime>(type: "datetime2", nullable: false),
                    ThoiGianHetHan = table.Column<DateTime>(type: "datetime2", nullable: false),
                    ThoiGianThanhToan = table.Column<DateTime>(type: "datetime2", nullable: true),
                    ThoiGianCapNhat = table.Column<DateTime>(type: "datetime2", nullable: true),
                    ThoiGianNhanIpn = table.Column<DateTime>(type: "datetime2", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_GiaoDichVnPays", x => x.MaGiaoDich);
                    table.ForeignKey(
                        name: "FK_GiaoDichVnPays_CaLams_MaCa",
                        column: x => x.MaCa,
                        principalTable: "CaLams",
                        principalColumn: "MaCa",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_GiaoDichVnPays_ChiNhanhs_MaChiNhanh",
                        column: x => x.MaChiNhanh,
                        principalTable: "ChiNhanhs",
                        principalColumn: "MaChiNhanh",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_GiaoDichVnPays_DonHangs_MaDonHang",
                        column: x => x.MaDonHang,
                        principalTable: "DonHangs",
                        principalColumn: "MaDonHang",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_GiaoDichVnPays_HoaDons_MaHoaDon",
                        column: x => x.MaHoaDon,
                        principalTable: "HoaDons",
                        principalColumn: "MaHoaDon",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_GiaoDichVnPays_NhanViens_MaNhanVien",
                        column: x => x.MaNhanVien,
                        principalTable: "NhanViens",
                        principalColumn: "MaNhanVien",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_GiaoDichVnPays_MaCa",
                table: "GiaoDichVnPays",
                column: "MaCa");

            migrationBuilder.CreateIndex(
                name: "IX_GiaoDichVnPays_MaChiNhanh_ThoiGianTao",
                table: "GiaoDichVnPays",
                columns: new[] { "MaChiNhanh", "ThoiGianTao" });

            migrationBuilder.CreateIndex(
                name: "IX_GiaoDichVnPays_MaDonHang",
                table: "GiaoDichVnPays",
                column: "MaDonHang",
                unique: true,
                filter: "[TrangThai] IN ('ChoThanhToan', 'CanDoiSoat')");

            migrationBuilder.CreateIndex(
                name: "IX_GiaoDichVnPays_MaDonHang_TrangThai",
                table: "GiaoDichVnPays",
                columns: new[] { "MaDonHang", "TrangThai" });

            migrationBuilder.CreateIndex(
                name: "IX_GiaoDichVnPays_MaGiaoDichVnpay",
                table: "GiaoDichVnPays",
                column: "MaGiaoDichVnpay",
                unique: true,
                filter: "[MaGiaoDichVnpay] IS NOT NULL AND [TrangThai] = 'ThanhCong'");

            migrationBuilder.CreateIndex(
                name: "IX_GiaoDichVnPays_MaHoaDon",
                table: "GiaoDichVnPays",
                column: "MaHoaDon",
                unique: true,
                filter: "[MaHoaDon] IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_GiaoDichVnPays_MaNhanVien",
                table: "GiaoDichVnPays",
                column: "MaNhanVien");

            migrationBuilder.CreateIndex(
                name: "IX_GiaoDichVnPays_MaThamChieu",
                table: "GiaoDichVnPays",
                column: "MaThamChieu",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_GiaoDichVnPays_TrangThai_ThoiGianHetHan",
                table: "GiaoDichVnPays",
                columns: new[] { "TrangThai", "ThoiGianHetHan" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "GiaoDichVnPays");
        }
    }
}
