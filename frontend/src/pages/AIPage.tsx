import { useEffect, useRef, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import api from "../services/api";
import "./AIPage.css";

// ==================== TYPES ====================

type ChiNhanh = {
  maChiNhanh: number;
  tenChiNhanh: string;
  trangThai: boolean;
};

type DataPoint = {
  ngay: string;
  giaTri: number;
};

type Metrics = {
  mae: number;
  rmse: number;
  wape: number | null;
  soNgayKiemThu: number;
};

type TheoThu = {
  thu: number;
  doanhThuTrungBinh: number;
  soNgay: number;
};

type SoSanhMoHinh = Metrics & {
  maMoHinh: string;
  tenMoHinh: string;
  totNhat: boolean;
};

type KetQua = {
  duDuLieu: boolean;
  message?: string;
  moHinh?: string;
  maMoHinh?: string;
  soSanhMoHinh?: SoSanhMoHinh[];
  soNgayHuanLuyen?: number;
  tuDongChonMoHinh?: boolean;
  soNgayLichSu: number;
  soNgayCoDoanhThu: number;
  soNgayDuBao?: number;
  tongDoanhThuDuBao?: number;
  doanhThuTrungBinhDuBao?: number;
  doanhThu7Ngay?: number;
  doanhThu7NgayTruoc?: number;
  tangTruong?: number | null;
  ngayCaoNhat?: DataPoint;
  danhGia?: Metrics | null;
  theoThu?: TheoThu[];
  lichSu?: DataPoint[];
  duBao?: DataPoint[];
  khuyenNghi?: string[];
};

type Tab =
  | "tong-quan"
  | "xu-huong"
  | "mo-hinh"
  | "ke-hoach";

type IconName =
  | "spark"
  | "chart"
  | "money"
  | "calendar"
  | "cpu"
  | "target"
  | "arrow"
  | "warning"
  | "check"
  | "package"
  | "report"
  | "refresh"
  | "trend";

// ==================== UTILITIES ====================

const tenThu = [
  "Chủ nhật",
  "Thứ hai",
  "Thứ ba",
  "Thứ tư",
  "Thứ năm",
  "Thứ sáu",
  "Thứ bảy",
];

function tien(value?: number | null) {
  if (value == null || !Number.isFinite(value)) return "—";
  return Math.round(value).toLocaleString("vi-VN") + " đ";
}

function phanTram(value?: number | null) {
  if (value == null || !Number.isFinite(value)) {
    return "Chưa xác định";
  }
  return value.toFixed(2) + "%";
}

function tangTruong(value?: number | null) {
  if (value == null) return "Chưa xác định";
  return `${value > 0 ? "+" : ""}${value.toFixed(2)}%`;
}

function ngay(value?: string) {
  return value
    ? value.slice(0, 10).split("-").reverse().join("/")
    : "—";
}

function thuTrongTuan(value: string) {
  const date = new Date(value.slice(0, 10) + "T12:00:00");
  return tenThu[date.getDay()] || "—";
}

function tienRutGon(value: number) {
  if (Math.abs(value) >= 1e9) {
    return (value / 1e9).toLocaleString("vi-VN", {
      maximumFractionDigits: 1,
    }) + " tỷ";
  }

  if (Math.abs(value) >= 1e6) {
    return (value / 1e6).toLocaleString("vi-VN", {
      maximumFractionDigits: 1,
    }) + " tr";
  }

  if (Math.abs(value) >= 1000) {
    return Math.round(value / 1000) + "k";
  }

  return Math.round(value).toString();
}

function layLoi(error: unknown): string {
  if (axios.isAxiosError(error)) {
    if (typeof error.response?.data?.message === "string") {
      return error.response.data.message;
    }

    if (error.response?.status === 401) {
      return "Phiên đăng nhập đã hết hạn.";
    }

    if (error.response?.status === 403) {
      return "Bạn không có quyền thực hiện dự báo.";
    }

    return error.response
      ? `Lỗi API: ${error.response.status}`
      : "Không thể kết nối Backend.";
  }

  return error instanceof Error
    ? error.message
    : "Không thể thực hiện dự báo.";
}

function moTaMoHinh(ma?: string) {
  switch (ma) {
    case "Naive":
      return "Sử dụng doanh thu ngày gần nhất làm giá trị dự báo.";

    case "MovingAverage":
      return "Sử dụng trung bình doanh thu 7 ngày gần nhất.";

    case "SeasonalNaive":
      return "Dự báo theo doanh thu cùng thứ của tuần trước.";

    case "Hybrid":
      return "Kết hợp trung bình trượt có trọng số, xu hướng giảm dần và mùa vụ theo tuần.";

    default:
      return "Mô hình dự báo chuỗi thời gian.";
  }
}

// ==================== ICON SVG ====================

function Icon({
  name,
  size = 22,
}: {
  name: IconName;
  size?: number;
}) {
  const paths: Record<IconName, ReactNode> = {
    spark: (
      <path d="m12 2 2.8 7.2L22 12l-7.2 2.8L12 22l-2.8-7.2L2 12l7.2-2.8L12 2Z" />
    ),

    chart: (
      <path d="M3 3v18h18M7 16l5-6 4 3 5-8M16 5h5v5" />
    ),

    money: (
      <>
        <rect x="2" y="5" width="20" height="14" rx="2" />
        <circle cx="12" cy="12" r="3" />
        <path d="M6 9h.01M18 15h.01" />
      </>
    ),

    calendar: (
      <>
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M7 3v4M17 3v4M3 10h18M7 14h3M14 14h3" />
      </>
    ),

    cpu: (
      <>
        <rect x="6" y="6" width="12" height="12" rx="2" />
        <rect x="9" y="9" width="6" height="6" rx="1" />
        <path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4" />
      </>
    ),

    target: (
      <>
        <circle cx="12" cy="12" r="9" />
        <circle cx="12" cy="12" r="5" />
        <circle cx="12" cy="12" r="1" />
      </>
    ),

    arrow: <path d="M20 12H4m6-6-6 6 6 6" />,

    warning: <path d="m12 3 10 18H2ZM12 9v5M12 17h.01" />,

    check: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="m8 12 3 3 5-6" />
      </>
    ),

    package: (
      <path d="m12 3 9 5v9l-9 5-9-5V8ZM3 8l9 5 9-5M12 13v9" />
    ),

    report: (
      <>
        <rect x="5" y="4" width="14" height="17" rx="2" />
        <path d="M9 4V2h6v2M8 10h8M8 14h8M8 18h5" />
      </>
    ),

    refresh: <path d="M20 10a8 8 0 1 0-2 8M20 4v6h-6" />,

    trend: <path d="m3 17 6-6 4 4 8-10M15 5h6v6" />,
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

// ==================== COMPONENTS ====================

function Stat({
  label,
  value,
  note,
  icon = "chart",
  color = "green",
}: {
  label: string;
  value: string | number;
  note?: string;
  icon?: IconName;
  color?: "green" | "gold" | "red" | "blue";
}) {
  return (
    <article className={`oai-stat ${color}`}>
      <div className="oai-stat-icon">
        <Icon name={icon} size={24} />
      </div>

      <div className="oai-stat-content">
        <span>{label}</span>
        <strong>{value}</strong>
        {note && <small>{note}</small>}
      </div>
    </article>
  );
}

function Panel({
  title,
  subtitle,
  action,
  children,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="oai-panel">
      <div className="oai-panel-heading">
        <div className="oai-section-title">
          <h2>{title}</h2>
          {subtitle && <p>{subtitle}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

function Progress({
  value,
  max,
  gold = false,
  muted = false,
}: {
  value: number;
  max: number;
  gold?: boolean;
  muted?: boolean;
}) {
  const percent = Math.max(
    0,
    Math.min(100, max > 0 ? value / max * 100 : 0)
  );

  return (
    <div className="oai-progress">
      <span
        className={gold ? "gold" : muted ? "muted" : ""}
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}

// ==================== FORECAST CHART ====================

function ForecastChart({
  history,
  forecast,
}: {
  history: DataPoint[];
  forecast: DataPoint[];
}) {
  const [historyDays, setHistoryDays] = useState(30);
  const [hover, setHover] = useState<number | null>(null);

  const actual = [...history]
    .sort((a, b) => a.ngay.localeCompare(b.ngay))
    .slice(-historyDays);

  const future = [...forecast].sort(
    (a, b) => a.ngay.localeCompare(b.ngay)
  );

  const data = [...actual, ...future];

  useEffect(() => {
    setHover(null);
  }, [historyDays, history, forecast]);

  if (!actual.length || !future.length) {
    return (
      <div className="oai-empty">
        Chưa có đủ dữ liệu biểu đồ.
      </div>
    );
  }

  const W = 1100;
  const H = 360;
  const L = 80;
  const R = 35;
  const T = 42;
  const B = 45;

  const cw = W - L - R;
  const ch = H - T - B;

  const max = Math.max(
    1,
    ...data.map(d => d.giaTri)
  ) * 1.15;

  const dx = cw / Math.max(1, data.length - 1);

  const x = (i: number) => L + i * dx;

  const y = (value: number) =>
    T + ch * (1 - value / max);

  const actualLine = actual.map(
    (d, i) => `${x(i)},${y(d.giaTri)}`
  ).join(" ");

  const forecastLine = [
    `${x(actual.length - 1)},${y(actual[actual.length - 1].giaTri)}`,

    ...future.map(
      (d, i) => `${x(actual.length + i)},${y(d.giaTri)}`
    ),
  ].join(" ");

  const area = [
    `${x(0)},${T + ch}`,
    actualLine,
    `${x(actual.length - 1)},${T + ch}`,
  ].join(" ");

  const boundary = (
    x(actual.length - 1) + x(actual.length)
  ) / 2;

  const labelStep = Math.max(
    1,
    Math.ceil(data.length / 10)
  );

  const selected =
    hover !== null ? data[hover] : null;

  return (
    <div className="oai-chart-container">
      <div className="oai-chart-toolbar">
        <div className="oai-chart-legend">
          <span>
            <i className="actual" />
            Doanh thu thực tế
          </span>

          <span>
            <i className="forecast" />
            Doanh thu dự báo
          </span>
        </div>

        <div className="oai-segment">
          {[14, 30, 60].map(n => (
            <button
              key={n}
              className={historyDays === n ? "active" : ""}
              onClick={() => setHistoryDays(n)}
            >
              {n} ngày
            </button>
          ))}
        </div>
      </div>

      <div className="oai-chart-scroll">
        <svg
          className="oai-chart"
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label="Biểu đồ doanh thu lịch sử và dự báo"
          onMouseLeave={() => setHover(null)}
        >
          <defs>
            <linearGradient
              id="oai-history-fill"
              x1="0%"
              y1="0%"
              x2="0%"
              y2="100%"
            >
              <stop
                offset="0%"
                stopColor="#579466"
                stopOpacity=".25"
              />
              <stop
                offset="100%"
                stopColor="#579466"
                stopOpacity=".02"
              />
            </linearGradient>
          </defs>

          {/* Vùng thời gian dự báo */}

          <rect
            x={boundary}
            y={T}
            width={W - R - boundary}
            height={ch}
            fill="#fcf4df"
            rx="3"
          />

          <text
            x={(boundary + W - R) / 2}
            y={T - 14}
            fill="#a17a31"
            fontSize="11"
            fontWeight="600"
            textAnchor="middle"
          >
            GIAI ĐOẠN DỰ BÁO
          </text>

          {/* Trục doanh thu */}

          {[0, 1, 2, 3, 4].map(i => {
            const value = max * i / 4;
            const yy = y(value);

            return (
              <g key={i}>
                <line
                  x1={L}
                  x2={W - R}
                  y1={yy}
                  y2={yy}
                  stroke="#dfe7dd"
                  strokeDasharray="5 5"
                />

                <text
                  x={L - 12}
                  y={yy + 4}
                  textAnchor="end"
                  fontSize="12"
                  fill="#758479"
                >
                  {tienRutGon(value)}
                </text>
              </g>
            );
          })}

          <line
            x1={boundary}
            x2={boundary}
            y1={T}
            y2={T + ch}
            stroke="#c4a35d"
            strokeDasharray="5 5"
          />

          <polygon
            points={area}
            fill="url(#oai-history-fill)"
          />

          <polyline
            points={actualLine}
            stroke="#23744e"
            strokeWidth="2.8"
            fill="none"
            strokeLinejoin="round"
            strokeLinecap="round"
          />

          <polyline
            points={forecastLine}
            stroke="#c18a25"
            strokeWidth="3"
            strokeDasharray="7 5"
            fill="none"
            strokeLinejoin="round"
            strokeLinecap="round"
          />

          {data.map((d, i) => (
            <g key={`${d.ngay}-${i}`}>
              <circle
                cx={x(i)}
                cy={y(d.giaTri)}
                r={hover === i ? 5 : 2.8}
                fill="white"
                stroke={
                  i < actual.length
                    ? "#23744e"
                    : "#c18a25"
                }
                strokeWidth="1.7"
              />

              {i % labelStep === 0 && (
                <text
                  x={x(i)}
                  y={H - 16}
                  textAnchor="middle"
                  fontSize="11"
                  fill="#758479"
                >
                  {ngay(d.ngay).slice(0, 5)}
                </text>
              )}

              <rect
                x={Math.max(L, x(i) - dx / 2)}
                y={T}
                width={
                  Math.min(W - R, x(i) + dx / 2) -
                  Math.max(L, x(i) - dx / 2)
                }
                height={ch}
                fill="transparent"
                onMouseEnter={() => setHover(i)}
                onClick={() => setHover(i)}
              >
                <title>
                  {ngay(d.ngay)}: {tien(d.giaTri)}
                </title>
              </rect>
            </g>
          ))}

          {selected && hover !== null && (
            <g pointerEvents="none">
              <line
                x1={x(hover)}
                x2={x(hover)}
                y1={T}
                y2={T + ch}
                stroke="#98732d"
                strokeDasharray="4 4"
              />

              <circle
                cx={x(hover)}
                cy={y(selected.giaTri)}
                r="6"
                fill={
                  hover < actual.length
                    ? "#23744e"
                    : "#d8a43d"
                }
                stroke="white"
                strokeWidth="2"
              />
            </g>
          )}
        </svg>
      </div>

      <div className="oai-chart-footer">
        <span>
          Hiển thị {actual.length} ngày lịch sử và{" "}
          {future.length} ngày dự báo
        </span>

        {selected && hover !== null ? (
          <strong>
            {hover < actual.length ? "Thực tế" : "Dự báo"}
            {" · "}
            {ngay(selected.ngay)}
            {" · "}
            {tien(selected.giaTri)}
          </strong>
        ) : (
          <small>
            Di chuột hoặc chạm vào biểu đồ để xem chi tiết.
          </small>
        )}
      </div>
    </div>
  );
}

// ==================== MAIN PAGE ====================

const tabs: {
  value: Tab;
  label: string;
  icon: IconName;
}[] = [
  {
    value: "tong-quan",
    label: "Tổng quan dự báo",
    icon: "chart",
  },
  {
    value: "xu-huong",
    label: "Phân tích xu hướng",
    icon: "trend",
  },
  {
    value: "mo-hinh",
    label: "Đánh giá mô hình",
    icon: "cpu",
  },
  {
    value: "ke-hoach",
    label: "Kế hoạch kinh doanh",
    icon: "report",
  },
];

export default function AIPage() {
  const navigate = useNavigate();

  const [tab, setTab] = useState<Tab>("tong-quan");

  const [chiNhanhs, setChiNhanhs] =
    useState<ChiNhanh[]>([]);

  const [maChiNhanh, setMaChiNhanh] = useState("all");
  const [soNgay, setSoNgay] = useState("7");
  const [lichSu, setLichSu] = useState("90");

  const [ketQua, setKetQua] =
    useState<KetQua | null>(null);

  const [loading, setLoading] = useState(false);
  const [khoiTao, setKhoiTao] = useState(true);
  const [loi, setLoi] = useState("");
  const [loiChiNhanh, setLoiChiNhanh] = useState("");

  const requestLock = useRef(false);

  // ==================== TẢI CHI NHÁNH ====================

  useEffect(() => {
    let active = true;

    async function init() {
      try {
        setKhoiTao(true);
        setLoiChiNhanh("");

        const res = await api.get<ChiNhanh[]>("/ChiNhanh");

        if (active) setChiNhanhs(res.data);
      } catch (error) {
        if (active) setLoiChiNhanh(layLoi(error));
      } finally {
        if (active) setKhoiTao(false);
      }
    }

    void init();

    return () => {
      active = false;
    };
  }, []);

  async function taiLaiChiNhanh() {
    if (khoiTao || loading) return;

    try {
      setKhoiTao(true);
      setLoiChiNhanh("");

      const res = await api.get<ChiNhanh[]>("/ChiNhanh");

      setChiNhanhs(res.data);
    } catch (error) {
      setLoiChiNhanh(layLoi(error));
    } finally {
      setKhoiTao(false);
    }
  }

  // ==================== CHẠY DỰ BÁO ====================

  async function duBao() {
    if (loading || khoiTao || requestLock.current) return;

    requestLock.current = true;

    try {
      setLoading(true);
      setLoi("");
      setKetQua(null);
      setTab("tong-quan");

      const response = await api.get<KetQua>(
        "/AI/du-bao-doanh-thu",
        {
          params: {
            soNgay: Number(soNgay),
            lichSu: Number(lichSu),

            ...(maChiNhanh !== "all"
              ? { maChiNhanh: Number(maChiNhanh) }
              : {}),
          },
        }
      );

      setKetQua(response.data);

    } catch (error) {
      setLoi(layLoi(error));
    } finally {
      setLoading(false);
      requestLock.current = false;
    }
  }

  function doiCauHinh(
    setter: (value: string) => void,
    value: string
  ) {
    setter(value);
    setKetQua(null);
    setLoi("");
    setTab("tong-quan");
  }

  // ==================== DỮ LIỆU HIỂN THỊ ====================

  const busy = loading || khoiTao;

  const wape = ketQua?.danhGia?.wape;
  const metrics = ketQua?.danhGia;
  const models = ketQua?.soSanhMoHinh || [];
  const forecasts = ketQua?.duBao || [];
  const histories = ketQua?.lichSu || [];

  const theoThu = [...(ketQua?.theoThu || [])].sort(
    (a, b) => ((a.thu + 6) % 7) - ((b.thu + 6) % 7)
  );

  const maxTheoThu = Math.max(
    1,
    ...theoThu.map(d => d.doanhThuTrungBinh)
  );

  const maxWape = Math.max(
    1,
    ...models.map(m => m.wape ?? 0)
  );

  const maxForecast = Math.max(
    1,
    ...forecasts.map(d => d.giaTri)
  );

  const totalForecast = ketQua?.tongDoanhThuDuBao;
  const averageForecast = ketQua?.doanhThuTrungBinhDuBao;

  const selectedBranch = maChiNhanh === "all"
    ? "Toàn bộ chi nhánh"
    : chiNhanhs.find(
        c => String(c.maChiNhanh) === maChiNhanh
      )?.tenChiNhanh || "Chi nhánh";

  const trend = ketQua?.tangTruong;

  const trendColor =
    trend == null
      ? "gold"
      : trend < 0
        ? "red"
        : "green";

  const forecastStart = forecasts[0]?.ngay;
  const forecastEnd = forecasts[forecasts.length - 1]?.ngay;

  const dataRatio = ketQua?.soNgayLichSu
    ? ketQua.soNgayCoDoanhThu / ketQua.soNgayLichSu * 100
    : 0;

  const bestDay = ketQua?.ngayCaoNhat;

  // ==================== GIAO DIỆN ====================

  return (
    <div className="oai-page">

      

      <main className="oai-main">

        {/* HERO */}

        <section className="oai-hero">
          <div className="oai-hero-content">
            <small>ARTIFICIAL INTELLIGENCE</small>

            <h1>AI dự báo doanh thu</h1>

            <p>
              Phân tích chuỗi thời gian, xu hướng và tính mùa vụ.
              Tự động so sánh các mô hình để hỗ trợ lập kế hoạch
              kinh doanh nhà hàng.
            </p>

            <span className="oai-hero-tag">
              <Icon name="spark" size={16} />
              Intelligent Revenue Forecasting
            </span>
          </div>

          <div className="oai-hero-art" aria-hidden="true" />
        </section>

        {/* CẤU HÌNH */}

        <Panel
          title="Cấu hình dự báo"
          subtitle="Lựa chọn phạm vi và khoảng thời gian phân tích"
          action={
            <span className="oai-engine-label">
              <Icon name="cpu" size={16} />
              Forecast Engine
            </span>
          }
        >
          <div className="oai-config-grid">

            <label className="oai-field">
              <span>Chi nhánh</span>

              <select
                value={maChiNhanh}
                disabled={busy}
                onChange={e =>
                  doiCauHinh(setMaChiNhanh, e.target.value)
                }
              >
                <option value="all">
                  Toàn bộ chi nhánh
                </option>

                {chiNhanhs.map(c => (
                  <option
                    key={c.maChiNhanh}
                    value={c.maChiNhanh}
                  >
                    {c.tenChiNhanh}
                    {!c.trangThai ? " (Ngừng hoạt động)" : ""}
                  </option>
                ))}
              </select>
            </label>

            <label className="oai-field">
              <span>Dữ liệu lịch sử</span>

              <select
                value={lichSu}
                disabled={busy}
                onChange={e =>
                  doiCauHinh(setLichSu, e.target.value)
                }
              >
                <option value="90">90 ngày</option>
                <option value="180">180 ngày</option>
                <option value="365">365 ngày</option>
              </select>
            </label>

            <div className="oai-field">
              <span>Khoảng dự báo</span>

              <div className="oai-horizon">
                {["7", "14", "30"].map(n => (
                  <button
                    key={n}
                    className={soNgay === n ? "active" : ""}
                    disabled={busy}
                    onClick={() => doiCauHinh(setSoNgay, n)}
                  >
                    {n} ngày
                  </button>
                ))}
              </div>
            </div>

            <button
              className="oai-btn primary oai-run"
              onClick={() => void duBao()}
              disabled={busy}
            >
              {loading ? (
                <span className="oai-button-spinner" />
              ) : (
                <Icon name="spark" size={19} />
              )}

              {loading
                ? "Đang phân tích..."
                : "Thực hiện dự báo"}
            </button>
          </div>

          <div className="oai-config-note">
            <Icon name="calendar" size={15} />
            Dữ liệu sử dụng là doanh thu hóa đơn đã thanh toán.
          </div>
        </Panel>

        {loiChiNhanh && (
          <div className="oai-alert warning">
            <Icon name="warning" />
            <div>
              Chưa tải được danh sách chi nhánh: {loiChiNhanh}
            </div>
            <button
              className="oai-btn outline"
              disabled={busy}
              onClick={() => void taiLaiChiNhanh()}
            >
              Tải lại
            </button>
          </div>
        )}

        {loi && (
          <div className="oai-alert error" role="alert">
            <Icon name="warning" />
            <div>{loi}</div>
          </div>
        )}

        {/* LOADING */}

        {busy && (
          <section className="oai-loading oai-panel">
            <div className="oai-loading-orbit">
              <Icon name="cpu" size={32} />
            </div>

            <h2>
              {loading
                ? "Đang phân tích dữ liệu"
                : "Đang tải thông tin hệ thống"}
            </h2>

            <p>
              {loading
                ? "Tổng hợp lịch sử doanh thu, đánh giá mô hình và tính toán kết quả dự báo."
                : "Đang lấy danh sách chi nhánh."}
            </p>
          </section>
        )}

        {/* CHƯA CHẠY DỰ BÁO */}

        {!ketQua && !busy && !loi && (
          <section className="oai-start">
            <div className="oai-start-icon">
              <Icon name="chart" size={45} />
              <span>AI</span>
            </div>

            <h2>Bắt đầu phân tích doanh thu</h2>

            <p>
              Chọn chi nhánh, dữ liệu lịch sử và khoảng dự báo
              để tạo kết quả phân tích từ dữ liệu của hệ thống.
            </p>

            <button
              className="oai-btn primary"
              onClick={() => void duBao()}
            >
              <Icon name="spark" size={17} />
              Tạo dự báo
            </button>

            <div className="oai-start-steps">
              <span>01. Tổng hợp dữ liệu</span>
              <span>02. So sánh mô hình</span>
              <span>03. Dự báo doanh thu</span>
            </div>
          </section>
        )}

        {/* CHƯA ĐỦ DỮ LIỆU */}

        {!busy && ketQua && !ketQua.duDuLieu && (
          <Panel
            title="Chưa đủ dữ liệu dự báo"
            subtitle="Kiểm tra điều kiện dữ liệu đầu vào"
          >
            <div className="oai-alert warning">
              <Icon name="warning" size={24} />
              <div>
                {ketQua.message ||
                  "Hệ thống chưa đủ dữ liệu để đưa ra dự báo."}
              </div>
            </div>

            <div className="oai-two-columns">
              <div className="oai-data-condition">
                <span>Số ngày lịch sử tối thiểu</span>
                <strong>{ketQua.soNgayLichSu}/28 ngày</strong>

                <Progress
                  value={ketQua.soNgayLichSu}
                  max={28}
                  gold={ketQua.soNgayLichSu < 28}
                />
              </div>

              <div className="oai-data-condition">
                <span>Ngày có doanh thu tối thiểu</span>
                <strong>{ketQua.soNgayCoDoanhThu}/14 ngày</strong>

                <Progress
                  value={ketQua.soNgayCoDoanhThu}
                  max={14}
                  gold={ketQua.soNgayCoDoanhThu < 14}
                />
              </div>
            </div>

            <p className="oai-muted">
              Cần bổ sung dữ liệu hóa đơn thực tế hoặc lựa chọn
              phạm vi lịch sử dài hơn nếu hệ thống đã có dữ liệu.
            </p>
          </Panel>
        )}

        {/* KẾT QUẢ */}

        {!busy && ketQua?.duDuLieu && (
          <>

            <div className="oai-result-heading">
              <div>
                <span className="oai-result-status">
                  <Icon name="check" size={17} />
                  Phân tích hoàn tất
                </span>

                <h2>{selectedBranch}</h2>

                <p>
                  {ketQua.soNgayLichSu} ngày lịch sử
                  {" · "}
                  Dự báo {ketQua.soNgayDuBao ?? soNgay} ngày
                </p>
              </div>

              <div className="oai-result-period">
                <Icon name="calendar" size={19} />

                <div>
                  <small>Giai đoạn dự báo</small>
                  <strong>
                    {ngay(forecastStart)} – {ngay(forecastEnd)}
                  </strong>
                </div>
              </div>
            </div>

            <nav className="oai-tabs">
              {tabs.map(t => (
                <button
                  key={t.value}
                  className={tab === t.value ? "active" : ""}
                  onClick={() => setTab(t.value)}
                >
                  <Icon name={t.icon} size={19} />
                  {t.label}
                </button>
              ))}
            </nav>

            {/* =============================
                TAB TỔNG QUAN
            ============================= */}

            {tab === "tong-quan" && (
              <>
                <div className="oai-overview-grid">

                  <article className="oai-revenue-card">
                    <div className="oai-revenue-top">
                      <span>AI REVENUE FORECAST</span>
                      <Icon name="spark" size={29} />
                    </div>

                    <p>Tổng doanh thu dự kiến</p>

                    <h2>{tien(totalForecast)}</h2>

                    <small>
                      Trong {ketQua.soNgayDuBao ?? soNgay} ngày dự báo
                    </small>

                    <div className="oai-revenue-bottom">
                      <div>
                        <span>Trung bình mỗi ngày</span>
                        <strong>{tien(averageForecast)}</strong>
                      </div>

                      <div>
                        <span>Sai số WAPE</span>
                        <strong>{phanTram(wape)}</strong>
                      </div>
                    </div>
                  </article>

                  <div className="oai-overview-stats">
                    <Stat
                      label="Xu hướng 7 ngày gần nhất"
                      value={tangTruong(trend)}
                      note="So với 7 ngày liền trước"
                      icon="trend"
                      color={trendColor}
                    />

                    <Stat
                      label="Ngày dự báo cao nhất"
                      value={ngay(bestDay?.ngay)}
                      note={tien(bestDay?.giaTri)}
                      icon="calendar"
                      color="gold"
                    />

                    <Stat
                      label="Dữ liệu lịch sử"
                      value={`${ketQua.soNgayLichSu} ngày`}
                      note={`${ketQua.soNgayCoDoanhThu} ngày có doanh thu`}
                      icon="report"
                      color="blue"
                    />

                    <Stat
                      label="Mô hình được chọn"
                      value={ketQua.moHinh || "Chưa xác định"}
                      note={
                        ketQua.tuDongChonMoHinh
                          ? "Tự động lựa chọn"
                          : "Mô hình mặc định"
                      }
                      icon="cpu"
                    />
                  </div>
                </div>

                <Panel
                  title="Biểu đồ dự báo doanh thu"
                  subtitle="Đường xanh: doanh thu thực tế. Đường vàng nét đứt: dự báo."
                >
                  <ForecastChart
                    history={histories}
                    forecast={forecasts}
                  />

                  <div className="oai-chart-metrics">
                    <div>
                      <small>Doanh thu dự báo</small>
                      <strong>{tien(totalForecast)}</strong>
                    </div>

                    <div>
                      <small>Ngày dự báo cao nhất</small>
                      <strong>{tien(bestDay?.giaTri)}</strong>
                      <span>{ngay(bestDay?.ngay)}</span>
                    </div>

                    <div>
                      <small>Khoảng dự báo</small>
                      <strong>
                        {ketQua.soNgayDuBao ?? soNgay} ngày
                      </strong>
                    </div>
                  </div>
                </Panel>

                <div className="oai-two-columns">
                  <Panel
                    title="Mô hình đang sử dụng"
                    subtitle="Thuật toán được Backend lựa chọn"
                    action={
                      <button
                        className="oai-text-button"
                        onClick={() => setTab("mo-hinh")}
                      >
                        Chi tiết →
                      </button>
                    }
                  >
                    <div className="oai-model-feature">
                      <div className="oai-model-icon">
                        <Icon name="cpu" size={32} />
                      </div>

                      <div>
                        <small>SELECTED MODEL</small>
                        <h3>{ketQua.moHinh || "Chưa xác định"}</h3>

                        <p>
                          {moTaMoHinh(ketQua.maMoHinh)}
                        </p>
                      </div>
                    </div>

                    <div className="oai-mini-metrics">
                      <div>
                        <small>WAPE</small>
                        <strong>{phanTram(wape)}</strong>
                      </div>
                      <div>
                        <small>Ngày đánh giá</small>
                        <strong>
                          {metrics?.soNgayKiemThu ?? "—"}
                        </strong>
                      </div>
                    </div>
                  </Panel>

                  <Panel
                    title="Dữ liệu đầu vào"
                    subtitle="Mức độ bao phủ của lịch sử doanh thu"
                  >
                    <div className="oai-data-summary">
                      <div className="oai-data-circle">
                        <svg viewBox="0 0 120 120">
                          <circle
                            cx="60"
                            cy="60"
                            r="49"
                            fill="none"
                            stroke="#e5ebe0"
                            strokeWidth="11"
                          />

                          <circle
                            cx="60"
                            cy="60"
                            r="49"
                            fill="none"
                            stroke="#23744e"
                            strokeWidth="11"
                            strokeLinecap="round"
                            pathLength="100"
                            strokeDasharray={`${Math.min(100, dataRatio)} 100`}
                            transform="rotate(-90 60 60)"
                          />

                          <text
                            x="60"
                            y="57"
                            textAnchor="middle"
                            fontSize="23"
                            fontWeight="bold"
                            fill="#155738"
                          >
                            {Math.round(dataRatio)}%
                          </text>

                          <text
                            x="60"
                            y="74"
                            textAnchor="middle"
                            fontSize="9"
                            fill="#748176"
                          >
                            Có doanh thu
                          </text>
                        </svg>
                      </div>

                      <div className="oai-data-details">
                        <div>
                          <span>Tổng ngày lịch sử</span>
                          <strong>{ketQua.soNgayLichSu}</strong>
                        </div>

                        <div>
                          <span>Ngày có doanh thu</span>
                          <strong>{ketQua.soNgayCoDoanhThu}</strong>
                        </div>

                        <div>
                          <span>Ngày không có doanh thu</span>
                          <strong>
                            {Math.max(
                              0,
                              ketQua.soNgayLichSu -
                              ketQua.soNgayCoDoanhThu
                            )}
                          </strong>
                        </div>
                      </div>
                    </div>

                    <p className="oai-muted">
                      Tỷ lệ ngày có doanh thu không phải độ chính xác AI.
                    </p>
                  </Panel>
                </div>
              </>
            )}

            {/* =============================
                TAB PHÂN TÍCH XU HƯỚNG
            ============================= */}

            {tab === "xu-huong" && (
              <>
                <div className="oai-stats">
                  <Stat
                    label="Doanh thu 7 ngày gần nhất"
                    value={tien(ketQua.doanhThu7Ngay)}
                    icon="money"
                  />

                  <Stat
                    label="Doanh thu 7 ngày trước"
                    value={tien(ketQua.doanhThu7NgayTruoc)}
                    icon="calendar"
                    color="blue"
                  />

                  <Stat
                    label="Tỷ lệ tăng trưởng"
                    value={tangTruong(trend)}
                    note="So sánh hai giai đoạn lịch sử"
                    icon="trend"
                    color={trendColor}
                  />

                  <Stat
                    label="Ngày dự báo cao nhất"
                    value={ngay(bestDay?.ngay)}
                    note={tien(bestDay?.giaTri)}
                    icon="target"
                    color="gold"
                  />
                </div>

                <Panel
                  title="Doanh thu trung bình theo thứ"
                  subtitle="Phân tích tính mùa vụ theo ngày trong tuần"
                >
                  <div className="oai-week-chart">
                    {theoThu.map(d => (
                      <div className="oai-week-item" key={d.thu}>
                        <strong>
                          {tienRutGon(d.doanhThuTrungBinh)}
                        </strong>

                        <div className="oai-week-track">
                          <div
                            className={
                              d.doanhThuTrungBinh === maxTheoThu
                                ? "highest"
                                : ""
                            }
                            style={{
                              height: `${
                                d.doanhThuTrungBinh /
                                maxTheoThu * 100
                              }%`,
                            }}
                          />
                        </div>

                        <b>{tenThu[d.thu] || "—"}</b>
                        <small>{d.soNgay} ngày</small>
                      </div>
                    ))}
                  </div>

                  {!theoThu.length && (
                    <div className="oai-empty">
                      Chưa có dữ liệu theo thứ.
                    </div>
                  )}

                  <p className="oai-muted">
                    Giá trị trung bình được tính từ lịch sử doanh thu
                    mà API trả về, không phải doanh thu chắc chắn
                    của các tuần tiếp theo.
                  </p>
                </Panel>

                <div className="oai-two-columns">
                  <Panel
                    title="So sánh hai tuần gần nhất"
                    subtitle="Doanh thu thực tế trong lịch sử"
                  >
                    {[
                      {
                        label: "7 ngày trước",
                        value: ketQua.doanhThu7NgayTruoc,
                      },
                      {
                        label: "7 ngày gần nhất",
                        value: ketQua.doanhThu7Ngay,
                      },
                    ].map((item, i) => (
                      <div className="oai-bar-item" key={item.label}>
                        <div className="oai-bar-heading">
                          <span>{item.label}</span>
                          <strong>{tien(item.value)}</strong>
                        </div>

                        <Progress
                          value={item.value ?? 0}
                          max={Math.max(
                            1,
                            ketQua.doanhThu7Ngay ?? 0,
                            ketQua.doanhThu7NgayTruoc ?? 0
                          )}
                          gold={i === 0}
                        />
                      </div>
                    ))}

                    <div className={`oai-trend-result ${trendColor}`}>
                      <Icon name="trend" size={27} />
                      <div>
                        <small>Biến động doanh thu</small>
                        <strong>{tangTruong(trend)}</strong>
                      </div>
                    </div>
                  </Panel>

                  <Panel
                    title="Ngày doanh thu dự kiến cao nhất"
                    subtitle="Hỗ trợ chuẩn bị nhân sự và nguyên liệu"
                  >
                    <div className="oai-peak-card">
                      <Icon name="calendar" size={35} />

                      <p>
                        {bestDay
                          ? thuTrongTuan(bestDay.ngay)
                          : "Chưa xác định"}
                      </p>

                      <h3>{ngay(bestDay?.ngay)}</h3>

                      <strong>{tien(bestDay?.giaTri)}</strong>

                      <small>Doanh thu dự kiến</small>
                    </div>
                  </Panel>
                </div>

                <Panel
                  title="Biến động doanh thu dự kiến từng ngày"
                  subtitle="So sánh các ngày trong cùng kỳ dự báo"
                >
                  <div className="oai-forecast-bars">
                    {forecasts.map(d => (
                      <div className="oai-bar-item" key={d.ngay}>
                        <div className="oai-bar-heading">
                          <span>
                            {ngay(d.ngay)}
                            {" · "}
                            {thuTrongTuan(d.ngay)}
                          </span>
                          <strong>{tien(d.giaTri)}</strong>
                        </div>

                        <Progress
                          value={d.giaTri}
                          max={maxForecast}
                          gold={
                            d.ngay.slice(0, 10) ===
                            bestDay?.ngay.slice(0, 10)
                          }
                        />
                      </div>
                    ))}
                  </div>
                </Panel>
              </>
            )}

            {/* =============================
                TAB ĐÁNH GIÁ MÔ HÌNH
            ============================= */}

            {tab === "mo-hinh" && (
              <>
                <div className="oai-model-winner">
                  <div className="oai-winner-icon">
                    <Icon name="cpu" size={36} />
                  </div>

                  <div className="oai-winner-content">
                    <small>
                      {ketQua.tuDongChonMoHinh
                        ? "AUTOMATIC MODEL SELECTION"
                        : "DEFAULT FORECAST MODEL"}
                    </small>

                    <h2>{ketQua.moHinh || "Chưa xác định"}</h2>
                    <p>{moTaMoHinh(ketQua.maMoHinh)}</p>

                    <span>
                      {ketQua.tuDongChonMoHinh
                        ? "Được lựa chọn theo tiêu chí sai số của hệ thống"
                        : "Sử dụng mô hình mặc định"}
                    </span>
                  </div>

                  <div className="oai-winner-metric">
                    <small>Sai số WAPE</small>
                    <strong>{phanTram(wape)}</strong>
                    <span>Trên tập đánh giá</span>
                  </div>
                </div>

                {metrics ? (
                  <div className="oai-stats">
                    <Stat
                      label="MAE"
                      value={tien(metrics.mae)}
                      note="Sai số tuyệt đối trung bình"
                      icon="target"
                    />

                    <Stat
                      label="RMSE"
                      value={tien(metrics.rmse)}
                      note="Căn sai số bình phương trung bình"
                      icon="chart"
                      color="blue"
                    />

                    <Stat
                      label="WAPE"
                      value={phanTram(metrics.wape)}
                      note="Sai số tuyệt đối có trọng số"
                      icon="target"
                      color="gold"
                    />

                    <Stat
                      label="Tập đánh giá"
                      value={`${metrics.soNgayKiemThu} ngày`}
                      note="Dữ liệu cuối chuỗi thời gian"
                      icon="calendar"
                    />
                  </div>
                ) : (
                  <div className="oai-alert warning">
                    <Icon name="warning" />
                    <div>
                      Chưa có kết quả đánh giá sai số.
                      Cần ít nhất {28 + Number(soNgay)} ngày lịch sử
                      để thực hiện quy trình so sánh hiện tại.
                    </div>
                  </div>
                )}

                <Panel
                  title="So sánh các mô hình dự báo"
                  subtitle={`${models.length} mô hình có kết quả đánh giá`}
                >
                  {models.length ? (
                    <>
                      <div className="oai-model-grid">
                        {models.map(m => (
                          <article
                            key={m.maMoHinh}
                            className={`oai-model-card ${
                              m.totNhat ? "selected" : ""
                            }`}
                          >
                            <div className="oai-model-card-top">
                              <span className="oai-model-mini-icon">
                                <Icon name="cpu" size={22} />
                              </span>

                              {m.totNhat && (
                                <span className="oai-selected">
                                  <Icon name="check" size={13} />
                                  Được chọn
                                </span>
                              )}
                            </div>

                            <h3>{m.tenMoHinh}</h3>

                            <p>{moTaMoHinh(m.maMoHinh)}</p>

                            <div className="oai-model-wape">
                              <small>WAPE</small>
                              <strong>{phanTram(m.wape)}</strong>
                            </div>

                            <div className="oai-model-errors">
                              <div>
                                <small>MAE</small>
                                <b>{tien(m.mae)}</b>
                              </div>
                              <div>
                                <small>RMSE</small>
                                <b>{tien(m.rmse)}</b>
                              </div>
                            </div>
                          </article>
                        ))}
                      </div>

                      <h3 className="oai-subheading">
                        Biểu đồ so sánh WAPE
                      </h3>

                      {models
                        .filter(m => m.wape != null)
                        .map(m => (
                          <div
                            key={m.maMoHinh}
                            className="oai-bar-item"
                          >
                            <div className="oai-bar-heading">
                              <span>{m.tenMoHinh}</span>
                              <strong>{phanTram(m.wape)}</strong>
                            </div>

                            <Progress
                              value={m.wape ?? 0}
                              max={maxWape}
                              muted={!m.totNhat}
                            />
                          </div>
                        ))}

                      {!models.some(m => m.wape != null) && (
                        <p className="oai-muted">
                          WAPE chưa xác định cho các mô hình.
                        </p>
                      )}

                      <p className="oai-muted">
                        WAPE, MAE và RMSE càng thấp càng tốt khi được
                        so sánh trên cùng tập dữ liệu. Kết quả không
                        bảo đảm mô hình sẽ luôn tốt nhất trong tương lai.
                      </p>

                      <div className="oai-table-scroll">
                        <table className="oai-table">
                          <thead>
                            <tr>
                              <th>Mô hình</th>
                              <th>MAE</th>
                              <th>RMSE</th>
                              <th>WAPE</th>
                              <th>Ngày đánh giá</th>
                              <th>Kết quả</th>
                            </tr>
                          </thead>

                          <tbody>
                            {models.map(m => (
                              <tr
                                key={m.maMoHinh}
                                className={m.totNhat ? "selected" : ""}
                              >
                                <td><strong>{m.tenMoHinh}</strong></td>
                                <td>{tien(m.mae)}</td>
                                <td>{tien(m.rmse)}</td>
                                <td>{phanTram(m.wape)}</td>
                                <td>{m.soNgayKiemThu}</td>
                                <td>
                                  {m.totNhat ? (
                                    <span className="oai-selected">
                                      Được lựa chọn
                                    </span>
                                  ) : "Đối chứng"}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </>
                  ) : (
                    <div className="oai-alert warning">
                      <Icon name="warning" />
                      <div>
                        Chưa đủ dữ liệu để so sánh các mô hình.
                        Hệ thống cần ít nhất 28 ngày huấn luyện
                        và số ngày đánh giá tương ứng với khoảng dự báo.
                      </div>
                    </div>
                  )}
                </Panel>

                <Panel
                  title="Thông tin dữ liệu huấn luyện"
                  subtitle="Minh bạch quá trình xây dựng và lựa chọn dự báo"
                >
                  <div className="oai-training-grid">
                    {[
                      ["Tổng số ngày lịch sử", ketQua.soNgayLichSu],
                      ["Ngày có doanh thu", ketQua.soNgayCoDoanhThu],
                      [
                        "Ngày huấn luyện khi so sánh",
                        ketQua.soNgayHuanLuyen ?? "—",
                      ],
                      [
                        "Số ngày đánh giá",
                        metrics?.soNgayKiemThu ?? "—",
                      ],
                      [
                        "Khoảng dự báo",
                        ketQua.soNgayDuBao ?? soNgay,
                      ],
                    ].map(([label, value]) => (
                      <div key={label}>
                        <span>{label}</span>
                        <strong>{value}</strong>
                      </div>
                    ))}
                  </div>

                  <div className="oai-alert warning">
                    <Icon name="warning" />
                    <div>
                      Các chỉ số sai số được tính trên tập đánh giá
                      dùng trong quá trình lựa chọn mô hình, chưa phải
                      kết quả kiểm thử độc lập.
                    </div>
                  </div>
                </Panel>
              </>
            )}

            {/* =============================
                TAB KẾ HOẠCH KINH DOANH
            ============================= */}

            {tab === "ke-hoach" && (
              <>
                <div className="oai-stats">
                  <Stat
                    label="Tổng doanh thu dự kiến"
                    value={tien(totalForecast)}
                    icon="money"
                  />

                  <Stat
                    label="Doanh thu trung bình/ngày"
                    value={tien(averageForecast)}
                    icon="chart"
                    color="gold"
                  />

                  <Stat
                    label="Số ngày lập kế hoạch"
                    value={`${ketQua.soNgayDuBao ?? soNgay} ngày`}
                    icon="calendar"
                    color="blue"
                  />
                </div>

                <Panel
                  title="Khuyến nghị kinh doanh"
                  subtitle="Đề xuất được tạo từ kết quả phân tích của hệ thống"
                  action={
                    <span className="oai-engine-label">
                      <Icon name="spark" size={15} />
                      AI Insights
                    </span>
                  }
                >
                  <div className="oai-recommendations">
                    {(ketQua.khuyenNghi || []).map((text, i) => (
                      <article key={i}>
                        <div className="oai-recommendation-icon">
                          <Icon name="spark" size={21} />
                        </div>

                        <div>
                          <small>ĐỀ XUẤT {String(i + 1).padStart(2, "0")}</small>
                          <p>{text}</p>
                        </div>
                      </article>
                    ))}

                    {!ketQua.khuyenNghi?.length && (
                      <div className="oai-empty">
                        Chưa có khuyến nghị bổ sung.
                      </div>
                    )}
                  </div>
                </Panel>

                <Panel
                  title="Kế hoạch doanh thu từng ngày"
                  subtitle={`${ngay(forecastStart)} – ${ngay(forecastEnd)}`}
                >
                  <div className="oai-table-scroll">
                    <table className="oai-table">
                      <thead>
                        <tr>
                          <th>STT</th>
                          <th>Ngày</th>
                          <th>Thứ</th>
                          <th>Doanh thu dự báo</th>
                          <th>So với ngày cao nhất</th>
                        </tr>
                      </thead>

                      <tbody>
                        {forecasts.map((d, i) => {
                          const isPeak =
                            d.ngay.slice(0, 10) ===
                            bestDay?.ngay.slice(0, 10);

                          return (
                            <tr
                              key={d.ngay}
                              className={isPeak ? "peak" : ""}
                            >
                              <td>{i + 1}</td>
                              <td>
                                <strong>{ngay(d.ngay)}</strong>
                              </td>
                              <td>{thuTrongTuan(d.ngay)}</td>
                              <td className="oai-money">
                                {tien(d.giaTri)}
                                {isPeak && (
                                  <small className="oai-peak-label">
                                    Cao nhất
                                  </small>
                                )}
                              </td>
                              <td>
                                <div className="oai-table-progress">
                                  <Progress
                                    value={d.giaTri}
                                    max={maxForecast}
                                    gold={isPeak}
                                  />
                                  <span>
                                    {Math.round(
                                      d.giaTri / maxForecast * 100
                                    )}%
                                  </span>
                                </div>
                              </td>
                            </tr>
                          );
                        })}

                        {!forecasts.length && (
                          <tr>
                            <td colSpan={5} className="oai-empty">
                              Chưa có dữ liệu dự báo từng ngày.
                            </td>
                          </tr>
                        )}
                      </tbody>

                      <tfoot>
                        <tr>
                          <td colSpan={3}>
                            Tổng doanh thu dự kiến
                          </td>
                          <td>{tien(totalForecast)}</td>
                          <td />
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </Panel>

                <section className="oai-inventory-link">
                  <div className="oai-inventory-icon">
                    <Icon name="package" size={35} />
                  </div>

                  <div>
                    <small>AI INVENTORY PLANNING</small>

                    <h2>Lập kế hoạch nguyên liệu</h2>

                    <p>
                      Phân tích nhu cầu nguyên liệu,
                      tồn kho hiện tại và số lượng cần nhập
                      để hỗ trợ hoạt động kinh doanh.
                    </p>
                  </div>

                  <button
                    className="oai-btn gold"
                    onClick={() => navigate("/du-bao-nguyen-lieu")}
                  >
                    Dự báo nguyên liệu →
                  </button>
                </section>
              </>
            )}

            <div className="oai-disclaimer">
              <Icon name="warning" size={17} />
              Dự báo mang tính tham khảo, không bảo đảm doanh thu
              tương lai. Sai số trên tập đánh giá không phải sai số
              kiểm thử độc lập hay cam kết độ chính xác.
            </div>
          </>
        )}

        <footer className="oai-footer">
          <strong>RestoRevenue AI</strong>
          {" — Intelligent Revenue Forecasting"}
        </footer>
      </main>
    </div>
  );
}