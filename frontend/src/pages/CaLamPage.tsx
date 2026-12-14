import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import api from "../services/api";
import "./NhanVienVanHanh.css";

type CaLam = {
  maCa: number;
  maNhanVien: number;
  hoTen: string;
  maChiNhanh: number;
  tenChiNhanh: string;
  thoiGianMo: string;
  thoiGianDong?: string | null;
  tienDauCa: number;
  tienCuoiCa?: number | null;
  tongDoanhThu: number;
  trangThai: string;
};

function tien(value?: number | null) {
  if (value === null || value === undefined) {
    return "—";
  }

  return value.toLocaleString("vi-VN") + " đ";
}

function thoiGian(value?: string | null) {
  if (!value) return "—";

  return new Date(value).toLocaleString("vi-VN");
}

function thoiLuong(
  batDau: string,
  ketThuc: number
) {
  const ms =
    ketThuc - new Date(batDau).getTime();

  const giay =
    Math.max(0, Math.floor(ms / 1000));

  return [
    Math.floor(giay / 3600),
    Math.floor((giay % 3600) / 60),
    giay % 60,
  ]
    .map(n => String(n).padStart(2, "0"))
    .join(":");
}

function dinhDangInput(value: string) {
  return value
    ? Number(value).toLocaleString("vi-VN")
    : "";
}

function laySo(value: string) {
  return value.replace(/\D/g, "").slice(0, 12);
}

