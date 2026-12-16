using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace RestoRevenue.API.Migrations
{
    /// <inheritdoc />
    public partial class AddGhiChuChenhLechCaLam : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "GhiChuChenhLech",
                table: "CaLams",
                type: "nvarchar(500)",
                maxLength: 500,
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "GhiChuChenhLech",
                table: "CaLams");
        }
    }
}
