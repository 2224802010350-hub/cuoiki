type ThongBaoNhanVien = {
  loaiThongBao: string;
  tieuDe?: string;
  maThamChieu?: number | null;
};

export function layDuongDanThongBaoNhanVien(
  item: ThongBaoNhanVien,
  vaiTro: string
): string {
  const nhanVien = vaiTro === "NhanVien";

  const quanLy = vaiTro === "QuanLyChiNhanh";

  const chuQuan = vaiTro === "ChuQuan";

  const params = new URLSearchParams();

  switch (item.loaiThongBao) {

    case "LichLamViec":

      if (!nhanVien && !quanLy) {
        return "";
      }

      params.set("tab", "lich");

      if (
        nhanVien &&
        item.tieuDe === "Nhắc đăng ký ca làm việc"
      ) {
        params.set("cheDo", "thao-tac");

        return `/khong-gian-nhan-vien?${params}`;
      }

      params.set("cheDo", "chinh-thuc");

      break;

    case "BanGiaoCa":

      if (!nhanVien && !quanLy) {
        return "";
      }

      params.set("tab", "ban-giao");

      break;

    case "SoTayNhanVien":

      if (!nhanVien && !quanLy) {
        return "";
      }

      params.set("tab", "so-tay");

      break;

    case "YeuCauGioCong":

      if (!quanLy && !chuQuan) {
        return "";
      }

      params.set("tab", "gio-cong");

      break;

    case "KetQuaGioCong":

      if (!nhanVien && !quanLy) {
        return "";
      }

      params.set("tab", "gio-cong");

      break;

    default:
      return "";
  }

  if (
    typeof item.maThamChieu === "number" &&
    item.maThamChieu > 0
  ) {
    params.set(
      "ref",
      String(item.maThamChieu)
    );
  }

  return `/khong-gian-nhan-vien?${params}`;
}