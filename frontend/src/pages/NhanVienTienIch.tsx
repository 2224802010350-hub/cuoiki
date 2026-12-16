import { useEffect, useState } from "react";
import "./NhanVienTienIch.css";

type Bai = {
  tieuDe: string;
  noiDung: string;
};

type Ban = {
  maNhanVienGui: number;
  maNhanVienNhan: number;
  tenNguoiGui: string;
  tenNguoiNhan: string;
  noiDung: string;
  congViecConLai: string | null;
  daNhan: boolean;
};

type Gio = {
  trangThai: string;
  hoTen?: string;
  lyDo: string;
  phanHoi: string | null;
};

function normalize(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .trim();
}

function getUsername() {
  try {
    return JSON.parse(
      localStorage.getItem("user") || "{}"
    ).tenDangNhap || "—";
  } catch {
    return "—";
  }
}

export function useNhanVienTienIch<
  TB extends Bai,
  TH extends Ban,
  TG extends Gio
>(
  tab: string,
  bai: TB[],
  ban: TH[],
  gio: TG[],
  maNhanVien?: number
) {
  const [search, setSearch] = useState("");

  const [filter, setFilter] = useState("all");

  useEffect(() => {
    setSearch("");
    setFilter("all");
  }, [tab]);

  const query = normalize(search);

  const soTay = bai.filter(item =>
    normalize(
      `${item.tieuDe} ${item.noiDung}`
    ).includes(query)
  );

  const banGiao = ban.filter(item => {
    const matchSearch = normalize(
      `${item.tenNguoiGui}
       ${item.tenNguoiNhan}
       ${item.noiDung}
       ${item.congViecConLai || ""}`
    ).includes(query);

    if (!matchSearch) {
      return false;
    }

    switch (filter) {
      case "sent":
        return item.maNhanVienGui === maNhanVien;

      case "received":
        return item.maNhanVienNhan === maNhanVien;

      case "pending":
        return !item.daNhan;

      case "done":
        return item.daNhan;

      default:
        return true;
    }
  });

  const gioCong = gio.filter(item => {
    const matchSearch = normalize(
      `${item.hoTen || ""}
       ${item.lyDo}
       ${item.phanHoi || ""}`
    ).includes(query);

    return (
      matchSearch &&
      (
        filter === "all" ||
        item.trangThai === filter
      )
    );
  });

  const show =
    tab === "so-tay" ||
    tab === "ban-giao" ||
    tab === "gio-cong";

  const total =
    tab === "so-tay"
      ? soTay.length
      : tab === "ban-giao"
        ? banGiao.length
        : gioCong.length;

  const toolbar = show ? (
    <div
      className="kg-tienich"
      data-tab={tab}
    >
      <div className="kg-tienich-controls">

        <label className="kg-tienich-search">
          <svg
            viewBox="0 0 24 24"
            width="20"
            height="20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
          >
            <circle cx="10" cy="10" r="6" />
            <path d="m15 15 6 6" />
          </svg>

          <input
            aria-label="Tìm kiếm"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder={
              tab === "so-tay"
                ? "Tìm hướng dẫn, quy trình..."
                : tab === "ban-giao"
                  ? "Tìm người nhận, nội dung..."
                  : "Tìm lý do, yêu cầu giờ công..."
            }
          />
        </label>

        {tab === "ban-giao" && (
          <select
            aria-label="Lọc bàn giao"
            value={filter}
            onChange={e => setFilter(e.target.value)}
          >
            <option value="all">Tất cả bàn giao</option>
            <option value="sent">Tôi đã gửi</option>
            <option value="received">Gửi đến tôi</option>
            <option value="pending">Chờ tiếp nhận</option>
            <option value="done">Đã tiếp nhận</option>
          </select>
        )}

        {tab === "gio-cong" && (
          <select
            aria-label="Lọc yêu cầu giờ công"
            value={filter}
            onChange={e => setFilter(e.target.value)}
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="ChoDuyet">Chờ duyệt</option>
            <option value="DaDuyet">Đã duyệt</option>
            <option value="TuChoi">Đã từ chối</option>
          </select>
        )}

        {(search || filter !== "all") && (
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setFilter("all");
            }}
          >
            Xóa bộ lọc
          </button>
        )}

      </div>

      <span className="kg-tienich-result">
        {total} kết quả
      </span>
    </div>
  ) : null;

  return {
    toolbar,
    soTay,
    banGiao,
    gioCong,
    tenDangNhap: getUsername(),
  };
}