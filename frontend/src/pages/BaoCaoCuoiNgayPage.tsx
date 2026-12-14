
import {
  useEffect,
  useRef,
  useState,
} from "react";

import { useNavigate } from "react-router-dom";
import axios from "axios";
import api from "../services/api";
import "./BaoCaoCuoiNgayPage.css";

// =====================================================
// KIỂU DỮ LIỆU
// =====================================================

type NhanVien = {
  maTaiKhoan?: number;
  tenDangNhap: string;
  maChiNhanh: number;
  tenChiNhanh?: string;
};

type BaoCao = {
  maBaoCao: number;
  tenChiNhanh: string;
  hoTenNhanVien: string;
  ngayBaoCao: string;
  doanhThu: number;
  soDonHang: number;
  noiDung?: string;
  trangThai: string;
};

type DoanhThuCa = {
  maCa: number;
  doanhThu: number;
  soHoaDon: number;
};

type MonBan = {
  maMon: number;
  tenMon: string;
  soLuong: number;
  doanhThu: number;
};

type TongHop = {
  ngay: string;
  ngayHienTai: string;
  doanhThu: number;
  soDonHang: number;
  soHoaDon: number;
  chiPhiNhapKho: number;
  theoCa: DoanhThuCa[];
  monBan: MonBan[];
};

type IconName =
  | "money"
  | "orders"
  | "receipt"
  | "average"
  | "package"
  | "food"
  | "calendar"
  | "refresh"
  | "chart"
  | "history"
  | "check"
  | "file"
  | "close"
  | "search";

// =====================================================
// ICON SVG
// =====================================================

function Icon({
  name,
  size = 22,
}: {
  name: IconName;
  size?: number;
}) {
  const paths: Record<IconName, React.ReactNode> = {
    money: (
      <>
        <rect x="2" y="5" width="20" height="14" rx="2" />
        <circle cx="12" cy="12" r="3" />
        <path d="M6 9h.01M18 15h.01" />
      </>
    ),

    orders: (
      <>
        <rect x="5" y="4" width="14" height="17" rx="2" />
        <path d="M9 4V2h6v2M9 10h6M9 14h6M9 18h4" />
      </>
    ),

    receipt: (
      <>
        <path d="M5 3l3 2 4-2 4 2 3-2v18l-3-2-4 2-4-2-3 2Z" />
        <path d="M9 9h6M9 13h6" />
      </>
    ),

    average: (
      <>
        <path d="M3 19V5M3 19h18M7 15l5-6 4 3 5-7" />
        <path d="M16 5h5v5" />
      </>
    ),

    package: (
      <>
        <path d="m12 3 9 5v9l-9 5-9-5V8Z" />
        <path d="m3 8 9 5 9-5M12 13v9M7 5.8l9 5" />
      </>
    ),

    food: (
      <>
        <path d="M3 15h18M5 15a7 7 0 0 1 14 0M12 6V4M3 19h18" />
      </>
    ),

    calendar: (
      <>
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M7 3v4M17 3v4M3 10h18M8 14h2M14 14h2M8 17h2" />
      </>
    ),

    refresh: (
      <>
        <path d="M20 10a8 8 0 1 0-2 8M20 4v6h-6" />
      </>
    ),

    chart: (
      <>
        <path d="M3 3v18h18M7 17v-5M12 17V8M17 17V4" />
      </>
    ),

    history: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l4 2" />
      </>
    ),

    check: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="m8 12 3 3 5-6" />
      </>
    ),

    file: (
      <>
        <path d="M5 3h10l4 4v14H5Z" />
        <path d="M14 3v5h5M8 12h8M8 16h8" />
      </>
    ),

    close: <path d="m6 6 12 12M18 6 6 18" />,

    search: (
      <>
        <circle cx="10" cy="10" r="6" />
        <path d="m15 15 6 6" />
      </>
    ),
  };

  return (
    <svg
      width={size}
      height={size}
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

// =====================================================
// HÀM TIỆN ÍCH
// =====================================================

const tien = (n: number) =>
  n.toLocaleString("vi-VN", {
    maximumFractionDigits: 0,
  }) + " đ";

const so = (n: number) =>
  n.toLocaleString("vi-VN", {
    maximumFractionDigits: 2,
  });

function ngayLocal() {
  return new Date(Date.now() + 7 * 3600000)
    .toISOString()
    .slice(0, 10);
}

function ngayISO(value?: string) {
  return value ? value.slice(0, 10) : "";
}

function hienNgay(value?: string) {
  if (!value) return "—";

  const date = ngayISO(value);
  const [year, month, day] = date.split("-");

  return `${day}/${month}/${year}`;
}

function hienThoiGian(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime()))
    return value;

  return date.toLocaleString("vi-VN");
}

function boDau(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase();
}

function loiApi(e: unknown) {
  if (axios.isAxiosError(e)) {

    if (e.response?.status === 401)
      return "Phiên đăng nhập đã hết hạn.";

    if (e.response?.status === 403)
      return "Bạn không có quyền truy cập.";

    if (
      typeof e.response?.data?.message === "string"
    ) {
      return e.response.data.message;
    }

    if (
      typeof e.response?.data?.title === "string"
    ) {
      return e.response.data.title;
    }

    if (!e.response)
      return "Không thể kết nối Backend.";

    return `Lỗi API: ${e.response.status}`;
  }

  return e instanceof Error
    ? e.message
    : "Có lỗi xảy ra.";
}

// =====================================================
// THẺ THỐNG KÊ
// =====================================================

