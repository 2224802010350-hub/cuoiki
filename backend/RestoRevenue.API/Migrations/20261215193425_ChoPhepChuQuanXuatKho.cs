using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace RestoRevenue.API.Migrations
{
    /// <inheritdoc />
    public partial class ChoPhepChuQuanXuatKho : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AlterColumn<int>(
                name: "MaNhanVien",
                table: "PhieuXuats",
                type: "int",
                nullable: true,
                oldClrType: typeof(int),
                oldType: "int");

            migrationBuilder.AddColumn<int>(
                name: "MaTaiKhoanNguoiTao",
                table: "PhieuXuats",
                type: "int",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_PhieuXuats_MaTaiKhoanNguoiTao",
                table: "PhieuXuats",
                column: "MaTaiKhoanNguoiTao");

            migrationBuilder.AddForeignKey(
                name: "FK_PhieuXuats_TaiKhoans_MaTaiKhoanNguoiTao",
                table: "PhieuXuats",
                column: "MaTaiKhoanNguoiTao",
                principalTable: "TaiKhoans",
                principalColumn: "MaTaiKhoan");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_PhieuXuats_TaiKhoans_MaTaiKhoanNguoiTao",
                table: "PhieuXuats");

            migrationBuilder.DropIndex(
                name: "IX_PhieuXuats_MaTaiKhoanNguoiTao",
                table: "PhieuXuats");

            migrationBuilder.DropColumn(
                name: "MaTaiKhoanNguoiTao",
                table: "PhieuXuats");

            migrationBuilder.AlterColumn<int>(
                name: "MaNhanVien",
                table: "PhieuXuats",
                type: "int",
                nullable: false,
                defaultValue: 0,
                oldClrType: typeof(int),
                oldType: "int",
                oldNullable: true);
        }
    }
}
