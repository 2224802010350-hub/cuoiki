
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import api from "../services/api";
import "./QuanLyBanPage.css";
import "./QuanLyThucDonPage.css";

type MonAn = {
  maMon: number;
  tenMon: string;
  maDanhMuc: number;
  tenDanhMuc: string;
  giaBan: number;
  hinhAnh: string | null;
  moTa: string | null;
  trangThai: boolean;
};

type DanhMuc = {
  maDanhMuc: number;
  tenDanhMuc: string;
  moTa: string | null;
  trangThai: boolean;
};

type MonAnChiNhanh = {
  maMonChiNhanh: number;
  maMon: number;
  tenMon: string;
  giaBan: number;
  maChiNhanh: number;
  tenChiNhanh: string;
  dangBan: boolean;
};

type NhanVien = {
  tenDangNhap: string;
  maTaiKhoan?: number;
  maChiNhanh: number;
  tenChiNhanh?: string;
};

function boDau(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase();
}

function dinhDangTien(gia: number) {
  return gia.toLocaleString("vi-VN") + " đ";
}

// ==========================================
// HÌNH ẢNH MÓN ĂN
// ==========================================

function AnhMonAn({
  maMon,
  tenMon,
  monGoc,
}: {
  maMon: number;
  tenMon: string;
  monGoc?: MonAn;
}) {
  const fallbackTheoDanhMuc: Record<number, string> = {
    1: "bun-dau.webp",
    2: "do-uong.webp",
    3: "mon-them.webp",
    4: "combo.webp",
    5: "an-vat.webp",
  };

  const fallback =
    fallbackTheoDanhMuc[monGoc?.maDanhMuc || 0];

  const sources = [
    `/images/menu/mon-${maMon}.webp`,
  ];

  if (monGoc?.hinhAnh) {
    sources.push(monGoc.hinhAnh);
  }

  if (fallback) {
    sources.push(`/images/menu/${fallback}`);
  }

  const danhSachAnh = [...new Set(sources)];

  const [index, setIndex] = useState(0);

  useEffect(() => {
    setIndex(0);
  }, [maMon, monGoc?.hinhAnh]);

  if (index >= danhSachAnh.length) {
    return (
      <div className="qld-no-image">
        <svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
          <circle cx="32" cy="32" r="23"
            stroke="currentColor" strokeWidth="3" />
          <circle cx="32" cy="32" r="15"
            stroke="currentColor" strokeWidth="2" />
          <path d="M8 8v15m-4-15v9a4 4 0 0 0 8 0V8
            M56 8c-6 5-6 15 0 18v30"
            stroke="currentColor" strokeWidth="2.5"
            strokeLinecap="round" />
        </svg>

        <span>Chưa có ảnh món ăn</span>
      </div>
    );
  }

  return (
    <img
      src={danhSachAnh[index]}
      alt={tenMon}
      loading="lazy"
      onError={() => setIndex(i => i + 1)}
    />
  );
}

// ==========================================
// QUẢN LÝ THỰC ĐƠN
// ==========================================

