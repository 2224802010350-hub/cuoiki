
import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import "./Sidebar.css";

type VaiTro = "ChuQuan" | "QuanLyChiNhanh" | "NhanVien";

type User = {
  tenDangNhap?: string;
  vaiTro: VaiTro;
};

type MenuItem = {
  label: string;
  path: string;
  icon: string;
};

type MenuGroup = {
  title: string;
  items: MenuItem[];
};

function getCurrentUser(): User | null {
  try {
    const value = localStorage.getItem("user");

    if (!value) return null;

    return JSON.parse(value) as User;
  } catch {
    return null;
  }
}

const ownerGroups: MenuGroup[] = [
  {
    title: "TỔNG QUAN",
    items: [
      { label: "Dashboard", path: "/dashboard", icon: "home" },
      { label: "Doanh thu", path: "/doanh-thu", icon: "chart" },
      { label: "AI dự báo doanh thu", path: "/ai", icon: "sparkles" },
    ],
  },
  {
    title: "QUẢN LÝ NHÂN SỰ",
    items: [
      { label: "Nhân viên", path: "/nhan-vien", icon: "users" },
      { label: "Chấm công", path: "/cham-cong", icon: "clock" },
      { label: "Ca làm", path: "/ca-lam", icon: "calendar" },
      { label: "Bảng lương", path: "/bang-luong", icon: "wallet" },
    ],
  },
  {
    title: "QUẢN LÝ NHÀ HÀNG",
    items: [
      { label: "Chi nhánh", path: "/chi-nhanh", icon: "store" },
      { label: "Món ăn", path: "/quan-ly-mon-an", icon: "utensils" },
      { label: "Nguyên liệu", path: "/quan-ly-nguyen-lieu", icon: "package" },
      { label: "Định mức nguyên liệu", path: "/dinh-muc-nguyen-lieu", icon: "list" },
      { label: "Dự báo nguyên liệu", path: "/du-bao-nguyen-lieu", icon: "brain" },
    ],
  },
  {
    title: "VẬN HÀNH",
    items: [
      { label: "Bàn gọi món", path: "/ban-goi-mon", icon: "table" },
      { label: "Thanh toán", path: "/thanh-toan", icon: "credit-card" },
      { label: "Quản lý bàn", path: "/quan-ly-ban", icon: "layout" },
      { label: "Thực đơn", path: "/quan-ly-thuc-don", icon: "book" },
      { label: "Quản lý kho", path: "/quan-ly-kho", icon: "boxes" },
      { label: "Báo cáo cuối ngày", path: "/bao-cao-cuoi-ngay", icon: "file-chart" },
      { label: "Vấn đề & phản ánh", path: "/van-de", icon: "alert" },
    ],
  },
];

const managerGroups: MenuGroup[] = [
  {
    title: "TỔNG QUAN",
    items: [
      { label: "Dashboard", path: "/dashboard", icon: "home" },
    ],
  },
  {
    title: "QUẢN LÝ NHÂN SỰ",
    items: [
      { label: "Nhân viên", path: "/nhan-vien", icon: "users" },
      { label: "Chấm công", path: "/cham-cong", icon: "clock" },
      { label: "Ca làm", path: "/ca-lam", icon: "calendar" },
    ],
  },
  {
    title: "VẬN HÀNH CHI NHÁNH",
    items: [
      { label: "Bàn gọi món", path: "/ban-goi-mon", icon: "table" },
      { label: "Thanh toán", path: "/thanh-toan", icon: "credit-card" },
      { label: "Quản lý bàn", path: "/quan-ly-ban", icon: "layout" },
      { label: "Thực đơn", path: "/quan-ly-thuc-don", icon: "book" },
      { label: "Quản lý kho", path: "/quan-ly-kho", icon: "boxes" },
      { label: "Dự báo nguyên liệu", path: "/du-bao-nguyen-lieu", icon: "brain" },
      { label: "Báo cáo cuối ngày", path: "/bao-cao-cuoi-ngay", icon: "file-chart" },
      { label: "Vấn đề & phản ánh", path: "/van-de", icon: "alert" },
    ],
  },
];

