import { Link } from "react-router-dom";
import "./NhanVienWorkspaceLink.css";

export default function NhanVienWorkspaceLink() {
  let role = "";

  try {
    role = JSON.parse(
      localStorage.getItem("user") || "{}"
    ).vaiTro || "";
  } catch {
    return null;
  }

  if (
    !["NhanVien", "QuanLyChiNhanh", "ChuQuan"].includes(role)
  ) {
    return null;
  }

  const owner = role === "ChuQuan";
  const manager = role === "QuanLyChiNhanh";

  return (
    <Link
      className="kg-entry"
      to={`/khong-gian-nhan-vien?tab=${
        owner ? "gio-cong" : manager ? "lich" : "ho-so"
      }`}
    >
      <span className="kg-entry-icon" aria-hidden="true">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="3" y="4" width="18" height="17" rx="3" />
          <path d="M3 9h18M8 3v4M16 3v4M7 13h4m-4 4h6m2-3 2 2 3-3" />
        </svg>
      </span>

      <span className="kg-entry-text">
        <strong>
          {owner
            ? "Yêu cầu giờ công"
            : manager
              ? "Điều phối nhân viên"
              : "Không gian làm việc của tôi"}
        </strong>

        <small>
          {owner
            ? "Xem và duyệt đề xuất từ nhân viên"
            : manager
              ? "Phân ca · Sổ tay · Theo dõi bàn giao và giờ công"
              : "Hồ sơ · Thông báo · Lịch làm · Giờ công · Bàn giao · Sổ tay"}
        </small>
      </span>

      <svg
        className="kg-entry-arrow"
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        aria-hidden="true"
      >
        <path d="m9 6 6 6-6 6" />
      </svg>
    </Link>
  );
}