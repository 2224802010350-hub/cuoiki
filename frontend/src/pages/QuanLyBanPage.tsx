
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";

import { useNavigate } from "react-router-dom";
import axios from "axios";
import api from "../services/api";

import "./QuanLyBanPage.css";
import "./TableMonitor.css";

type Ban = {
  maBan: number;
  tenBan: string;
  maChiNhanh: number;
  tenChiNhanh: string;
  trangThai: string;
};

type NhanVien = {
  maTaiKhoan?: number;
  tenDangNhap: string;
  maChiNhanh: number;
  tenChiNhanh?: string;
};

const sapXepBan = new Intl.Collator("vi", {
  numeric: true,
  sensitivity: "base",
});

function boDau(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase();
}

function EditIcon() {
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
      <path d="m15 5 4 4M4 20l5-1L21 7l-4-4L5 15Z" />
    </svg>
  );
}

// =============================================
// HÌNH DẠNG BÀN
// =============================================

function TableShape({ ban }: { ban: Ban }) {
  const busy = ban.trangThai === "DangPhucVu";
  const empty = ban.trangThai === "Trong";

  const state = busy
    ? "busy"
    : empty
      ? "empty"
      : "other";

  return (
    <div className={`tm-table-shape ${state}`}>

      <div className="tm-chairs top">
        <span />
        <span />
      </div>

      <div className="tm-table-surface">

        {busy && (
          <span
            className="tm-active-dot"
            aria-hidden="true"
          />
        )}

        <strong>{ban.tenBan}</strong>

        <small>
          {busy
            ? "Đang phục vụ"
            : empty
              ? "Trống"
              : ban.trangThai}
        </small>

      </div>

      <div className="tm-chairs bottom">
        <span />
        <span />
      </div>

    </div>
  );
}

// =============================================
// QUẢN LÝ BÀN
// =============================================

