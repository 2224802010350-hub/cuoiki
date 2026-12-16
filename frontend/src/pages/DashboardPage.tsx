import { useNavigate } from "react-router-dom";
import type { CSSProperties } from "react";
import "./DashboardPage.css";
import ThongBao from "../components/ThongBao";

type User = {
  maTaiKhoan: number;
  tenDangNhap: string;
  vaiTro: string;
  trangThai: boolean;
};

type MenuItem = {
  title: string;
  description: string;
  path: string;
  icon: number;
  ai?: boolean;
};

// ==========================================
// MENU CHỦ QUÁN
// ==========================================

const ownerMenus: MenuItem[] = [
  {
    title: "Nội quy & đào tạo",
    description: "Quản lý nội quy, phúc lợi và tài liệu đào tạo nhân viên.",
    path: "/so-tay-nhan-vien",
    icon: 3,
  },
  {
    title: "Chi nhánh",
    description: "Quản lý các chi nhánh trong hệ thống.",
    path: "/chi-nhanh",
    icon: 0,
  },
  {
    title: "Tài khoản & nhân viên",
    description: "Quản lý tài khoản và nhân sự toàn hệ thống.",
    path: "/nhan-vien",
    icon: 3,
  },
  {
    title: "Quản lý chấm công",
    description: "Theo dõi giờ vào – ra, hình ảnh và cấu hình GPS.",
    path: "/cham-cong",
    icon: 2,
  },
  {
    title: "Quản lý bảng lương",
    description: "Tự động tính giờ công, quản lý mức lương, tiền thưởng và chốt lương tháng.",
    path: "/bang-luong",
    icon: 6,
  },
  {
    title: "Món ăn & danh mục",
    description: "Quản lý thực đơn và giá bán toàn chuỗi.",
    path: "/quan-ly-mon-an",
    icon: 4,
  },
  {
    title: "Nguyên liệu & nhà cung cấp",
    description: "Quản lý nguyên liệu và nguồn cung ứng.",
    path: "/quan-ly-nguyen-lieu",
    icon: 5,
  },
  {
    title: "Định mức nguyên liệu",
    description: "Quản lý công thức chế biến và tính giá vốn từng món.",
    path: "/dinh-muc-nguyen-lieu",
    icon: 2,
  },
  {
    title: "Doanh thu & báo cáo",
    description: "Phân tích kinh doanh, doanh thu và báo cáo toàn chuỗi.",
    path: "/doanh-thu",
    icon: 7,
  },
  {
    title: "AI dự báo doanh thu",
    description: "Phân tích xu hướng và dự báo doanh thu tương lai.",
    path: "/ai",
    icon: 6,
    ai: true,
  },
  {
    title: "AI dự báo nguyên liệu",
    description: "Dự báo nhu cầu và đề xuất nhập hàng thông minh.",
    path: "/du-bao-nguyen-lieu",
    icon: 1,
    ai: true,
  },
  {
    "title": "Yêu cầu giờ công",
    "description": "Kiểm tra và duyệt yêu cầu giờ công.",
    "path": "/khong-gian-nhan-vien?tab=gio-cong",
    "icon": 0
  },
];

// ==========================================
// MENU QUẢN LÝ CHI NHÁNH
// ==========================================

const managerMenus: MenuItem[] = [
  {
    title: "Nhân viên",
    description: "Quản lý nhân viên, giờ công, khen thưởng và vi phạm.",
    path: "/nhan-vien",
    icon: 3,
  },
  {
    title: "Quản lý chấm công",
    description: "Chấm công cá nhân, kiểm tra hình ảnh và lịch sử chấm công nhân viên.",
    path: "/cham-cong",
    icon: 2,
  },
  {
    title: "Quản lý bàn",
    description: "Theo dõi và quản lý trạng thái bàn ăn.",
    path: "/quan-ly-ban",
    icon: 8,
  },
  {
    title: "Quản lý thực đơn",
    description: "Quản lý các món đang bán tại chi nhánh.",
    path: "/quan-ly-thuc-don",
    icon: 4,
  },
  {
    title: "Kho nguyên liệu",
    description: "Theo dõi tồn kho, nhập xuất và tiêu dùng.",
    path: "/quan-ly-kho",
    icon: 5,
  },
  {
    title: "Dự báo nguyên liệu",
    description: "Phân tích nhu cầu và đề xuất nhập hàng.",
    path: "/du-bao-nguyen-lieu",
    icon: 1,
    ai: true,
  },
  {
    title: "Báo cáo cuối ngày",
    description: "Tổng hợp doanh thu và hoạt động trong ngày.",
    path: "/bao-cao-cuoi-ngay",
    icon: 7,
  },
  {
    title: "Vấn đề & phản ánh",
    description: "Xử lý vấn đề và phản ánh của khách hàng.",
    path: "/van-de",
    icon: 2,
  },
  {
    "title": "Lịch làm việc",
    "description": "Phân công lịch làm cho nhân viên.",
    "path": "/khong-gian-nhan-vien?tab=lich",
    "icon": 3
  },
  {
    "title": "Yêu cầu giờ công",
    "description": "Theo dõi đề xuất giờ công.",
    "path": "/khong-gian-nhan-vien?tab=gio-cong",
    "icon": 2
  },
  {
    "title": "Bàn giao ca",
    "description": "Theo dõi bàn giao công việc.",
    "path": "/khong-gian-nhan-vien?tab=ban-giao",
    "icon": 8
  },
  {
    "title": "Sổ tay nhân viên",
    "description": "Quản lý nội quy và hướng dẫn.",
    "path": "/khong-gian-nhan-vien?tab=so-tay",
    "icon": 4
  },
];

