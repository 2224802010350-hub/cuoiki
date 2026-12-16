
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
} from "react-router-dom";

import LoginPage from "./pages/LoginPage";
import DashboardPage from "./pages/DashboardPage";
import ChamCongPage from "./pages/ChamCongPage";
import CaLamPage from "./pages/CaLamPage";
import BanGoiMonPage from "./pages/BanGoiMonPage";
import ThanhToanPage from "./pages/ThanhToanPage";
import NhanVienPage from "./pages/NhanVienPage";
import QuanLyBanPage from "./pages/QuanLyBanPage";
import QuanLyThucDonPage from "./pages/QuanLyThucDonPage";
import QuanLyKhoPage from "./pages/QuanLyKhoPage";
import BaoCaoCuoiNgayPage from "./pages/BaoCaoCuoiNgayPage";
import VanDePage from "./pages/VanDePage";
import ChiNhanhPage from "./pages/ChiNhanhPage";
import QuanLyMonAnPage from "./pages/QuanLyMonAnPage";
import QuanLyNguyenLieuPage from "./pages/QuanLyNguyenLieuPage";
import DoanhThuPage from "./pages/DoanhThuPage";
import AIPage from "./pages/AIPage";
import DuBaoNguyenLieuPage from "./pages/DuBaoNguyenLieuPage";
import DinhMucNguyenLieuPage from "./pages/DinhMucNguyenLieuPage";
import BangLuongPage from "./pages/BangLuongPage";
import KhongGianNhanVienPage from "./pages/KhongGianNhanVienPage";
import SoTayNhanVienPage from "./pages/SoTayNhanVienPage";

import MainLayout from "./layouts/MainLayout";

import "./RestaurantTheme.css";
import "./App.css";

// =====================================================
// KIỂU DỮ LIỆU TÀI KHOẢN
// =====================================================

type VaiTro =
  | "ChuQuan"
  | "QuanLyChiNhanh"
  | "NhanVien";

type User = {
  maTaiKhoan: number;
  tenDangNhap: string;
  vaiTro: VaiTro;
  trangThai: boolean;
};

// =====================================================
// LẤY THÔNG TIN NGƯỜI ĐĂNG NHẬP
// =====================================================

function getCurrentUser(): User | null {
  try {
    const user = localStorage.getItem("user");

    if (!user) return null;

    return JSON.parse(user) as User;
  } catch {
    return null;
  }
}

// =====================================================
// BẢO VỆ ROUTE
// =====================================================

function ProtectedRoute({
  children,
  allowedRoles,
}: {
  children: React.ReactNode;
  allowedRoles?: VaiTro[];
}) {
  const token = localStorage.getItem("token");
  const user = getCurrentUser();

  if (!token || !user || user.trangThai !== true) {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    return <Navigate to="/login" replace />;
  }

  if (
    allowedRoles &&
    !allowedRoles.includes(user.vaiTro)
  ) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}

// =====================================================
// ROUTE ĐĂNG NHẬP
// =====================================================

function LoginRoute() {
  const token = localStorage.getItem("token");
  const user = getCurrentUser();

  if (token && user && user.trangThai === true) {
    return <Navigate to="/dashboard" replace />;
  }

  return <LoginPage />;
}

// =====================================================
// ROUTE TRANG CHỦ
// =====================================================

function HomeRoute() {
  const token = localStorage.getItem("token");
  const user = getCurrentUser();

  return (
    <Navigate
      to={
        token && user && user.trangThai === true
          ? "/dashboard"
          : "/login"
      }
      replace
    />
  );
}

// =====================================================
// APP
// =====================================================

