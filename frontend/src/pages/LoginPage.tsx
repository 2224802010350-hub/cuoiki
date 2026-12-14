
import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import api from "../services/api";

import "./LoginPage.css";

// =============================================
// ICON SVG
// =============================================

function Icon({
  name,
}: {
  name: string;
}) {
  const paths: Record<string, React.ReactNode> = {
    chef: (
      <>
        <path d="M6 13a4 4 0 0 1-1-8 5 5 0 0 1 9-2 4.5 4.5 0 0 1 4 8.5L17 21H7L6 13Z" />
        <path d="M7 17h10M10 11v3M14 11v3" />
      </>
    ),

    user: (
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21v-2a8 8 0 0 1 16 0v2" />
      </>
    ),

    lock: (
      <>
        <rect
          x="4"
          y="10"
          width="16"
          height="11"
          rx="2"
        />
        <path d="M8 10V7a4 4 0 0 1 8 0v3" />
        <path d="M12 14v3" />
      </>
    ),

    eye: (
      <>
        <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
        <circle cx="12" cy="12" r="3" />
      </>
    ),

    eyeOff: (
      <>
        <path d="M3 3l18 18" />
        <path d="M10.5 5.1A11 11 0 0 1 12 5c6.5 0 10 7 10 7a16 16 0 0 1-3 4M6.5 6.5C3.6 8.6 2 12 2 12s3.5 7 10 7a10 10 0 0 0 5-1.5" />
      </>
    ),

    arrow: (
      <>
        <path d="M4 12h16" />
        <path d="m14 6 6 6-6 6" />
      </>
    ),

    chart: (
      <>
        <path d="M3 3v18h18" />
        <path d="m6 14 5-5 4 4 6-7" />
      </>
    ),

    package: (
      <>
        <path d="m12 3 9 5v9l-9 5-9-5V8l9-5Z" />
        <path d="m3 8 9 5 9-5M12 13v9M7.5 5.5l9 5" />
      </>
    ),

    users: (
      <>
        <circle cx="9" cy="7" r="4" />
        <path d="M2 21v-3a7 7 0 0 1 14 0v3" />
        <path d="M17 4a4 4 0 0 1 0 8M19 15a5 5 0 0 1 3 5v1" />
      </>
    ),

    shield: (
      <>
        <path d="M12 2 3 6v6c0 5 4 8 9 10 5-2 9-5 9-10V6l-9-4Z" />
        <path d="m8 12 3 3 5-6" />
      </>
    ),

    alert: (
      <>
        <circle cx="12" cy="12" r="10" />
        <path d="M12 7v6M12 17h.01" />
      </>
    ),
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
      {paths[name]}
    </svg>
  );
}

// =============================================
// TRANG ĐĂNG NHẬP
// =============================================