const employeeGroups: MenuGroup[] = [
  {
    title: "KHÔNG GIAN LÀM VIỆC",
    items: [
      { label: "Dashboard", path: "/dashboard", icon: "home" },
      { label: "Chấm công", path: "/cham-cong", icon: "clock" },
      { label: "Ca làm", path: "/ca-lam", icon: "calendar" },
      { label: "Bàn gọi món", path: "/ban-goi-mon", icon: "table" },
      { label: "Thanh toán", path: "/thanh-toan", icon: "credit-card" },
      { label: "Vấn đề & phản ánh", path: "/van-de", icon: "alert" },
    ],
  },
];

function Icon({ name }: { name: string }) {
  const paths: Record<string, React.ReactNode> = {
    home: <><path d="m3 10 9-7 9 7" /><path d="M5 9v11h14V9" /><path d="M9 20v-7h6v7" /></>,
    chart: <><path d="M3 3v18h18" /><path d="m7 14 4-4 4 3 5-7" /></>,
    sparkles: <><path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3Z" /><path d="m19 14 1.2 2.8L23 18l-2.8 1.2L19 22l-1.2-2.8L15 18l2.8-1.2L19 14Z" /></>,
    users: <><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="10" cy="7" r="4" /><path d="M20 21v-2a4 4 0 0 0-3-3.9" /><path d="M16 3.1a4 4 0 0 1 0 7.8" /></>,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" /></>,
    wallet: <><rect x="3" y="5" width="18" height="15" rx="2" /><path d="M3 9h18M16 15h2" /></>,
    store: <><path d="M3 10h18l-2-7H5l-2 7Z" /><path d="M5 10v11h14V10M9 21v-7h6v7" /></>,
    utensils: <><path d="M3 3v7a3 3 0 0 0 6 0V3M6 3v18M18 3v18M18 3c-3 2-4 5-4 8h4" /></>,
    package: <><path d="m12 3 9 5-9 5-9-5 9-5Z" /><path d="M3 8v9l9 5 9-5V8M12 13v9" /></>,
    list: <><path d="M9 6h11M9 12h11M9 18h11" /><path d="M4 6h.01M4 12h.01M4 18h.01" /></>,
    brain: <><path d="M12 18V5a3 3 0 0 0-5.8-1 3.5 3.5 0 0 0-2 6 3.5 3.5 0 0 0 1.8 6.3A3 3 0 0 0 12 18Z" /><path d="M12 18V5a3 3 0 0 1 5.8-1 3.5 3.5 0 0 1 2 6 3.5 3.5 0 0 1-1.8 6.3A3 3 0 0 1 12 18ZM8 10h.01M16 10h.01M9 15h.01M15 15h.01" /></>,
    table: <><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M3 10h18M9 4v16M15 4v16" /></>,
    "credit-card": <><rect x="2" y="5" width="20" height="14" rx="2" /><path d="M2 10h20M6 15h4" /></>,
    layout: <><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M9 3v18M9 9h12" /></>,
    book: <><path d="M4 4h13a3 3 0 0 1 3 3v13H7a3 3 0 0 1-3-3V4Z" /><path d="M7 20V7a3 3 0 0 1 3-3M9 9h8M9 13h8" /></>,
    boxes: <><path d="m12 3 9 5-9 5-9-5 9-5Z" /><path d="m3 12 9 5 9-5M3 16l9 5 9-5M12 13v8" /></>,
    "file-chart": <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" /><path d="M14 2v6h6M8 17v-3M12 17v-6M16 17v-5" /></>,
    alert: <><path d="m12 3 10 18H2L12 3Z" /><path d="M12 9v5M12 17h.01" /></>,
  };

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name] || paths.home}
    </svg>
  );
}