function App() {
  return (
    <BrowserRouter>
      <Routes>

        {/* NOI QUY VA DAO TAO NHAN VIEN */}
        <Route
          element={
            <ProtectedRoute>
              <MainLayout />
            </ProtectedRoute>
          }
        >
          <Route
            path="/so-tay-nhan-vien"
            element={<SoTayNhanVienPage />}
          />
        </Route>


        {/* TRANG CHỦ */}

        <Route
          path="/"
          element={<HomeRoute />}
        />

        {/* ĐĂNG NHẬP */}

        <Route
          path="/login"
          element={<LoginRoute />}
        />
        {/* DASHBOARD */}

          <Route
            path="/dashboard"
            element={<DashboardPage />}
          />

        {/* =================================================
            LAYOUT CHUNG - SIDEBAR LUÔN ĐƯỢC GIỮ LẠI
        ================================================= */}

        <Route
          element={
            <ProtectedRoute>
              <MainLayout />
              
            </ProtectedRoute>
          }
          
        >
          <Route
  path="/khong-gian-nhan-vien"
  element={
    <ProtectedRoute
      allowedRoles={[
        "NhanVien",
        "QuanLyChiNhanh",
        "ChuQuan",
      ]}
    >
      <KhongGianNhanVienPage />
    </ProtectedRoute>
  }
/>
          

          

          {/* CHẤM CÔNG */}

          <Route
            path="/cham-cong"
            element={
              <ProtectedRoute
                allowedRoles={[
                  "NhanVien",
                  "QuanLyChiNhanh",
                  "ChuQuan",
                ]}
              >
                <ChamCongPage />
              </ProtectedRoute>
            }
          />

          {/* CA LÀM */}

          <Route
            path="/ca-lam"
            element={
              <ProtectedRoute>
                <CaLamPage />
              </ProtectedRoute>
            }
          />

          {/* BÀN GỌI MÓN */}

          <Route
            path="/ban-goi-mon"
            element={
              <ProtectedRoute>
                <BanGoiMonPage />
              </ProtectedRoute>
            }
          />

          {/* THANH TOÁN */}

          <Route
            path="/thanh-toan"
            element={
              <ProtectedRoute>
                <ThanhToanPage />
              </ProtectedRoute>
            }
          />

          {/* QUẢN LÝ NHÂN VIÊN */}

          <Route
            path="/nhan-vien"
            element={
              <ProtectedRoute
                allowedRoles={[
                  "ChuQuan",
                  "QuanLyChiNhanh",
                ]}
              >
                <NhanVienPage />
              </ProtectedRoute>
            }
          />

          {/* QUẢN LÝ BÀN */}

          <Route
            path="/quan-ly-ban"
            element={
              <ProtectedRoute
                allowedRoles={["QuanLyChiNhanh"]}
              >
                <QuanLyBanPage />
              </ProtectedRoute>
            }
          />

          {/* QUẢN LÝ KHO */}

          <Route
  path="/quan-ly-kho"
  element={
    <ProtectedRoute
      allowedRoles={[
        "ChuQuan",
        "QuanLyChiNhanh",
      ]}
    >
      <QuanLyKhoPage />
    </ProtectedRoute>
  }
/>

          {/* QUẢN LÝ THỰC ĐƠN */}

          <Route
            path="/quan-ly-thuc-don"
            element={
              <ProtectedRoute
                allowedRoles={["QuanLyChiNhanh"]}
              >
                <QuanLyThucDonPage />
              </ProtectedRoute>
            }
          />

          {/* BÁO CÁO CUỐI NGÀY */}

          <Route
            path="/bao-cao-cuoi-ngay"
            element={
              <ProtectedRoute
                allowedRoles={["QuanLyChiNhanh"]}
              >
                <BaoCaoCuoiNgayPage />
              </ProtectedRoute>
            }
          />

          {/* VẤN ĐỀ VÀ PHẢN ÁNH */}

          <Route
            path="/van-de"
            element={
              <ProtectedRoute
                allowedRoles={[
                  "NhanVien",
                  "QuanLyChiNhanh",
                ]}
              >
                <VanDePage />
              </ProtectedRoute>
            }
          />

          {/* QUẢN LÝ CHI NHÁNH */}

          <Route
            path="/chi-nhanh"
            element={
              <ProtectedRoute
                allowedRoles={["ChuQuan"]}
              >
                <ChiNhanhPage />
              </ProtectedRoute>
            }
          />

          {/* QUẢN LÝ MÓN ĂN */}

          <Route
            path="/quan-ly-mon-an"
            element={
              <ProtectedRoute
                allowedRoles={["ChuQuan"]}
              >
                <QuanLyMonAnPage />
              </ProtectedRoute>
            }
          />

          {/* QUẢN LÝ NGUYÊN LIỆU */}

          <Route
            path="/quan-ly-nguyen-lieu"
            element={
              <ProtectedRoute
                allowedRoles={["ChuQuan"]}
              >
                <QuanLyNguyenLieuPage />
              </ProtectedRoute>
            }
          />

          {/* DOANH THU VÀ BÁO CÁO */}

          <Route
            path="/doanh-thu"
            element={
              <ProtectedRoute
                allowedRoles={["ChuQuan"]}
              >
                <DoanhThuPage />
              </ProtectedRoute>
            }
          />

          {/* AI DỰ BÁO DOANH THU */}

          <Route
            path="/ai"
            element={
              <ProtectedRoute
                allowedRoles={["ChuQuan"]}
              >
                <AIPage />
              </ProtectedRoute>
            }
          />

          {/* AI DỰ BÁO NGUYÊN LIỆU */}

          <Route
            path="/du-bao-nguyen-lieu"
            element={
              <ProtectedRoute
                allowedRoles={[
                  "ChuQuan",
                  "QuanLyChiNhanh",
                ]}
              >
                <DuBaoNguyenLieuPage />
              </ProtectedRoute>
            }
          />

          {/* ĐỊNH MỨC NGUYÊN LIỆU */}

          <Route
            path="/dinh-muc-nguyen-lieu"
            element={
              <ProtectedRoute
                allowedRoles={["ChuQuan"]}
              >
                <DinhMucNguyenLieuPage />
              </ProtectedRoute>
            }
          />

          {/* QUẢN LÝ BẢNG LƯƠNG */}

          <Route
            path="/bang-luong"
            element={
              <ProtectedRoute
                allowedRoles={["ChuQuan"]}
              >
                <BangLuongPage />
              </ProtectedRoute>
            }
          />

        </Route>

        {/* ROUTE KHÔNG TỒN TẠI */}

        <Route
          path="*"
          element={<Navigate to="/" replace />}
        />

      </Routes>
    </BrowserRouter>
  );
}

export default App;
