import { useEffect, useState } from "react";

import {
  NavLink,
  useLocation,
  useNavigate,
} from "react-router-dom";

import ThongBao from "./ThongBao";

import "./Sidebar.css";

// ==============================================
// TYPES
// ==============================================

type VaiTro =
  | "ChuQuan"
  | "QuanLyChiNhanh"
  | "NhanVien";

type User = {
  maTaiKhoan?: number;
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

// ==============================================
// USER
// ==============================================

function getCurrentUser(): User | null {
  try {
    return JSON.parse(
      localStorage.getItem("user") || "null"
    );

  } catch {
    return null;
  }
}

const roleLabels: Record<VaiTro, string> = {
  ChuQuan: "Chủ quán",
  QuanLyChiNhanh: "Quản lý chi nhánh",
  NhanVien: "Nhân viên",
};

// ==============================================
// MENU CHỦ QUÁN
// ==============================================

const ownerGroups: MenuGroup[] = [
  {
    title: "Tổng quan",

    items: [
      {
        label: "Dashboard",
        path: "/dashboard",
        icon: "home",
      },
      {
        label: "Doanh thu",
        path: "/doanh-thu",
        icon: "chart",
      },
    ],
  },

  {
    title: "Trợ lý AI",

    items: [
      {
        label: "AI doanh thu & vận hành",
        path: "/ai",
        icon: "sparkles",
      },
      {
        label: "AI nguyên liệu",
        path: "/du-bao-nguyen-lieu",
        icon: "brain",
      },
    ],
  },

  {
    title: "Nhân sự & tiền lương",

    items: [
      {
        label: "Nội quy & đào tạo",
        path: "/so-tay-nhan-vien",
        icon: "book",
      },
      {
        label: "Nhân viên",
        path: "/nhan-vien",
        icon: "users",
      },
      {"label":"Yêu cầu giờ công","path":"/khong-gian-nhan-vien?tab=gio-cong","icon":"clock"},
      {
        label: "Chấm công",
        path: "/cham-cong",
        icon: "clock",
      },
      {
        label: "Ca làm",
        path: "/ca-lam",
        icon: "calendar",
      },
      {
  label: "Quản lý kho",
  path: "/quan-ly-kho",
  icon: "boxes",
},
      {
        label: "Bảng lương",
        path: "/bang-luong",
        icon: "wallet",
      },
    ],
  },

  {
    title: "Quản trị nhà hàng",

    items: [
      {
        label: "Chi nhánh",
        path: "/chi-nhanh",
        icon: "store",
      },
      {
        label: "Món ăn",
        path: "/quan-ly-mon-an",
        icon: "utensils",
      },
      {
        label: "Nguyên liệu",
        path: "/quan-ly-nguyen-lieu",
        icon: "package",
      },
      {
        label: "Định mức nguyên liệu",
        path: "/dinh-muc-nguyen-lieu",
        icon: "list",
      },
    ],
  },
];

// ==============================================
// MENU QUẢN LÝ
// ==============================================

const managerGroups: MenuGroup[] = [
  {
    title: "Tổng quan",

    items: [
      {
        label: "Dashboard",
        path: "/dashboard",
        icon: "home",
      },
    ],
  },

  {
    title: "Nhân sự",

    items: [
      {
        label: "Sổ tay nhân viên",
        path: "/so-tay-nhan-vien",
        icon: "book",
      },
      {
        label: "Nhân viên",
        path: "/nhan-vien",
        icon: "users",
      },
      {"label":"Không gian nhân viên","path":"/khong-gian-nhan-vien?tab=lich&cheDo=thao-tac","icon":"users"},
      {
        label: "Chấm công",
        path: "/cham-cong",
        icon: "clock",
      },
      {
        label: "Ca làm",
        path: "/ca-lam",
        icon: "calendar",
      },
    ],
  },

  {
    title: "Kho & nguyên liệu",

    items: [
      {
        label: "AI nguyên liệu",
        path: "/du-bao-nguyen-lieu",
        icon: "brain",
      },
      {
        label: "Kho & nhập xuất",
        path: "/quan-ly-kho",
        icon: "boxes",
      },
    ],
  },

  {
    title: "Vận hành nhà hàng",

    items: [
      {
        label: "Bàn gọi món",
        path: "/ban-goi-mon",
        icon: "table",
      },
      {
        label: "Thanh toán",
        path: "/thanh-toan",
        icon: "credit-card",
      },
      {
        label: "Quản lý bàn",
        path: "/quan-ly-ban",
        icon: "layout",
      },
      {
        label: "Thực đơn chi nhánh",
        path: "/quan-ly-thuc-don",
        icon: "book",
      },
    ],
  },

  {
    title: "Báo cáo",

    items: [
      {
        label: "Báo cáo cuối ngày",
        path: "/bao-cao-cuoi-ngay",
        icon: "file-chart",
      },
      {
        label: "Vấn đề & phản ánh",
        path: "/van-de",
        icon: "alert",
      },
    ],
  },
];

// ==============================================
// MENU NHÂN VIÊN
// ==============================================

const employeeGroups: MenuGroup[] = [
  {
    title: "Không gian làm việc",

    items: [
      {
        label: "Sổ tay nhân viên",
        path: "/so-tay-nhan-vien",
        icon: "book",
      },
      {
        label: "Dashboard",
        path: "/dashboard",
        icon: "home",
      },
      {"label":"Không gian của tôi","path":"/khong-gian-nhan-vien","icon":"users"},
      {
        label: "Chấm công",
        path: "/cham-cong",
        icon: "clock",
      },
      {
        label: "Ca làm",
        path: "/ca-lam",
        icon: "calendar",
      },
    ],
  },

  {
    title: "Phục vụ nhà hàng",

    items: [
      {
        label: "Bàn gọi món",
        path: "/ban-goi-mon",
        icon: "table",
      },
      {
        label: "Thanh toán",
        path: "/thanh-toan",
        icon: "credit-card",
      },
      {
        label: "Vấn đề & phản ánh",
        path: "/van-de",
        icon: "alert",
      },
    ],
  },
];

const menus: Record<VaiTro, MenuGroup[]> = {
  ChuQuan: ownerGroups,
  QuanLyChiNhanh: managerGroups,
  NhanVien: employeeGroups,
};

// ==============================================
// ICONS
// ==============================================

function Icon({ name }: { name: string }) {
  const paths: Record<string, string> = {
    home:
      "M3 10l9-7 9 7M5 9v12h14V9M9 21v-8h6v8",

    chart:
      "M3 3v18h18M7 15l5-5 4 3 5-7",

    sparkles:
      "m12 2 2.8 7.2L22 12l-7.2 2.8L12 22l-2.8-7.2L2 12l7.2-2.8Z",

    users:
      "M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M14 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM22 21v-2a4 4 0 0 0-3-4M17 3a4 4 0 0 1 0 8",

    clock:
      "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 7v5l3 2",

    calendar:
      "M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM8 3v4M16 3v4M3 10h18",

    wallet:
      "M3 5h18v15H3ZM3 9h18M16 15h2",

    store:
      "M3 10l2-7h14l2 7ZM5 10v11h14V10M9 21v-7h6v7",

    utensils:
      "M3 3v7a3 3 0 0 0 6 0V3M6 3v18M18 3v18M18 3c-3 2-4 5-4 8h4",

    package:
      "m12 3 9 5v9l-9 5-9-5V8ZM3 8l9 5 9-5M12 13v9",

    list:
      "M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01",

    brain:
      "M12 18V5a3 3 0 0 0-5.8-1 3.5 3.5 0 0 0-2 6 3.5 3.5 0 0 0 1.8 6.3A3 3 0 0 0 12 18ZM12 18V5a3 3 0 0 1 5.8-1 3.5 3.5 0 0 1 2 6 3.5 3.5 0 0 1-1.8 6.3A3 3 0 0 1 12 18Z",

    boxes:
      "m12 3 9 5-9 5-9-5 9-5ZM3 12l9 5 9-5M3 16l9 5 9-5",

    table:
      "M3 4h18v16H3ZM3 10h18M9 4v16M15 4v16",

    "credit-card":
      "M2 5h20v14H2ZM2 10h20M6 15h4",

    layout:
      "M3 3h18v18H3ZM9 3v18M9 9h12",

    book:
      "M4 4h13a3 3 0 0 1 3 3v13H7a3 3 0 0 1-3-3ZM8 4v16M11 9h6M11 13h6",

    "file-chart":
      "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8ZM14 2v6h6M8 17v-3M12 17v-6M16 17v-5",

    alert:
      "m12 3 10 18H2ZM12 9v5M12 17v.01",

    chevron:
      "m9 18 6-6-6-6",

    panel:
      "M3 3h18v18H3ZM9 3v18M16 9l-3 3 3 3",

    menu:
      "M4 6h16M4 12h16M4 18h16",

    close:
      "m6 6 12 12M18 6 6 18",

    logout:
      "M10 17l5-5-5-5M15 12H3M14 3h7v18h-7",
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
      <path d={paths[name] || paths.home} />
    </svg>
  );
}

// ==============================================
// SIDEBAR
// ==============================================

export default function Sidebar() {
  const navigate = useNavigate();

  const location = useLocation();

  const user = getCurrentUser();

  const groups = user?.vaiTro
    ? menus[user.vaiTro] || []
    : [];

  const [collapsed, setCollapsed] =
    useState(
      () =>
        localStorage.getItem(
          "rr-sidebar-collapsed"
        ) === "true"
    );

  const [mobileOpen, setMobileOpen] =
    useState(false);

  const [closedGroups, setClosedGroups] =
    useState<Record<string, boolean>>({});

  const activeGroup = groups.find(group =>
    group.items.some(
      item =>
        location.pathname === item.path ||
        location.pathname.startsWith(
          `${item.path}/`
        )
    )
  )?.title;

  useEffect(() => {
    if (activeGroup) {
      setClosedGroups(old => ({
        ...old,
        [activeGroup]: false,
      }));
    }
  }, [activeGroup]);

  useEffect(() => {
    localStorage.setItem(
      "rr-sidebar-collapsed",
      String(collapsed)
    );
  }, [collapsed]);

  useEffect(() => {
    if (!mobileOpen) return;

    function handleEscape(
      event: KeyboardEvent
    ) {
      if (event.key === "Escape") {
        setMobileOpen(false);
      }
    }

    window.addEventListener(
      "keydown",
      handleEscape
    );

    return () => {
      window.removeEventListener(
        "keydown",
        handleEscape
      );
    };
  }, [mobileOpen]);

  function closeMobile() {
    setMobileOpen(false);
  }

  function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    navigate("/login", {
      replace: true,
    });
  }

  return (
    <>
      <button
        type="button"
        className={`rr-sidebar-mobile-overlay ${
          mobileOpen ? "show" : ""
        }`}
        onClick={closeMobile}
        aria-label="Đóng menu"
      />

      <aside
        id="rr-sidebar"
        className={[
          "rr-sidebar",
          collapsed ? "is-collapsed" : "",
          mobileOpen ? "is-mobile-open" : "",
        ].join(" ")}
      >
        {/* BRAND */}

        <div className="rr-sidebar-brand">

          <div className="rr-sidebar-logo">
            R
          </div>

          <div className="rr-sidebar-brand-text">

            <strong>
              RestoRevenue <span>AI</span>
            </strong>

            <small>Quản trị nhà hàng</small>

          </div>

          <button
            type="button"
            className="rr-sidebar-collapse"
            onClick={() =>
              setCollapsed(v => !v)
            }
            aria-label={
              collapsed
                ? "Mở rộng menu"
                : "Thu gọn menu"
            }
            title={
              collapsed
                ? "Mở rộng"
                : "Thu gọn"
            }
          >
            <Icon name="panel" />
          </button>

          <button
            type="button"
            className="rr-sidebar-mobile-close"
            onClick={closeMobile}
            aria-label="Đóng menu"
          >
            <Icon name="close" />
          </button>

        </div>

        {/* USER */}

        <div className="rr-sidebar-workspace">

          <div className="rr-sidebar-user">

            <div className="rr-sidebar-avatar">
              {(user?.tenDangNhap || "U")
                .charAt(0)
                .toUpperCase()}
            </div>

            <div className="rr-sidebar-user-info">

              <strong>
                {user?.tenDangNhap || "Người dùng"}
              </strong>

              <span>
                {user?.vaiTro
                  ? roleLabels[user.vaiTro]
                  : "Tài khoản"}
              </span>

            </div>
          </div>

          {/* SỬ DỤNG COMPONENT THÔNG BÁO CHUNG */}

          {user && (
            <ThongBao
              vaiTro={user.vaiTro}
              variant="sidebar"
              onNavigate={closeMobile}
            />
          )}

        </div>

        {/* MENU */}

        <nav
          className="rr-sidebar-nav"
          aria-label="Điều hướng chức năng"
        >
          {groups.map(group => {
            const isClosed =
              closedGroups[group.title] === true;

            return (
              <div
                key={group.title}
                className={`rr-sidebar-group ${
                  isClosed
                    ? "group-closed"
                    : ""
                }`}
              >
                <button
                  type="button"
                  className="rr-sidebar-group-title"
                  aria-expanded={!isClosed}
                  onClick={() => {
                    setClosedGroups(old => ({
                      ...old,

                      [group.title]: !isClosed,
                    }));
                  }}
                >
                  <span>{group.title}</span>

                  <Icon name="chevron" />

                </button>

                <div className="rr-sidebar-group-items">

                  {group.items.map(item => (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      end={
                        item.path === "/dashboard"
                      }
                      title={item.label}
                      aria-label={item.label}
                      onClick={closeMobile}
                      className={({ isActive }) =>
                        `rr-sidebar-link ${
                          isActive
                            ? "active"
                            : ""
                        }`
                      }
                    >
                      <span className="rr-sidebar-link-icon">

                        <Icon name={item.icon} />

                      </span>

                      <span className="rr-sidebar-link-label">
                        {item.label}
                      </span>

                      <span className="rr-sidebar-link-arrow">

                        <Icon name="chevron" />

                      </span>

                    </NavLink>
                  ))}

                </div>

              </div>
            );
          })}
        </nav>

        {/* LOGOUT */}

        <div className="rr-sidebar-bottom">

          <button
            type="button"
            className="rr-sidebar-logout"
            onClick={logout}
            title="Đăng xuất"
          >
            <span className="rr-sidebar-link-icon">

              <Icon name="logout" />

            </span>

            <span className="rr-sidebar-link-label">
              Đăng xuất
            </span>

          </button>

        </div>

      </aside>

      {/* MOBILE TOGGLE */}

      <button
        type="button"
        className="rr-sidebar-mobile-toggle"
        onClick={() => setMobileOpen(true)}
        aria-controls="rr-sidebar"
        aria-expanded={mobileOpen}
        aria-label="Mở menu chức năng"
      >
        <Icon name="menu" />
      </button>
    </>
  );
}