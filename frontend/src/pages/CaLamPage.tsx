import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import api from "../services/api";
import "./NhanVienVanHanh.css";
import "./CaLamPage.css";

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
  doanhThuTienMat?: number;
  doanhThuChuyenKhoan?: number;
  doanhThuVnPay?: number;
  soGiaoDichVnPayChoXuLy?: number;
  tienMatDuKien?: number;
  chenhLechTienMat?: number | null;
  ghiChuChenhLech?: string | null;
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
  const [ghiChuChenhLech, setGhiChuChenhLech] = useState("");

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

      if (ca?.maCa !== caDangMo?.maCa) {
        setGhiChuChenhLech("");
        setTienCuoiCa("");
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

    if (canGhiChu && !ghiChuChenhLech.trim()) {
      setLoi("Vui lòng nhập lý do chênh lệch tiền mặt.");
      document.getElementById("ghi-chu-chenh-lech")?.focus();
      return;
    }
    if (tienMatDuKien === undefined || choXuLy > 0) {
      setLoi("Vui lòng xử lý giao dịch chờ và làm mới dữ liệu trước khi đóng ca.");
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

    if (tienMatDuKien === undefined || choXuLy > 0 || (canGhiChu && !ghiChuChenhLech.trim())) {
      setHienXacNhan(false);
      setLoi("Vui lòng kiểm tra lại dữ liệu và lý do chênh lệch.");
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
        ghiChuChenhLech: canGhiChu ? ghiChuChenhLech.trim() : null,
      });

      setThongBao(
        "Đóng ca thành công. Bạn có thể chấm công ra ca."
      );

      setTienCuoiCa("");
      setGhiChuChenhLech("");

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

  const tienMatDuKien = caDangMo?.tienMatDuKien;
  const choXuLy = caDangMo?.soGiaoDichVnPayChoXuLy ?? 0;
  const chenhLech = tienMatDuKien !== undefined && tienCuoiCa.trim()
    ? Math.round((Number(tienCuoiCa) - tienMatDuKien) * 100) / 100 : undefined;
  const canGhiChu = chenhLech !== undefined && chenhLech !== 0;

  const thoiGianCa = caDangMo
    ? thoiLuong(caDangMo.thoiGianMo, hienTai)
    : "00:00:00";

  // ==========================================
  // GIAO DIỆN
  // ==========================================

  return (
    <div className="rrnv-page cl-page">

      

      <header className="cl-header">
        <div><small>QUẢN LÝ VẬN HÀNH</small><h1>Ca làm việc</h1>
          <p>{daTaiDuLieu && caDangMo ? `${caDangMo.tenChiNhanh} · ${caDangMo.hoTen} · Ca #${caDangMo.maCa}` : "Theo dõi doanh thu và đối soát cuối ca"}</p></div>
        <button className="rrnv-secondary" disabled={dangTai || dangXuLy} onClick={() => void taiDuLieu()}>↻ Làm mới</button>
      </header>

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

            <div className="cl-clock-grid">
              <div><span>Thời lượng làm việc</span><div className="rrnv-clock">{daTaiDuLieu ? thoiGianCa : "--:--:--"}</div></div>
              <div><span>Tổng doanh thu</span><strong className="rrnv-revenue">{daTaiDuLieu ? tien(caDangMo?.tongDoanhThu ?? 0) : "—"}</strong></div>
            </div>
            <p className="rrnv-clock-date">{caDangMo ? `Mở lúc ${thoiGian(caDangMo.thoiGianMo)}` : "Chưa có ca đang mở"}</p>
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
                    ? "Tài chính trong ca"
                    : "Bắt đầu ca làm việc"}
                </h2>
              </div>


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

                <div className="cl-finance-grid">
                  {[
                    { label: "Tiền đầu ca", value: caDangMo.tienDauCa, icon: "₫", tone: "gold" },
                    { label: "Tiền mặt", value: caDangMo.doanhThuTienMat, icon: "▤", tone: "green" },
                    { label: "Chuyển khoản", value: caDangMo.doanhThuChuyenKhoan, icon: "⇄", tone: "gold" },
                    { label: "VNPAY", value: caDangMo.doanhThuVnPay, icon: "▦", tone: "blue" },
                  ].map(item => <div className={`cl-finance ${item.tone}`} key={item.label}><span className="cl-finance-icon" aria-hidden="true">{item.icon}</span><span>{item.label}</span><strong>{tien(item.value)}</strong></div>)}
                </div>
                <div className="cl-reconcile">
                  <h3>Đối soát cuối ca</h3>
                  <div className="cl-expected"><span>Tiền mặt dự kiến trong két</span><strong>{tien(tienMatDuKien)}</strong></div>
                {choXuLy > 0 && <div className="rrnv-alert error">Còn {choXuLy} giao dịch VNPAY đang chờ hoặc cần đối soát. Hãy xử lý và làm mới trước khi đóng ca.</div>}

                <div className="rrnv-money-field">

                  <label htmlFor="tien-cuoi-ca">
                    Tiền mặt thực tế cuối ca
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

                <div className="cl-difference"><span>Chênh lệch tiền mặt</span><strong className={chenhLech === undefined ? "" : chenhLech === 0 ? "cl-balanced" : "cl-unbalanced"}>{tien(chenhLech)}</strong></div>
                {canGhiChu && (
                  <div className="cl-note-field">
                    <label htmlFor="ghi-chu-chenh-lech">Lý do chênh lệch <span>*</span></label>
                    <p>{(chenhLech ?? 0) < 0 ? "Thiếu" : "Thừa"} {tien(Math.abs(chenhLech ?? 0))}. Vui lòng ghi rõ lý do.</p>
                    <textarea
                      id="ghi-chu-chenh-lech"
                      value={ghiChuChenhLech}
                      onChange={e => setGhiChuChenhLech(e.target.value)}
                      placeholder="Ví dụ: Trả nhầm tiền thừa cho khách..."
                      maxLength={500}
                      rows={3}
                      required
                      disabled={biKhoa}
                    />
                    <small>{ghiChuChenhLech.length}/500 ký tự</small>
                  </div>
                )}
                <div className="rrnv-notice">VNPAY và chuyển khoản không tính vào két. Tiền dự kiến chưa bao gồm các khoản thu chi khác.</div>
                <button
                  className="rrnv-primary gold"
                  disabled={biKhoa || choXuLy > 0 || tienMatDuKien === undefined || (canGhiChu && !ghiChuChenhLech.trim())}
                  onClick={moXacNhanDongCa}
                >
                  {dangXuLy
                    ? "Đang xử lý..."
                    : "✓ Xác nhận đóng ca"}
                </button>
                </div>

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
                    <th>Tiền mặt</th><th>Chuyển khoản</th><th>VNPAY</th>
                    <th>Chênh lệch</th>
                    <th>Ghi chú chênh lệch</th>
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
                      <td>{tien(ca.doanhThuTienMat)}</td>
                      <td>{tien(ca.doanhThuChuyenKhoan)}</td>
                      <td>{tien(ca.doanhThuVnPay)}</td>
                      <td className={ca.chenhLechTienMat == null ? "" : ca.chenhLechTienMat === 0 ? "cl-balanced" : "cl-unbalanced"}>
                        {tien(ca.chenhLechTienMat)}
                      </td>
                      <td className="cl-history-note">{ca.ghiChuChenhLech || "—"}</td>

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

            <div className="rrnv-details">
              <div><span>Tiền mặt dự kiến</span><strong>{tien(tienMatDuKien)}</strong></div>
              <div><span>Chênh lệch</span><strong>{tien(chenhLech)}</strong></div>
            </div>
            <div className="rrnv-modal-total">
              <span>Tiền mặt cuối ca đã nhập</span>
              <strong>{tien(Number(tienCuoiCa))}</strong>
            </div>

            {canGhiChu && (
              <div className="cl-note-preview">
                <strong>Lý do chênh lệch</strong>
                <p>{ghiChuChenhLech.trim()}</p>
              </div>
            )}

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
                disabled={biKhoa || choXuLy > 0 || (canGhiChu && !ghiChuChenhLech.trim())}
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
