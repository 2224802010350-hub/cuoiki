using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace RestoRevenue.API.Migrations
{
    /// <inheritdoc />
    public partial class ChoPhepChuQuanNhapHang : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AlterColumn<int>(
                name: "MaNhanVien",
                table: "PhieuNhaps",
                type: "int",
                nullable: true,
                oldClrType: typeof(int),
                oldType: "int");

            migrationBuilder.AddColumn<int>(
                name: "MaTaiKhoanNguoiTao",
                table: "PhieuNhaps",
                type: "int",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_PhieuNhaps_MaTaiKhoanNguoiTao",
                table: "PhieuNhaps",
                column: "MaTaiKhoanNguoiTao");

            migrationBuilder.AddForeignKey(
                name: "FK_PhieuNhaps_TaiKhoans_MaTaiKhoanNguoiTao",
                table: "PhieuNhaps",
                column: "MaTaiKhoanNguoiTao",
                principalTable: "TaiKhoans",
                principalColumn: "MaTaiKhoan");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_PhieuNhaps_TaiKhoans_MaTaiKhoanNguoiTao",
                table: "PhieuNhaps");

            migrationBuilder.DropIndex(
                name: "IX_PhieuNhaps_MaTaiKhoanNguoiTao",
                table: "PhieuNhaps");

            migrationBuilder.DropColumn(
                name: "MaTaiKhoanNguoiTao",
                table: "PhieuNhaps");

            migrationBuilder.AlterColumn<int>(
                name: "MaNhanVien",
                table: "PhieuNhaps",
                type: "int",
                nullable: false,
                defaultValue: 0,
                oldClrType: typeof(int),
                oldType: "int",
                oldNullable: true);
        }
    }
}