export default function Sidebar() {
  const navigate = useNavigate();
  const user = getCurrentUser();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const groups =
    user?.vaiTro === "ChuQuan"
      ? ownerGroups
      : user?.vaiTro === "QuanLyChiNhanh"
        ? managerGroups
        : employeeGroups;

  const roleLabels: Record<string, string> = {
    ChuQuan: "Chủ quán",
    QuanLyChiNhanh: "Quản lý chi nhánh",
    NhanVien: "Nhân viên",
  };

  function dangXuat() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login", { replace: true });
  }

  function dongMenuMobile() {
    setMobileOpen(false);
  }

  return (
    <>
      <button
        type="button"
        className={`rr-sidebar-mobile-overlay ${mobileOpen ? "show" : ""}`}
        onClick={dongMenuMobile}
        aria-label="Đóng menu"
      />

      <aside
        className={[
          "rr-sidebar",
          collapsed ? "is-collapsed" : "",
          mobileOpen ? "is-mobile-open" : "",
        ].join(" ")}
      >
        <div className="rr-sidebar-brand">
          <div className="rr-sidebar-logo">R</div>

          {!collapsed && (
            <div className="rr-sidebar-brand-text">
              <strong>RestoRevenue <span>AI</span></strong>
              <small>RESTAURANT MANAGEMENT</small>
            </div>
          )}

          <button
            type="button"
            className="rr-sidebar-collapse"
            onClick={() => setCollapsed(x => !x)}
            title={collapsed ? "Mở rộng menu" : "Thu gọn menu"}
            aria-label="Thu gọn hoặc mở rộng menu"
          >
            <span>{collapsed ? "›" : "‹"}</span>
          </button>

          <button
            type="button"
            className="rr-sidebar-mobile-close"
            onClick={dongMenuMobile}
            aria-label="Đóng menu"
          >
            ×
          </button>
        </div>

        <div className="rr-sidebar-user">
          <div className="rr-sidebar-avatar">
            {(user?.tenDangNhap || "U").charAt(0).toUpperCase()}
          </div>

          {!collapsed && (
            <div className="rr-sidebar-user-info">
              <strong>{user?.tenDangNhap || "Người dùng"}</strong>
              <span>{roleLabels[user?.vaiTro || ""] || "Tài khoản"}</span>
            </div>
          )}
        </div>

        <nav className="rr-sidebar-nav">
          {groups.map((group, index) => (
            <div className="rr-sidebar-group" key={group.title}>
              {!collapsed && (
                <div className="rr-sidebar-group-title">
                  {group.title}
                </div>
              )}

              {index > 0 && collapsed && (
                <div className="rr-sidebar-group-divider" />
              )}

              {group.items.map(item => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.path === "/dashboard"}
                  title={collapsed ? item.label : undefined}
                  onClick={dongMenuMobile}
                  className={({ isActive }) =>
                    `rr-sidebar-link ${isActive ? "active" : ""}`
                  }
                >
                  <span className="rr-sidebar-link-icon">
                    <Icon name={item.icon} />
                  </span>

                  {!collapsed && (
                    <>
                      <span className="rr-sidebar-link-label">
                        {item.label}
                      </span>
                      <span className="rr-sidebar-link-arrow">›</span>
                    </>
                  )}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        <div className="rr-sidebar-bottom">
          <button
            type="button"
            className="rr-sidebar-dashboard"
            title={collapsed ? "Về Dashboard" : undefined}
            onClick={() => {
              navigate("/dashboard");
              dongMenuMobile();
            }}
          >
            <span className="rr-sidebar-link-icon">
              <Icon name="home" />
            </span>
            {!collapsed && <span>Về Dashboard</span>}
          </button>

          <button
            type="button"
            className="rr-sidebar-logout"
            title={collapsed ? "Đăng xuất" : undefined}
            onClick={dangXuat}
          >
            <span className="rr-sidebar-link-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M10 17l5-5-5-5M15 12H3" />
                <path d="M14 3h6a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1h-6" />
              </svg>
            </span>
            {!collapsed && <span>Đăng xuất</span>}
          </button>
        </div>
      </aside>

      <button
        type="button"
        className="rr-sidebar-mobile-toggle"
        onClick={() => setMobileOpen(true)}
        aria-label="Mở menu chức năng"
      >
        <span />
        <span />
        <span />
      </button>
    </>
  );
}