function LoginPage() {
  const navigate = useNavigate();

  const [tenDangNhap, setTenDangNhap] =
    useState("");

  const [matKhau, setMatKhau] =
    useState("");

  const [loi, setLoi] =
    useState("");

  const [dangNhap, setDangNhap] =
    useState(false);

  const [hienMatKhau, setHienMatKhau] =
    useState(false);

  // ===========================================
  // XỬ LÝ ĐĂNG NHẬP
  // ===========================================

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (dangNhap) return;

    if (!tenDangNhap.trim() || !matKhau.trim()) {
      setLoi(
        "Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu."
      );

      return;
    }

    try {
      setDangNhap(true);
      setLoi("");

      const response = await api.post(
        "/Auth/dang-nhap",
        {
          tenDangNhap: tenDangNhap.trim(),
          matKhau,
        }
      );

      const token = response.data.token;

      if (!token) {
        setLoi(
          "Không nhận được token đăng nhập."
        );

        return;
      }

      localStorage.setItem("token", token);

      // Kiểm tra token và lấy thông tin tài khoản

      const meResponse =
        await api.get("/Auth/me");

      localStorage.setItem(
        "user",
        JSON.stringify(meResponse.data)
      );

      navigate("/dashboard", {
        replace: true,
      });

    } catch (error) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");

      if (axios.isAxiosError(error)) {
        setLoi(
          error.response?.data?.message ||
          (
            !error.response

              ? "Không thể kết nối máy chủ. Vui lòng thử lại."

              : "Đăng nhập thất bại. Vui lòng kiểm tra lại."
          )
        );

      } else {
        setLoi(
          "Có lỗi xảy ra khi đăng nhập."
        );
      }

    } finally {
      setDangNhap(false);
    }
  };

  // ===========================================
  // GIAO DIỆN
  // ===========================================

  return (
    <div className="rrl-page">

      {/* =====================================
          BÊN TRÁI: THƯƠNG HIỆU
      ===================================== */}

      <section className="rrl-showcase">

        <div className="rrl-decoration rrl-decoration-one" />

        <div className="rrl-decoration rrl-decoration-two" />

        {/* LOGO */}

        <div className="rrl-brand">

          <div className="rrl-brand-icon">
            <Icon name="chef" />
          </div>

          <div>

            <div className="rrl-brand-name">
              RestoRevenue <span>AI</span>
            </div>

            <small>
              RESTAURANT MANAGEMENT SYSTEM
            </small>

          </div>

        </div>

        {/* NỘI DUNG GIỚI THIỆU */}

        <div className="rrl-showcase-content">

          <div className="rrl-eyebrow">
            <span />
            NỀN TẢNG QUẢN LÝ NHÀ HÀNG
          </div>

          <h1>

            Quản lý thông minh.

            <br />

            <span>Vận hành hiệu quả.</span>

          </h1>

          <p className="rrl-intro">

            Giải pháp quản lý bán hàng, nhân sự,
            nguyên liệu và dự báo doanh thu
            dành cho chuỗi nhà hàng.

          </p>

          {/* HÌNH ẢNH QUÁN */}

          <div className="rrl-food-image">

            <img
              src="/images/dashboard-hero.webp"
              alt="Mẹt bún đậu mắm tôm Hà Nội Phố"
            />

            <div className="rrl-food-caption">

              <span>
                BÚN ĐẬU MẮM TÔM
              </span>

              <strong>
                Hà Nội Phố
              </strong>

            </div>

          </div>

          {/* TÍNH NĂNG NỔI BẬT */}

          <div className="rrl-features">

            <div className="rrl-feature">

              <div className="rrl-feature-icon">
                <Icon name="chart" />
              </div>

              <div>
                <strong>
                  Dự báo doanh thu
                </strong>

                <span>
                  Phân tích dữ liệu thông minh
                </span>
              </div>

            </div>

            <div className="rrl-feature">

              <div className="rrl-feature-icon">
                <Icon name="package" />
              </div>

              <div>
                <strong>
                  Quản lý nguyên liệu
                </strong>

                <span>
                  Kiểm soát kho và nhu cầu nhập
                </span>
              </div>

            </div>

            <div className="rrl-feature">

              <div className="rrl-feature-icon">
                <Icon name="users" />
              </div>

              <div>
                <strong>
                  Quản lý vận hành
                </strong>

                <span>
                  Kết nối nhân sự và bán hàng
                </span>
              </div>

            </div>

          </div>

        </div>

        <div className="rrl-showcase-footer">

          RestoRevenue AI

          <span />

          Quản lý nhà hàng thông minh

        </div>

      </section>

      {/* =====================================
          BÊN PHẢI: FORM ĐĂNG NHẬP
      ===================================== */}

      <main className="rrl-login-area">

        <div className="rrl-login-wrapper">

          <div className="rrl-login-card">

            {/* LOGO FORM */}

            <div className="rrl-form-logo">
              <Icon name="chef" />
            </div>

            <div className="rrl-form-heading">

              <div className="rrl-form-eyebrow">
                RESTOREVENUE AI
              </div>

              <h2>
                Chào mừng trở lại!
              </h2>

              <p>
                Đăng nhập vào tài khoản của bạn
                để tiếp tục làm việc.
              </p>

            </div>

            {/* FORM */}

            <form
              className="rrl-form"
              onSubmit={handleSubmit}
            >

              {/* TÊN ĐĂNG NHẬP */}

              <div className="rrl-field">

                <label htmlFor="rrl-username">
                  Tên đăng nhập
                </label>

                <div className="rrl-input-wrap">

                  <span className="rrl-input-icon">
                    <Icon name="user" />
                  </span>

                  <input
                    id="rrl-username"
                    type="text"
                    value={tenDangNhap}
                    onChange={e =>
                      setTenDangNhap(e.target.value)
                    }
                    placeholder="Nhập tên đăng nhập"
                    autoComplete="username"
                    disabled={dangNhap}
                    required
                  />

                </div>

              </div>

              {/* MẬT KHẨU */}

              <div className="rrl-field">

                <label htmlFor="rrl-password">
                  Mật khẩu
                </label>

                <div className="rrl-input-wrap">

                  <span className="rrl-input-icon">
                    <Icon name="lock" />
                  </span>

                  <input
                    id="rrl-password"

                    type={
                      hienMatKhau
                        ? "text"
                        : "password"
                    }

                    value={matKhau}

                    onChange={e =>
                      setMatKhau(e.target.value)
                    }

                    placeholder="Nhập mật khẩu"

                    autoComplete="current-password"

                    disabled={dangNhap}

                    required
                  />

                  <button
                    type="button"

                    className="rrl-password-toggle"

                    onClick={() =>
                      setHienMatKhau(
                        !hienMatKhau
                      )
                    }

                    aria-label={
                      hienMatKhau
                        ? "Ẩn mật khẩu"
                        : "Hiện mật khẩu"
                    }

                    aria-pressed={hienMatKhau}
                  >

                    <Icon
                      name={
                        hienMatKhau
                          ? "eyeOff"
                          : "eye"
                      }
                    />

                  </button>

                </div>

              </div>

              {/* THÔNG BÁO LỖI */}

              {loi && (

                <div
                  className="rrl-error"
                  role="alert"
                >

                  <Icon name="alert" />

                  <span>{loi}</span>

                </div>

              )}

              {/* NÚT ĐĂNG NHẬP */}

              <button
                type="submit"
                className="rrl-submit"
                disabled={dangNhap}
              >

                {dangNhap ? (

                  <>
                    <span className="rrl-spinner" />

                    Đang đăng nhập...
                  </>

                ) : (

                  <>
                    <span>Đăng nhập</span>

                    <Icon name="arrow" />
                  </>

                )}

              </button>

            </form>

            {/* THÔNG TIN PHÂN QUYỀN */}

            <div className="rrl-security">

              <Icon name="shield" />

              <span>
                Hệ thống phân quyền theo tài khoản
              </span>

            </div>

            <div className="rrl-divider" />

            <div className="rrl-role-heading">
              Hỗ trợ các vai trò
            </div>

            <div className="rrl-roles">

              <span>Chủ quán</span>

              <span>Quản lý</span>

              <span>Nhân viên</span>

            </div>

            <p className="rrl-help">

              Liên hệ quản trị viên nếu bạn
              gặp vấn đề về tài khoản.

            </p>

          </div>

          <footer className="rrl-footer">

            <p>
              © {new Date().getFullYear()}
              {" "}RestoRevenue AI
            </p>

            <span>
              Hệ thống quản lý Bún đậu Hà Nội Phố
            </span>

          </footer>

        </div>

      </main>

    </div>
  );
}

export default LoginPage;