export default function QuanLyBanPage() {
  const navigate = useNavigate();

  const [danhSach, setDanhSach] =
    useState<Ban[]>([]);

  const [maChiNhanh, setMaChiNhanh] =
    useState<number | null>(null);

  const [tenChiNhanh, setTenChiNhanh] =
    useState("");

  const [dangTai, setDangTai] =
    useState(true);

  const [dangLuu, setDangLuu] =
    useState(false);

  const [loi, setLoi] = useState("");

  const [thanhCong, setThanhCong] =
    useState("");

  const [tuKhoa, setTuKhoa] =
    useState("");

  const [locTrangThai, setLocTrangThai] =
    useState("all");

  const [hienModal, setHienModal] =
    useState(false);

  const [banDangSua, setBanDangSua] =
    useState<Ban | null>(null);

  const [tenBan, setTenBan] =
    useState("");

  const [loiForm, setLoiForm] =
    useState("");

  const requestLock = useRef(false);

  // ===========================================
  // XỬ LÝ LỖI
  // ===========================================

  function layLoi(
    error: unknown,
    macDinh: string
  ) {
    if (axios.isAxiosError(error)) {

      if (error.response?.status === 401) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");

        navigate("/login", {
          replace: true,
        });

        return "Phiên đăng nhập đã hết hạn.";
      }

      if (error.response?.status === 403)
        return "Bạn không có quyền thực hiện.";

      if (
        typeof error.response?.data?.message
        === "string"
      )
        return error.response.data.message;

      if (!error.response)
        return "Không thể kết nối với máy chủ.";
    }

    return macDinh;
  }

  // ===========================================
  // TẢI DANH SÁCH BÀN
  // ===========================================

  async function taiDanhSach(
    chiNhanh: number
  ) {
    try {
      setDangTai(true);
      setLoi("");

      const response = await api.get<Ban[]>(
        `/Ban/chi-nhanh/${chiNhanh}`
      );

      const danhSachDaSapXep =
        [...response.data].sort((a, b) =>
          sapXepBan.compare(
            a.tenBan,
            b.tenBan
          ) || a.maBan - b.maBan
        );

      setDanhSach(danhSachDaSapXep);

      if (response.data.length > 0) {
        setTenChiNhanh(
          response.data[0].tenChiNhanh
        );
      }

    } catch (error) {

      setLoi(
        layLoi(
          error,
          "Không thể tải danh sách bàn."
        )
      );

    } finally {
      setDangTai(false);
    }
  }

  useEffect(() => {

    async function khoiTao() {

      try {

        const response =
          await api.get<NhanVien[]>("/NhanVien");

        const user = JSON.parse(
          localStorage.getItem("user") || "{}"
        );

        const nv = response.data.find(n =>
          user.maTaiKhoan != null &&
          n.maTaiKhoan != null
            ? n.maTaiKhoan === user.maTaiKhoan
            : n.tenDangNhap === (
                user.tenDangNhap ||
                user.TenDangNhap
              )
        );

        if (!nv) {
          setLoi(
            "Không xác định được chi nhánh."
          );

          setDangTai(false);
          return;
        }

        setMaChiNhanh(nv.maChiNhanh);

        setTenChiNhanh(
          nv.tenChiNhanh || ""
        );

        await taiDanhSach(nv.maChiNhanh);

      } catch (error) {

        setLoi(
          layLoi(
            error,
            "Không thể xác định chi nhánh."
          )
        );

        setDangTai(false);
      }
    }

    void khoiTao();

  }, []);

  // ===========================================
  // THÊM BÀN
  // ===========================================

  function moThem() {
    setBanDangSua(null);
    setTenBan("");
    setLoiForm("");
    setHienModal(true);
  }

  // ===========================================
  // SỬA BÀN
  // ===========================================

  function moSua(ban: Ban) {
    setBanDangSua(ban);
    setTenBan(ban.tenBan);
    setLoiForm("");
    setHienModal(true);
  }

  function dongModal() {
    if (requestLock.current) return;

    setHienModal(false);
    setBanDangSua(null);
    setTenBan("");
    setLoiForm("");
  }

  async function luuBan(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (requestLock.current) return;

    const ten = tenBan.trim();

    if (!ten || ten.length > 50) {
      setLoiForm(
        "Tên bàn phải từ 1 đến 50 ký tự."
      );
      return;
    }

    if (maChiNhanh === null) {
      setLoiForm(
        "Không xác định được chi nhánh."
      );
      return;
    }

    requestLock.current = true;

    try {

      setDangLuu(true);
      setLoiForm("");
      setThanhCong("");

      if (banDangSua) {

        const response =
          await api.get<Ban[]>(
            `/Ban/chi-nhanh/${maChiNhanh}`
          );

        const banHienTai =
          response.data.find(
            b => b.maBan === banDangSua.maBan
          );

        if (!banHienTai) {
          setLoiForm(
            "Không tìm thấy bàn cần chỉnh sửa."
          );
          return;
        }

        await api.put(
          `/Ban/${banDangSua.maBan}`,
          {
            tenBan: ten,
            trangThai: banHienTai.trangThai,
          }
        );

        setThanhCong(
          "Đã cập nhật tên bàn."
        );

      } else {

        await api.post("/Ban", {
          tenBan: ten,
          maChiNhanh,
        });

        setThanhCong(
          "Đã thêm bàn mới."
        );
      }

      setHienModal(false);
      setBanDangSua(null);
      setTenBan("");

      await taiDanhSach(maChiNhanh);

    } catch (error) {

      setLoiForm(
        layLoi(
          error,
          "Không thể lưu thông tin bàn."
        )
      );

    } finally {

      requestLock.current = false;
      setDangLuu(false);
    }
  }

  // ===========================================
  // THỐNG KÊ
  // ===========================================

  const tongBan = danhSach.length;

  const soBanTrong = danhSach.filter(
    b => b.trangThai === "Trong"
  ).length;

  const soBanDangPhucVu = danhSach.filter(
    b => b.trangThai === "DangPhucVu"
  ).length;

  const tyLeSuDung = tongBan
    ? Math.round(
        soBanDangPhucVu / tongBan * 100
      )
    : 0;

  const danhSachHienThi = danhSach
    .filter(ban => {

      const khopTen = boDau(
        ban.tenBan + " " + ban.maBan
      ).includes(
        boDau(tuKhoa.trim())
      );

      const khopTrangThai =
        locTrangThai === "all" ||
        ban.trangThai === locTrangThai;

      return khopTen && khopTrangThai;

    })
    .sort((a, b) =>
      sapXepBan.compare(
        a.tenBan,
        b.tenBan
      ) || a.maBan - b.maBan
    );

  // ===========================================
  // GIAO DIỆN
  // ===========================================

  return (

    <div className="rrmg-page tm-page">

      

      <main className="rrmg-main">

        {/* BANNER ĐỒNG BỘ */}

        <section className="rrmg-hero">

          <div className="rrmg-hero-content">

            <small>
              TABLE MANAGEMENT
            </small>

            <h1>Quản lý bàn ăn</h1>

            <p>
              Theo dõi trạng thái và tổ chức
              không gian phục vụ tại chi nhánh.
            </p>

            <span className="rrmg-branch">
              ◉ {tenChiNhanh ||
                "Quản lý chi nhánh"}
            </span>

          </div>

          <div
            className="rrmg-hero-art"
            aria-hidden="true"
          />

        </section>

        {/* TAB CHUYỂN TRANG */}

        <nav className="rrmg-tabs">

          <button
            className="active"
            aria-current="page"
          >
            ▦ Quản lý bàn
          </button>

          <button
            onClick={() =>
              navigate("/quan-ly-thuc-don")
            }
          >
            ☷ Quản lý thực đơn
          </button>

        </nav>

        {loi && (
          <div
            className="rrmg-alert error"
            role="alert"
          >
            {loi}
          </div>
        )}

        {thanhCong && (
          <div
            className="rrmg-alert success"
            role="status"
          >
            ✓ {thanhCong}
          </div>
        )}

        {/* =====================================
            THẺ THỐNG KÊ ĐỒNG BỘ
        ===================================== */}

        <section className="rrmg-stats">

          {[
            {
              label: "Tổng số bàn",
              value: tongBan,
              icon: "▦",
              color: "",
            },
            {
              label: "Bàn trống",
              value: soBanTrong,
              icon: "✓",
              color: "green",
            },
            {
              label: "Đang phục vụ",
              value: soBanDangPhucVu,
              icon: "◷",
              color: "gold",
            },
            {
              label: "Tỷ lệ sử dụng",
              value: `${tyLeSuDung}%`,
              icon: "%",
              color: "",
            },
          ].map(item => (

            <article
              className="rrmg-stat"
              key={item.label}
            >

              <div
                className={
                  `rrmg-stat-icon ${item.color}`
                }
              >
                {item.icon}
              </div>

              <div>
                <small>{item.label}</small>

                <strong>
                  {dangTai ? "—" : item.value}
                </strong>
              </div>

            </article>

          ))}

        </section>

        {/* =====================================
            TIÊU ĐỀ VÀ NÚT CHỨC NĂNG
        ===================================== */}

        <section className="rrmg-toolbar">

          <div className="rrmg-title">

            <small>
              RESTAURANT OPERATIONS
            </small>

            <h2>Sơ đồ bàn ăn</h2>

            <p>
              {danhSachHienThi.length}
              {" / "}
              {tongBan} bàn
            </p>

          </div>

          <div className="rrmg-actions">

            <button
              className="rrmg-btn outline"
              disabled={
                dangTai ||
                dangLuu ||
                maChiNhanh === null
              }
              onClick={() => {
                if (maChiNhanh !== null)
                  void taiDanhSach(maChiNhanh);
              }}
            >
              ↻ Làm mới
            </button>

            <button
              className="rrmg-btn primary"
              disabled={
                dangTai ||
                dangLuu ||
                maChiNhanh === null
              }
              onClick={moThem}
            >
              + Thêm bàn
            </button>

          </div>

        </section>

        {/* =====================================
            BỘ LỌC
        ===================================== */}

        <div className="rrmg-filter">

          <input
            value={tuKhoa}
            onChange={e =>
              setTuKhoa(e.target.value)
            }
            placeholder="Tìm tên hoặc mã bàn..."
            aria-label="Tìm kiếm bàn"
          />

          <div className="rrmg-pills">

            {[
              ["all", "Tất cả"],
              ["Trong", "Bàn trống"],
              ["DangPhucVu", "Đang phục vụ"],
            ].map(([value, label]) => (

              <button
                key={value}
                className={
                  locTrangThai === value
                    ? "active"
                    : ""
                }
                onClick={() =>
                  setLocTrangThai(value)
                }
              >
                {label}
              </button>

            ))}

          </div>

        </div>

        {/* =====================================
            SƠ ĐỒ BÀN VÀ THỐNG KÊ BÊN PHẢI
        ===================================== */}

        <div className="tm-layout">

          <section className="tm-floor-panel">

            <div className="tm-panel-heading">

              <div>
                <h2>Không gian phục vụ</h2>

                <p>
                  Nhấn vào bàn để chỉnh sửa tên.
                </p>
              </div>

              <span className="tm-floor-label">
                {tongBan} bàn
              </span>

            </div>

            {dangTai ? (

              <div className="rrmg-empty">
                Đang tải danh sách bàn...
              </div>

            ) : (

              <div className="tm-floor-grid">

                {danhSachHienThi.map(ban => (

                  <article
                    className="tm-table"
                    key={ban.maBan}
                  >

                    <button
                      className="tm-table-button"
                      onClick={() => moSua(ban)}
                      disabled={dangLuu}
                      aria-label={
                        `Chỉnh sửa ${ban.tenBan}`
                      }
                    >
                      <TableShape ban={ban} />
                    </button>

                    <button
                      className="tm-edit"
                      onClick={() => moSua(ban)}
                      disabled={dangLuu}
                    >
                      <EditIcon />
                      Sửa tên
                    </button>

                  </article>

                ))}

                {!danhSachHienThi.length && (
                  <div className="rrmg-empty">
                    Không tìm thấy bàn phù hợp.
                  </div>
                )}

              </div>

            )}

            <div className="tm-legend">

              <span>
                <i className="empty" />
                Bàn trống
              </span>

              <span>
                <i className="busy" />
                Đang phục vụ
              </span>

              <span>
                <i className="other" />
                Trạng thái khác
              </span>

            </div>

          </section>

          {/* SIDEBAR */}

          <aside className="tm-sidebar">

            <section className="tm-side-panel">

              <h3>Tình trạng phục vụ</h3>

              <div
                className="tm-donut"
                style={{
                  background: `conic-gradient(
                    #155738 0% ${tyLeSuDung}%,
                    #e4ebe2 ${tyLeSuDung}% 100%
                  )`,
                }}
              >

                <div>

                  <strong>
                    {dangTai
                      ? "—"
                      : `${tyLeSuDung}%`}
                  </strong>

                  <small>Đang sử dụng</small>

                </div>

              </div>

              <div className="tm-side-stat">

                <span>Bàn trống</span>

                <strong>
                  {dangTai ? "—" : soBanTrong}
                </strong>

              </div>

              <div className="tm-side-stat">

                <span>Đang phục vụ</span>

                <strong>
                  {dangTai
                    ? "—"
                    : soBanDangPhucVu}
                </strong>

              </div>

              <div className="tm-side-stat">

                <span>Trạng thái khác</span>

                <strong>
                  {dangTai
                    ? "—"
                    : tongBan -
                      soBanTrong -
                      soBanDangPhucVu}
                </strong>

              </div>

            </section>

            {/* DANH SÁCH BÀN CÓ KHÁCH */}

            <section className="tm-side-panel">

              <h3>Bàn đang phục vụ</h3>

              {dangTai ? (

                <p className="tm-side-empty">
                  Đang tải...
                </p>

              ) : soBanDangPhucVu === 0 ? (

                <p className="tm-side-empty">
                  Hiện không có bàn đang phục vụ.
                </p>

              ) : (

                danhSach
                  .filter(
                    b =>
                      b.trangThai === "DangPhucVu"
                  )
                  .map(ban => (

                    <div
                      className="tm-occupied-row"
                      key={ban.maBan}
                    >

                      <div className="tm-mini-table">
                        ▦
                      </div>

                      <div>

                        <strong>
                          {ban.tenBan}
                        </strong>

                        <small>
                          Đang phục vụ
                        </small>

                      </div>

                      <span className="tm-live-dot" />

                    </div>

                  ))

              )}

            </section>

          </aside>

        </div>

      </main>

      {/* =======================================
          MODAL THÊM VÀ SỬA BÀN
      ======================================= */}

      {hienModal && (

        <div
          className="rrmg-overlay"
          onMouseDown={e => {
            if (e.target === e.currentTarget)
              dongModal();
          }}
        >

          <div
            className="rrmg-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="tm-modal-title"
          >

            <div className="rrmg-modal-heading">

              <div>

                <small>TABLE MANAGEMENT</small>

                <h2 id="tm-modal-title">
                  {banDangSua
                    ? "Chỉnh sửa tên bàn"
                    : "Thêm bàn mới"}
                </h2>

              </div>

              <button
                className="rrmg-close"
                onClick={dongModal}
                disabled={dangLuu}
                aria-label="Đóng"
              >
                ×
              </button>

            </div>

            {loiForm && (
              <div className="rrmg-alert error">
                {loiForm}
              </div>
            )}

            <form onSubmit={luuBan}>

              <label>

                Tên bàn *

                <input
                  autoFocus
                  required
                  maxLength={50}
                  value={tenBan}
                  disabled={dangLuu}
                  onChange={e =>
                    setTenBan(e.target.value)
                  }
                  placeholder="Ví dụ: Bàn 16"
                />

              </label>

              <p className="rrmg-note">

                {banDangSua
                  ? "Cập nhật tên bàn, sử dụng trạng thái phục vụ mới nhất đã tải."
                  : "Bàn mới sẽ được thêm vào chi nhánh hiện tại."}

              </p>

              <div className="rrmg-modal-actions">

                <button
                  type="button"
                  className="rrmg-btn outline"
                  disabled={dangLuu}
                  onClick={dongModal}
                >
                  Hủy
                </button>

                <button
                  type="submit"
                  className="rrmg-btn primary"
                  disabled={
                    dangLuu ||
                    !tenBan.trim()
                  }
                >

                  {dangLuu
                    ? "Đang lưu..."
                    : "✓ Lưu thông tin"}

                </button>

              </div>

            </form>

          </div>

        </div>

      )}

      <footer className="rrmg-footer">
        RestoRevenue AI — Quản lý vận hành nhà hàng
      </footer>

    </div>
  );
}