function StatCard({
  title,
  value,
  subtitle,
  icon,
  color = "green",
}: {
  title: string;
  value: string | number;
  subtitle: string;
  icon: IconName;
  color?: "green" | "gold" | "blue";
}) {
  return (
    <article className={`bc-stat ${color}`}>

      <div className="bc-stat-top">

        <span className="bc-stat-icon">
          <Icon name={icon} />
        </span>

        <span className="bc-stat-tag">
          Trong ngày
        </span>

      </div>

      <p>{title}</p>

      <strong>{value}</strong>

      <small>{subtitle}</small>

    </article>
  );
}

// =====================================================
// BIỂU ĐỒ DOANH THU THEO CA
// =====================================================

function BieuDoTheoCa({
  data,
}: {
  data: DoanhThuCa[];
}) {
  const danhSach = [...data].sort(
    (a, b) => a.maCa - b.maCa
  );

  const maxValue = Math.max(
    1,
    ...danhSach.map(c => c.doanhThu)
  );

  if (!danhSach.length) {
    return (
      <div className="bc-empty">
        <Icon name="chart" size={36} />
        <strong>Chưa có dữ liệu doanh thu</strong>
        <span>
          Chưa có hóa đơn được thanh toán trong ngày.
        </span>
      </div>
    );
  }

  return (
    <div className="bc-shift-chart">

      {danhSach.map((ca, index) => (

        <div
          className="bc-chart-row"
          key={ca.maCa}
        >

          <div className="bc-chart-label">

            <div>
              <strong>Ca #{ca.maCa}</strong>

              <small>
                {so(ca.soHoaDon)} hóa đơn
              </small>
            </div>

            <b>{tien(ca.doanhThu)}</b>

          </div>

          <div className="bc-chart-track">

            <div
              className={`bc-chart-fill ${
                index % 2 === 1 ? "gold" : ""
              }`}
              style={{
                width: `${
                  Math.max(
                    0,
                    ca.doanhThu / maxValue * 100
                  )
                }%`,
              }}
              title={tien(ca.doanhThu)}
            />

          </div>

        </div>

      ))}

    </div>
  );
}

// =====================================================
// BIỂU ĐỒ PHÂN BỐ DOANH THU THEO CA
// =====================================================

function BieuDoTyTrong({
  data,
}: {
  data: DoanhThuCa[];
}) {
  const colors = [
    "#155738",
    "#d8a43d",
    "#83a98b",
    "#b6c99e",
    "#7598a8",
    "#c6b38a",
  ];

  const danhSach = [...data]
    .filter(c => c.doanhThu > 0)
    .sort((a, b) => b.doanhThu - a.doanhThu);

  const tongTien = danhSach.reduce(
    (sum, ca) => sum + ca.doanhThu,
    0
  );

  let start = 0;

  const segments = danhSach.map((ca, index) => {
    const begin = start;

    start +=
      ca.doanhThu / Math.max(tongTien, 1) * 100;

    const end = Math.min(100, start);

    return (
      `${colors[index % colors.length]} ` +
      `${begin}% ${end}%`
    );
  });

  const background = tongTien > 0
    ? `conic-gradient(${segments.join(", ")})`
    : "#e7ede4";

  return (
    <div className="bc-distribution">

      <div
        className="bc-donut"
        style={{ background }}
      >

        <div className="bc-donut-center">

          <small>Ca có doanh thu</small>

          <strong>{danhSach.length}</strong>

          <span>trong ngày</span>

        </div>

      </div>

      <div className="bc-donut-legend">

        {danhSach.map((ca, index) => (

          <div
            className="bc-legend-row"
            key={ca.maCa}
          >

            <span
              className="bc-legend-dot"
              style={{
                background:
                  colors[index % colors.length],
              }}
            />

            <div>

              <strong>Ca #{ca.maCa}</strong>

              <small>{tien(ca.doanhThu)}</small>

            </div>

            <b>
              {(
                ca.doanhThu /
                Math.max(tongTien, 1) *
                100
              ).toFixed(1)}%
            </b>

          </div>

        ))}

        {!danhSach.length && (
          <p className="bc-muted">
            Chưa có doanh thu để phân tích.
          </p>
        )}

      </div>

    </div>
  );
}

// =====================================================
// COMPONENT CHÍNH
// =====================================================

