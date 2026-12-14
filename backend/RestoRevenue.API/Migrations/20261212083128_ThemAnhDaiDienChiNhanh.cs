
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace RestoRevenue.API.Migrations
{
    public partial class ThemAnhDaiDienChiNhanh : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "AnhDaiDien",
                table: "ChiNhanhs",
                type: "nvarchar(500)",
                maxLength: 500,
                nullable: true);
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "AnhDaiDien",
                table: "ChiNhanhs");
        }
    }
}