function QuanLyThucDonPage() {
  const navigate = useNavigate();

  const [maChiNhanh, setMaChiNhanh] =
    useState<number | null>(null);

  const [tenChiNhanh, setTenChiNhanh] =
    useState("");

  const [danhSachMon, setDanhSachMon] =
    useState<MonAnChiNhanh[]>([]);

  const [tatCaMon, setTatCaMon] =
    useState<MonAn[]>([]);

  const [danhMuc, setDanhMuc] =
    useState<DanhMuc[]>([]);

  const [dangTai, setDangTai] = useState(true);
  const [dangLuu, setDangLuu] = useState(false);

  const [loi, setLoi] = useState("");
  const [thanhCong, setThanhCong] = useState("");

  const [tuKhoa, setTuKhoa] = useState("");
  const [locDanhMuc, setLocDanhMuc] = useState("all");
  const [locTrangThai, setLocTrangThai] = useState("all");

  const [kieuHienThi, setKieuHienThi] =
    useState<"grid" | "list">("grid");

  const [hienModal, setHienModal] =
    useState(false);

  const [monDuocChon, setMonDuocChon] =
    useState("");

  const [loiForm, setLoiForm] =
    useState("");

  const [dangCapNhat, setDangCapNhat] =
    useState<number | null>(null);

  const requestLock = useRef(false);

  function layLoi(error: unknown, macDinh: string) {
    if (axios.isAxiosError(error)) {
      if (error.response?.status === 401) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/login", { replace: true });

        return "Phiên đăng nhập đã hết hạn.";
      }

      if (error.response?.status === 403)
        return "Bạn không có quyền thực hiện.";

      if (typeof error.response?.data?.message === "string")
        return error.response.data.message;

      if (!error.response)
        return "Không thể kết nối với máy chủ.";
    }

    return macDinh;
  }

  // ==========================================
  // TẢI DỮ LIỆU
  // ==========================================

  async function taiDuLieu(chiNhanh: number) {
    try {
      setDangTai(true);
      setLoi("");

      const [resThucDon, resMonAn, resDanhMuc] =
        await Promise.all([
          api.get<MonAnChiNhanh[]>(
            `/MonAnChiNhanh/chi-nhanh/${chiNhanh}`
          ),
          api.get<MonAn[]>("/MonAn"),
          api.get<DanhMuc[]>("/DanhMucMon"),
        ]);

      setDanhSachMon(resThucDon.data);
      setTatCaMon(resMonAn.data);
      setDanhMuc(resDanhMuc.data);

      if (resThucDon.data.length) {
        setTenChiNhanh(
          resThucDon.data[0].tenChiNhanh
        );
      }

    } catch (error) {
      setLoi(layLoi(error, "Không thể tải dữ liệu thực đơn."));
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
          user.maTaiKhoan != null && n.maTaiKhoan != null
            ? n.maTaiKhoan === user.maTaiKhoan
            : n.tenDangNhap === (
                user.tenDangNhap || user.TenDangNhap
              )
        );

        if (!nv) {
          setLoi("Không xác định được chi nhánh.");
          setDangTai(false);
          return;
        }

        setMaChiNhanh(nv.maChiNhanh);
        setTenChiNhanh(nv.tenChiNhanh || "");

        await taiDuLieu(nv.maChiNhanh);

      } catch (error) {
        setLoi(layLoi(error, "Không thể xác định chi nhánh."));
        setDangTai(false);
      }
    }

    void khoiTao();
  }, []);

  // ==========================================
  // THÔNG TIN MÓN GỐC
  // ==========================================

  function layMonGoc(maMon: number) {
    return tatCaMon.find(m => m.maMon === maMon);
  }

  function layTenDanhMuc(maMon: number) {
    return layMonGoc(maMon)?.tenDanhMuc ||
      "Chưa phân loại";
  }

  function dangBanThucTe(mon: MonAnChiNhanh) {
    return mon.dangBan &&
      layMonGoc(mon.maMon)?.trangThai === true;
  }

  const monCoTheGan = tatCaMon.filter(mon =>
    mon.trangThai &&
    !danhSachMon.some(m => m.maMon === mon.maMon)
  );

  const monChon = monCoTheGan.find(
    m => String(m.maMon) === monDuocChon
  );

  // ==========================================
  // GÁN MÓN VÀO CHI NHÁNH
  // ==========================================

  function moModal() {
    setMonDuocChon("");
    setLoiForm("");
    setHienModal(true);
  }

  function dongModal() {
    if (requestLock.current) return;

    setHienModal(false);
    setMonDuocChon("");
    setLoiForm("");
  }

  async function ganMon(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (requestLock.current) return;

    if (!monChon || maChiNhanh === null) {
      setLoiForm("Vui lòng chọn món ăn hợp lệ.");
      return;
    }

    requestLock.current = true;

    try {
      setDangLuu(true);
      setLoiForm("");
      setThanhCong("");

      await api.post("/MonAnChiNhanh", {
        maMon: monChon.maMon,
        maChiNhanh,
      });

      setThanhCong(
        `Đã gán món ${monChon.tenMon} vào chi nhánh.`
      );

      setHienModal(false);
      setMonDuocChon("");

      await taiDuLieu(maChiNhanh);

    } catch (error) {
      setLoiForm(
        layLoi(error, "Không thể gán món vào chi nhánh.")
      );
    } finally {
      requestLock.current = false;
      setDangLuu(false);
    }
  }

  // ==========================================
  // BẬT / TẮT BÁN MÓN
  // ==========================================

  async function thayDoiTrangThai(mon: MonAnChiNhanh) {
    if (
      requestLock.current ||
      dangTai ||
      maChiNhanh === null
    ) return;

    const trangThaiMoi = !mon.dangBan;
    const monGoc = layMonGoc(mon.maMon);

    if (trangThaiMoi && !monGoc?.trangThai) {
      setLoi("Món đang ngừng hoạt động toàn hệ thống.");
      return;
    }

    const confirmed = window.confirm(
      trangThaiMoi
        ? `Mở bán món "${mon.tenMon}"?`
        : `Ngừng bán món "${mon.tenMon}"?`
    );

    if (!confirmed) return;

    requestLock.current = true;

    try {
      setDangCapNhat(mon.maMonChiNhanh);
      setLoi("");
      setThanhCong("");

      await api.patch(
        `/MonAnChiNhanh/${mon.maMonChiNhanh}/dang-ban`,
        trangThaiMoi,
        {
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      // Cập nhật sau khi API xác nhận thành công.
      setDanhSachMon(prev =>
        prev.map(m =>
          m.maMonChiNhanh === mon.maMonChiNhanh
            ? { ...m, dangBan: trangThaiMoi }
            : m
        )
      );

      setThanhCong(
        trangThaiMoi
          ? `Đã mở bán món ${mon.tenMon}.`
          : `Đã ngừng bán món ${mon.tenMon}.`
      );

      await taiDuLieu(maChiNhanh);

    } catch (error) {
      const message = layLoi(
        error,
        "Không thể cập nhật trạng thái món."
      );

      await taiDuLieu(maChiNhanh);
      setLoi(message);

    } finally {
      requestLock.current = false;
      setDangCapNhat(null);
    }
  }

  // ==========================================
  // TÌM KIẾM VÀ THỐNG KÊ
  // ==========================================

  const danhSachHienThi = danhSachMon.filter(mon => {

    const monGoc = layMonGoc(mon.maMon);

    const keyword = boDau(tuKhoa.trim());

    const khopTuKhoa = boDau(
      mon.tenMon + " " + mon.maMon
    ).includes(keyword);

    const khopDanhMuc =
      locDanhMuc === "all" ||
      monGoc?.maDanhMuc === Number(locDanhMuc);

    const khopTrangThai =
      locTrangThai === "all" ||
      (locTrangThai === "on" && dangBanThucTe(mon)) ||
      (locTrangThai === "off" && !dangBanThucTe(mon));

    return khopTuKhoa &&
      khopDanhMuc &&
      khopTrangThai;
  });

  const tongSoMon = danhSachMon.length;

  const soMonDangBan =
    danhSachMon.filter(dangBanThucTe).length;

  const soMonNgungBan =
    tongSoMon - soMonDangBan;

  const dangThaoTac =
    dangLuu || dangCapNhat !== null || dangTai;

  // ==========================================
  // GIAO DIỆN
  // ==========================================

  return (
    <div className="rrmg-page qld-page">

      <header className="rrmg-header">

        <div>
          <strong>RestoRevenue <span>AI</span></strong>
          <small>Bún đậu Hà Nội Phố</small>
        </div>

        <button
          className="rrmg-btn light"
          onClick={() => navigate("/dashboard")}
        >
          ← Dashboard
        </button>

      </header>

      <main className="rrmg-main">

        <section className="rrmg-hero">

          <div className="rrmg-hero-content">
            <small>MENU MANAGEMENT</small>
            <h1>Quản lý thực đơn</h1>

            <p>
              Quản lý món ăn và trạng thái phục vụ
              tại chi nhánh.
            </p>

            <span className="rrmg-branch">
              ◉ {tenChiNhanh || "Quản lý chi nhánh"}
            </span>
          </div>

          <div className="rrmg-hero-art" />

        </section>

        <nav className="rrmg-tabs">

          <button onClick={() => navigate("/quan-ly-ban")}>
            ▦ Quản lý bàn
          </button>

          <button className="active" aria-current="page">
            ☷ Quản lý thực đơn
          </button>

        </nav>

        {loi && (
          <div className="rrmg-alert error" role="alert">
            {loi}
          </div>
        )}

        {thanhCong && (
          <div className="rrmg-alert success" role="status">
            ✓ {thanhCong}
          </div>
        )}

        {/* THỐNG KÊ */}

        <section className="rrmg-stats">

          {[
            {
              label: "Tổng số món",
              value: tongSoMon,
              icon: "☷",
              color: "",
            },
            {
              label: "Đang bán",
              value: soMonDangBan,
              icon: "✓",
              color: "green",
            },
            {
              label: "Ngừng bán",
              value: soMonNgungBan,
              icon: "Ⅱ",
              color: "gold",
            },
            {
              label: "Món có thể gán",
              value: monCoTheGan.length,
              icon: "+",
              color: "",
            },
          ].map(item => (

            <article className="rrmg-stat" key={item.label}>

              <div className={`rrmg-stat-icon ${item.color}`}>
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

        {/* TOOLBAR */}

        <section className="rrmg-toolbar">

          <div className="rrmg-title">
            <small>FOOD & BEVERAGE</small>
            <h2>Thực đơn chi nhánh</h2>

            <p>
              {danhSachHienThi.length} / {tongSoMon} món ăn
            </p>
          </div>

          <div className="rrmg-actions">

            <button
              className="rrmg-btn outline"
              disabled={dangThaoTac || maChiNhanh === null}
              onClick={() => {
                if (maChiNhanh !== null)
                  void taiDuLieu(maChiNhanh);
              }}
            >
              ↻ Làm mới
            </button>

            <button
              className="rrmg-btn primary"
              disabled={dangThaoTac || maChiNhanh === null}
              onClick={moModal}
            >
              + Gán món
            </button>

          </div>

        </section>

        {/* TÌM KIẾM */}

        <div className="rrmg-filter">

          <input
            value={tuKhoa}
            onChange={e => setTuKhoa(e.target.value)}
            placeholder="Tìm tên món ăn, mã món..."
            aria-label="Tìm món ăn"
          />

          <select
            value={locTrangThai}
            onChange={e => setLocTrangThai(e.target.value)}
            aria-label="Lọc trạng thái"
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="on">Đang bán</option>
            <option value="off">Ngừng bán</option>
          </select>

          <div className="qld-view-switch">

            <button
              className={kieuHienThi === "grid" ? "active" : ""}
              onClick={() => setKieuHienThi("grid")}
              title="Hiển thị dạng thẻ"
              aria-label="Dạng thẻ"
              aria-pressed={kieuHienThi === "grid"}
            >
              ▦
            </button>

            <button
              className={kieuHienThi === "list" ? "active" : ""}
              onClick={() => setKieuHienThi("list")}
              title="Hiển thị danh sách"
              aria-label="Dạng danh sách"
              aria-pressed={kieuHienThi === "list"}
            >
              ☷
            </button>

          </div>

        </div>

        {/* DANH MỤC MÓN ĂN */}

        <div className="qld-categories">

          <button
            className={locDanhMuc === "all" ? "active" : ""}
            onClick={() => setLocDanhMuc("all")}
          >
            Tất cả
            <span>{tongSoMon}</span>
          </button>

          {danhMuc.map(dm => {

            const count = danhSachMon.filter(
              mon => layMonGoc(mon.maMon)?.maDanhMuc ===
                dm.maDanhMuc
            ).length;

            return (
              <button
                key={dm.maDanhMuc}
                className={
                  locDanhMuc === String(dm.maDanhMuc)
                    ? "active"
                    : ""
                }
                onClick={() =>
                  setLocDanhMuc(String(dm.maDanhMuc))
                }
              >
                {dm.tenDanhMuc}
                <span>{count}</span>
              </button>
            );
          })}

        </div>

        {/* DANH SÁCH MÓN */}

        {dangTai ? (

          <div className="rrmg-empty">
            Đang tải thực đơn...
          </div>

        ) : (

          <section className={`qld-grid ${kieuHienThi}`}>

            {danhSachHienThi.map(mon => {

              const monGoc = layMonGoc(mon.maMon);

              const active = dangBanThucTe(mon);

              const trangThai = !monGoc
                ? "Chưa có dữ liệu món"
                : !monGoc.trangThai
                  ? "Ngừng toàn hệ thống"
                  : active
                    ? "Đang bán"
                    : "Ngừng bán";

              const disabled =
                dangThaoTac ||
                (!mon.dangBan && !monGoc?.trangThai);

              return (

                <article
                  key={mon.maMonChiNhanh}
                  className={`qld-card ${
                    active ? "selling" : "stopped"
                  }`}
                >

                  <div className="qld-photo">

                    <AnhMonAn
                      maMon={mon.maMon}
                      tenMon={mon.tenMon}
                      monGoc={monGoc}
                    />

                    <span className={`qld-photo-status ${
                      active ? "on" : "off"
                    }`}>
                      {trangThai}
                    </span>

                  </div>

                  <div className="qld-card-content">

                    <div className="qld-meta">
                      <span>{layTenDanhMuc(mon.maMon)}</span>
                      <small>#{mon.maMon}</small>
                    </div>

                    <h3>{mon.tenMon}</h3>

                    <strong className="qld-price">
                      {dinhDangTien(mon.giaBan)}
                    </strong>

                    <div className="qld-card-bottom">

                      <div>
                        <small>Trạng thái tại chi nhánh</small>

                        <strong>
                          {dangCapNhat === mon.maMonChiNhanh
                            ? "Đang cập nhật..."
                            : mon.dangBan
                              ? "Đã bật bán"
                              : "Đã tắt bán"}
                        </strong>
                      </div>

                      <button
                        type="button"
                        role="switch"
                        aria-checked={mon.dangBan}
                        aria-label={`Trạng thái bán ${mon.tenMon}`}
                        title={mon.dangBan ? "Ngừng bán" : "Mở bán"}
                        className={`qld-toggle ${
                          mon.dangBan ? "on" : ""
                        }`}
                        disabled={disabled}
                        onClick={() => void thayDoiTrangThai(mon)}
                      >
                        <span />
                      </button>

                    </div>

                    {!monGoc?.trangThai && (
                      <div className="qld-warning">
                        Món chưa được phép bán trên hệ thống.
                      </div>
                    )}

                  </div>

                </article>

              );
            })}

            {!danhSachHienThi.length && (
              <div className="rrmg-empty">
                Không tìm thấy món ăn phù hợp.
              </div>
            )}

          </section>

        )}

      </main>

      {/* MODAL GÁN MÓN */}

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
            aria-labelledby="gan-mon-title"
          >

            <div className="rrmg-modal-heading">

              <div>
                <small>MENU MANAGEMENT</small>
                <h2 id="gan-mon-title">
                  Gán món vào chi nhánh
                </h2>
              </div>

              <button
                className="rrmg-close"
                aria-label="Đóng"
                onClick={dongModal}
                disabled={dangLuu}
              >
                ×
              </button>

            </div>

            {loiForm && (
              <div className="rrmg-alert error">
                {loiForm}
              </div>
            )}

            <form onSubmit={ganMon}>

              <label>
                Chọn món ăn có sẵn *

                <select
                  required
                  value={monDuocChon}
                  disabled={dangLuu}
                  onChange={e => setMonDuocChon(e.target.value)}
                >
                  <option value="">
                    -- Chọn món ăn --
                  </option>

                  {monCoTheGan.map(mon => (
                    <option key={mon.maMon} value={mon.maMon}>
                      {mon.tenMon} — {dinhDangTien(mon.giaBan)}
                    </option>
                  ))}

                </select>
              </label>

              {monChon && (

                <div className="qld-modal-preview">

                  <div className="qld-preview-photo">
                    <AnhMonAn
                      maMon={monChon.maMon}
                      tenMon={monChon.tenMon}
                      monGoc={monChon}
                    />
                  </div>

                  <div>
                    <small>{monChon.tenDanhMuc}</small>
                    <h3>{monChon.tenMon}</h3>

                    <strong>
                      {dinhDangTien(monChon.giaBan)}
                    </strong>
                  </div>

                </div>

              )}

              <p className="rrmg-note">
                {monCoTheGan.length === 0
                  ? "Không còn món đang hoạt động nào có thể gán."
                  : "Chỉ gán các món đang hoạt động và chưa có trong chi nhánh."}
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
                  disabled={dangLuu || !monChon}
                >
                  {dangLuu ? "Đang lưu..." : "✓ Gán món"}
                </button>

              </div>

            </form>

          </div>

        </div>

      )}

      <footer className="rrmg-footer">
        RestoRevenue AI — Quản lý thực đơn nhà hàng
      </footer>

    </div>
  );
}

export default QuanLyThucDonPage;