// ==========================================
// MENU NHÂN VIÊN
// ==========================================

const employeeMenus: MenuItem[] = [
  {
    title: "Không gian của tôi",
    description: "Hồ sơ, thông báo, lịch làm và đăng ký ca.",
    path: "/khong-gian-nhan-vien",
    icon: 3
  },

  {
    title: "Chấm công",
    description: "Chấm công vào và ra ca bằng camera kết hợp GPS.",
    path: "/cham-cong",
    icon: 2,
  },
  {
    title: "Ca làm việc",
    description: "Mở ca, theo dõi và đóng ca làm việc.",
    path: "/ca-lam",
    icon: 3,
  },
  {
    title: "Bàn & gọi món",
    description: "Chọn bàn và tạo đơn hàng cho khách.",
    path: "/ban-goi-mon",
    icon: 8,
  },
  {
    title: "Thanh toán",
    description: "Thanh toán đơn hàng và tạo hóa đơn.",
    path: "/thanh-toan",
    icon: 6,
  },
  {
    title: "Báo cáo vấn đề",
    description: "Ghi nhận vấn đề phát sinh trong ca làm.",
    path: "/van-de",
    icon: 7,
  },
  {
    "title": "Thông báo cá nhân",
    "description": "Xem thông báo dành riêng cho bạn.",
    "path": "/khong-gian-nhan-vien?tab=thong-bao",
    "icon": 2
  },
  {
    "title": "Sổ tay nhân viên",
    "description": "Tra cứu nội quy và quy trình.",
    "path": "/khong-gian-nhan-vien?tab=so-tay",
    "icon": 3
  },
  {
    "title": "Lịch làm việc",
    "description": "Xem lịch làm việc được phân công.",
    "path": "/khong-gian-nhan-vien?tab=lich",
    "icon": 8
  },
  {
    "title": "Hồ sơ cá nhân",
    "description": "Xem thông tin cá nhân.",
    "path": "/khong-gian-nhan-vien?tab=ho-so",
    "icon": 6
  },
  {
    "title": "Yêu cầu điều chỉnh giờ công",
    "description": "Gửi yêu cầu điều chỉnh giờ công.",
    "path": "/khong-gian-nhan-vien?tab=gio-cong",
    "icon": 7
  },
  {
    "title": "Bàn giao ca",
    "description": "Bàn giao và tiếp nhận công việc.",
    "path": "/khong-gian-nhan-vien?tab=ban-giao",
    "icon": 2
  },
];

// ==========================================
// ICON
// ==========================================

function ChefIcon() {
  return (
    <svg viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <path
        d="M14 29C5 27 5 15 13 13
        C14 4 27 3 31 12
        C41 10 47 22 36 28
        L34 39H15L14 29Z"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path
        d="M15 34H34M20 23L22 28
        M29 23L27 28"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

function UserIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="8" r="4" fill="currentColor" />
      <path
        d="M3 22V20A9 9 0 0 1 21 20V22"
        fill="currentColor"
      />
    </svg>
  );
}

function LogoutIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M10 17L15 12L10 7" />
      <path d="M15 12H3" />
      <path d="M14 3H21V21H14" />
    </svg>
  );
}

function ArrowIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M9 6L15 12L9 18" />
    </svg>
  );
}

// ==========================================
// CARD CHỨC NĂNG
// ==========================================

