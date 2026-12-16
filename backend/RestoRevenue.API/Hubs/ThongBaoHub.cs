using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;

namespace RestoRevenue.API.Hubs
{
    [Authorize(Roles = "ChuQuan,QuanLyChiNhanh,NhanVien")]
    public class ThongBaoHub : Hub
    {
    }
}