import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import axios from "axios";
import api from "../services/api";
import "./DoanhThuPage.css";

// ==========================================
// TYPES
// ==========================================

type Tab =
  | "tong-quan"
  | "phan-tich"
  | "mon-an"
  | "thanh-toan"
  | "bao-cao"
  | "van-de";

type ChiNhanh = {
  maChiNhanh: number;
  tenChiNhanh: string;
  trangThai: boolean;
};

type DoanhThuNgay = {
  ngay: string;
  doanhThu: number;
  soHoaDon: number;
  chiPhiNhapKho: number;
};

type DoanhThuChiNhanh = {
  maChiNhanh: number;
  tenChiNhanh: string;
  trangThai: boolean;
  doanhThu: number;
  soHoaDon: number;
  chiPhiNhapKho: number;
};

type MonBan = {
  maMon: number;
  tenMon: string;
  soLuong: number;
  doanhThu: number;
};

type ThanhToan = {
  phuongThucThanhToan: string;
  doanhThu: number;
  soHoaDon: number;
};

type TongQuan = {
  tuNgay: string;
  denNgay: string;
  doanhThu: number;
  soHoaDon: number;
  soDonHang: number;
  trungBinhHoaDon: number;
  chiPhiNhapKho: number;
  theoNgay: DoanhThuNgay[];
  theoChiNhanh: DoanhThuChiNhanh[];
  theoThanhToan: ThanhToan[];
  monBan: MonBan[];
};

type BaoCao = {
  maBaoCao: number;
  maChiNhanh: number;
  tenChiNhanh: string;
  hoTenNhanVien: string;
  ngayBaoCao: string;
  doanhThu: number;
  soDonHang: number;
  noiDung: string | null;
  trangThai: string;
};

type VanDe = {
  maVanDe: number;
  maChiNhanh: number;
  thoiGian: string;
  loaiVanDe: string;
  moTa: string;
  huongXuLy: string | null;
  trangThai: string;
};

type PhanAnh = {
  maPhanAnh: number;
  maChiNhanh: number;
  thoiGian: string;
  loaiPhanAnh: string;
  noiDung: string;
  mucDanhGia: number | null;
  huongXuLy: string | null;
  trangThai: string;
};

type VanDePhanAnh = {
  vanDe: VanDe[];
  phanAnh: PhanAnh[];
};

type NhomThoiGian = "ngay" | "tuan" | "thang";

type IconName =
  | "chart"
  | "money"
  | "receipt"
  | "orders"
  | "average"
  | "package"
  | "store"
  | "food"
  | "wallet"
  | "report"
  | "warning"
  | "calendar"
  | "refresh"
  | "arrow"
  | "search"
  | "close"
  | "check"
  | "star";

// ==========================================
// UTILITIES
// ==========================================

function ngayISO(date: Date) {
  return `${date.getFullYear()}-${String(
    date.getMonth() + 1
  ).padStart(2, "0")}-${String(
    date.getDate()
  ).padStart(2, "0")}`;
}

function dauThang() {
  const d = new Date();
  d.setDate(1);
  return ngayISO(d);
}

function tien(value: number) {
  return value.toLocaleString("vi-VN", {
    maximumFractionDigits: 0,
  }) + " đ";
}

function so(value: number) {
  return value.toLocaleString("vi-VN");
}

function ngay(value: string) {
  const p = value.slice(0, 10).split("-");
  return p.length === 3
    ? `${p[2]}/${p[1]}/${p[0]}`
    : value;
}

function thoiGian(value: string) {
  return new Date(value).toLocaleString("vi-VN");
}

function boDau(value: string) {
  return value.normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase();
}

function tyLe(a: number, b: number) {
  return b > 0 ? a / b * 100 : 0;
}

function tienRutGon(n: number) {
  if (Math.abs(n) >= 1000000000) {
    return `${(n / 1000000000).toFixed(1)} tỷ`;
  }
  if (Math.abs(n) >= 1000000) {
    return `${(n / 1000000).toFixed(1)} tr`;
  }
  if (Math.abs(n) >= 1000) {
    return `${Math.round(n / 1000)}k`;
  }
  return so(Math.round(n));
}

function tenThanhToan(value: string) {
  if (value === "TienMat") return "Tiền mặt";
  if (value === "ChuyenKhoan") return "Chuyển khoản";
  if (value === "VnPay") return "VNPAY";
  return value || "Khác";
}

function layLoi(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data;

    if (typeof data?.message === "string") {
      return data.message;
    }

    if (error.response?.status === 401) {
      return "Phiên đăng nhập đã hết hạn.";
    }

    if (error.response?.status === 403) {
      return "Bạn không có quyền truy cập.";
    }

    return error.response
      ? `Lỗi API: ${error.response.status}`
      : "Không thể kết nối Backend.";
  }

  return error instanceof Error
    ? error.message
    : "Không tải được dữ liệu.";
}

// ==========================================
// ICON SVG
// ==========================================