function MenuCard({
  item,
  onClick,
}: {
  item: MenuItem;
  onClick: () => void;
}) {
  const column = item.icon % 3;
  const row = Math.floor(item.icon / 3);

  const imageStyle: CSSProperties = {
    backgroundPosition: `${column * 50}% ${row * 50}%`,
  };

  return (
    <button
      type="button"
      className={`rr-menu-card ${item.ai ? "rr-ai-card" : ""}`}
      onClick={onClick}
    >
      <div
        className="rr-menu-image"
        style={imageStyle}
        aria-hidden="true"
      />

      <div className="rr-menu-text">
        <h3>{item.title}</h3>
        <p>{item.description}</p>
      </div>

      {item.ai && (
        <span className="rr-ai-badge">✦ AI</span>
      )}

      <span className="rr-menu-arrow">
        <ArrowIcon />
      </span>
    </button>
  );
}

function getUser(): User | null {
  try {
    const value = localStorage.getItem("user");
    return value ? JSON.parse(value) : null;
  } catch {
    return null;
  }
}

// ==========================================
// DASHBOARD
// ==========================================

export default function DashboardPage() {
  const navigate = useNavigate();
  const user = getUser();

  const roles: Record<string, string> = {
    ChuQuan: "Chủ quán",
    QuanLyChiNhanh: "Quản lý chi nhánh",
    NhanVien: "Nhân viên",
  };

  const roleName =
    roles[user?.vaiTro || ""] || "Người dùng";

  const menus =
    user?.vaiTro === "ChuQuan"
      ? ownerMenus
      : user?.vaiTro === "QuanLyChiNhanh"
        ? managerMenus
        : user?.vaiTro === "NhanVien"
          ? employeeMenus
          : [];

  function handleLogout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login", { replace: true });
    window.location.reload();
  }

  return (
    <div className="rr-dashboard">
      <header className="rr-header">
        <div className="rr-brand">
          <div className="rr-brand-icon">
            <ChefIcon />
          </div>

          <div className="rr-brand-title">
            RestoRevenue <span>AI</span>
          </div>

          <div className="rr-header-divider" />

          <div className="rr-brand-description">
            Quản lý và dự báo doanh thu chuỗi nhà hàng
          </div>
        </div>

        <div className="rr-header-right">

  {user &&
    (
      user.vaiTro === "ChuQuan" ||
      user.vaiTro === "QuanLyChiNhanh"
    ) && (
      <ThongBao vaiTro={user.vaiTro} />
    )}

  <div className="rr-account">
            <div className="rr-avatar">
              <UserIcon />
            </div>

            <div className="rr-account-info">
              <strong>
                {user?.tenDangNhap || "Khách"}
              </strong>
              <span>{roleName}</span>
            </div>
          </div>

          <button
            type="button"
            className="rr-logout"
            onClick={handleLogout}
          >
            <LogoutIcon />
            <span>Đăng xuất</span>
          </button>
        </div>
      </header>

      <section className="rr-hero">
        <div className="rr-hero-photo" />
        <div className="rr-hero-decoration" />

        <div className="rr-hero-content">
          <div className="rr-eyebrow">
            RESTOREVENUE AI
          </div>

          <h1>
            Xin chào,{" "}
            <span>
              {user?.tenDangNhap || "bạn"}!
            </span>
          </h1>

          <p>
            Chào mừng bạn đến với hệ thống RestoRevenue AI.
          </p>

          <div className="rr-hero-message">
            <span>✦</span>
            Quản lý nhà hàng thông minh,
            tối ưu vận hành và doanh thu.
          </div>
        </div>
      </section>

      <main className="rr-main">
        <div className="rr-section-heading">
          <div>
            <h2>Không gian quản lý</h2>
            <p>Chọn chức năng để bắt đầu làm việc</p>
          </div>

          <span className="rr-role-label">
            <span className="rr-role-dot" />
            {roleName}
          </span>
        </div>

        <section className="rr-menu-grid">
          {menus.map(item => (
            <MenuCard
              key={item.path}
              item={item}
              onClick={() => navigate(item.path)}
            />
          ))}
        </section>

        {menus.length === 0 && (
          <div className="rr-empty">
            Không xác định được quyền truy cập.
            Vui lòng đăng nhập lại.
          </div>
        )}
      </main>

      <footer className="rr-footer">
        <div>
          <strong>RestoRevenue AI</strong>
          <span>
            Hệ thống quản lý nhà hàng thông minh
          </span>
        </div>

        <p>
          © {new Date().getFullYear()} RestoRevenue AI
        </p>
      </footer>
    </div>
  );
}