export default function CaLamPage() {
  const navigate = useNavigate();
  const lock = useRef(false);

  const [caDangMo, setCaDangMo] =
    useState<CaLam | null>(null);

  const [lichSu, setLichSu] =
    useState<CaLam[]>([]);

  const [tienDauCa, setTienDauCa] = useState("");
  const [tienCuoiCa, setTienCuoiCa] = useState("");

  const [dangTai, setDangTai] = useState(true);
  const [dangXuLy, setDangXuLy] = useState(false);
  const [daTaiDuLieu, setDaTaiDuLieu] = useState(false);

  const [thongBao, setThongBao] = useState("");
  const [loi, setLoi] = useState("");

  const [hienTai, setHienTai] = useState(Date.now());
  const [boLoc, setBoLoc] = useState("all");
  const [ngayLoc, setNgayLoc] = useState("");
  const [hienXacNhan, setHienXacNhan] = useState(false);

  const biKhoa =
    dangTai || dangXuLy || !daTaiDuLieu;

  function xuLyLoi(error: unknown, message: string) {
    if (axios.isAxiosError(error)) {

      if (error.response?.status === 401) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");

        navigate("/login", { replace: true });
        return;
      }

      setLoi(error.response?.data?.message || message);

    } else {
      setLoi(message);
    }
  }

  // ==========================================
  // TẢI DỮ LIỆU CA LÀM
  // ==========================================

  async function taiDuLieu() {
    try {
      setDangTai(true);
      setDaTaiDuLieu(false);
      setLoi("");

      let ca: CaLam | null = null;

      try {
        const response = await api.get<CaLam>(
          "/CaLam/dang-mo"
        );

        ca = response.data || null;

      } catch (error) {
        if (
          !axios.isAxiosError(error) ||
          error.response?.status !== 404
        ) {
          throw error;
        }
      }

      const responseLichSu = await api.get<CaLam[]>(
        "/CaLam/cua-toi"
      );

      if (!Array.isArray(responseLichSu.data)) {
        throw new Error("Dữ liệu không hợp lệ");
      }

      setCaDangMo(ca);

      setLichSu(
        [...responseLichSu.data].sort(
          (a, b) =>
            new Date(b.thoiGianMo).getTime() -
              new Date(a.thoiGianMo).getTime() ||
            b.maCa - a.maCa
        )
      );

      setDaTaiDuLieu(true);

    } catch (error) {
      xuLyLoi(error, "Không thể tải dữ liệu ca làm.");
    } finally {
      setDangTai(false);
    }
  }

  useEffect(() => {
    void taiDuLieu();

    const timer = window.setInterval(() => {
      setHienTai(Date.now());
    }, 1000);

    return () => window.clearInterval(timer);
  }, []);

  // ==========================================
  // MỞ CA
  // ==========================================

  async function handleMoCa() {
    if (
      biKhoa ||
      caDangMo ||
      lock.current
    ) return;

    const soTien = Number(tienDauCa);

    if (
      !tienDauCa.trim() ||
      !Number.isSafeInteger(soTien) ||
      soTien < 0
    ) {
      setLoi("Vui lòng nhập tiền đầu ca hợp lệ.");
      return;
    }

    lock.current = true;

    try {
      setDangXuLy(true);
      setLoi("");
      setThongBao("");

      await api.post("/CaLam/mo-ca", {
        tienDauCa: soTien,
      });

      setThongBao("Mở ca làm việc thành công.");
      setTienDauCa("");

      await taiDuLieu();

    } catch (error) {
      setDaTaiDuLieu(false);
      xuLyLoi(error, "Không thể mở ca.");
    } finally {
      lock.current = false;
      setDangXuLy(false);
    }
  }

  // ==========================================
  // XÁC NHẬN ĐÓNG CA
  // ==========================================

  function moXacNhanDongCa() {
    if (biKhoa || !caDangMo) return;

    const soTien = Number(tienCuoiCa);

    if (
      !tienCuoiCa.trim() ||
      !Number.isSafeInteger(soTien) ||
      soTien < 0
    ) {
      setLoi("Vui lòng nhập tiền cuối ca hợp lệ.");
      return;
    }

    setLoi("");
    setHienXacNhan(true);
  }

  async function handleDongCa() {
    if (
      biKhoa ||
      !caDangMo ||
      lock.current
    ) return;

    const soTien = Number(tienCuoiCa);

    if (
      !tienCuoiCa.trim() ||
      !Number.isSafeInteger(soTien) ||
      soTien < 0
    ) {
      return;
    }

    lock.current = true;

    try {
      setDangXuLy(true);
      setHienXacNhan(false);
      setLoi("");
      setThongBao("");

      await api.post("/CaLam/dong-ca", {
        tienCuoiCa: soTien,
      });

      setThongBao(
        "Đóng ca thành công. Bạn có thể chấm công ra ca."
      );

      setTienCuoiCa("");

      await taiDuLieu();

    } catch (error) {
      setDaTaiDuLieu(false);
      xuLyLoi(error, "Không thể đóng ca.");
    } finally {
      lock.current = false;
      setDangXuLy(false);
    }
  }

  // ==========================================
  // THỐNG KÊ VÀ BỘ LỌC
  // ==========================================

  const danhSachLoc = useMemo(() => {
    return lichSu.filter(ca => {
      const dungTrangThai =
        boLoc === "all" ||
        ca.trangThai === boLoc;

      const ngay = new Date(ca.thoiGianMo)
        .toLocaleDateString("en-CA");

      return (
        dungTrangThai &&
        (!ngayLoc || ngay === ngayLoc)
      );
    });
  }, [lichSu, boLoc, ngayLoc]);

  const soCaDaDong = lichSu.filter(
    ca => ca.trangThai === "DaDong"
  ).length;

  const tongDoanhThu = lichSu.reduce(
    (sum, ca) => sum + ca.tongDoanhThu,
    0
  );

  const thoiGianCa = caDangMo
    ? thoiLuong(caDangMo.thoiGianMo, hienTai)
    : "00:00:00";

  // ==========================================
  // GIAO DIỆN
  // ==========================================

  return (
    <div className="rrnv-page">

      

      <section className="rrnv-hero">

        <div className="rrnv-hero-image" />

        <div className="rrnv-hero-content">

          <small className="rrnv-eyebrow">
            QUẢN LÝ VẬN HÀNH
          </small>

          <h1>Ca làm việc</h1>

          <p>
            Quản lý tiền đầu ca, theo dõi doanh thu
            và hoàn tất công việc cuối ca.
          </p>

          <span className="rrnv-hero-tag">
            ✦ Kiểm soát doanh thu — Minh bạch vận hành
          </span>

        </div>

      </section>

      <main className="rrnv-main">

        {thongBao && (
          <div className="rrnv-alert success" role="status">
            ✓ {thongBao}
          </div>
        )}

        {loi && (
          <div className="rrnv-alert error" role="alert">
            {loi}
          </div>
        )}

        <div className="rrnv-overview">

          {/* THẺ CA LÀM HIỆN TẠI */}

          <section className="rrnv-clock-card">

            <div className="rrnv-clock-top">
              <span>CA LÀM HIỆN TẠI</span>

              <span className="rrnv-live">
                {daTaiDuLieu && caDangMo
                  ? "● Đang mở"
                  : "◷ Theo dõi ca"}
              </span>
            </div>

            <div className="rrnv-clock-icon">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
              >
                <rect
                  x="3" y="5"
                  width="18" height="16"
                  rx="3"
                />
                <path d="M7 3v4M17 3v4M3 10h18" />
                <path d="m8 15 3 3 5-5" />
              </svg>
            </div>

            <div className="rrnv-clock">
              {daTaiDuLieu ? thoiGianCa : "--:--:--"}
            </div>

            <p className="rrnv-clock-date">
              {caDangMo
                ? `Mở lúc ${thoiGian(caDangMo.thoiGianMo)}`
                : "Thời lượng ca làm việc"}
            </p>

            <div className="rrnv-clock-divider" />

            <span className="rrnv-clock-caption">
              Doanh thu ghi nhận của ca
            </span>

            <strong className="rrnv-revenue">
              {daTaiDuLieu
                ? tien(caDangMo?.tongDoanhThu || 0)
                : "—"}
            </strong>

            <small className="rrnv-clock-hint">
              Nhấn Làm mới để cập nhật doanh thu.
            </small>

          </section>

          {/* THAO TÁC MỞ CA / ĐÓNG CA */}

          <section className="rrnv-action-card">

            <div className="rrnv-section-top">
              <div>
                <small className="rrnv-eyebrow">
                  ĐIỀU HÀNH CA LÀM
                </small>

                <h2>
                  {caDangMo
                    ? "Thông tin ca đang mở"
                    : "Bắt đầu ca làm việc"}
                </h2>
              </div>

              <button
                className="rrnv-secondary"
                disabled={dangTai || dangXuLy}
                onClick={() => void taiDuLieu()}
              >
                ↻ Làm mới
              </button>
            </div>

            {dangTai ? (

              <div className="rrnv-empty">
                Đang tải dữ liệu...
              </div>

            ) : !daTaiDuLieu ? (

              <div className="rrnv-empty">
                <strong>Chưa xác định được trạng thái ca</strong>
                <p>Vui lòng nhấn Làm mới để kiểm tra.</p>
              </div>

            ) : caDangMo ? (

              <>

                <div className="rrnv-shift-status">
                  <span className="rrnv-badge in">
                    ● Đang mở
                  </span>

                  <strong>Ca #{caDangMo.maCa}</strong>
                </div>

                <div className="rrnv-details">

                  <div>
                    <span>Nhân viên</span>
                    <strong>{caDangMo.hoTen}</strong>
                  </div>

                  <div>
                    <span>Chi nhánh</span>
                    <strong>{caDangMo.tenChiNhanh}</strong>
                  </div>

                  <div>
                    <span>Thời gian mở ca</span>
                    <strong>
                      {thoiGian(caDangMo.thoiGianMo)}
                    </strong>
                  </div>

                  <div>
                    <span>Tiền đầu ca</span>
                    <strong>{tien(caDangMo.tienDauCa)}</strong>
                  </div>

                  <div>
                    <span>Doanh thu hiện tại</span>
                    <strong className="rrnv-text-green">
                      {tien(caDangMo.tongDoanhThu)}
                    </strong>
                  </div>

                </div>

                <div className="rrnv-money-field">

                  <label htmlFor="tien-cuoi-ca">
                    Tiền cuối ca
                  </label>

                  <div className="rrnv-money-input">
                    <span>₫</span>

                    <input
                      id="tien-cuoi-ca"
                      type="text"
                      inputMode="numeric"
                      value={dinhDangInput(tienCuoiCa)}
                      disabled={biKhoa}
                      onChange={e =>
                        setTienCuoiCa(laySo(e.target.value))
                      }
                      placeholder="Nhập số tiền cuối ca"
                    />

                    <small>VNĐ</small>
                  </div>

                </div>

                <div className="rrnv-notice">
                  Kiểm tra tiền thực tế, các đơn hàng và
                  giao dịch thanh toán trước khi đóng ca.
                </div>

                <button
                  className="rrnv-primary gold"
                  disabled={biKhoa}
                  onClick={moXacNhanDongCa}
                >
                  {dangXuLy
                    ? "Đang xử lý..."
                    : "✓ Xác nhận đóng ca"}
                </button>

              </>

            ) : (

              <>

                <div className="rrnv-status-icon off">
                  ◷
                </div>

                <div className="rrnv-status-content">
                  <h3 className="rrnv-text-gold">
                    Chưa có ca đang mở
                  </h3>

                  <p>
                    Sau khi chấm công vào ca, nhập
                    số tiền đầu ca để bắt đầu bán hàng.
                  </p>
                </div>

                <div className="rrnv-money-field">

                  <label htmlFor="tien-dau-ca">
                    Tiền đầu ca
                  </label>

                  <div className="rrnv-money-input">
                    <span>₫</span>

                    <input
                      id="tien-dau-ca"
                      type="text"
                      inputMode="numeric"
                      value={dinhDangInput(tienDauCa)}
                      disabled={biKhoa}
                      onChange={e =>
                        setTienDauCa(laySo(e.target.value))
                      }
                      placeholder="Ví dụ: 500.000"
                    />

                    <small>VNĐ</small>
                  </div>

                  <div className="rrnv-quick-money">
                    {[0, 200000, 500000, 1000000].map(
                      value => (
                        <button
                          key={value}
                          disabled={biKhoa}
                          className={
                            tienDauCa === String(value)
                              ? "active" : ""
                          }
                          onClick={() =>
                            setTienDauCa(String(value))
                          }
                        >
                          {tien(value)}
                        </button>
                      )
                    )}
                  </div>

                </div>

                <button
                  className="rrnv-primary"
                  disabled={biKhoa}
                  onClick={() => void handleMoCa()}
                >
                  {dangXuLy
                    ? "Đang xử lý..."
                    : "→ Mở ca làm việc"}
                </button>

                <p className="rrnv-helper">
                  Bạn cần chấm công vào ca trước khi
                  thực hiện nghiệp vụ bán hàng.
                </p>

              </>

            )}

          </section>

        </div>

        {/* THỐNG KÊ */}

        <div className="rrnv-stats">

          <div className="rrnv-stat">
            <div className="rrnv-stat-icon">▤</div>
            <div>
              <span>Tổng số ca</span>
              <strong>{lichSu.length}</strong>
            </div>
          </div>

          <div className="rrnv-stat">
            <div className="rrnv-stat-icon">✓</div>
            <div>
              <span>Ca đã hoàn thành</span>
              <strong>{soCaDaDong}</strong>
            </div>
          </div>

          <div className="rrnv-stat gold">
            <div className="rrnv-stat-icon">₫</div>
            <div>
              <span>Doanh thu các ca trong lịch sử</span>
              <strong>{tien(tongDoanhThu)}</strong>
            </div>
          </div>

        </div>

        {/* LỊCH SỬ CA LÀM */}

        <section className="rrnv-panel">

          <div className="rrnv-section-top">

            <div>
              <h2>Lịch sử ca làm việc</h2>
              <p>
                Tra cứu các ca và doanh thu đã ghi nhận.
              </p>
            </div>

            <span className="rrnv-count">
              {danhSachLoc.length} ca
            </span>

          </div>

          <div className="rrnv-filters">

            {[
              ["all", "Tất cả"],
              ["DangMo", "Đang mở"],
              ["DaDong", "Đã đóng"],
            ].map(([id, label]) => (
              <button
                key={id}
                className={boLoc === id ? "active" : ""}
                onClick={() => setBoLoc(id)}
              >
                {label}
              </button>
            ))}

            <input
              type="date"
              aria-label="Lọc ngày mở ca"
              value={ngayLoc}
              onChange={e => setNgayLoc(e.target.value)}
            />

            <button onClick={() => {
              setBoLoc("all");
              setNgayLoc("");
            }}>
              Xóa bộ lọc
            </button>

          </div>

          {dangTai ? (

            <div className="rrnv-empty">
              Đang tải lịch sử ca...
            </div>

          ) : danhSachLoc.length === 0 ? (

            <div className="rrnv-empty">
              <span>▤</span>
              <strong>Không có ca làm phù hợp</strong>
              <p>Thử thay đổi bộ lọc để xem lịch sử.</p>
            </div>

          ) : (

            <div className="rrnv-table-wrap">

              <table className="rrnv-table">

                <thead>
                  <tr>
                    <th>Mã ca</th>
                    <th>Mở ca</th>
                    <th>Đóng ca</th>
                    <th>Tiền đầu ca</th>
                    <th>Tiền cuối ca</th>
                    <th>Doanh thu</th>
                    <th>Trạng thái</th>
                  </tr>
                </thead>

                <tbody>

                  {danhSachLoc.map(ca => (

                    <tr key={ca.maCa}>

                      <td className="rrnv-strong">
                        #{ca.maCa}
                      </td>

                      <td>{thoiGian(ca.thoiGianMo)}</td>

                      <td>{thoiGian(ca.thoiGianDong)}</td>

                      <td>{tien(ca.tienDauCa)}</td>

                      <td>{tien(ca.tienCuoiCa)}</td>

                      <td className="rrnv-money">
                        {tien(ca.tongDoanhThu)}
                      </td>

                      <td>
                        <span className={
                          `rrnv-badge ${
                            ca.trangThai === "DangMo"
                              ? "in" : "out"
                          }`
                        }>
                          ● {ca.trangThai === "DangMo"
                            ? "Đang mở"
                            : ca.trangThai === "DaDong"
                              ? "Đã đóng"
                              : ca.trangThai}
                        </span>
                      </td>

                    </tr>

                  ))}

                </tbody>

              </table>

            </div>

          )}

        </section>

      </main>

      <footer className="rrnv-footer">
        RestoRevenue AI — Bún đậu Hà Nội Phố
      </footer>

      {/* HỘP THOẠI XÁC NHẬN ĐÓNG CA */}

      {hienXacNhan && caDangMo && (

        <div
          className="rrnv-modal-overlay"
          onClick={() => setHienXacNhan(false)}
        >

          <div
            className="rrnv-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="rrnv-modal-title"
            onClick={e => e.stopPropagation()}
            onKeyDown={e => {
              if (e.key === "Escape") {
                setHienXacNhan(false);
              }
            }}
          >

            <div className="rrnv-status-icon off">
              ✓
            </div>

            <h2 id="rrnv-modal-title">
              Xác nhận đóng ca
            </h2>

            <p>
              Kiểm tra lại thông tin trước khi
              kết thúc ca làm việc.
            </p>

            <div className="rrnv-details">

              <div>
                <span>Mã ca</span>
                <strong>#{caDangMo.maCa}</strong>
              </div>

              <div>
                <span>Tiền đầu ca</span>
                <strong>{tien(caDangMo.tienDauCa)}</strong>
              </div>

              <div>
                <span>Doanh thu đã tải</span>
                <strong>{tien(caDangMo.tongDoanhThu)}</strong>
              </div>

            </div>

            <div className="rrnv-modal-total">
              <span>Tiền cuối ca đã nhập</span>
              <strong>{tien(Number(tienCuoiCa))}</strong>
            </div>

            <div className="rrnv-modal-actions">

              <button
                autoFocus
                className="rrnv-secondary"
                onClick={() => setHienXacNhan(false)}
              >
                Quay lại
              </button>

              <button
                className="rrnv-primary gold"
                disabled={biKhoa}
                onClick={() => void handleDongCa()}
              >
                Xác nhận đóng ca
              </button>

            </div>

          </div>

        </div>

      )}

    </div>
  );
}