function Icon({
  name,
  size = 22,
}: {
  name: IconName;
  size?: number;
}) {
  const paths: Record<IconName, ReactNode> = {
    chart: <path d="M3 3v18h18M7 16l5-6 4 3 5-8M16 5h5v5" />,
    money: <>
      <rect x="2" y="5" width="20" height="14" rx="2" />
      <circle cx="12" cy="12" r="3" />
      <path d="M6 9h.01M18 15h.01" />
    </>,
    receipt: <path d="M5 3h14v19l-4-3-3 3-3-3-4 3ZM8 8h8M8 12h8M8 16h5" />,
    orders: <path d="M3 3h18v18H3ZM7 8h10M7 12h10M7 16h6" />,
    average: <path d="M3 20h18M5 16V9h3v7M11 16V4h3v12M17 16v-5h3v5" />,
    package: <path d="m12 3 9 5v9l-9 5-9-5V8ZM3 8l9 5 9-5M12 13v9" />,
    store: <path d="M3 9 5 3h14l2 6M3 9v3h18V9M5 12v9h14v-9M9 21v-5h6v5" />,
    food: <path d="M3 15h18M5 15a7 7 0 0 1 14 0M12 6V4M3 19h18" />,
    wallet: <>
      <rect x="3" y="5" width="18" height="15" rx="3" />
      <path d="M21 10h-6v5h6M16 12.5h.01" />
    </>,
    report: <>
      <rect x="5" y="4" width="14" height="17" rx="2" />
      <path d="M9 4V2h6v2M8 10h8M8 14h8M8 18h5" />
    </>,
    warning: <path d="m12 3 10 18H2ZM12 9v5M12 17h.01" />,
    calendar: <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M7 3v4M17 3v4M3 10h18" />
    </>,
    refresh: <path d="M20 10a8 8 0 1 0-2 8M20 4v6h-6" />,
    arrow: <path d="M20 12H4m6-6-6 6 6 6" />,
    search: <>
      <circle cx="10" cy="10" r="6" />
      <path d="m15 15 6 6" />
    </>,
    close: <path d="m6 6 12 12M18 6 6 18" />,
    check: <>
      <circle cx="12" cy="12" r="9" />
      <path d="m8 12 3 3 5-6" />
    </>,
    star: <path d="m12 3 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z" />,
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

// ==========================================
// COMPONENTS
// ==========================================

function Stat({
  label,
  value,
  note,
  icon,
  color = "green",
}: {
  label: string;
  value: string | number;
  note?: string;
  icon: IconName;
  color?: "green" | "gold" | "blue" | "red";
}) {
  return (
    <article className={`odt-stat ${color}`}>
      <div className="odt-stat-icon">
        <Icon name={icon} size={24} />
      </div>

      <div className="odt-stat-content">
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
    <section className="odt-panel">
      <div className="odt-panel-heading">
        <div className="odt-section-title">
          <h2>{title}</h2>
          {subtitle && <p>{subtitle}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

function Empty({
  message = "Không có dữ liệu trong kỳ.",
}: {
  message?: string;
}) {
  return (
    <div className="odt-empty">
      <Icon name="report" size={36} />
      <p>{message}</p>
    </div>
  );
}

function TrangThai({ value }: { value: string }) {
  const labels: Record<string, string> = {
    Moi: "Mới",
    DangXuLy: "Đang xử lý",
    DaXuLy: "Đã xử lý",
    DaTao: "Đã tạo",
  };

  return (
    <span className={`odt-status ${
      value === "DaXuLy" || value === "DaTao"
        ? "done"
        : value === "DangXuLy"
          ? "processing"
          : "new"
    }`}>
      {labels[value] || value}
    </span>
  );
}

function FoodImage({
  id,
  name,
}: {
  id: number;
  name: string;
}) {
  const [failed, setFailed] = useState(false);

  return (
    <div className="odt-food-image">
      {failed ? (
        <Icon name="food" size={24} />
      ) : (
        <img
          src={`/images/menu/mon-${id}.webp`}
          alt={name}
          loading="lazy"
          onError={() => setFailed(true)}
        />
      )}
    </div>
  );
}

function Progress({
  percent,
  color,
}: {
  percent: number;
  color?: string;
}) {
  return (
    <div className="odt-progress">
      <span style={{
        width: `${Math.max(0, Math.min(100, percent))}%`,
        ...(color ? { background: color } : {}),
      }} />
    </div>
  );
}

// ==========================================
// NHÓM DOANH THU THEO NGÀY, TUẦN, THÁNG
// ==========================================

function nhomDoanhThu(
  data: DoanhThuNgay[],
  mode: NhomThoiGian
): DoanhThuNgay[] {
  const sorted = [...data].sort(
    (a, b) => a.ngay.localeCompare(b.ngay)
  );

  if (mode === "ngay") return sorted;

  const map = new Map<string, DoanhThuNgay>();

  for (const item of sorted) {
    const date = new Date(
      item.ngay.slice(0, 10) + "T12:00:00"
    );

    if (mode === "tuan") {
      const day = (date.getDay() + 6) % 7;
      date.setDate(date.getDate() - day);
    } else {
      date.setDate(1);
    }

    const key = ngayISO(date);

    const row = map.get(key) || {
      ngay: key,
      doanhThu: 0,
      soHoaDon: 0,
      chiPhiNhapKho: 0,
    };

    row.doanhThu += item.doanhThu;
    row.soHoaDon += item.soHoaDon;
    row.chiPhiNhapKho += item.chiPhiNhapKho;

    map.set(key, row);
  }

  return Array.from(map.values());
}

function nhanKy(
  value: string,
  mode: NhomThoiGian
) {
  if (mode === "thang") {
    return `T${Number(value.slice(5, 7))}/${value.slice(0, 4)}`;
  }

  if (mode === "tuan") {
    return `Tuần ${ngay(value).slice(0, 5)}`;
  }

  return ngay(value);
}

// ==========================================
// BIỂU ĐỒ ĐƯỜNG DOANH THU
// ==========================================

function RevenueChart({
  data,
  mode,
}: {
  data: DoanhThuNgay[];
  mode: NhomThoiGian;
}) {
  const [hover, setHover] =
    useState<number | null>(null);

  const rows = nhomDoanhThu(data, mode);

  useEffect(() => {
    setHover(null);
  }, [data, mode]);

  if (!rows.length) {
    return <Empty />;
  }

  const W = 1000;
  const H = 320;
  const L = 80;
  const R = 30;
  const T = 25;
  const B = 48;

  const cw = W - L - R;
  const ch = H - T - B;

  const maxValue = Math.max(
    1,
    ...rows.map(d => d.doanhThu)
  );

  const x = (i: number) =>
    rows.length === 1
      ? L + cw / 2
      : L + i / (rows.length - 1) * cw;

  const y = (n: number) =>
    T + ch * (1 - n / maxValue);

  const points = rows.map(
    (d, i) => `${x(i)},${y(d.doanhThu)}`
  ).join(" ");

  const area = [
    `${x(0)},${T + ch}`,
    points,
    `${x(rows.length - 1)},${T + ch}`,
  ].join(" ");

  const step = Math.max(
    1,
    Math.ceil(rows.length / 9)
  );

  const selected =
    hover !== null ? rows[hover] : null;

  return (
    <div className="odt-chart-container">
      <div className="odt-chart-scroll">
        <svg
          className="odt-line-chart"
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label="Biểu đồ biến động doanh thu"
          onMouseLeave={() => setHover(null)}
        >
          <defs>
            <linearGradient
              id="odt-revenue-fill"
              x1="0"
              y1="0"
              x2="0"
              y2="1"
            >
              <stop
                offset="0%"
                stopColor="#579466"
                stopOpacity=".32"
              />
              <stop
                offset="100%"
                stopColor="#579466"
                stopOpacity=".02"
              />
            </linearGradient>
          </defs>

          {[0, 1, 2, 3, 4].map(i => {
            const value = maxValue * i / 4;
            const yy = y(value);

            return (
              <g key={i}>
                <line
                  x1={L}
                  y1={yy}
                  x2={W - R}
                  y2={yy}
                  stroke="#e1e9df"
                  strokeDasharray="5 5"
                />
                <text
                  x={L - 12}
                  y={yy + 4}
                  textAnchor="end"
                  fontSize="12"
                  fill="#849185"
                >
                  {tienRutGon(value)}
                </text>
              </g>
            );
          })}

          <polygon
            points={area}
            fill="url(#odt-revenue-fill)"
          />

          <polyline
            points={points}
            fill="none"
            stroke="#23744e"
            strokeWidth="3"
            strokeLinejoin="round"
            strokeLinecap="round"
          />

          {rows.map((d, i) => (
            <g key={d.ngay}>
              {i % step === 0 && (
                <text
                  x={x(i)}
                  y={H - 16}
                  textAnchor="middle"
                  fill="#849185"
                  fontSize="11"
                >
                  {mode === "ngay"
                    ? ngay(d.ngay).slice(0, 5)
                    : nhanKy(d.ngay, mode)}
                </text>
              )}

              {(rows.length <= 31 || hover === i) && (
                <circle
                  cx={x(i)}
                  cy={y(d.doanhThu)}
                  r={hover === i ? 5 : 3}
                  fill="white"
                  stroke="#23744e"
                  strokeWidth="2"
                />
              )}

              <rect
                x={rows.length === 1
                  ? L
                  : x(i) - cw / (rows.length - 1) / 2}
                y={T}
                width={rows.length === 1
                  ? cw
                  : cw / (rows.length - 1)}
                height={ch}
                fill="transparent"
                onMouseEnter={() => setHover(i)}
                onClick={() => setHover(i)}
              >
                <title>
                  {nhanKy(d.ngay, mode)}: {tien(d.doanhThu)}
                </title>
              </rect>
            </g>
          ))}

          {hover !== null && selected && (
            <g pointerEvents="none">
              <line
                x1={x(hover)}
                y1={T}
                x2={x(hover)}
                y2={T + ch}
                stroke="#d8a43d"
                strokeDasharray="4 4"
              />

              <circle
                cx={x(hover)}
                cy={y(selected.doanhThu)}
                r="5"
                fill="#d8a43d"
                stroke="white"
                strokeWidth="2"
              />
            </g>
          )}
        </svg>
      </div>

      <div className="odt-chart-info">
        <span>
          <i /> Doanh thu đã thanh toán
        </span>

        {selected ? (
          <strong>
            {nhanKy(selected.ngay, mode)}
            {" · "}
            {tien(selected.doanhThu)}
          </strong>
        ) : (
          <small>
            Di chuột hoặc chạm vào biểu đồ để xem giá trị.
          </small>
        )}
      </div>

      {rows.every(d => d.doanhThu === 0) && (
        <p className="odt-muted">
          Chưa phát sinh doanh thu trong kỳ.
        </p>
      )}
    </div>
  );
}

// ==========================================
// BIỂU ĐỒ THANH TOÁN
// ==========================================

const paymentColors = [
  "#23744e",
  "#d8ad58",
  "#7396a7",
  "#b87962",
  "#8b83aa",
];

function chuanHoaThanhToan(data: ThanhToan[]): ThanhToan[] {
  const rows = new Map<string, ThanhToan>();
  for (const key of ["TienMat", "ChuyenKhoan", "VnPay"]) {
    rows.set(key, { phuongThucThanhToan: key, doanhThu: 0, soHoaDon: 0 });
  }
  for (const p of data) {
    const key = p.phuongThucThanhToan;
    const row = rows.get(key);
    rows.set(key, {
      phuongThucThanhToan: key,
      doanhThu: (row?.doanhThu ?? 0) + p.doanhThu,
      soHoaDon: (row?.soHoaDon ?? 0) + p.soHoaDon,
    });
  }
  return Array.from(rows.values());
}

function mauThanhToan(key: string, index: number) {
  if (key === "TienMat") return paymentColors[0];
  if (key === "ChuyenKhoan") return paymentColors[1];
  if (key === "VnPay") return "#2875bc";
  return paymentColors[2 + index % (paymentColors.length - 2)];
}

function PaymentChart({
  data,
}: {
  data: ThanhToan[];
}) {
  const total = data.reduce(
    (sum, p) => sum + p.doanhThu, 0
  );

  let offset = 0;

  const segments = chuanHoaThanhToan(data).map((p, i) => {
    const start = offset;
    offset += tyLe(p.doanhThu, total);

    return {
      ...p,
      start,
      end: offset,
      color: mauThanhToan(p.phuongThucThanhToan, i),
    };
  });

  const gradient = total > 0
    ? `conic-gradient(${segments.map(p =>
        `${p.color} ${p.start}% ${p.end}%`
      ).join(",")})`
    : "#e6ebe2";

  return (
    <div className="odt-payment-chart">
      <div
        className="odt-donut"
        style={{ background: gradient }}
      >
        <div>
          <small>Tổng thanh toán</small>
          <strong>{tienRutGon(total)}</strong>
          <span>VNĐ</span>
        </div>
      </div>

      <div className="odt-payment-legend">
        {segments.map(p => (
          <div
            className="odt-payment-item"
            key={p.phuongThucThanhToan}
          >
            <div className="odt-payment-label">
              <i style={{ background: p.color }} />
              <span>
                {tenThanhToan(p.phuongThucThanhToan)}
              </span>
              <strong>
                {tyLe(p.doanhThu, total).toFixed(1)}%
              </strong>
            </div>

            <div className="odt-payment-value">
              <strong>{tien(p.doanhThu)}</strong>
              <small>{so(p.soHoaDon)} hóa đơn</small>
            </div>
          </div>
        ))}

        {!data.some(p => p.soHoaDon > 0) && (
          <p className="odt-muted">
            Chưa có giao dịch thanh toán.
          </p>
        )}
      </div>
    </div>
  );
}

// ==========================================
// COMPONENT CHÍNH
// ==========================================

const tabs: {
  value: Tab;
  label: string;
  icon: IconName;
}[] = [
  { value: "tong-quan", label: "Tổng quan", icon: "chart" },
  { value: "phan-tich", label: "Phân tích doanh thu", icon: "store" },
  { value: "mon-an", label: "Món ăn", icon: "food" },
  { value: "thanh-toan", label: "Thanh toán", icon: "wallet" },
  { value: "bao-cao", label: "Báo cáo cuối ngày", icon: "report" },
  { value: "van-de", label: "Vấn đề & phản ánh", icon: "warning" },
];

export default function DoanhThuPage() {

  const [tab, setTab] = useState<Tab>("tong-quan");

  const [chiNhanhs, setChiNhanhs] =
    useState<ChiNhanh[]>([]);

  const [data, setData] =
    useState<TongQuan | null>(null);

  const [baoCaos, setBaoCaos] =
    useState<BaoCao[]>([]);

  const [vanDes, setVanDes] =
    useState<VanDe[]>([]);

  const [phanAnhs, setPhanAnhs] =
    useState<PhanAnh[]>([]);

  const [tuNgay, setTuNgay] =
    useState(dauThang);

  const [denNgay, setDenNgay] =
    useState(() => ngayISO(new Date()));

  const [maChiNhanh, setMaChiNhanh] =
    useState("all");

  const [kyNhanh, setKyNhanh] =
    useState("thang-nay");

  const [loading, setLoading] =
    useState(true);

  const [loi, setLoi] = useState("");

  const [baoCaoLoaded, setBaoCaoLoaded] =
    useState(false);

  const [vanDeLoaded, setVanDeLoaded] =
    useState(false);

  const [kyDaTai, setKyDaTai] =
    useState<{
      start: string;
      end: string;
      branch: string;
    } | null>(null);

  const [nhom, setNhom] =
    useState<NhomThoiGian>("ngay");

  const [tuKhoa, setTuKhoa] =
    useState("");

  const [locTrangThai, setLocTrangThai] =
    useState("all");

  const [sapXepMon, setSapXepMon] =
    useState("so-luong-giam");

  const [tabVanDe, setTabVanDe] =
    useState<"van-de" | "phan-anh">("van-de");

  const [baoCaoChiTiet, setBaoCaoChiTiet] =
    useState<BaoCao | null>(null);

  const requestId = useRef(0);

  // ========================================
  // TẢI DỮ LIỆU
  // ========================================

  async function taiDuLieu(
    start = tuNgay,
    end = denNgay,
    branch = maChiNhanh
  ) {
    setLoi("");

    if (!start || !end || start > end) {
      setLoi("Khoảng thời gian không hợp lệ.");
      return;
    }

    if (end > ngayISO(new Date())) {
      setLoi("Không được chọn ngày trong tương lai.");
      return;
    }

    const days = (
      Date.parse(end) - Date.parse(start)
    ) / 86400000 + 1;

    if (days > 366) {
      setLoi("Vui lòng chọn tối đa 366 ngày.");
      return;
    }

    const id = ++requestId.current;

    setLoading(true);
    setBaoCaoChiTiet(null);

    try {
      const params = {
        tuNgay: start,
        denNgay: end,
        ...(branch !== "all"
          ? { maChiNhanh: Number(branch) }
          : {}),
      };

      const result = await Promise.allSettled([
        api.get<TongQuan>(
          "/DoanhThu/tong-quan",
          { params }
        ),
        api.get<BaoCao[]>(
          "/DoanhThu/bao-cao",
          { params }
        ),
        api.get<VanDePhanAnh>(
          "/DoanhThu/van-de-phan-anh",
          { params }
        ),
        api.get<ChiNhanh[]>("/ChiNhanh"),
      ]);

      if (id !== requestId.current) return;

      const errors: string[] = [];

      if (result[0].status === "fulfilled") {
        setData(result[0].value.data);
      } else {
        setData(null);
        errors.push(
          "Doanh thu: " + layLoi(result[0].reason)
        );
      }

      if (result[1].status === "fulfilled") {
        setBaoCaos(result[1].value.data);
        setBaoCaoLoaded(true);
      } else {
        setBaoCaos([]);
        setBaoCaoLoaded(false);
        errors.push(
          "Báo cáo: " + layLoi(result[1].reason)
        );
      }

      if (result[2].status === "fulfilled") {
        setVanDes(result[2].value.data.vanDe);
        setPhanAnhs(result[2].value.data.phanAnh);
        setVanDeLoaded(true);
      } else {
        setVanDes([]);
        setPhanAnhs([]);
        setVanDeLoaded(false);

        errors.push(
          "Vấn đề và phản ánh: " +
          layLoi(result[2].reason)
        );
      }

      if (result[3].status === "fulfilled") {
        setChiNhanhs(result[3].value.data);
      } else {
        errors.push(
          "Chi nhánh: " + layLoi(result[3].reason)
        );
      }

      setKyDaTai({ start, end, branch });
      setLoi(errors.join(" | "));

    } catch (error) {
      if (id === requestId.current) {
        setLoi(layLoi(error));
        setData(null);
        setBaoCaoLoaded(false);
        setVanDeLoaded(false);
        setBaoCaos([]);
        setVanDes([]);
        setPhanAnhs([]);
      }
    } finally {
      if (id === requestId.current) {
        setLoading(false);
      }
    }
  }

  useEffect(() => {
    void taiDuLieu();

    return () => {
      requestId.current++;
    };
  }, []);

  // ========================================
  // BỘ LỌC THỜI GIAN
  // ========================================

  function chonKy(value: string) {
    const start = new Date();
    const end = new Date();

    if (value === "7-ngay") {
      start.setDate(start.getDate() - 6);
    }

    if (value === "30-ngay") {
      start.setDate(start.getDate() - 29);
    }

    if (value === "thang-nay") {
      start.setDate(1);
    }

    if (value === "nam-nay") {
      start.setMonth(0, 1);
    }

    const s = ngayISO(start);
    const e = ngayISO(end);

    setTuNgay(s);
    setDenNgay(e);
    setKyNhanh(value);

    if (value === "nam-nay") {
      setNhom("thang");
    } else {
      setNhom("ngay");
    }

    void taiDuLieu(s, e, maChiNhanh);
  }

  function doiTab(value: Tab) {
    setTab(value);
    setTuKhoa("");
    setLocTrangThai("all");
  }

  function tenChiNhanh(id: number) {
    return chiNhanhs.find(
      c => c.maChiNhanh === id
    )?.tenChiNhanh || `Chi nhánh ${id}`;
  }

  const scopeLabel = kyDaTai?.branch === "all"
    ? "Toàn bộ chi nhánh"
    : kyDaTai
      ? tenChiNhanh(Number(kyDaTai.branch))
      : "—";

  const filterChanged =
    kyDaTai !== null &&
    (
      tuNgay !== kyDaTai.start ||
      denNgay !== kyDaTai.end ||
      maChiNhanh !== kyDaTai.branch
    );

  // ========================================
  // THỐNG KÊ VÀ LỌC
  // ========================================

  const keyword = boDau(tuKhoa.trim());

  function khopTuKhoa(...values: string[]) {
    return boDau(values.join(" ")).includes(keyword);
  }

  function khopTrangThai(value: string) {
    return locTrangThai === "all" ||
      locTrangThai === value;
  }

  const branchRows = [...(data?.theoChiNhanh || [])]
    .sort((a, b) => b.doanhThu - a.doanhThu);

  const topMon = [...(data?.monBan || [])]
    .sort((a, b) => b.soLuong - a.soLuong)
    .slice(0, 5);

  const monHienThi = [...(data?.monBan || [])]
    .filter(m => khopTuKhoa(m.tenMon))
    .sort((a, b) => {
      if (sapXepMon === "so-luong-tang") {
        return a.soLuong - b.soLuong;
      }

      if (sapXepMon === "doanh-thu") {
        return b.doanhThu - a.doanhThu;
      }

      return b.soLuong - a.soLuong;
    });

  const baoCaoHienThi = baoCaos
    .filter(b => khopTuKhoa(
      b.tenChiNhanh,
      b.hoTenNhanVien,
      b.noiDung || "",
      `BC${b.maBaoCao}`
    ))
    .sort((a, b) =>
      b.ngayBaoCao.localeCompare(a.ngayBaoCao)
    );

  const vanDeHienThi = vanDes
    .filter(v =>
      khopTrangThai(v.trangThai) &&
      khopTuKhoa(
        v.loaiVanDe,
        v.moTa,
        v.huongXuLy || "",
        tenChiNhanh(v.maChiNhanh)
      )
    )
    .sort((a, b) =>
      b.thoiGian.localeCompare(a.thoiGian)
    );

  const phanAnhHienThi = phanAnhs
    .filter(p =>
      khopTrangThai(p.trangThai) &&
      khopTuKhoa(
        p.loaiPhanAnh,
        p.noiDung,
        p.huongXuLy || "",
        tenChiNhanh(p.maChiNhanh)
      )
    )
    .sort((a, b) =>
      b.thoiGian.localeCompare(a.thoiGian)
    );

  const vanDeChuaXuLy = vanDes.filter(
    v => v.trangThai !== "DaXuLy"
  ).length;

  const phanAnhChuaXuLy = phanAnhs.filter(
    p => p.trangThai !== "DaXuLy"
  ).length;

  const coDanhGia = phanAnhs.filter(
    p => p.mucDanhGia !== null &&
      p.mucDanhGia >= 1 &&
      p.mucDanhGia <= 5
  );

  const danhGiaTB = coDanhGia.length
    ? coDanhGia.reduce(
        (sum, p) => sum + (p.mucDanhGia || 0),
        0
      ) / coDanhGia.length
    : null;

  const soMonBan = (data?.monBan || [])
    .reduce((sum, m) => sum + m.soLuong, 0);

  const ngayCaoNhat = data?.theoNgay.length
    ? data.theoNgay.reduce(
        (best, current) =>
          current.doanhThu > best.doanhThu
            ? current : best
      )
    : null;

  const doanhThuTheoNhom = data
    ? nhomDoanhThu(data.theoNgay, nhom)
    : [];

  // ========================================
  // MODAL
  // ========================================

  useEffect(() => {
    if (!baoCaoChiTiet) return;

    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setBaoCaoChiTiet(null);
      }
    }

    window.addEventListener("keydown", onKey);

    return () => {
      document.body.style.overflow = old;
      window.removeEventListener("keydown", onKey);
    };
  }, [baoCaoChiTiet]);

  // ========================================
  // COMPONENT GIAO DIỆN DÙNG CHUNG
  // ========================================

  function nutTab(value: Tab, label: string) {
    return (
      <button
        className="odt-text-button"
        onClick={() => doiTab(value)}
      >
        {label} →
      </button>
    );
  }

  function chonNhom() {
    return (
      <div className="odt-segment">
        {([
          ["ngay", "Ngày"],
          ["tuan", "Tuần"],
          ["thang", "Tháng"],
        ] as const).map(([value, label]) => (
          <button
            key={value}
            className={nhom === value ? "active" : ""}
            onClick={() => setNhom(value)}
          >
            {label}
          </button>
        ))}
      </div>
    );
  }

  function searchInput(placeholder: string) {
    return (
      <div className="odt-search">
        <Icon name="search" size={18} />
        <input
          value={tuKhoa}
          onChange={e => setTuKhoa(e.target.value)}
          placeholder={placeholder}
          aria-label={placeholder}
        />
      </div>
    );
  }

  function branchChart() {
    if (!data || !branchRows.length) {
      return <Empty />;
    }

    return (
      <div className="odt-branch-chart">
        {branchRows.map((c, i) => (
          <div key={c.maChiNhanh} className="odt-bar-item">
            <div className="odt-bar-heading">
              <span>
                <b className="odt-rank">{i + 1}</b>
                {c.tenChiNhanh}
              </span>
              <strong>{tien(c.doanhThu)}</strong>
            </div>

            <Progress
              percent={tyLe(c.doanhThu, data.doanhThu)}
            />

            <div className="odt-bar-foot">
              <small>{so(c.soHoaDon)} hóa đơn</small>
              <small>
                {tyLe(c.doanhThu, data.doanhThu).toFixed(1)}%
              </small>
            </div>
          </div>
        ))}
      </div>
    );
  }

  // ========================================
  // GIAO DIỆN
  // ========================================

  return (
    <div className="odt-page">
      

      <main className="odt-main">
        {/* BANNER */}

        <section className="odt-hero">
          <div className="odt-hero-content">
            <small>BUSINESS ANALYTICS</small>
            <h1>Doanh thu & báo cáo</h1>
            <p>
              Theo dõi hiệu quả kinh doanh,
              phân tích doanh thu và hoạt động
              của toàn hệ thống nhà hàng.
            </p>
            <span className="odt-hero-tag">
              <Icon name="chart" size={15} />
              Quản trị kinh doanh toàn chuỗi
            </span>
          </div>
          <div className="odt-hero-art" />
        </section>

        {/* BỘ LỌC */}

        <section className="odt-panel odt-filter-panel">
          <div className="odt-filter-heading">
            <div>
              <Icon name="calendar" size={20} />
              <strong>Kỳ thống kê</strong>
            </div>

            <div className="odt-quick-filters">
              {[
                ["hom-nay", "Hôm nay"],
                ["7-ngay", "7 ngày"],
                ["30-ngay", "30 ngày"],
                ["thang-nay", "Tháng này"],
                ["nam-nay", "Năm nay"],
              ].map(([value, label]) => (
                <button
                  key={value}
                  className={kyNhanh === value ? "active" : ""}
                  disabled={loading}
                  onClick={() => chonKy(value)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="odt-filter-grid">
            <label>
              Từ ngày
              <input
                type="date"
                value={tuNgay}
                max={ngayISO(new Date())}
                disabled={loading}
                onChange={e => {
                  setTuNgay(e.target.value);
                  setKyNhanh("");
                }}
              />
            </label>

            <label>
              Đến ngày
              <input
                type="date"
                value={denNgay}
                min={tuNgay}
                max={ngayISO(new Date())}
                disabled={loading}
                onChange={e => {
                  setDenNgay(e.target.value);
                  setKyNhanh("");
                }}
              />
            </label>

            <label>
              Chi nhánh
              <select
                value={maChiNhanh}
                disabled={loading}
                onChange={e => setMaChiNhanh(e.target.value)}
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
                  </option>
                ))}
              </select>
            </label>

            <button
              className="odt-btn primary"
              disabled={loading}
              onClick={() => void taiDuLieu()}
            >
              <Icon name="refresh" size={17} />
              {loading ? "Đang tải..." : "Xem thống kê"}
            </button>
          </div>

          <div className="odt-filter-footer">
            <span>
              Kỳ dữ liệu:{" "}
              {kyDaTai
                ? `${ngay(kyDaTai.start)} – ${ngay(kyDaTai.end)}`
                : "—"}
            </span>
            <span>{scopeLabel}</span>
          </div>

          {filterChanged && (
            <p className="odt-filter-warning">
              Bộ lọc đã thay đổi. Nhấn Xem thống kê
              để cập nhật dữ liệu.
            </p>
          )}
        </section>

        {/* TAB CHÍNH */}

        <nav className="odt-tabs">
          {tabs.map(t => (
            <button
              key={t.value}
              className={tab === t.value ? "active" : ""}
              onClick={() => doiTab(t.value)}
            >
              <Icon name={t.icon} size={18} />
              {t.label}
            </button>
          ))}
        </nav>

        {loi && (
          <div className="odt-alert error" role="alert">
            <Icon name="warning" size={21} />
            <span>{loi}</span>
          </div>
        )}

        {loading ? (
          <div className="odt-panel odt-loading">
            <i />
            Đang tổng hợp dữ liệu kinh doanh...
          </div>
        ) : (
          <>
            {/* =================================
                TAB TỔNG QUAN
            ================================= */}

            {tab === "tong-quan" && data && (
              <>
                <div className="odt-revenue-grid">
                  <article className="odt-revenue-card">
                    <div className="odt-revenue-top">
                      <span>REVENUE OVERVIEW</span>
                      <Icon name="money" size={28} />
                    </div>

                    <p>Tổng doanh thu</p>
                    <h2>{tien(data.doanhThu)}</h2>
                    <small>
                      Tính trên hóa đơn đã thanh toán
                    </small>

                    <div className="odt-revenue-bottom">
                      <div>
                        <span>Giá trị hóa đơn TB</span>
                        <strong>
                          {tien(data.trungBinhHoaDon)}
                        </strong>
                      </div>
                      <div>
                        <span>Số hóa đơn</span>
                        <strong>{so(data.soHoaDon)}</strong>
                      </div>
                    </div>
                  </article>

                  <div className="odt-overview-stats">
                    <Stat
                      label="Đơn hàng"
                      value={so(data.soDonHang)}
                      note="Đơn được tạo trong kỳ"
                      icon="orders"
                    />
                    <Stat
                      label="Hóa đơn thanh toán"
                      value={so(data.soHoaDon)}
                      note="Giao dịch đã hoàn tất"
                      icon="receipt"
                    />
                    <Stat
                      label="Chi phí nhập hàng"
                      value={tien(data.chiPhiNhapKho)}
                      note="Không phải giá vốn thực tế"
                      icon="package"
                      color="gold"
                    />
                    <Stat
                      label="Số lượng món đã bán"
                      value={so(soMonBan)}
                      note="Thuộc hóa đơn đã thanh toán"
                      icon="food"
                      color="blue"
                    />
                  </div>
                </div>

                <Panel
                  title="Biến động doanh thu"
                  subtitle="Phân tích doanh thu theo thời gian"
                  action={chonNhom()}
                >
                  <RevenueChart
                    data={data.theoNgay}
                    mode={nhom}
                  />

                  <div className="odt-chart-metrics">
                    <div>
                      <small>Tổng doanh thu</small>
                      <strong>{tien(data.doanhThu)}</strong>
                    </div>

                    <div>
                      <small>Doanh thu cao nhất một ngày</small>
                      <strong>
                        {ngayCaoNhat
                          ? tien(ngayCaoNhat.doanhThu)
                          : "—"}
                      </strong>
                      {ngayCaoNhat &&
                        ngayCaoNhat.doanhThu > 0 && (
                          <span>
                            {ngay(ngayCaoNhat.ngay)}
                          </span>
                        )}
                    </div>

                    <div>
                      <small>Hóa đơn trung bình</small>
                      <strong>
                        {tien(data.trungBinhHoaDon)}
                      </strong>
                    </div>
                  </div>
                </Panel>

                <div className="odt-two-columns">
                  <Panel
                    title="Doanh thu chi nhánh"
                    subtitle="Tỷ trọng trong kỳ thống kê"
                    action={nutTab("phan-tich", "Chi tiết")}
                  >
                    {branchChart()}
                  </Panel>

                  <Panel
                    title="Phương thức thanh toán"
                    subtitle="Cơ cấu doanh thu theo hình thức"
                    action={nutTab("thanh-toan", "Chi tiết")}
                  >
                    <PaymentChart data={data.theoThanhToan} />
                  </Panel>
                </div>

                <div className="odt-two-columns">
                  <Panel
                    title="Top 5 món bán chạy"
                    subtitle="Xếp theo số lượng đã bán"
                    action={nutTab("mon-an", "Xem tất cả")}
                  >
                    {topMon.map((m, i) => (
                      <div className="odt-top-food" key={m.maMon}>
                        <span className="odt-rank">{i + 1}</span>
                        <FoodImage id={m.maMon} name={m.tenMon} />

                        <div className="odt-top-food-name">
                          <strong>{m.tenMon}</strong>
                          <small>{so(m.soLuong)} món đã bán</small>
                        </div>

                        <strong className="odt-money">
                          {tien(m.doanhThu)}
                        </strong>
                      </div>
                    ))}

                    {!topMon.length && <Empty />}
                  </Panel>

                  <Panel
                    title="Hoạt động vận hành"
                    subtitle="Báo cáo và các vấn đề trong kỳ"
                  >
                    <div className="odt-operation-list">
                      <button onClick={() => doiTab("bao-cao")}>
                        <div className="odt-operation-icon">
                          <Icon name="report" />
                        </div>
                        <div>
                          <strong>Báo cáo cuối ngày</strong>
                          <small>Báo cáo quản lý đã lập</small>
                        </div>
                        <b>
                          {baoCaoLoaded ? baoCaos.length : "—"}
                        </b>
                      </button>

                      <button onClick={() => {
                        doiTab("van-de");
                        setTabVanDe("van-de");
                      }}>
                        <div className="odt-operation-icon gold">
                          <Icon name="warning" />
                        </div>
                        <div>
                          <strong>Vấn đề chưa xử lý xong</strong>
                          <small>Theo dõi hoạt động chi nhánh</small>
                        </div>
                        <b>
                          {vanDeLoaded ? vanDeChuaXuLy : "—"}
                        </b>
                      </button>

                      <button onClick={() => {
                        doiTab("van-de");
                        setTabVanDe("phan-anh");
                      }}>
                        <div className="odt-operation-icon red">
                          <Icon name="warning" />
                        </div>
                        <div>
                          <strong>Phản ánh chưa xử lý xong</strong>
                          <small>Phản hồi của khách hàng</small>
                        </div>
                        <b>
                          {vanDeLoaded ? phanAnhChuaXuLy : "—"}
                        </b>
                      </button>

                      <div className="odt-rating">
                        <Icon name="star" size={25} />
                        <div>
                          <small>Đánh giá trung bình</small>
                          <strong>
                            {vanDeLoaded && danhGiaTB !== null
                              ? `${danhGiaTB.toFixed(1)}/5`
                              : "—"}
                          </strong>
                          <small>
                            {vanDeLoaded
                              ? `${coDanhGia.length} lượt đánh giá`
                              : "Chưa tải được dữ liệu"}
                          </small>
                        </div>
                      </div>
                    </div>
                  </Panel>
                </div>
              </>
            )}

            {/* =================================
                TAB PHÂN TÍCH DOANH THU
            ================================= */}

            {tab === "phan-tich" && data && (
              <>
                <div className="odt-stats">
                  <Stat
                    label="Doanh thu"
                    value={tien(data.doanhThu)}
                    icon="money"
                  />
                  <Stat
                    label="Số hóa đơn"
                    value={so(data.soHoaDon)}
                    icon="receipt"
                  />
                  <Stat
                    label="Hóa đơn trung bình"
                    value={tien(data.trungBinhHoaDon)}
                    icon="average"
                    color="gold"
                  />
                  <Stat
                    label="Chi phí nhập hàng"
                    value={tien(data.chiPhiNhapKho)}
                    note="Không phải lợi nhuận hoặc giá vốn"
                    icon="package"
                    color="blue"
                  />
                </div>

                <Panel
                  title="Xu hướng doanh thu"
                  subtitle="Tổng hợp theo ngày, tuần hoặc tháng"
                  action={chonNhom()}
                >
                  <RevenueChart
                    data={data.theoNgay}
                    mode={nhom}
                  />
                </Panel>

                <Panel
                  title="So sánh doanh thu chi nhánh"
                  subtitle="Xếp theo doanh thu từ cao xuống thấp"
                >
                  {branchChart()}

                  <div className="odt-table-scroll">
                    <table className="odt-table">
                      <thead>
                        <tr>
                          <th>Hạng</th>
                          <th>Chi nhánh</th>
                          <th>Doanh thu</th>
                          <th>Hóa đơn</th>
                          <th>HĐ trung bình</th>
                          <th>Tiền nhập hàng</th>
                          <th>Tỷ trọng</th>
                        </tr>
                      </thead>
                      <tbody>
                        {branchRows.map((c, i) => (
                          <tr key={c.maChiNhanh}>
                            <td>
                              <span className="odt-rank">{i + 1}</span>
                            </td>
                            <td>
                              <strong>{c.tenChiNhanh}</strong>
                              {!c.trangThai && (
                                <small className="odt-subtext">
                                  Ngừng hoạt động
                                </small>
                              )}
                            </td>
                            <td className="odt-money">
                              {tien(c.doanhThu)}
                            </td>
                            <td>{so(c.soHoaDon)}</td>
                            <td>
                              {tien(c.soHoaDon > 0
                                ? c.doanhThu / c.soHoaDon
                                : 0)}
                            </td>
                            <td>{tien(c.chiPhiNhapKho)}</td>
                            <td>
                              <div className="odt-table-progress">
                                <Progress percent={
                                  tyLe(c.doanhThu, data.doanhThu)
                                } />
                                <small>
                                  {tyLe(c.doanhThu, data.doanhThu)
                                    .toFixed(1)}%
                                </small>
                              </div>
                            </td>
                          </tr>
                        ))}

                        {!branchRows.length && (
                          <tr>
                            <td colSpan={7} className="odt-empty-cell">
                              Chưa có dữ liệu chi nhánh.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </Panel>

                <Panel
                  title="Chi tiết doanh thu theo kỳ"
                  subtitle="Số liệu tổng hợp trong phạm vi ngày đã chọn"
                  action={chonNhom()}
                >
                  <div className="odt-table-scroll">
                    <table className="odt-table">
                      <thead>
                        <tr>
                          <th>Kỳ thống kê</th>
                          <th>Doanh thu</th>
                          <th>Hóa đơn</th>
                          <th>HĐ trung bình</th>
                          <th>Chi phí nhập hàng</th>
                        </tr>
                      </thead>
                      <tbody>
                        {[...doanhThuTheoNhom]
                          .reverse()
                          .map(d => (
                            <tr key={d.ngay}>
                              <td>{nhanKy(d.ngay, nhom)}</td>
                              <td className="odt-money">
                                {tien(d.doanhThu)}
                              </td>
                              <td>{so(d.soHoaDon)}</td>
                              <td>
                                {tien(d.soHoaDon
                                  ? d.doanhThu / d.soHoaDon
                                  : 0)}
                              </td>
                              <td>{tien(d.chiPhiNhapKho)}</td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                </Panel>
              </>
            )}

            {/* =================================
                TAB MÓN ĂN
            ================================= */}

            {tab === "mon-an" && data && (
              <>
                <div className="odt-stats">
                  <Stat
                    label="Tổng số lượng đã bán"
                    value={so(soMonBan)}
                    icon="food"
                  />
                  <Stat
                    label="Số loại món phát sinh bán"
                    value={data.monBan.length}
                    icon="orders"
                    color="blue"
                  />
                  <Stat
                    label="Món bán chạy nhất"
                    value={topMon[0]?.tenMon || "—"}
                    icon="star"
                    color="gold"
                    note={topMon[0]
                      ? `${so(topMon[0].soLuong)} món`
                      : ""}
                  />
                  <Stat
                    label="Doanh thu từ món ăn"
                    value={tien(data.monBan.reduce(
                      (sum, m) => sum + m.doanhThu, 0
                    ))}
                    icon="money"
                  />
                </div>

                <Panel
                  title="Xếp hạng món bán chạy"
                  subtitle="Thống kê các món thuộc hóa đơn đã thanh toán"
                >
                  <div className="odt-food-ranking">
                    {topMon.map((m, i) => (
                      <article key={m.maMon}>
                        <div className="odt-food-ranking-photo">
                          <FoodImage id={m.maMon} name={m.tenMon} />
                          <span>TOP {i + 1}</span>
                        </div>
                        <h3>{m.tenMon}</h3>
                        <small>{so(m.soLuong)} món đã bán</small>
                        <strong>{tien(m.doanhThu)}</strong>
                      </article>
                    ))}
                  </div>
                  {!topMon.length && <Empty />}
                </Panel>

                <Panel
                  title="Hiệu quả kinh doanh theo món"
                  subtitle={`${monHienThi.length} món phù hợp`}
                >
                  <div className="odt-filters">
                    {searchInput("Tìm món ăn...")}
                    <select
                      value={sapXepMon}
                      onChange={e => setSapXepMon(e.target.value)}
                    >
                      <option value="so-luong-giam">
                        Bán nhiều nhất
                      </option>
                      <option value="so-luong-tang">
                        Bán ít nhất
                      </option>
                      <option value="doanh-thu">
                        Doanh thu cao nhất
                      </option>
                    </select>
                  </div>

                  <div className="odt-table-scroll">
                    <table className="odt-table">
                      <thead>
                        <tr>
                          <th>STT</th>
                          <th>Tên món</th>
                          <th>Số lượng bán</th>
                          <th>Doanh thu món</th>
                          <th>Tỷ trọng doanh thu</th>
                        </tr>
                      </thead>
                      <tbody>
                        {monHienThi.map((m, i) => (
                          <tr key={m.maMon}>
                            <td>{i + 1}</td>
                            <td>
                              <div className="odt-food-cell">
                                <FoodImage id={m.maMon} name={m.tenMon} />
                                <strong>{m.tenMon}</strong>
                              </div>
                            </td>
                            <td>{so(m.soLuong)}</td>
                            <td className="odt-money">
                              {tien(m.doanhThu)}
                            </td>
                            <td>
                              <div className="odt-table-progress">
                                <Progress percent={
                                  tyLe(m.doanhThu, data.doanhThu)
                                } />
                                <small>
                                  {tyLe(m.doanhThu, data.doanhThu)
                                    .toFixed(1)}%
                                </small>
                              </div>
                            </td>
                          </tr>
                        ))}

                        {!monHienThi.length && (
                          <tr>
                            <td colSpan={5} className="odt-empty-cell">
                              Không tìm thấy món phù hợp.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </Panel>
              </>
            )}

            {/* =================================
                TAB THANH TOÁN
            ================================= */}

            {tab === "thanh-toan" && data && (
              <>
                <div className="odt-stats odt-payment-stats">
                  <Stat
                    label="Tổng doanh thu"
                    value={tien(data.doanhThu)}
                    icon="money"
                  />
                  <Stat
                    label="Tiền mặt"
                    value={tien(data.theoThanhToan
                      .filter(p => p.phuongThucThanhToan === "TienMat")
                      .reduce((sum, p) => sum + p.doanhThu, 0))}
                    icon="wallet"
                  />
                  <Stat
                    label="Chuyển khoản"
                    value={tien(data.theoThanhToan
                      .filter(p => p.phuongThucThanhToan === "ChuyenKhoan")
                      .reduce((sum, p) => sum + p.doanhThu, 0))}
                    icon="money"
                    color="gold"
                  />
                  <Stat
                    label="VNPAY"
                    value={tien(data.theoThanhToan
                      .filter(p => p.phuongThucThanhToan === "VnPay")
                      .reduce((sum, p) => sum + p.doanhThu, 0))}
                    note={`${so(data.theoThanhToan
                      .filter(p => p.phuongThucThanhToan === "VnPay")
                      .reduce((sum, p) => sum + p.soHoaDon, 0))} hóa đơn · ${tyLe(data.theoThanhToan
                      .filter(p => p.phuongThucThanhToan === "VnPay")
                      .reduce((sum, p) => sum + p.doanhThu, 0), data.doanhThu).toFixed(1)}% doanh thu`}
                    icon="wallet"
                    color="blue"
                  />
                  <Stat
                    label="Hóa đơn đã thanh toán"
                    value={so(data.soHoaDon)}
                    icon="receipt"
                    color="blue"
                  />
                </div>

                <Panel
                  title="Cơ cấu phương thức thanh toán"
                  subtitle="Tỷ lệ theo số tiền đã thanh toán"
                >
                  <PaymentChart data={data.theoThanhToan} />
                </Panel>

                <Panel title="Chi tiết giao dịch theo phương thức">
                  <div className="odt-table-scroll">
                    <table className="odt-table">
                      <thead>
                        <tr>
                          <th>Phương thức</th>
                          <th>Số hóa đơn</th>
                          <th>Doanh thu</th>
                          <th>Tỷ trọng</th>
                          <th>HĐ trung bình</th>
                        </tr>
                      </thead>
                      <tbody>
                        {chuanHoaThanhToan(data.theoThanhToan).map(p => (
                          <tr key={p.phuongThucThanhToan}>
                            <td>
                              <strong>
                                {tenThanhToan(p.phuongThucThanhToan)}
                              </strong>
                            </td>
                            <td>{so(p.soHoaDon)}</td>
                            <td className="odt-money">
                              {tien(p.doanhThu)}
                            </td>
                            <td>
                              {tyLe(p.doanhThu, data.doanhThu)
                                .toFixed(1)}%
                            </td>
                            <td>
                              {tien(p.soHoaDon
                                ? p.doanhThu / p.soHoaDon
                                : 0)}
                            </td>
                          </tr>
                        ))}
                        {!data.theoThanhToan.length && (
                          <tr>
                            <td colSpan={5} className="odt-empty-cell">
                              Chưa có giao dịch thanh toán.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </Panel>
              </>
            )}

            {/* =================================
                TAB BÁO CÁO
            ================================= */}

            {tab === "bao-cao" && (
              <>
                <div className="odt-stats">
                  <Stat
                    label="Tổng báo cáo"
                    value={baoCaoLoaded ? baoCaos.length : "—"}
                    icon="report"
                  />
                  <Stat
                    label="Chi nhánh đã có báo cáo"
                    value={baoCaoLoaded
                      ? new Set(baoCaos.map(b => b.maChiNhanh)).size
                      : "—"}
                    icon="store"
                    color="blue"
                  />
                  <Stat
                    label="Doanh thu ghi trên báo cáo"
                    value={baoCaoLoaded
                      ? tien(baoCaos.reduce(
                          (sum, b) => sum + b.doanhThu, 0
                        ))
                      : "—"}
                    note="Theo dữ liệu tại thời điểm lập"
                    icon="money"
                    color="gold"
                  />
                </div>

                <Panel
                  title="Báo cáo cuối ngày"
                  subtitle="Các báo cáo đã được quản lý chi nhánh lập"
                >
                  <div className="odt-report-notice">
                    <Icon name="report" size={20} />
                    <span>
                      Doanh thu trên báo cáo là số liệu
                      được lưu tại thời điểm lập báo cáo,
                      không cộng thêm vào doanh thu thực tế.
                    </span>
                  </div>

                  <div className="odt-filters">
                    {searchInput("Tìm chi nhánh, người lập, nội dung...")}
                  </div>

                  {!baoCaoLoaded ? (
                    <Empty message="Chưa tải được dữ liệu báo cáo." />
                  ) : (
                    <div className="odt-table-scroll">
                      <table className="odt-table">
                        <thead>
                          <tr>
                            <th>Mã BC</th>
                            <th>Ngày</th>
                            <th>Chi nhánh</th>
                            <th>Người lập</th>
                            <th>Doanh thu báo cáo</th>
                            <th>Số đơn</th>
                            <th>Trạng thái</th>
                            <th>Thao tác</th>
                          </tr>
                        </thead>
                        <tbody>
                          {baoCaoHienThi.map(b => (
                            <tr key={b.maBaoCao}>
                              <td>BC{b.maBaoCao}</td>
                              <td>{ngay(b.ngayBaoCao)}</td>
                              <td>{b.tenChiNhanh}</td>
                              <td>{b.hoTenNhanVien}</td>
                              <td className="odt-money">
                                {tien(b.doanhThu)}
                              </td>
                              <td>{so(b.soDonHang)}</td>
                              <td>
                                <TrangThai value={b.trangThai} />
                              </td>
                              <td>
                                <button
                                  className="odt-btn outline small"
                                  onClick={() => setBaoCaoChiTiet(b)}
                                >
                                  Chi tiết
                                </button>
                              </td>
                            </tr>
                          ))}

                          {!baoCaoHienThi.length && (
                            <tr>
                              <td colSpan={8} className="odt-empty-cell">
                                Chưa có báo cáo phù hợp trong kỳ.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  )}
                </Panel>
              </>
            )}

            {/* =================================
                VẤN ĐỀ VÀ PHẢN ÁNH
            ================================= */}

            {tab === "van-de" && (
              <>
                <div className="odt-stats">
                  <Stat
                    label="Tổng vấn đề"
                    value={vanDeLoaded ? vanDes.length : "—"}
                    icon="warning"
                  />
                  <Stat
                    label="Vấn đề chưa xử lý xong"
                    value={vanDeLoaded ? vanDeChuaXuLy : "—"}
                    icon="warning"
                    color="red"
                  />
                  <Stat
                    label="Phản ánh chưa xử lý xong"
                    value={vanDeLoaded ? phanAnhChuaXuLy : "—"}
                    icon="report"
                    color="gold"
                  />
                  <Stat
                    label="Đánh giá trung bình"
                    value={vanDeLoaded && danhGiaTB !== null
                      ? `${danhGiaTB.toFixed(1)}/5`
                      : "—"}
                    note={vanDeLoaded
                      ? `${coDanhGia.length} lượt đánh giá`
                      : "Chưa tải được dữ liệu"}
                    icon="star"
                    color="blue"
                  />
                </div>

                <Panel
                  title="Theo dõi hoạt động chi nhánh"
                  subtitle="Vấn đề phát sinh và phản ánh của khách hàng"
                >
                  <div className="odt-subtabs">
                    <button
                      className={tabVanDe === "van-de" ? "active" : ""}
                      onClick={() => {
                        setTabVanDe("van-de");
                        setTuKhoa("");
                        setLocTrangThai("all");
                      }}
                    >
                      Vấn đề phát sinh
                      <span>{vanDeLoaded ? vanDes.length : "—"}</span>
                    </button>

                    <button
                      className={tabVanDe === "phan-anh" ? "active" : ""}
                      onClick={() => {
                        setTabVanDe("phan-anh");
                        setTuKhoa("");
                        setLocTrangThai("all");
                      }}
                    >
                      Phản ánh khách hàng
                      <span>{vanDeLoaded ? phanAnhs.length : "—"}</span>
                    </button>
                  </div>

                  <div className="odt-filters">
                    {searchInput("Tìm kiếm nội dung...")}
                    <select
                      value={locTrangThai}
                      onChange={e => setLocTrangThai(e.target.value)}
                    >
                      <option value="all">Tất cả trạng thái</option>
                      <option value="Moi">Mới</option>
                      <option value="DangXuLy">Đang xử lý</option>
                      <option value="DaXuLy">Đã xử lý</option>
                    </select>
                  </div>

                  {!vanDeLoaded ? (
                    <Empty message="Chưa tải được dữ liệu vận hành." />
                  ) : (
                    <div className="odt-table-scroll">
                      <table className="odt-table">
                        <thead>
                          <tr>
                            <th>Thời gian</th>
                            <th>Chi nhánh</th>
                            <th>Phân loại</th>
                            <th>Nội dung</th>
                            {tabVanDe === "phan-anh" && (
                              <th>Đánh giá</th>
                            )}
                            <th>Hướng xử lý</th>
                            <th>Trạng thái</th>
                          </tr>
                        </thead>

                        <tbody>
                          {tabVanDe === "van-de"
                            ? vanDeHienThi.map(v => (
                              <tr key={v.maVanDe}>
                                <td>{thoiGian(v.thoiGian)}</td>
                                <td>{tenChiNhanh(v.maChiNhanh)}</td>
                                <td>{v.loaiVanDe}</td>
                                <td className="odt-content-cell">{v.moTa}</td>
                                <td className="odt-content-cell">
                                  {v.huongXuLy || "—"}
                                </td>
                                <td><TrangThai value={v.trangThai} /></td>
                              </tr>
                            ))
                            : phanAnhHienThi.map(p => (
                              <tr key={p.maPhanAnh}>
                                <td>{thoiGian(p.thoiGian)}</td>
                                <td>{tenChiNhanh(p.maChiNhanh)}</td>
                                <td>{p.loaiPhanAnh}</td>
                                <td className="odt-content-cell">
                                  {p.noiDung}
                                </td>
                                <td>
                                  {p.mucDanhGia !== null &&
                                    p.mucDanhGia >= 1 &&
                                    p.mucDanhGia <= 5 ? (
                                    <span className="odt-star-value">
                                      ★ {p.mucDanhGia}/5
                                    </span>
                                  ) : "—"}
                                </td>
                                <td className="odt-content-cell">
                                  {p.huongXuLy || "—"}
                                </td>
                                <td><TrangThai value={p.trangThai} /></td>
                              </tr>
                            ))}

                          {(tabVanDe === "van-de"
                            ? !vanDeHienThi.length
                            : !phanAnhHienThi.length) && (
                            <tr>
                              <td
                                colSpan={tabVanDe === "van-de" ? 6 : 7}
                                className="odt-empty-cell"
                              >
                                Không có dữ liệu phù hợp.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  )}
                </Panel>
              </>
            )}

            {!data &&
              ["tong-quan", "phan-tich", "mon-an", "thanh-toan"]
                .includes(tab) && (
                <Panel title="Dữ liệu doanh thu">
                  <Empty message="Chưa tải được dữ liệu doanh thu. Hãy kiểm tra kết nối và thử lại." />
                </Panel>
              )}
          </>
        )}

        <footer className="odt-footer">
          <strong>RestoRevenue AI</strong>
          {" — Business Analytics & Reporting"}
        </footer>
      </main>

      {/* MODAL BÁO CÁO */}

      {baoCaoChiTiet && (
        <div
          className="odt-overlay"
          onMouseDown={e => {
            if (e.target === e.currentTarget) {
              setBaoCaoChiTiet(null);
            }
          }}
        >
          <section
            className="odt-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="odt-modal-title"
          >
            <header className="odt-modal-header">
              <div>
                <small>DAILY REPORT</small>
                <h2 id="odt-modal-title">
                  Báo cáo BC{baoCaoChiTiet.maBaoCao}
                </h2>
              </div>
              <button
                className="odt-close"
                onClick={() => setBaoCaoChiTiet(null)}
                aria-label="Đóng"
              >
                <Icon name="close" />
              </button>
            </header>

            <div className="odt-modal-body">
              <div className="odt-report-details">
                <div>
                  <small>Chi nhánh</small>
                  <strong>{baoCaoChiTiet.tenChiNhanh}</strong>
                </div>
                <div>
                  <small>Người lập</small>
                  <strong>{baoCaoChiTiet.hoTenNhanVien}</strong>
                </div>
                <div>
                  <small>Thời gian lập</small>
                  <strong>{thoiGian(baoCaoChiTiet.ngayBaoCao)}</strong>
                </div>
                <div>
                  <small>Trạng thái</small>
                  <TrangThai value={baoCaoChiTiet.trangThai} />
                </div>
              </div>

              <div className="odt-modal-metrics">
                <div>
                  <small>Doanh thu báo cáo</small>
                  <strong>{tien(baoCaoChiTiet.doanhThu)}</strong>
                </div>
                <div>
                  <small>Số đơn hàng</small>
                  <strong>{so(baoCaoChiTiet.soDonHang)}</strong>
                </div>
              </div>

              <h3>Nội dung báo cáo</h3>

              <div className="odt-report-content">
                {baoCaoChiTiet.noiDung ||
                  "Không có nội dung bổ sung."}
              </div>
            </div>

            <footer className="odt-modal-actions">
              <button
                className="odt-btn primary"
                onClick={() => setBaoCaoChiTiet(null)}
                autoFocus
              >
                Đóng báo cáo
              </button>
            </footer>
          </section>
        </div>
      )}
    </div>
  );
}