export default function BaoCaoCuoiNgayPage() {
  const navigate = useNavigate();

  const [branch, setBranch] =
    useState<NhanVien | null>(null);

  const [ngay, setNgay] =
    useState(ngayLocal);

  const [ngayMayChu, setNgayMayChu] =
    useState(ngayLocal);

  const [tong, setTong] =
    useState<TongHop | null>(null);

  const [history, setHistory] =
    useState<BaoCao[]>([]);

  const [detail, setDetail] =
    useState<BaoCao | null>(null);

  const [noiDung, setNoiDung] =
    useState("");

  const [loading, setLoading] =
    useState(true);

  const [saving, setSaving] =
    useState(false);

  const [loadingDetail, setLoadingDetail] =
    useState<number | null>(null);

  const [error, setError] =
    useState("");

  const [message, setMessage] =
    useState("");

  const [revision, setRevision] =
    useState(0);

  const [tab, setTab] =
    useState<"tong-quan" | "lich-su">(
      "tong-quan"
    );

  const [kieuXepHang, setKieuXepHang] =
    useState<"so-luong" | "doanh-thu">(
      "so-luong"
    );

  const [tuKhoa, setTuKhoa] =
    useState("");

  const [ngayLichSu, setNgayLichSu] =
    useState("");

  const [tuKhoaMon, setTuKhoaMon] =
    useState("");

  const [hienTatCaMon, setHienTatCaMon] =
    useState(false);

  const [canKiemTraLai, setCanKiemTraLai] =
    useState(false);

  const saveLock = useRef(false);

  const detailRequest = useRef(0);

  function xuLyLoi(e: unknown) {
    if (
      axios.isAxiosError(e) &&
      e.response?.status === 401
    ) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");

      navigate("/login", {
        replace: true,
      });
    }

    return loiApi(e);
  }

  // =====================================================
  // XÁC ĐỊNH CHI NHÁNH
  // =====================================================

  useEffect(() => {
    let active = true;

    async function init() {
      try {

        const user = JSON.parse(
          localStorage.getItem("user") || "{}"
        );

        const res =
          await api.get<NhanVien[]>("/NhanVien");

        const nv = res.data.find(n =>
          user.maTaiKhoan != null &&
          n.maTaiKhoan != null
            ? n.maTaiKhoan === user.maTaiKhoan
            : n.tenDangNhap === (
                user.tenDangNhap ||
                user.TenDangNhap
              )
        );

        if (!nv?.maChiNhanh) {
          throw new Error(
            "Không xác định được chi nhánh quản lý."
          );
        }

        if (active)
          setBranch(nv);

      } catch (e) {

        if (active) {
          setError(xuLyLoi(e));
          setLoading(false);
        }

      }
    }

    void init();

    return () => {
      active = false;
    };

  }, []);

  // =====================================================
  // TẢI BÁO CÁO VÀ TỔNG HỢP
  // =====================================================

  useEffect(() => {

    if (!branch || !ngay) return;

    let active = true;

    const controller = new AbortController();

    setLoading(true);
    setTong(null);
    setError("");

    Promise.all([

      api.get<TongHop>(
        `/BaoCaoCuoiNgay/tong-hop/${branch.maChiNhanh}`,
        {
          params: { ngay },
          signal: controller.signal,
        }
      ),

      api.get<BaoCao[]>(
        `/BaoCaoCuoiNgay/chi-nhanh/${branch.maChiNhanh}`,
        {
          signal: controller.signal,
        }
      ),

    ])
      .then(([a, b]) => {

        if (!active) return;

        setTong(a.data);

        setHistory(b.data);

        setNgayMayChu(
          ngayISO(a.data.ngayHienTai) ||
          ngayLocal()
        );

        setCanKiemTraLai(false);

      })
      .catch(e => {

        if (
          active &&
          !axios.isCancel(e)
        ) {
          setError(xuLyLoi(e));
        }

      })
      .finally(() => {

        if (active)
          setLoading(false);

      });

    return () => {
      active = false;
      controller.abort();
    };

  }, [branch, ngay, revision]);

  // =====================================================
  // THỐNG KÊ
  // =====================================================

  const laHomNay =
    ngay === ngayMayChu;

  const daTao = history.some(
    b => ngayISO(b.ngayBaoCao) === ngayMayChu
  );

  const baoCaoNgayChon = history.find(
    b => ngayISO(b.ngayBaoCao) === ngay
  );

  const doanhThu =
    tong?.doanhThu || 0;

  const soDonHang =
    tong?.soDonHang || 0;

  const soHoaDon =
    tong?.soHoaDon || 0;

  const chiPhiNhap =
    tong?.chiPhiNhapKho || 0;

  const giaTriTrungBinh = soHoaDon
    ? doanhThu / soHoaDon
    : 0;

  const tongSoMon =
    (tong?.monBan || []).reduce(
      (sum, m) => sum + m.soLuong,
      0
    );

  const xepHangMon = [
    ...(tong?.monBan || []),
  ].sort((a, b) => {

    if (kieuXepHang === "so-luong") {
      return (
        b.soLuong - a.soLuong ||
        b.doanhThu - a.doanhThu
      );
    }

    return (
      b.doanhThu - a.doanhThu ||
      b.soLuong - a.soLuong
    );

  });

  const topMon = xepHangMon.slice(0, 5);

  const maxMon = Math.max(
    1,
    ...topMon.map(m =>
      kieuXepHang === "so-luong"
        ? m.soLuong
        : m.doanhThu
    )
  );

  const danhSachMon = xepHangMon.filter(
    m => boDau(m.tenMon).includes(
      boDau(tuKhoaMon.trim())
    )
  );

  const monHienThi = hienTatCaMon
    ? danhSachMon
    : danhSachMon.slice(0, 10);

  const historyHienThi = history
    .filter(b => {

      const dungNgay =
        !ngayLichSu ||
        ngayISO(b.ngayBaoCao) === ngayLichSu;

      const dungTen = boDau(
        b.hoTenNhanVien +
        " " +
        b.maBaoCao
      ).includes(
        boDau(tuKhoa.trim())
      );

      return dungNgay && dungTen;

    })
    .sort((a, b) =>

      new Date(b.ngayBaoCao).getTime() -
      new Date(a.ngayBaoCao).getTime()

    );

  // =====================================================
  // CHUYỂN NGÀY
  // =====================================================

  function doiNgay(value: string) {

    if (
      !value ||
      value > ngayMayChu ||
      saving
    ) return;

    setNgay(value);
    setMessage("");
    setTuKhoaMon("");
    setHienTatCaMon(false);

  }

  function lamMoi() {

    if (
      loading ||
      saving ||
      !branch
    ) return;

    setRevision(v => v + 1);
  }

  // =====================================================
  // LẬP BÁO CÁO CUỐI NGÀY
  // =====================================================

  async function taoBaoCao() {

    if (
      saveLock.current ||
      saving ||
      loading ||
      canKiemTraLai ||
      !tong ||
      ngay !== ngayISO(tong.ngayHienTai) ||
      daTao
    ) return;

    const xacNhan = window.confirm(
      "Chốt báo cáo cuối ngày?\n\n" +
      `Ngày: ${hienNgay(ngay)}\n` +
      `Doanh thu hiện tại: ${tien(doanhThu)}\n` +
      `Số đơn hàng: ${soDonHang}\n\n` +
      "Hãy đảm bảo đã kết thúc hoạt động bán hàng. " +
      "Mỗi ngày chỉ tạo được một báo cáo."
    );

    if (!xacNhan) return;

    saveLock.current = true;

    setSaving(true);
    setError("");
    setMessage("");

    try {

      const res = await api.post(
        "/BaoCaoCuoiNgay",
        {
          noiDung: noiDung.trim(),
        }
      );

      setMessage(
        res.data.message ||
        "Đã lập báo cáo cuối ngày thành công."
      );

      setNoiDung("");

      setTong(null);
      setLoading(true);
      setRevision(v => v + 1);

    } catch (e) {

      if (
        axios.isAxiosError(e) &&
        (
          !e.response ||
          e.response.status >= 500 ||
          e.response.status === 409
        )
      ) {

        setCanKiemTraLai(true);

        setError(
          "Chưa xác nhận được kết quả lập báo cáo. " +
          "Hãy làm mới dữ liệu và kiểm tra lịch sử " +
          "trước khi gửi lại."
        );

      } else {

        setError(xuLyLoi(e));

      }

    } finally {

      setSaving(false);
      saveLock.current = false;

    }
  }

  // =====================================================
  // XEM CHI TIẾT
  // =====================================================

  async function xemChiTiet(id: number) {

    if (loadingDetail !== null) return;

    const requestId =
      ++detailRequest.current;

    try {

      setLoadingDetail(id);
      setError("");

      const res =
        await api.get<BaoCao>(
          `/BaoCaoCuoiNgay/${id}`
        );

      if (
        requestId === detailRequest.current
      ) {
        setDetail(res.data);
      }

    } catch (e) {

      if (
        requestId === detailRequest.current
      ) {
        setError(xuLyLoi(e));
      }

    } finally {

      if (
        requestId === detailRequest.current
      ) {
        setLoadingDetail(null);
      }

    }
  }

  // Khóa cuộn nền khi mở Modal.

  useEffect(() => {

    if (!detail) return;

    const oldOverflow =
      document.body.style.overflow;

    document.body.style.overflow = "hidden";

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape")
        setDetail(null);
    }

    window.addEventListener(
      "keydown",
      handleEscape
    );

    return () => {

      document.body.style.overflow =
        oldOverflow;

      window.removeEventListener(
        "keydown",
        handleEscape
      );

    };

  }, [detail]);

  // =====================================================
  // GIAO DIỆN
  // =====================================================

  return (

    <div className="bc-page">

      {/* HEADER */}

      <header className="bc-header">

        <div className="bc-brand">

          <strong>
            RestoRevenue <span>AI</span>
          </strong>

          <small>Bún đậu Hà Nội Phố</small>

        </div>

        <button
          className="bc-back"
          disabled={saving}
          onClick={() =>
            navigate("/dashboard")
          }
        >
          ← Dashboard
        </button>

      </header>

      <main className="bc-main">

        {/* HERO BANNER */}

        <section className="bc-hero">

          <div className="bc-hero-content">

            <small>DAILY PERFORMANCE REPORT</small>

            <h1>Báo cáo cuối ngày</h1>

            <p>

              Tổng hợp doanh thu, hiệu quả bán hàng
              và hoạt động vận hành tại chi nhánh.

            </p>

            <span className="bc-branch">

              ◉ {branch?.tenChiNhanh ||
                (
                  branch
                    ? `Chi nhánh ${branch.maChiNhanh}`
                    : "Quản lý chi nhánh"
                )}

            </span>

          </div>

          <div
            className="bc-hero-art"
            aria-hidden="true"
          />

        </section>

        {/* TAB */}

        <nav className="bc-tabs">

          <button
            className={
              tab === "tong-quan"
                ? "active"
                : ""
            }
            disabled={saving}
            onClick={() =>
              setTab("tong-quan")
            }
          >

            <Icon name="chart" size={18} />

            Tổng quan trong ngày

          </button>

          <button
            className={
              tab === "lich-su"
                ? "active"
                : ""
            }
            disabled={saving}
            onClick={() =>
              setTab("lich-su")
            }
          >

            <Icon name="history" size={18} />

            Lịch sử báo cáo

            <span className="bc-tab-count">
              {history.length}
            </span>

          </button>

        </nav>

        {/* THÔNG BÁO */}

        {error && (
          <div
            className="bc-alert error"
            role="alert"
          >
            {error}
          </div>
        )}

        {message && (
          <div
            className="bc-alert success"
            role="status"
          >
            <Icon name="check" size={19} />
            {message}
          </div>
        )}

        {/* =============================================
            TAB TỔNG QUAN
        ============================================= */}

        {tab === "tong-quan" && (

          <>

            <section className="bc-toolbar">

              <div className="bc-section-title">

                <small>BUSINESS OVERVIEW</small>

                <h2>Tổng quan hoạt động</h2>

                <p>
                  Dữ liệu bán hàng ngày {hienNgay(ngay)}
                </p>

              </div>

              <div className="bc-toolbar-actions">

                <div className="bc-date-input">

                  <Icon
                    name="calendar"
                    size={18}
                  />

                  <input
                    type="date"
                    value={ngay}
                    max={ngayMayChu}
                    disabled={saving}
                    aria-label="Ngày thống kê"
                    onChange={e =>
                      doiNgay(e.target.value)
                    }
                  />

                </div>

                <button
                  className="bc-btn outline"
                  disabled={saving}
                  onClick={() =>
                    doiNgay(ngayMayChu)
                  }
                >

                  Hôm nay

                </button>

                <button
                  className="bc-btn primary"
                  disabled={
                    loading ||
                    saving ||
                    !branch
                  }
                  onClick={lamMoi}
                >

                  <Icon
                    name="refresh"
                    size={16}
                  />

                  Làm mới

                </button>

              </div>

            </section>

            {loading ? (

              <div className="bc-panel">

                <div className="bc-loading">

                  <span />

                  Đang tổng hợp dữ liệu...

                </div>

              </div>

            ) : !tong ? (

              <div className="bc-panel">

                <div className="bc-empty">

                  <Icon
                    name="chart"
                    size={35}
                  />

                  <strong>
                    Không có dữ liệu được tải
                  </strong>

                  <span>
                    Kiểm tra kết nối và nhấn Làm mới.
                  </span>

                </div>

              </div>

            ) : (

              <>

                {/* ====================================
                    DOANH THU CHÍNH
                ==================================== */}

                <section className="bc-overview-grid">

                  <article className="bc-revenue-hero">

                    <div className="bc-revenue-top">

                      <span className="bc-revenue-icon">

                        <Icon
                          name="money"
                          size={30}
                        />

                      </span>

                      <span className="bc-revenue-date">

                        <Icon
                          name="calendar"
                          size={14}
                        />

                        {hienNgay(ngay)}

                      </span>

                    </div>

                    <p>Doanh thu đã thanh toán</p>

                    <h2>{tien(doanhThu)}</h2>

                    <span className="bc-revenue-sub">

                      Tổng giá trị hóa đơn đã thanh toán
                      trong ngày

                    </span>

                    <div className="bc-revenue-bottom">

                      <div>

                        <small>Hóa đơn</small>

                        <strong>{so(soHoaDon)}</strong>

                      </div>

                      <div>

                        <small>
                          Trung bình / hóa đơn
                        </small>

                        <strong>

                          {tien(giaTriTrungBinh)}

                        </strong>

                      </div>

                    </div>

                  </article>

                  <div className="bc-stats">

                    <StatCard
                      title="Đơn hàng"
                      value={so(soDonHang)}
                      subtitle="Đơn được tạo trong ngày"
                      icon="orders"
                    />

                    <StatCard
                      title="Hóa đơn thanh toán"
                      value={so(soHoaDon)}
                      subtitle="Hóa đơn đã hoàn tất thanh toán"
                      icon="receipt"
                      color="blue"
                    />

                    <StatCard
                      title="Trung bình hóa đơn"
                      value={tien(giaTriTrungBinh)}
                      subtitle="Doanh thu / số hóa đơn"
                      icon="average"
                    />

                    <StatCard
                      title="Tiền nhập kho"
                      value={tien(chiPhiNhap)}
                      subtitle="Giá trị nhập hàng trong ngày"
                      icon="package"
                      color="gold"
                    />

                    <StatCard
                      title="Số lượng món đã bán"
                      value={so(tongSoMon)}
                      subtitle="Từ các hóa đơn đã thanh toán"
                      icon="food"
                    />

                    <StatCard
                      title="Ca có hóa đơn"
                      value={so(tong.theoCa.length)}
                      subtitle="Ca phát sinh hóa đơn trong ngày"
                      icon="calendar"
                      color="gold"
                    />

                  </div>

                </section>

                {/* ====================================
                    BIỂU ĐỒ DOANH THU
                ==================================== */}

                <section className="bc-chart-grid">

                  <article className="bc-panel">

                    <div className="bc-panel-heading">

                      <div>

                        <h2>
                          Doanh thu theo ca
                        </h2>

                        <p>
                          So sánh doanh thu các ca làm việc
                        </p>

                      </div>

                      <span className="bc-panel-icon">

                        <Icon name="chart" />

                      </span>

                    </div>

                    <BieuDoTheoCa
                      data={tong.theoCa}
                    />

                    <div className="bc-chart-footer">

                      <span>
                        Tổng doanh thu theo ca
                      </span>

                      <strong>

                        {tien(
                          tong.theoCa.reduce(
                            (sum, ca) =>
                              sum + ca.doanhThu,
                            0
                          )
                        )}

                      </strong>

                    </div>

                  </article>

                  <article className="bc-panel">

                    <div className="bc-panel-heading">

                      <div>

                        <h2>
                          Tỷ trọng doanh thu
                        </h2>

                        <p>
                          Phân bổ theo ca làm việc
                        </p>

                      </div>

                    </div>

                    <BieuDoTyTrong
                      data={tong.theoCa}
                    />

                  </article>

                </section>

                {/* ====================================
                    TOP MÓN BÁN CHẠY
                ==================================== */}

                <section className="bc-panel">

                  <div className="bc-panel-heading">

                    <div>

                      <h2>Top 5 món bán chạy</h2>

                      <p>
                        Xếp hạng từ hóa đơn đã thanh toán
                      </p>

                    </div>

                    <div className="bc-segment">

                      <button
                        className={
                          kieuXepHang === "so-luong"
                            ? "active"
                            : ""
                        }
                        onClick={() =>
                          setKieuXepHang("so-luong")
                        }
                      >
                        Số lượng
                      </button>

                      <button
                        className={
                          kieuXepHang === "doanh-thu"
                            ? "active"
                            : ""
                        }
                        onClick={() =>
                          setKieuXepHang("doanh-thu")
                        }
                      >
                        Doanh thu
                      </button>

                    </div>

                  </div>

                  {topMon.length ? (

                    <div className="bc-ranking">

                      {topMon.map((mon, index) => {

                        const value =
                          kieuXepHang === "so-luong"
                            ? mon.soLuong
                            : mon.doanhThu;

                        return (

                          <article
                            className="bc-rank-item"
                            key={mon.maMon}
                          >

                            <span
                              className={`bc-rank-number ${
                                index === 0 ? "first" : ""
                              }`}
                            >

                              {String(index + 1)
                                .padStart(2, "0")}

                            </span>

                            <div className="bc-food-image">

                              <img
                                src={
                                  `/images/menu/mon-${mon.maMon}.webp`
                                }
                                alt={mon.tenMon}
                                loading="lazy"
                                onError={e => {
                                  e.currentTarget.style.display =
                                    "none";
                                }}
                              />

                              <Icon
                                name="food"
                                size={23}
                              />

                            </div>

                            <div className="bc-rank-content">

                              <div className="bc-rank-label">

                                <strong>{mon.tenMon}</strong>

                                <b>

                                  {kieuXepHang === "so-luong"
                                    ? `${so(mon.soLuong)} món`
                                    : tien(mon.doanhThu)}

                                </b>

                              </div>

                              <div className="bc-chart-track">

                                <span
                                  className={`bc-chart-fill ${
                                    index === 0 ? "gold" : ""
                                  }`}
                                  style={{
                                    width: `${
                                      Math.max(
                                        0,
                                        value / maxMon * 100
                                      )
                                    }%`,
                                  }}
                                />

                              </div>

                              <small>

                                {so(mon.soLuong)} món
                                {" · "}
                                {tien(mon.doanhThu)}

                              </small>

                            </div>

                          </article>

                        );
                      })}

                    </div>

                  ) : (

                    <div className="bc-empty">

                      <Icon name="food" size={35} />

                      <strong>
                        Chưa có món ăn được ghi nhận
                      </strong>

                      <span>
                        Dữ liệu xuất hiện sau khi thanh toán.
                      </span>

                    </div>

                  )}

                </section>

                {/* ====================================
                    BẢNG CHI TIẾT CA VÀ MÓN
                ==================================== */}

                <section className="bc-panel">

                  <div className="bc-panel-heading">

                    <div>

                      <h2>Chi tiết doanh thu theo ca</h2>

                      <p>

                        {tong.theoCa.length} ca
                        có dữ liệu trong ngày

                      </p>

                    </div>

                    <span className="bc-panel-icon">
                      <Icon name="receipt" />
                    </span>

                  </div>

                  <div className="bc-scroll">

                    <table className="bc-table">

                      <thead>

                        <tr>

                          <th>Mã ca</th>
                          <th>Số hóa đơn</th>
                          <th>Doanh thu</th>
                          <th>Trung bình hóa đơn</th>

                        </tr>

                      </thead>

                      <tbody>

                        {[...tong.theoCa]
                          .sort((a, b) =>
                            a.maCa - b.maCa
                          )
                          .map(c => (

                            <tr key={c.maCa}>

                              <td className="bc-name">

                                Ca #{c.maCa}

                              </td>

                              <td>

                                {so(c.soHoaDon)}

                              </td>

                              <td className="bc-money">

                                {tien(c.doanhThu)}

                              </td>

                              <td>

                                {tien(
                                  c.soHoaDon
                                    ? c.doanhThu /
                                      c.soHoaDon
                                    : 0
                                )}

                              </td>

                            </tr>

                          ))}

                        {!tong.theoCa.length && (

                          <tr>

                            <td
                              colSpan={4}
                              className="bc-empty-cell"
                            >

                              Chưa có hóa đơn thanh toán.

                            </td>

                          </tr>

                        )}

                      </tbody>

                    </table>

                  </div>

                </section>

                <section className="bc-panel">

                  <div className="bc-panel-heading">

                    <div>

                      <h2>
                        Chi tiết món đã bán
                      </h2>

                      <p>

                        {danhSachMon.length} loại món ăn
                        và đồ uống

                      </p>

                    </div>

                    <div className="bc-search">

                      <Icon name="search" size={17} />

                      <input
                        value={tuKhoaMon}
                        onChange={e =>
                          setTuKhoaMon(e.target.value)
                        }
                        placeholder="Tìm món ăn..."
                        aria-label="Tìm món đã bán"
                      />

                    </div>

                  </div>

                  <div className="bc-scroll">

                    <table className="bc-table">

                      <thead>

                        <tr>

                          <th>STT</th>
                          <th>Món ăn</th>
                          <th>Số lượng</th>
                          <th>Doanh thu</th>

                        </tr>

                      </thead>

                      <tbody>

                        {monHienThi.map((m, index) => (

                          <tr key={m.maMon}>

                            <td>{index + 1}</td>

                            <td>

                              <div className="bc-food-cell">

                                <div className="bc-food-image">

                                  <img
                                    src={
                                      `/images/menu/mon-${m.maMon}.webp`
                                    }
                                    alt={m.tenMon}
                                    loading="lazy"
                                    onError={e => {
                                      e.currentTarget.style.display =
                                        "none";
                                    }}
                                  />

                                  <Icon
                                    name="food"
                                    size={20}
                                  />

                                </div>

                                <div>

                                  <strong>{m.tenMon}</strong>

                                  <small>
                                    Mã món #{m.maMon}
                                  </small>

                                </div>

                              </div>

                            </td>

                            <td>{so(m.soLuong)}</td>

                            <td className="bc-money">

                              {tien(m.doanhThu)}

                            </td>

                          </tr>

                        ))}

                        {!danhSachMon.length && (

                          <tr>

                            <td
                              colSpan={4}
                              className="bc-empty-cell"
                            >

                              Không có món ăn phù hợp.

                            </td>

                          </tr>

                        )}

                      </tbody>

                    </table>

                  </div>

                  {danhSachMon.length > 10 && (

                    <div className="bc-table-actions">

                      <span>

                        Hiển thị {monHienThi.length}
                        {" / "}
                        {danhSachMon.length} món

                      </span>

                      <button
                        className="bc-btn outline"
                        onClick={() =>
                          setHienTatCaMon(v => !v)
                        }
                      >

                        {hienTatCaMon
                          ? "Thu gọn"
                          : "Xem tất cả món"}

                      </button>

                    </div>

                  )}

                </section>

                {/* ====================================
                    LẬP BÁO CÁO CUỐI NGÀY
                ==================================== */}

                <section className="bc-panel bc-report-panel">

                  <div className="bc-panel-heading">

                    <div>

                      <h2>
                        Lập báo cáo cuối ngày
                      </h2>

                      <p>
                        Lưu kết quả hoạt động và nhận xét
                        của quản lý
                      </p>

                    </div>

                    <span className={`bc-status ${
                      baoCaoNgayChon
                        ? "success"
                        : laHomNay
                          ? "warning"
                          : "neutral"
                    }`}>

                      {baoCaoNgayChon
                        ? "Đã lập báo cáo"
                        : laHomNay
                          ? "Chưa lập báo cáo"
                          : "Ngày trước đó"}

                    </span>

                  </div>

                  <div className="bc-report-summary">

                    <div>

                      <small>Ngày báo cáo</small>

                      <strong>{hienNgay(ngay)}</strong>

                    </div>

                    <div>

                      <small>Doanh thu hiện tại</small>

                      <strong>{tien(doanhThu)}</strong>

                    </div>

                    <div>

                      <small>Đơn hàng tạo trong ngày</small>

                      <strong>{so(soDonHang)}</strong>

                    </div>

                  </div>

                  {baoCaoNgayChon ? (

                    <div className="bc-completed">

                      <span className="bc-completed-icon">

                        <Icon
                          name="check"
                          size={32}
                        />

                      </span>

                      <div>

                        <h3>

                          Báo cáo đã được ghi nhận

                        </h3>

                        <p>

                          Người lập:
                          {" "}
                          {baoCaoNgayChon.hoTenNhanVien}

                        </p>

                        <small>

                          Báo cáo đã lưu là dữ liệu
                          tại thời điểm lập.

                        </small>

                      </div>

                      <button
                        className="bc-btn outline"
                        disabled={loadingDetail !== null}
                        onClick={() =>
                          void xemChiTiet(
                            baoCaoNgayChon.maBaoCao
                          )
                        }
                      >

                        <Icon
                          name="file"
                          size={17}
                        />

                        Xem báo cáo

                      </button>

                    </div>

                  ) : !laHomNay ? (

                    <div className="bc-alert warning">

                      Chỉ được lập báo cáo cho ngày
                      hiện tại. Ngày đang chọn chưa có
                      báo cáo được lưu.

                    </div>

                  ) : (

                    <>

                      <div className="bc-form-field">

                        <label htmlFor="bc-note">

                          Nhận xét hoạt động trong ngày

                        </label>

                        <textarea
                          id="bc-note"
                          maxLength={2000}
                          value={noiDung}
                          onChange={e =>
                            setNoiDung(e.target.value)
                          }
                          disabled={saving}
                          placeholder={
                            "Ghi nhận tình hình bán hàng, " +
                            "vấn đề phát sinh, phản ánh khách hàng..."
                          }
                        />

                        <div className="bc-character-count">

                          {noiDung.length}/2000 ký tự

                        </div>

                      </div>

                      <div className="bc-alert warning">

                        Mỗi ngày chỉ lập được một báo cáo.
                        Hãy kiểm tra số liệu trước khi xác nhận.
                        Báo cáo lưu doanh thu, số đơn hàng
                        và ghi chú tại thời điểm lập.

                      </div>

                      {canKiemTraLai && (

                        <div className="bc-alert warning">

                          Cần làm mới và kiểm tra báo cáo
                          trước khi gửi lại.

                        </div>

                      )}

                      <div className="bc-report-actions">

                        <button
                          className="bc-btn outline"
                          disabled={saving}
                          onClick={() =>
                            setTab("lich-su")
                          }
                        >

                          Xem lịch sử

                        </button>

                        <button
                          className="bc-btn primary"
                          disabled={
                            saving ||
                            loading ||
                            daTao ||
                            canKiemTraLai
                          }
                          onClick={() =>
                            void taoBaoCao()
                          }
                        >

                          <Icon
                            name="file"
                            size={18}
                          />

                          {saving
                            ? "Đang lập báo cáo..."
                            : "Lập báo cáo cuối ngày"}

                        </button>

                      </div>

                    </>

                  )}

                </section>

                <p className="bc-data-note">

                  Doanh thu được tính theo hóa đơn đã
                  thanh toán. Số đơn hàng tính theo ngày
                  tạo đơn. Tiền nhập kho không phải giá vốn
                  hàng bán hoặc lợi nhuận.

                </p>

              </>

            )}

          </>

        )}

        {/* =============================================
            TAB LỊCH SỬ
        ============================================= */}

        {tab === "lich-su" && (

          <>

            <section className="bc-history-stats">

              <StatCard
                title="Tổng báo cáo đã tải"
                value={so(history.length)}
                subtitle="Toàn bộ lịch sử chi nhánh"
                icon="file"
              />

              <StatCard
                title="Báo cáo hôm nay"
                value={daTao ? "Đã lập" : "Chưa lập"}
                subtitle={hienNgay(ngayMayChu)}
                icon="check"
                color={daTao ? "green" : "gold"}
              />

              <StatCard
                title="Báo cáo phù hợp"
                value={so(historyHienThi.length)}
                subtitle="Theo bộ lọc lịch sử"
                icon="history"
                color="blue"
              />

            </section>

            <section className="bc-panel">

              <div className="bc-panel-heading">

                <div>

                  <h2>
                    Lịch sử báo cáo cuối ngày
                  </h2>

                  <p>

                    Theo dõi các báo cáo đã lưu
                    của chi nhánh

                  </p>

                </div>

                <button
                  className="bc-btn outline"
                  disabled={
                    loading ||
                    saving ||
                    !branch
                  }
                  onClick={lamMoi}
                >

                  <Icon
                    name="refresh"
                    size={16}
                  />

                  Làm mới

                </button>

              </div>

              <div className="bc-history-filter">

                <div className="bc-search">

                  <Icon name="search" size={18} />

                  <input
                    value={tuKhoa}
                    onChange={e =>
                      setTuKhoa(e.target.value)
                    }
                    placeholder="Tìm người lập, mã báo cáo..."
                    aria-label="Tìm báo cáo"
                  />

                </div>

                <input
                  type="date"
                  value={ngayLichSu}
                  max={ngayMayChu}
                  aria-label="Ngày lập báo cáo"
                  onChange={e =>
                    setNgayLichSu(e.target.value)
                  }
                />

                <button
                  className="bc-btn outline"
                  onClick={() => {

                    setNgayLichSu("");
                    setTuKhoa("");

                  }}
                >

                  Tất cả báo cáo

                </button>

              </div>

              {loading ? (

                <div className="bc-loading">

                  <span />

                  Đang tải lịch sử...

                </div>

              ) : (

                <div className="bc-scroll">

                  <table className="bc-table bc-history-table">

                    <thead>

                      <tr>

                        <th>Mã báo cáo</th>
                        <th>Ngày lập</th>
                        <th>Người lập</th>
                        <th>Doanh thu</th>
                        <th>Số đơn</th>
                        <th>Trạng thái</th>
                        <th>Thao tác</th>

                      </tr>

                    </thead>

                    <tbody>

                      {historyHienThi.map(b => (

                        <tr key={b.maBaoCao}>

                          <td className="bc-name">

                            BC{String(b.maBaoCao)
                              .padStart(4, "0")}

                          </td>

                          <td>

                            <strong>
                              {hienNgay(b.ngayBaoCao)}
                            </strong>

                            <small className="bc-table-sub">

                              {hienThoiGian(b.ngayBaoCao)}

                            </small>

                          </td>

                          <td>

                            <div className="bc-person">

                              <span>

                                {(
                                  b.hoTenNhanVien ||
                                  "?"
                                )
                                  .trim()
                                  .split(/\s+/)
                                  .slice(-2)
                                  .map(t => t[0])
                                  .join("")
                                  .toUpperCase()}

                              </span>

                              <strong>

                                {b.hoTenNhanVien}

                              </strong>

                            </div>

                          </td>

                          <td className="bc-money">

                            {tien(b.doanhThu)}

                          </td>

                          <td>

                            {so(b.soDonHang)}

                          </td>

                          <td>

                            <span className={`bc-status ${
                              b.trangThai === "DaTao"
                                ? "success"
                                : "neutral"
                            }`}>

                              {b.trangThai === "DaTao"
                                ? "Đã tạo"
                                : b.trangThai}

                            </span>

                          </td>

                          <td>

                            <button
                              className="bc-btn outline small"
                              disabled={
                                loadingDetail !== null
                              }
                              onClick={() =>
                                void xemChiTiet(
                                  b.maBaoCao
                                )
                              }
                            >

                              {loadingDetail === b.maBaoCao
                                ? "Đang tải..."
                                : "Chi tiết →"}

                            </button>

                          </td>

                        </tr>

                      ))}

                      {!historyHienThi.length && (

                        <tr>

                          <td
                            colSpan={7}
                            className="bc-empty-cell"
                          >

                            Không tìm thấy báo cáo phù hợp.

                          </td>

                        </tr>

                      )}

                    </tbody>

                  </table>

                </div>

              )}

            </section>

          </>

        )}

        <footer className="bc-footer">

          <strong>RestoRevenue AI</strong>

          {" — Báo cáo vận hành nhà hàng"}

        </footer>

      </main>

      {/* ===============================================
          MODAL CHI TIẾT BÁO CÁO
      =============================================== */}

      {detail && (

        <div
          className="bc-overlay"
          onMouseDown={e => {

            if (e.target === e.currentTarget)
              setDetail(null);

          }}
        >

          <section
            className="bc-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="bc-modal-title"
          >

            <div className="bc-modal-header">

              <div>

                <small>DAILY REPORT</small>

                <h2 id="bc-modal-title">

                  Báo cáo BC
                  {String(detail.maBaoCao)
                    .padStart(4, "0")}

                </h2>

              </div>

              <button
                className="bc-close"
                onClick={() =>
                  setDetail(null)
                }
                aria-label="Đóng báo cáo"
                autoFocus
              >

                <Icon
                  name="close"
                  size={22}
                />

              </button>

            </div>

            <div className="bc-modal-info">

              <div>

                <small>Chi nhánh</small>

                <strong>
                  {detail.tenChiNhanh}
                </strong>

              </div>

              <div>

                <small>Người lập</small>

                <strong>
                  {detail.hoTenNhanVien}
                </strong>

              </div>

              <div>

                <small>Ngày lập</small>

                <strong>

                  {hienThoiGian(
                    detail.ngayBaoCao
                  )}

                </strong>

              </div>

              <div>

                <small>Trạng thái</small>

                <span className={`bc-status ${
                  detail.trangThai === "DaTao"
                    ? "success"
                    : "neutral"
                }`}>

                  {detail.trangThai === "DaTao"
                    ? "Đã tạo"
                    : detail.trangThai}

                </span>

              </div>

            </div>

            <div className="bc-modal-revenue">

              <Icon
                name="money"
                size={28}
              />

              <div>

                <small>
                  Doanh thu tại thời điểm lập
                </small>

                <strong>
                  {tien(detail.doanhThu)}
                </strong>

              </div>

            </div>

            <div className="bc-modal-orders">

              <span>
                Số đơn hàng
              </span>

              <strong>
                {so(detail.soDonHang)}
              </strong>

            </div>

            <div className="bc-modal-note">

              <h3>

                <Icon
                  name="file"
                  size={18}
                />

                Nhận xét của quản lý

              </h3>

              <p>

                {detail.noiDung ||
                  "Không có ghi chú."}

              </p>

            </div>

            <div className="bc-modal-actions">

              <button
                className="bc-btn primary"
                onClick={() =>
                  setDetail(null)
                }
              >

                Đóng báo cáo

              </button>

            </div>

          </section>

        </div>

      )}

    </div>
  );
}
