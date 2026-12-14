using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace RestoRevenue.API.Migrations
{
    /// <inheritdoc />
    public partial class AddChamCongAndCaLam : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "CaLams",
                columns: table => new
                {
                    MaCa = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    MaNhanVien = table.Column<int>(type: "int", nullable: false),
                    MaChiNhanh = table.Column<int>(type: "int", nullable: false),
                    ThoiGianMo = table.Column<DateTime>(type: "datetime2", nullable: false),
                    ThoiGianDong = table.Column<DateTime>(type: "datetime2", nullable: true),
                    TienDauCa = table.Column<decimal>(type: "decimal(18,2)", nullable: false),
                    TienCuoiCa = table.Column<decimal>(type: "decimal(18,2)", nullable: true),
                    TongDoanhThu = table.Column<decimal>(type: "decimal(18,2)", nullable: false),
                    TrangThai = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_CaLams", x => x.MaCa);
                    table.ForeignKey(
                        name: "FK_CaLams_ChiNhanhs_MaChiNhanh",
                        column: x => x.MaChiNhanh,
                        principalTable: "ChiNhanhs",
                        principalColumn: "MaChiNhanh",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_CaLams_NhanViens_MaNhanVien",
                        column: x => x.MaNhanVien,
                        principalTable: "NhanViens",
                        principalColumn: "MaNhanVien",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "ChamCongs",
                columns: table => new
                {
                    MaChamCong = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    MaNhanVien = table.Column<int>(type: "int", nullable: false),
                    MaChiNhanh = table.Column<int>(type: "int", nullable: false),
                    ThoiGian = table.Column<DateTime>(type: "datetime2", nullable: false),
                    LoaiChamCong = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    HinhAnh = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                    ViDo = table.Column<double>(type: "float", nullable: true),
                    KinhDo = table.Column<double>(type: "float", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ChamCongs", x => x.MaChamCong);
                    table.ForeignKey(
                        name: "FK_ChamCongs_ChiNhanhs_MaChiNhanh",
                        column: x => x.MaChiNhanh,
                        principalTable: "ChiNhanhs",
                        principalColumn: "MaChiNhanh",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_ChamCongs_NhanViens_MaNhanVien",
                        column: x => x.MaNhanVien,
                        principalTable: "NhanViens",
                        principalColumn: "MaNhanVien",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_CaLams_MaChiNhanh",
                table: "CaLams",
                column: "MaChiNhanh");

            migrationBuilder.CreateIndex(
                name: "IX_CaLams_MaNhanVien",
                table: "CaLams",
                column: "MaNhanVien");

            migrationBuilder.CreateIndex(
                name: "IX_ChamCongs_MaChiNhanh",
                table: "ChamCongs",
                column: "MaChiNhanh");

            migrationBuilder.CreateIndex(
                name: "IX_ChamCongs_MaNhanVien",
                table: "ChamCongs",
                column: "MaNhanVien");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "CaLams");

            migrationBuilder.DropTable(
                name: "ChamCongs");
        }
    }
}
