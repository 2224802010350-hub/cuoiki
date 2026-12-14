
import {
  useEffect,
  useRef,
  useState,
} from "react";

import { useNavigate } from "react-router-dom";
import axios from "axios";
import api from "../services/api";

import DuBaoBOMTab from "./DuBaoBOMTab";

import "./QuanLyMonAnPage.css";
import "./DoanhThuPage.css";
import "./AIPage.css";
import "./DuBaoNguyenLieuPage.css";

// ==============================================
// KIỂU DỮ LIỆU
// ==============================================

type ChiNhanh = {
  maChiNhanh: number;
  tenChiNhanh: string;
  trangThai: boolean;
};

type NhanVien = {
  maTaiKhoan?: number;
  tenDangNhap: string;
  maChiNhanh: number;
  tenChiNhanh: string;
};

type DanhMuc = {
  maDanhMucNguyenLieu: number;
  tenDanhMuc: string;
};

type DataPoint = {
  ngay: string;
  giaTri: number;
};

type MoHinh = {
  maMoHinh: string;
  tenMoHinh: string;
  mae: number;
  rmse: number;
  wape: number | null;
  soNgayKiemThu: number;
  totNhat: boolean;
};

type NguyenLieuDuBao = {
  maNguyenLieu: number;
  tenNguyenLieu: string;
  donViTinh: string;

  maDanhMucNguyenLieu: number | null;
  tenDanhMucNguyenLieu: string;

  duDuLieu: boolean;

  soNgayLichSu: number;
  soNgayCoTieuDung: number;

  moHinh?: string;
  wape?: number | null;

  tonHienTai: number | null;
  mucTonToiThieu: number | null;

  nhuCauDuBao?: number;
  tieuDungTrungBinhNgay?: number;

  deXuatNhap?: number | null;
  soNgayDuTon?: number | null;

  ngayDuKienHetHang?: string | null;

  donGiaNhapGanNhat: number | null;
  chiPhiNhapDuKien?: number | null;

  trangThai: string;

  soSanhMoHinh?: MoHinh[];
  lichSu?: DataPoint[];
  duBao?: DataPoint[];
};

type KetQua = {
  maChiNhanh: number;
  tenChiNhanh: string;

  soNgayDuBao: number;

  tuNgayDuBao: string;
  denNgayDuBao: string;

  tongNguyenLieu: number;

  soDuDuLieu: number;
  soChuaDuDuLieu: number;

  soCanNhap: number;
  soChuaCoTonKho: number;
  soChuaCoGiaNhap: number;

  tongChiPhiNhapDuKien: number;

  danhSach: NguyenLieuDuBao[];

  ghiChu: string;
};

type User = {
  maTaiKhoan?: number;

  vaiTro?: string;
  VaiTro?: string;

  tenDangNhap?: string;
  TenDangNhap?: string;
};

type IconName =
  | "spark"
  | "chart"
  | "package"
  | "money"
  | "calendar"
  | "warning"
  | "check"
  | "search"
  | "settings"
  | "clock"
  | "close"
  | "layers"
  | "arrow";

// ==============================================
// ICON SVG
// ==============================================

function Icon({
  name,
  size = 22,
}: {
  name: IconName;
  size?: number;
}) {
  const paths: Record<IconName, React.ReactNode> = {
    spark: (
      <>
        <path d="m12 2 2.8 7.2L22 12l-7.2 2.8L12 22l-2.8-7.2L2 12l7.2-2.8Z" />
        <path d="M19 2v4M17 4h4" />
      </>
    ),

    chart: (
      <>
        <path d="M3 3v18h18M7 16l5-6 4 3 5-8" />
        <path d="M16 5h5v5" />
      </>
    ),

    package: (
      <>
        <path d="m12 3 9 5v9l-9 5-9-5V8Z" />
        <path d="m3 8 9 5 9-5M12 13v9M7 5.8l9 5" />
      </>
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
        <path d="M7 3v4M17 3v4M3 10h18" />
      </>
    ),

    warning: (
      <>
        <path d="m12 3 10 18H2Z" />
        <path d="M12 9v5M12 17h.01" />
      </>
    ),

    check: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="m8 12 3 3 5-6" />
      </>
    ),

    search: (
      <>
        <circle cx="10" cy="10" r="6" />
        <path d="m15 15 6 6" />
      </>
    ),

    settings: (
      <>
        <path d="M4 6h16M4 12h16M4 18h16" />
        <circle cx="9" cy="6" r="2" fill="white" />
        <circle cx="15" cy="12" r="2" fill="white" />
        <circle cx="10" cy="18" r="2" fill="white" />
      </>
    ),

    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l4 2" />
      </>
    ),

    close: (
      <path d="m6 6 12 12M18 6 6 18" />
    ),

    layers: (
      <>
        <path d="m12 3 10 5-10 5L2 8Z" />
        <path d="m2 12 10 5 10-5M2 16l10 5 10-5" />
      </>
    ),

    arrow: (
      <path d="M4 12h16m-6-6 6 6-6 6" />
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

// ==============================================
// HÀM TIỆN ÍCH
// ==============================================

function layUser(): User {
  try {
    return JSON.parse(
      localStorage.getItem("user") || "{}"
    );
  } catch {
    return {};
  }
}

function laChuQuan() {
  const user = layUser();

  return (
    (user.vaiTro || user.VaiTro) === "ChuQuan"
  );
}

function so(value?: number | null) {
  if (
    value == null ||
    !Number.isFinite(value)
  ) return "—";

  return value.toLocaleString("vi-VN", {
    maximumFractionDigits: 2,
  });
}

function tien(value?: number | null) {
  if (
    value == null ||
    !Number.isFinite(value)
  ) return "—";

  return (
    Math.round(value)
      .toLocaleString("vi-VN") + " đ"
  );
}

function ngay(value?: string | null) {
  if (!value) return "—";

  return value
    .substring(0, 10)
    .split("-")
    .reverse()
    .join("/");
}

function boDau(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase();
}

function layLoi(error: unknown): string {
  if (axios.isAxiosError(error)) {

    if (error.response?.status === 401)
      return "Phiên đăng nhập đã hết hạn.";

    if (error.response?.status === 403)
      return "Bạn không có quyền truy cập chức năng hoặc chi nhánh này.";

    if (
      typeof error.response?.data?.message
        === "string"
    ) {
      return error.response.data.message;
    }

    return error.response
      ? `Lỗi API: ${error.response.status}`
      : "Không thể kết nối Backend.";
  }

  return error instanceof Error
    ? error.message
    : "Không thể tải dữ liệu.";
}

function soSanhUuTien(
  a: NguyenLieuDuBao,
  b: NguyenLieuDuBao
) {
  const rank: Record<string, number> = {
    HetHang: 0,
    CanNhap: 1,
    ChuaCoTonKho: 2,
    DuTon: 3,
    ChuaDuDuLieu: 4,
  };

  return (
    (rank[a.trangThai] ?? 5) -
    (rank[b.trangThai] ?? 5) ||

    (a.soNgayDuTon ?? Infinity) -
    (b.soNgayDuTon ?? Infinity) ||

    a.tenNguyenLieu.localeCompare(
      b.tenNguyenLieu,
      "vi",
      { numeric: true }
    )
  );
}

// ==============================================
// TRẠNG THÁI
// ==============================================

function TrangThai({
  value,
}: {
  value: string;
}) {
  const labels: Record<string, string> = {
    DuTon: "Đủ tồn kho",
    CanNhap: "Cần nhập thêm",
    HetHang: "Hết hàng",
    ChuaDuDuLieu: "Thiếu dữ liệu",
    ChuaCoTonKho: "Chưa có tồn kho",
  };

  const color =
    value === "DuTon"
      ? "success"
      : value === "HetHang"
        ? "danger"
        : value === "CanNhap"
          ? "warning"
          : "neutral";

  return (
    <span className={`dba-status ${color}`}>
      {labels[value] || value}
    </span>
  );
}

// ==============================================
// THẺ THỐNG KÊ
// ==============================================

function Stat({
  label,
  value,
  note,
  icon = "package",
  color = "green",
}: {
  label: string;
  value: string;
  note?: string;
  icon?: IconName;
  color?: "green" | "gold" | "red" | "blue";
}) {
  return (
    <article className={`dba-stat ${color}`}>

      <div className="dba-stat-icon">
        <Icon name={icon} />
      </div>

      <div className="dba-stat-content">

        <span>{label}</span>

        <strong>{value}</strong>

        {note && <small>{note}</small>}

      </div>

    </article>
  );
}

// ==============================================
// BIỂU ĐỒ LỊCH SỬ VÀ DỰ BÁO
// ==============================================

function BieuDo({
  history,
  forecast,
  donViTinh,
}: {
  history: DataPoint[];
  forecast: DataPoint[];
  donViTinh: string;
}) {
  const actual = history.slice(-30);

  const data = [
    ...actual,
    ...forecast,
  ];

  if (!actual.length || !forecast.length) {
    return (
      <div className="dba-empty">

        <Icon name="chart" size={34} />

        <strong>
          Chưa có đủ dữ liệu biểu đồ
        </strong>

      </div>
    );
  }

  const width = 850;
  const height = 310;

  const left = 65;
  const right = 28;
  const top = 30;
  const bottom = 45;

  const cw = width - left - right;
  const ch = height - top - bottom;

  const max =
    Math.max(
      1,
      ...data.map(d => d.giaTri)
    ) * 1.12;

  const x = (i: number) =>
    left +
    i * cw /
    Math.max(1, data.length - 1);

  const y = (v: number) =>
    top + ch * (1 - v / max);

  const actualLine = actual
    .map((d, i) =>
      `${x(i)},${y(d.giaTri)}`
    )
    .join(" ");

  const forecastLine = [
    `${x(actual.length - 1)},${y(
      actual[actual.length - 1].giaTri
    )}`,

    ...forecast.map(
      (d, i) =>
        `${x(actual.length + i)},${y(d.giaTri)}`
    ),
  ].join(" ");

  const area = [
    `${left},${top + ch}`,
    actualLine,
    `${x(actual.length - 1)},${top + ch}`,
  ].join(" ");

  const boundary = x(actual.length - 1);

  const step = Math.max(
    1,
    Math.ceil(data.length / 9)
  );

  return (
    <div className="dba-chart-box">

      <div className="dba-chart-unit">

        Đơn vị: {donViTinh}

      </div>

      <div className="dba-chart-scroll">

        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="dba-line-chart"
          role="img"
          aria-label="Biểu đồ lịch sử tiêu dùng và nhu cầu dự báo"
        >

          <rect
            x={boundary}
            y={top}
            width={width - right - boundary}
            height={ch}
            fill="#fcf3dc"
            rx="4"
          />

          {[0, 1, 2, 3, 4].map(v => (

            <g key={v}>

              <line
                x1={left}
                x2={width - right}
                y1={y(max * v / 4)}
                y2={y(max * v / 4)}
                stroke="#dce5dc"
                strokeDasharray="4 4"
              />

              <text
                x={left - 12}
                y={y(max * v / 4) + 4}
                textAnchor="end"
                fontSize="11"
                fill="#748176"
              >
                {so(max * v / 4)}
              </text>

            </g>

          ))}

          <polygon
            points={area}
            fill="#155738"
            opacity=".07"
          />

          <line
            x1={boundary}
            x2={boundary}
            y1={top}
            y2={top + ch}
            stroke="#ad914d"
            strokeDasharray="5 5"
          />

          <text
            x={boundary + 8}
            y={top - 10}
            fontSize="11"
            fill="#98732d"
          >
            Dự báo
          </text>

          <polyline
            points={actualLine}
            fill="none"
            stroke="#23744e"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />

          <polyline
            points={forecastLine}
            fill="none"
            stroke="#c18a25"
            strokeWidth="2.5"
            strokeDasharray="6 4"
            strokeLinejoin="round"
          />

          {data.map((d, i) => (

            <g key={`${d.ngay}-${i}`}>

              <circle
                cx={x(i)}
                cy={y(d.giaTri)}
                r={3}
                fill={
                  i < actual.length
                    ? "#23744e"
                    : "#c18a25"
                }
                stroke="white"
                strokeWidth="1"
              >

                <title>

                  {ngay(d.ngay)}:
                  {" "}
                  {so(d.giaTri)}
                  {" "}
                  {donViTinh}

                </title>

              </circle>

              {i % step === 0 && (

                <text
                  x={x(i)}
                  y={height - 15}
                  fontSize="11"
                  textAnchor="middle"
                  fill="#748176"
                >

                  {ngay(d.ngay).substring(0, 5)}

                </text>

              )}

            </g>

          ))}

        </svg>

      </div>

      <div className="dba-chart-legend">

        <span>
          <i className="actual" />
          Tiêu dùng đã ghi nhận
        </span>

        <span>
          <i className="forecast" />
          Nhu cầu dự báo
        </span>

      </div>

    </div>
  );
}

// ==============================================
// BIỂU ĐỒ MỨC ĐỘ ĐẦY ĐỦ DỮ LIỆU
// ==============================================

function BieuDoDuLieu({
  result,
}: {
  result: KetQua;
}) {
  const total =
    result.soDuDuLieu +
    result.soChuaDuDuLieu;

  const rate = total
    ? result.soDuDuLieu / total * 100
    : 0;

  return (
    <section className="dba-panel">

      <div className="dba-panel-heading">

        <div>

          <h2>Độ bao phủ dữ liệu</h2>

          <p>
            Tỷ lệ nguyên liệu đủ điều kiện dự báo
          </p>

        </div>

        <div className="dba-panel-icon">

          <Icon name="layers" />

        </div>

      </div>

      <div className="dba-donut-layout">

        <div
          className="dba-donut"
          style={{
            background: `conic-gradient(
              #155738 0% ${rate}%,
              #e5eae1 ${rate}% 100%
            )`,
          }}
        >

          <div>

            <small>Đủ dữ liệu</small>

            <strong>
              {total ? `${Math.round(rate)}%` : "—"}
            </strong>

            <span>

              {result.soDuDuLieu}/{total} mặt hàng

            </span>

          </div>

        </div>

        <div className="dba-donut-legend">

          <div>

            <i className="green" />

            <span>Đủ dữ liệu</span>

            <strong>
              {so(result.soDuDuLieu)}
            </strong>

          </div>

          <div>

            <i className="gray" />

            <span>Thiếu dữ liệu</span>

            <strong>
              {so(result.soChuaDuDuLieu)}
            </strong>

          </div>

        </div>

      </div>

      <p className="dba-muted">

        Tỷ lệ này phản ánh độ đầy đủ dữ liệu,
        không phải độ chính xác của dự báo AI.

      </p>

    </section>
  );
}

// ==============================================
// BIỂU ĐỒ CẦN NHẬP THEO DANH MỤC
// ==============================================

function BieuDoDanhMuc({
  data,
}: {
  data: NguyenLieuDuBao[];
}) {
  const groups = new Map<
    string,
    {
      ten: string;
      tong: number;
      canNhap: number;
    }
  >();

  data.forEach(n => {

    const key = String(
      n.maDanhMucNguyenLieu ?? "none"
    );

    const current = groups.get(key) || {
      ten:
        n.tenDanhMucNguyenLieu ||
        "Chưa phân loại",

      tong: 0,
      canNhap: 0,
    };

    current.tong += 1;

    if ((n.deXuatNhap ?? 0) > 0) {
      current.canNhap += 1;
    }

    groups.set(key, current);
  });

  const danhSach = [...groups.values()]
    .sort((a, b) =>
      b.canNhap - a.canNhap ||
      a.ten.localeCompare(b.ten, "vi")
    );

  return (
    <section className="dba-panel">

      <div className="dba-panel-heading">

        <div>

          <h2>Nhu cầu nhập theo nhóm</h2>

          <p>
            Số mặt hàng cần nhập trong từng danh mục
          </p>

        </div>

        <div className="dba-panel-icon">

          <Icon name="chart" />

        </div>

      </div>

      <div className="dba-category-chart">

        {danhSach.map(g => (

          <article key={g.ten}>

            <div className="dba-bar-label">

              <strong>{g.ten}</strong>

              <span>

                <b>{g.canNhap}</b>
                /{g.tong} mặt hàng

              </span>

            </div>

            <div className="dba-bar-track">

              <span
                style={{
                  width: `${
                    g.tong
                      ? g.canNhap / g.tong * 100
                      : 0
                  }%`,
                }}
              />

            </div>

          </article>

        ))}

        {!danhSach.length && (

          <div className="dba-empty">

            Chưa có dữ liệu danh mục.

          </div>

        )}

      </div>

    </section>
  );
}

// ==============================================
// MODAL CHI TIẾT NGUYÊN LIỆU
// ==============================================

function ChiTietNguyenLieu({
  item,
  onClose,
}: {
  item: NguyenLieuDuBao;
  onClose: () => void;
}) {
  const [tab, setTab] =
    useState<"tong-quan" | "mo-hinh" | "tung-ngay">(
      "tong-quan"
    );

  const closeRef =
    useRef<HTMLButtonElement>(null);

  useEffect(() => {

    const oldOverflow =
      document.body.style.overflow;

    document.body.style.overflow =
      "hidden";

    closeRef.current?.focus();

    function handleEscape(e: KeyboardEvent) {
      if (e.key === "Escape") {
        onClose();
      }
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

  }, [onClose]);

  return (

    <div
      className="dba-overlay"
      onMouseDown={e => {

        if (e.target === e.currentTarget) {
          onClose();
        }

      }}
    >

      <section
        className="dba-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="dba-modal-title"
      >

        <header className="dba-modal-header">

          <div className="dba-modal-heading">

            <div className="dba-modal-icon">

              <Icon
                name="package"
                size={30}
              />

            </div>

            <div>

              <small>
                INGREDIENT ANALYTICS
              </small>

              <h2 id="dba-modal-title">

                {item.tenNguyenLieu}

              </h2>

              <p>

                {item.tenDanhMucNguyenLieu ||
                  "Chưa phân loại"}

                {" · ĐVT: "}

                {item.donViTinh}

              </p>

            </div>

          </div>

          <button
            ref={closeRef}
            className="dba-close"
            onClick={onClose}
            aria-label="Đóng chi tiết"
          >

            <Icon name="close" />

          </button>

        </header>

        <main className="dba-modal-body">

          <div className="dba-detail-status">

            <TrangThai
              value={item.trangThai}
            />

            <span>

              Mã nguyên liệu #{item.maNguyenLieu}

            </span>

          </div>

          {!item.duDuLieu ? (

            <>

              <div className="dba-alert warning">

                <Icon
                  name="warning"
                  size={20}
                />

                <div>

                  <strong>
                    Chưa đủ dữ liệu để dự báo
                  </strong>

                  <p>

                    Cần tối thiểu 28 ngày lịch sử
                    và 14 ngày có ghi nhận tiêu dùng.

                  </p>

                </div>

              </div>

              <div className="dba-detail-stats">

                <Stat
                  label="Ngày lịch sử"
                  value={`${item.soNgayLichSu}/28`}
                  icon="calendar"
                />

                <Stat
                  label="Ngày có tiêu dùng"
                  value={`${item.soNgayCoTieuDung}/14`}
                  icon="clock"
                  color="gold"
                />

              </div>

            </>

          ) : (

            <>

              <div className="dba-detail-stats">

                <Stat
                  label="Nhu cầu dự báo"
                  value={
                    `${so(item.nhuCauDuBao)} ${item.donViTinh}`
                  }
                  icon="chart"
                />

                <Stat
                  label="Tồn hiện tại"
                  value={
                    item.tonHienTai == null
                      ? "Chưa xác định"
                      : `${so(item.tonHienTai)} ${item.donViTinh}`
                  }
                  icon="package"
                />

                <Stat
                  label="Đề xuất nhập"
                  value={
                    item.deXuatNhap == null
                      ? "Chưa xác định"
                      : `${so(item.deXuatNhap)} ${item.donViTinh}`
                  }
                  icon="warning"
                  color={
                    (item.deXuatNhap || 0) > 0
                      ? "gold"
                      : "green"
                  }
                />

                <Stat
                  label="Số ngày đủ tồn"
                  value={
                    item.soNgayDuTon == null
                      ? "Chưa xác định"
                      : `${so(item.soNgayDuTon)} ngày`
                  }
                  icon="clock"
                  color="blue"
                />

              </div>

              <nav className="dba-detail-tabs">

                {(
                  [
                    ["tong-quan", "Tổng quan"],
                    ["mo-hinh", "Mô hình AI"],
                    ["tung-ngay", "Dự báo từng ngày"],
                  ] as const
                ).map(([value, label]) => (

                  <button
                    key={value}
                    className={
                      tab === value
                        ? "active"
                        : ""
                    }
                    onClick={() =>
                      setTab(value)
                    }
                  >

                    {label}

                  </button>

                ))}

              </nav>

              {/* TỔNG QUAN */}

              {tab === "tong-quan" && (

                <>

                  <div className="dba-detail-info">

                    <div>

                      <span>Mô hình được chọn</span>

                      <strong>

                        {item.moHinh ||
                          "Chưa xác định"}

                      </strong>

                    </div>

                    <div>

                      <span>WAPE kiểm thử</span>

                      <strong>

                        {item.wape == null
                          ? "Chưa đánh giá"
                          : `${so(item.wape)}%`}

                      </strong>

                    </div>

                    <div>

                      <span>Lịch sử tiêu dùng</span>

                      <strong>

                        {item.soNgayLichSu} ngày

                      </strong>

                    </div>

                    <div>

                      <span>Tiêu dùng trung bình/ngày</span>

                      <strong>

                        {so(item.tieuDungTrungBinhNgay)}

                        {" "}

                        {item.donViTinh}

                      </strong>

                    </div>

                    <div>

                      <span>Tồn tối thiểu</span>

                      <strong>

                        {so(item.mucTonToiThieu)}

                        {" "}

                        {item.donViTinh}

                      </strong>

                    </div>

                    <div>

                      <span>Dự kiến hết hàng</span>

                      <strong>

                        {item.tonHienTai == null
                          ? "Chưa xác định"
                          : item.tonHienTai <= 0
                            ? "Đã hết hàng"
                            : item.ngayDuKienHetHang
                              ? ngay(item.ngayDuKienHetHang)
                              : "Chưa hết trong kỳ dự báo"}

                      </strong>

                    </div>

                    <div>

                      <span>Đơn giá nhập gần nhất</span>

                      <strong>

                        {tien(item.donGiaNhapGanNhat)}

                      </strong>

                    </div>

                    <div>

                      <span>Chi phí nhập dự kiến</span>

                      <strong className="dba-gold-text">

                        {tien(item.chiPhiNhapDuKien)}

                      </strong>

                    </div>

                  </div>

                  <h3 className="dba-subheading">

                    Xu hướng tiêu dùng và dự báo

                  </h3>

                  <BieuDo
                    history={item.lichSu || []}
                    forecast={item.duBao || []}
                    donViTinh={item.donViTinh}
                  />

                </>

              )}

              {/* SO SÁNH MÔ HÌNH */}

              {tab === "mo-hinh" && (

                <>

                  <h3 className="dba-subheading">

                    So sánh thuật toán dự báo

                  </h3>

                  <div className="dba-table-scroll">

                    <table className="dba-table">

                      <thead>

                        <tr>

                          <th>Mô hình</th>
                          <th>MAE</th>
                          <th>RMSE</th>
                          <th>WAPE</th>
                          <th>Ngày kiểm thử</th>
                          <th>Kết quả</th>

                        </tr>

                      </thead>

                      <tbody>

                        {(item.soSanhMoHinh || [])
                          .map(m => (

                            <tr
                              key={m.maMoHinh}
                              className={
                                m.totNhat
                                  ? "dba-best-model"
                                  : ""
                              }
                            >

                              <td className="dba-name">

                                {m.tenMoHinh}

                              </td>

                              <td>{so(m.mae)}</td>

                              <td>{so(m.rmse)}</td>

                              <td>

                                {m.wape == null
                                  ? "—"
                                  : `${so(m.wape)}%`}

                              </td>

                              <td>

                                {so(m.soNgayKiemThu)}

                              </td>

                              <td>

                                <span
                                  className={`dba-status ${
                                    m.totNhat
                                      ? "success"
                                      : "neutral"
                                  }`}
                                >

                                  {m.totNhat
                                    ? "Được chọn"
                                    : "Đối chứng"}

                                </span>

                              </td>

                            </tr>

                          ))}

                        {!item.soSanhMoHinh?.length && (

                          <tr>

                            <td
                              colSpan={6}
                              className="dba-empty-cell"
                            >

                              Chưa đủ dữ liệu
                              so sánh mô hình.

                            </td>

                          </tr>

                        )}

                      </tbody>

                    </table>

                  </div>

                  <div className="dba-model-explanation">

                    <p>

                      <strong>MAE:</strong>
                      {" "}
                      Sai số tuyệt đối trung bình.

                    </p>

                    <p>

                      <strong>RMSE:</strong>
                      {" "}
                      Căn bậc hai sai số bình phương
                      trung bình.

                    </p>

                    <p>

                      <strong>WAPE:</strong>
                      {" "}
                      Tỷ lệ tổng sai số tuyệt đối
                      trên tổng độ lớn giá trị thực tế.

                    </p>

                  </div>

                  <p className="dba-muted">

                    Các chỉ số trên được đánh giá bằng
                    dữ liệu lịch sử, không đảm bảo
                    độ chính xác trong tương lai.

                  </p>

                </>

              )}

              {/* DỰ BÁO TỪNG NGÀY */}

              {tab === "tung-ngay" && (

                <>

                  <h3 className="dba-subheading">

                    Nhu cầu dự kiến từng ngày

                  </h3>

                  <div className="dba-table-scroll">

                    <table className="dba-table">

                      <thead>

                        <tr>

                          <th>STT</th>
                          <th>Ngày</th>
                          <th>Số lượng dự báo</th>
                          <th>ĐVT</th>

                        </tr>

                      </thead>

                      <tbody>

                        {(item.duBao || []).map((d, i) => (

                          <tr key={`${d.ngay}-${i}`}>

                            <td>{i + 1}</td>

                            <td>{ngay(d.ngay)}</td>

                            <td className="dba-money">

                              {so(d.giaTri)}

                            </td>

                            <td>{item.donViTinh}</td>

                          </tr>

                        ))}

                        {!item.duBao?.length && (

                          <tr>

                            <td
                              colSpan={4}
                              className="dba-empty-cell"
                            >

                              Chưa có dự báo từng ngày.

                            </td>

                          </tr>

                        )}

                      </tbody>

                      <tfoot>

                        <tr>

                          <td colSpan={2}>

                            Tổng nhu cầu

                          </td>

                          <td>

                            {so(item.nhuCauDuBao)}

                          </td>

                          <td>

                            {item.donViTinh}

                          </td>

                        </tr>

                      </tfoot>

                    </table>

                  </div>

                </>

              )}

            </>

          )}

        </main>

        <footer className="dba-modal-footer">

          <button
            className="dba-btn primary"
            onClick={onClose}
          >

            Đóng phân tích

          </button>

        </footer>

      </section>

    </div>

  );
}

// ==============================================
// DỰ BÁO THEO TIÊU DÙNG
// ==============================================

function DuBaoTrucTiep() {
  const navigate = useNavigate();

  const [chiNhanhs, setChiNhanhs] =
    useState<ChiNhanh[]>([]);

  const [danhMucs, setDanhMucs] =
    useState<DanhMuc[]>([]);

  const [maChiNhanh, setMaChiNhanh] =
    useState("");

  const [soNgay, setSoNgay] =
    useState("7");

  const [lichSu, setLichSu] =
    useState("180");

  const [ketQua, setKetQua] =
    useState<KetQua | null>(null);

  const [loading, setLoading] =
    useState(false);

  const [khoiTao, setKhoiTao] =
    useState(true);

  const [loi, setLoi] =
    useState("");

  const [tuKhoa, setTuKhoa] =
    useState("");

  const [locDanhMuc, setLocDanhMuc] =
    useState("all");

  const [locTrangThai, setLocTrangThai] =
    useState("all");

  const [chiTiet, setChiTiet] =
    useState<NguyenLieuDuBao | null>(null);

  const [hienTatCa, setHienTatCa] =
    useState(false);

  const requestLock = useRef(false);

  const requestController =
    useRef<AbortController | null>(null);

  // ============================================
  // TẢI DỮ LIỆU BAN ĐẦU
  // ============================================

  useEffect(() => {

    let active = true;

    const controller =
      new AbortController();

    async function taiBanDau() {
      try {

        setKhoiTao(true);
        setLoi("");

        const user = layUser();

        const dm = await api.get<DanhMuc[]>(
          "/DanhMucNguyenLieu",
          {
            signal: controller.signal,
          }
        );

        if (!active) return;

        setDanhMucs(dm.data);

        if (
          (user.vaiTro || user.VaiTro)
            === "ChuQuan"
        ) {

          const cn =
            await api.get<ChiNhanh[]>(
              "/ChiNhanh",
              {
                signal: controller.signal,
              }
            );

          if (!active) return;

          const activeBranches =
            cn.data.filter(
              c => c.trangThai
            );

          setChiNhanhs(activeBranches);

          if (activeBranches.length) {

            setMaChiNhanh(
              String(
                activeBranches[0].maChiNhanh
              )
            );

          } else {

            setLoi(
              "Không có chi nhánh đang hoạt động."
            );

          }

        } else {

          const nv =
            await api.get<NhanVien[]>(
              "/NhanVien",
              {
                signal: controller.signal,
              }
            );

          if (!active) return;

          const nhanVien = nv.data.find(n =>

            user.maTaiKhoan != null &&
            n.maTaiKhoan != null

              ? n.maTaiKhoan === user.maTaiKhoan

              : n.tenDangNhap === (
                  user.tenDangNhap ||
                  user.TenDangNhap
                )

          );

          if (!nhanVien?.maChiNhanh) {

            throw new Error(
              "Không xác định được chi nhánh."
            );

          }

          setChiNhanhs([
            {
              maChiNhanh:
                nhanVien.maChiNhanh,

              tenChiNhanh:
                nhanVien.tenChiNhanh ||
                `Chi nhánh ${nhanVien.maChiNhanh}`,

              trangThai: true,
            },
          ]);

          setMaChiNhanh(
            String(nhanVien.maChiNhanh)
          );

        }

      } catch (error) {

        if (
          active &&
          !axios.isCancel(error)
        ) {

          setLoi(layLoi(error));

        }

      } finally {

        if (active) {

          setKhoiTao(false);

        }

      }
    }

    void taiBanDau();

    return () => {

      active = false;

      controller.abort();

      requestController.current?.abort();

    };

  }, []);

  // ============================================
  // THỰC HIỆN DỰ BÁO
  // ============================================

  async function duBao() {

    if (
      !maChiNhanh ||
      loading ||
      khoiTao ||
      requestLock.current
    ) return;

    requestLock.current = true;

    const controller =
      new AbortController();

    requestController.current =
      controller;

    try {

      setLoading(true);
      setLoi("");
      setKetQua(null);
      setChiTiet(null);

      setLocDanhMuc("all");
      setLocTrangThai("all");
      setTuKhoa("");
      setHienTatCa(false);

      const response =
        await api.get<KetQua>(
          "/DuBaoNguyenLieu/du-bao",
          {
            params: {

              maChiNhanh:
                Number(maChiNhanh),

              soNgay:
                Number(soNgay),

              lichSu:
                Number(lichSu),

            },

            signal: controller.signal,
          }
        );

      if (!controller.signal.aborted) {

        setKetQua(response.data);

      }

    } catch (error) {

      if (!axios.isCancel(error)) {

        setLoi(layLoi(error));

      }

    } finally {

      requestLock.current = false;

      if (!controller.signal.aborted) {

        setLoading(false);

      }

      if (
        requestController.current === controller
      ) {

        requestController.current = null;

      }

    }

  }

  function xoaKetQua() {

    setKetQua(null);
    setChiTiet(null);
    setLoi("");
    setHienTatCa(false);

  }

  // ============================================
  // BỘ LỌC VÀ THỐNG KÊ
  // ============================================

  const tenChiNhanh =
    chiNhanhs.find(c =>
      String(c.maChiNhanh) === maChiNhanh
    )?.tenChiNhanh;

  const toanBo =
    ketQua?.danhSach || [];

  const danhSach =
    toanBo
      .filter(n => {

        const dungDanhMuc =
          locDanhMuc === "all" ||

          (
            locDanhMuc === "none" &&
            n.maDanhMucNguyenLieu == null
          ) ||

          String(
            n.maDanhMucNguyenLieu
          ) === locDanhMuc;

        const dungTrangThai =
          locTrangThai === "all" ||

          (
            locTrangThai === "can-nhap" &&
            (n.deXuatNhap ?? 0) > 0
          ) ||

          n.trangThai === locTrangThai;

        const dungTuKhoa =
          boDau(n.tenNguyenLieu)
            .includes(
              boDau(tuKhoa.trim())
            );

        return (
          dungDanhMuc &&
          dungTrangThai &&
          dungTuKhoa
        );

      })
      .sort(soSanhUuTien);

  const danhSachHienThi =
    hienTatCa
      ? danhSach
      : danhSach.slice(0, 15);

  const canNhap =
    toanBo
      .filter(n =>
        (n.deXuatNhap ?? 0) > 0
      )
      .sort(soSanhUuTien);

  const topCanNhap =
    canNhap.slice(0, 5);

  const coMatHangDaTinhGia =
    canNhap.some(n =>
      n.chiPhiNhapDuKien != null
    );

  const chiPhiHienThi =
    !ketQua ||

    ketQua.soDuDuLieu === 0 ||

    (
      ketQua.soCanNhap > 0 &&
      !coMatHangDaTinhGia
    ) ||

    (
      ketQua.soCanNhap === 0 &&
      ketQua.soChuaCoTonKho > 0
    )

      ? "Chưa xác định"

      : tien(
          ketQua.tongChiPhiNhapDuKien
        );

  const tongChiPhiDaLoc =
    danhSach.reduce(
      (sum, n) =>
        sum +
        (
          (n.deXuatNhap ?? 0) > 0
            ? n.chiPhiNhapDuKien ?? 0
            : 0
        ),
      0
    );

  const soThieuGiaDaLoc =
    danhSach.filter(n =>
      (n.deXuatNhap ?? 0) > 0 &&
      n.chiPhiNhapDuKien == null
    ).length;

  // ============================================
  // GIAO DIỆN
  // ============================================

  return (

    <main className="dba-main">

      {/* BANNER */}

      <section className="dba-hero">

        <div className="dba-hero-content">

          <small>

            <Icon name="spark" size={15} />

            INTELLIGENT INVENTORY FORECAST

          </small>

          <h1>Dự báo nguyên liệu AI</h1>

          <p>

            Phân tích lịch sử tiêu dùng, dự báo
            nhu cầu và tối ưu kế hoạch nhập hàng
            tại chi nhánh.

          </p>

          <div className="dba-hero-tags">

            <span className="dba-branch">

              ◉ {tenChiNhanh ||
                "Quản lý chi nhánh"}

            </span>

            <span className="dba-method">

              <Icon name="chart" size={14} />

              Dự báo theo tiêu dùng

            </span>

          </div>

        </div>

        <div
          className="dba-hero-art"
          aria-hidden="true"
        />

      </section>

      {/* CHỌN PHƯƠNG PHÁP CHO QUẢN LÝ */}

      {!laChuQuan() && (

        <nav className="dba-tabs">

          <button className="active">

            <Icon name="spark" size={18} />

            Dự báo nguyên liệu

          </button>

          <button
            onClick={() =>
              navigate("/quan-ly-kho")
            }
          >

            <Icon name="package" size={18} />

            Quản lý kho

          </button>

        </nav>

      )}

      {/* CẤU HÌNH DỰ BÁO */}

      <section className="dba-panel dba-config">

        <div className="dba-panel-heading">

          <div className="dba-config-title">

            <div className="dba-panel-icon">

              <Icon name="settings" />

            </div>

            <div>

              <h2>Cấu hình dự báo</h2>

              <p>

                Lựa chọn dữ liệu và khoảng thời gian
                phân tích nhu cầu.

              </p>

            </div>

          </div>

          <span className="dba-ai-label">

            <Icon name="spark" size={14} />

            AI Forecast

          </span>

        </div>

        <div className="dba-config-grid">

          <div className="dba-field">

            <label htmlFor="dba-branch">

              Chi nhánh

            </label>

            <select
              id="dba-branch"
              value={maChiNhanh}
              onChange={e => {

                setMaChiNhanh(e.target.value);
                xoaKetQua();

              }}
              disabled={loading || khoiTao}
            >

              <option value="">

                Chọn chi nhánh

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

          </div>

          <div className="dba-field">

            <label htmlFor="dba-history">

              Dữ liệu lịch sử

            </label>

            <select
              id="dba-history"
              value={lichSu}
              onChange={e => {

                setLichSu(e.target.value);
                xoaKetQua();

              }}
              disabled={loading || khoiTao}
            >

              <option value="90">90 ngày</option>

              <option value="180">180 ngày</option>

              <option value="365">365 ngày</option>

            </select>

          </div>

          <div className="dba-field">

            <label>Khoảng dự báo</label>

            <div className="dba-period">

              {["7", "14", "30"].map(value => (

                <button
                  key={value}
                  className={
                    soNgay === value
                      ? "active"
                      : ""
                  }
                  disabled={loading || khoiTao}
                  onClick={() => {

                    setSoNgay(value);
                    xoaKetQua();

                  }}
                  aria-pressed={soNgay === value}
                >

                  {value} ngày

                </button>

              ))}

            </div>

          </div>

          <button
            className="dba-btn primary dba-run"
            onClick={() => void duBao()}
            disabled={
              !maChiNhanh ||
              loading ||
              khoiTao
            }
          >

            {loading ? (

              <span className="dba-spinner" />

            ) : (

              <Icon name="spark" size={19} />

            )}

            {loading
              ? "Đang phân tích..."
              : "Thực hiện dự báo"}

          </button>

        </div>

        <div className="dba-config-note">

          <Icon name="clock" size={16} />

          Dự báo dựa trên phiếu xuất tiêu dùng
          đã ghi nhận và dữ liệu tồn kho hiện tại.

        </div>

      </section>

      {/* THÔNG BÁO */}

      {loi && (

        <div
          className="dba-alert error"
          role="alert"
        >

          <Icon name="warning" />

          {loi}

        </div>

      )}

      {(loading || khoiTao) && (

        <section className="dba-panel dba-loading">

          <span className="dba-loading-ring" />

          <h3>

            {khoiTao
              ? "Đang tải cấu hình"
              : "Đang phân tích nguyên liệu"}

          </h3>

          <p>

            {khoiTao
              ? "Đang xác định chi nhánh và danh mục."
              : "Hệ thống đang đánh giá dữ liệu và tính toán nhu cầu."}

          </p>

        </section>

      )}

      {!ketQua &&
        !loading &&
        !khoiTao &&
        !loi && (

          <section className="dba-panel dba-welcome">

            <div className="dba-welcome-art">

              <svg
                viewBox="0 0 240 150"
                aria-hidden="true"
              >

                <rect
                  x="15"
                  y="12"
                  width="210"
                  height="126"
                  rx="15"
                  fill="#edf3e9"
                  stroke="#dce5d8"
                />

                {[40, 65, 90, 115].map(y => (

                  <line
                    key={y}
                    x1="35"
                    x2="205"
                    y1={y}
                    y2={y}
                    stroke="#cadcc5"
                    strokeDasharray="4 4"
                  />

                ))}

                {[40, 62, 48, 85, 72].map(
                  (h, i) => (

                    <rect
                      key={i}
                      x={42 + i * 22}
                      y={120 - h}
                      width="13"
                      height={h}
                      rx="4"
                      fill="#83a98b"
                    />

                  )
                )}

                <rect
                  x="154"
                  y="29"
                  width="55"
                  height="91"
                  rx="5"
                  fill="#f4e4b8"
                  opacity=".8"
                />

                <polyline
                  points="48,80 70,58 92,72 114,35 136,48"
                  stroke="#155738"
                  strokeWidth="3"
                  fill="none"
                  strokeLinejoin="round"
                />

                <polyline
                  points="136,48 158,40 180,55 202,23"
                  stroke="#b18b3d"
                  strokeWidth="3"
                  strokeDasharray="5 4"
                  fill="none"
                  strokeLinejoin="round"
                />

                <circle
                  cx="202"
                  cy="23"
                  r="5"
                  fill="#d8a43d"
                />

              </svg>

            </div>

            <h2>

              Sẵn sàng phân tích nguyên liệu

            </h2>

            <p>

              Chọn khoảng dự báo và nhấn Thực hiện
              dự báo để xây dựng kế hoạch nhập hàng.

            </p>

            <button
              className="dba-btn primary"
              disabled={!maChiNhanh}
              onClick={() => void duBao()}
            >

              <Icon name="spark" size={18} />

              Bắt đầu phân tích

            </button>

          </section>

        )}

      {/* ========================================
          KẾT QUẢ DỰ BÁO
      ======================================== */}

      {ketQua && (

        <>

          <section className="dba-result-heading">

            <div className="dba-section-title">

              <small>
                FORECAST OVERVIEW
              </small>

              <h2>Kết quả phân tích AI</h2>

              <p>{ketQua.tenChiNhanh}</p>

            </div>

            <div className="dba-date-tag">

              <Icon name="calendar" size={17} />

              {ngay(ketQua.tuNgayDuBao)}

              {" — "}

              {ngay(ketQua.denNgayDuBao)}

            </div>

          </section>

          {/* TỔNG QUAN */}

          <section className="dba-overview">

            <article className="dba-cost-card">

              <div className="dba-cost-top">

                <span>

                  <Icon
                    name="money"
                    size={29}
                  />

                </span>

                <small>

                  {ketQua.soNgayDuBao} ngày dự báo

                </small>

              </div>

              <p>

                Chi phí nhập hàng dự kiến

              </p>

              <h2>{chiPhiHienThi}</h2>

              <span className="dba-cost-description">

                Tổng chi phí của những nguyên liệu
                đã xác định được số lượng và giá nhập.

              </span>

              <div className="dba-cost-bottom">

                <div>

                  <small>Mặt hàng cần nhập</small>

                  <strong>

                    {so(ketQua.soCanNhap)}

                  </strong>

                </div>

                <div>

                  <small>Thiếu đơn giá</small>

                  <strong>

                    {so(ketQua.soChuaCoGiaNhap)}

                  </strong>

                </div>

              </div>

              <div className="dba-cost-note">

                Theo đơn giá nhập gần nhất

              </div>

            </article>

            <div className="dba-stats">

              <Stat
                label="Tổng nguyên liệu"
                value={so(ketQua.tongNguyenLieu)}
                icon="package"
                note="Nguyên liệu đang hoạt động"
              />

              <Stat
                label="Đủ dữ liệu"
                value={so(ketQua.soDuDuLieu)}
                icon="check"
                note="Có thể tính nhu cầu dự báo"
              />

              <Stat
                label="Cần nhập hàng"
                value={so(ketQua.soCanNhap)}
                icon="warning"
                color="gold"
                note="Có số lượng đề xuất nhập"
              />

              <Stat
                label="Thiếu dữ liệu"
                value={so(ketQua.soChuaDuDuLieu)}
                icon="layers"
                color="blue"
                note="Cần bổ sung lịch sử tiêu dùng"
              />

              <Stat
                label="Chưa có tồn kho"
                value={so(ketQua.soChuaCoTonKho)}
                icon="package"
                color="red"
                note="Chưa xác định được lượng nhập"
              />

              <Stat
                label="Chưa có giá nhập"
                value={so(ketQua.soChuaCoGiaNhap)}
                icon="money"
                color="gold"
                note="Chi phí có thể chưa đầy đủ"
              />

            </div>

          </section>

          {/* CẢNH BÁO */}

          {ketQua.soDuDuLieu === 0 && (

            <div className="dba-alert warning">

              <Icon name="warning" />

              <div>

                <strong>

                  Chưa đủ dữ liệu dự báo

                </strong>

                <p>

                  Mỗi nguyên liệu cần tối thiểu
                  28 ngày lịch sử và 14 ngày
                  có ghi nhận tiêu dùng.

                </p>

              </div>

            </div>

          )}

          {ketQua.soChuaCoTonKho > 0 && (

            <div className="dba-alert warning">

              <Icon name="package" />

              <div>

                <strong>

                  {ketQua.soChuaCoTonKho}
                  {" "}nguyên liệu chưa có tồn kho

                </strong>

                <p>

                  Chưa thể xác định số lượng cần nhập
                  cho các mặt hàng này.

                </p>

              </div>

            </div>

          )}

          {ketQua.soChuaCoGiaNhap > 0 && (

            <div className="dba-alert warning">

              <Icon name="money" />

              <div>

                <strong>

                  {ketQua.soChuaCoGiaNhap}
                  {" "}mặt hàng thiếu đơn giá nhập

                </strong>

                <p>

                  Tổng chi phí dự kiến chưa bao gồm
                  các mặt hàng chưa có giá.

                </p>

              </div>

            </div>

          )}

          {/* BIỂU ĐỒ */}

          <div className="dba-charts">

            <BieuDoDuLieu result={ketQua} />

            <BieuDoDanhMuc
              data={ketQua.danhSach}
            />

          </div>

          {/* ƯU TIÊN NHẬP HÀNG */}

          <section className="dba-panel">

            <div className="dba-panel-heading">

              <div>

                <h2>
                  Nguyên liệu ưu tiên nhập hàng
                </h2>

                <p>

                  Ưu tiên theo trạng thái tồn kho
                  và số ngày đủ tồn ước tính.

                </p>

              </div>

              <span className="dba-priority-count">

                {canNhap.length}
                {" "}mặt hàng cần nhập

              </span>

            </div>

            {topCanNhap.length ? (

              <div className="dba-priority-list">

                {topCanNhap.map((n, i) => (

                  <article
                    className="dba-priority-item"
                    key={n.maNguyenLieu}
                  >

                    <div className="dba-priority-rank">

                      {String(i + 1).padStart(2, "0")}

                    </div>

                    <div className="dba-priority-icon">

                      <Icon name="package" />

                    </div>

                    <div className="dba-priority-name">

                      <strong>

                        {n.tenNguyenLieu}

                      </strong>

                      <small>

                        {n.tenDanhMucNguyenLieu ||
                          "Chưa phân loại"}

                        {" · "}

                        {n.soNgayDuTon == null
                          ? "Chưa xác định ngày đủ tồn"
                          : `Đủ tồn ${so(n.soNgayDuTon)} ngày`}

                      </small>

                    </div>

                    <div className="dba-priority-quantity">

                      <small>Đề xuất nhập</small>

                      <strong>

                        {so(n.deXuatNhap)}

                        {" "}

                        {n.donViTinh}

                      </strong>

                    </div>

                    <div className="dba-priority-price">

                      <small>Chi phí dự kiến</small>

                      <strong>

                        {tien(n.chiPhiNhapDuKien)}

                      </strong>

                    </div>

                    <TrangThai value={n.trangThai} />

                    <button
                      className="dba-icon-button"
                      onClick={() => setChiTiet(n)}
                      aria-label={
                        `Xem phân tích ${n.tenNguyenLieu}`
                      }
                    >

                      <Icon name="arrow" size={18} />

                    </button>

                  </article>

                ))}

              </div>

            ) : (

              <div className="dba-empty">

                <Icon name="package" size={36} />

                <strong>

                  Chưa có mặt hàng được đề xuất nhập

                </strong>

                <span>

                  Kiểm tra các nguyên liệu thiếu dữ liệu
                  hoặc chưa có tồn kho trước khi kết luận
                  nhu cầu nhập hàng.

                </span>

              </div>

            )}

          </section>

          {/* BẢNG KẾ HOẠCH NHẬP */}

          <section className="dba-panel">

            <div className="dba-panel-heading">

              <div>

                <h2>Kế hoạch nhập nguyên liệu</h2>

                <p>

                  Danh sách dự báo trong
                  {" "}
                  {ketQua.soNgayDuBao}
                  {" "}ngày tới

                </p>

              </div>

              <button
                className="dba-btn outline"
                onClick={() => {

                  setLocDanhMuc("all");
                  setLocTrangThai("can-nhap");
                  setTuKhoa("");
                  setHienTatCa(false);

                }}
              >

                <Icon name="warning" size={16} />

                Chỉ xem cần nhập

              </button>

            </div>

            {/* DANH MỤC */}

            <div className="dbnl-categories">

              <button
                className={
                  locDanhMuc === "all"
                    ? "active"
                    : ""
                }
                onClick={() => {

                  setLocDanhMuc("all");
                  setHienTatCa(false);

                }}
              >

                Tất cả

                <span>{toanBo.length}</span>

              </button>

              {danhMucs.map(d => (

                <button
                  key={d.maDanhMucNguyenLieu}
                  className={
                    locDanhMuc ===
                    String(d.maDanhMucNguyenLieu)
                      ? "active"
                      : ""
                  }
                  onClick={() => {

                    setLocDanhMuc(
                      String(d.maDanhMucNguyenLieu)
                    );

                    setHienTatCa(false);

                  }}
                >

                  {d.tenDanhMuc}

                  <span>

                    {toanBo.filter(n =>
                      n.maDanhMucNguyenLieu ===
                        d.maDanhMucNguyenLieu
                    ).length}

                  </span>

                </button>

              ))}

              {toanBo.some(n =>
                n.maDanhMucNguyenLieu == null
              ) && (

                <button
                  className={
                    locDanhMuc === "none"
                      ? "active"
                      : ""
                  }
                  onClick={() => {

                    setLocDanhMuc("none");
                    setHienTatCa(false);

                  }}
                >

                  Chưa phân loại

                </button>

              )}

            </div>

            {/* BỘ LỌC */}

            <div className="dba-filters">

              <div className="dba-search">

                <Icon
                  name="search"
                  size={18}
                />

                <input
                  value={tuKhoa}
                  onChange={e => {

                    setTuKhoa(e.target.value);
                    setHienTatCa(false);

                  }}
                  placeholder="Tìm nguyên liệu..."
                  aria-label="Tìm nguyên liệu"
                />

              </div>

              <select
                value={locTrangThai}
                onChange={e => {

                  setLocTrangThai(e.target.value);
                  setHienTatCa(false);

                }}
                aria-label="Lọc trạng thái"
              >

                <option value="all">

                  Tất cả trạng thái

                </option>

                <option value="can-nhap">

                  Cần nhập hàng

                </option>

                <option value="HetHang">

                  Hết hàng

                </option>

                <option value="DuTon">

                  Đủ tồn kho

                </option>

                <option value="ChuaCoTonKho">

                  Chưa có tồn kho

                </option>

                <option value="ChuaDuDuLieu">

                  Chưa đủ dữ liệu

                </option>

              </select>

              <button
                className="dba-btn outline"
                onClick={() => {

                  setTuKhoa("");
                  setLocDanhMuc("all");
                  setLocTrangThai("all");
                  setHienTatCa(false);

                }}
              >

                Xóa bộ lọc

              </button>

            </div>

            {/* BẢNG */}

            <div className="dba-table-scroll">

              <table className="dba-table dba-main-table">

                <thead>

                  <tr>

                    <th>Nguyên liệu</th>
                    <th>Danh mục</th>
                    <th>ĐVT</th>
                    <th>Tồn hiện tại</th>
                    <th>Tồn tối thiểu</th>
                    <th>Nhu cầu dự báo</th>
                    <th>Đề xuất nhập</th>
                    <th>Chi phí dự kiến</th>
                    <th>Trạng thái</th>
                    <th>Chi tiết</th>

                  </tr>

                </thead>

                <tbody>

                  {danhSachHienThi.map(n => (

                    <tr key={n.maNguyenLieu}>

                      <td>

                        <div className="dba-ingredient-name">

                          <strong>

                            {n.tenNguyenLieu}

                          </strong>

                          <small>

                            #{n.maNguyenLieu}

                          </small>

                        </div>

                      </td>

                      <td>

                        {n.tenDanhMucNguyenLieu ||
                          "Chưa phân loại"}

                      </td>

                      <td>{n.donViTinh}</td>

                      <td>{so(n.tonHienTai)}</td>

                      <td>

                        {so(n.mucTonToiThieu)}

                      </td>

                      <td className="dba-money">

                        {so(n.nhuCauDuBao)}

                      </td>

                      <td>

                        <span className={
                          (n.deXuatNhap ?? 0) > 0
                            ? "dba-need"
                            : ""
                        }>

                          {so(n.deXuatNhap)}

                        </span>

                      </td>

                      <td className="dba-nowrap">

                        {tien(n.chiPhiNhapDuKien)}

                      </td>

                      <td>

                        <TrangThai value={n.trangThai} />

                      </td>

                      <td>

                        <button
                          className="dba-btn outline small"
                          onClick={() =>
                            setChiTiet(n)
                          }
                        >

                          Phân tích →

                        </button>

                      </td>

                    </tr>

                  ))}

                  {!danhSach.length && (

                    <tr>

                      <td
                        colSpan={10}
                        className="dba-empty-cell"
                      >

                        Không tìm thấy nguyên liệu phù hợp.

                      </td>

                    </tr>

                  )}

                </tbody>

              </table>

            </div>

            <div className="dba-table-footer">

              <span>

                Hiển thị {danhSachHienThi.length}
                /{danhSach.length}
                {" "}mặt hàng phù hợp

              </span>

              {danhSach.length > 15 && (

                <button
                  className="dba-btn outline"
                  onClick={() =>
                    setHienTatCa(v => !v)
                  }
                >

                  {hienTatCa
                    ? "Thu gọn danh sách"
                    : "Xem tất cả nguyên liệu"}

                </button>

              )}

            </div>

            <div className="dba-filtered-total">

              <div>

                <small>

                  Chi phí đã tính giá theo bộ lọc

                </small>

                <span>

                  {soThieuGiaDaLoc > 0
                    ? `${soThieuGiaDaLoc} mặt hàng chưa có giá`
                    : "Chỉ tính các đề xuất nhập đã có chi phí"}

                </span>

              </div>

              <strong>

                {tien(tongChiPhiDaLoc)}

              </strong>

            </div>

          </section>

          {/* KHUYẾN NGHỊ */}

          <div className="dba-bottom-grid">

            <section className="dba-panel">

              <div className="dba-panel-heading">

                <div>

                  <h2>Khuyến nghị nhập hàng</h2>

                  <p>

                    Hỗ trợ quản lý lập kế hoạch nhập kho

                  </p>

                </div>

                <div className="dba-panel-icon">

                  <Icon name="check" />

                </div>

              </div>

              <div className="dba-recommendations">

                {[
                  "Ưu tiên nguyên liệu hết hàng hoặc dự kiến hết hàng trong thời gian gần.",

                  "Chia rau và thực phẩm tươi sống thành nhiều đợt nhập để bảo đảm chất lượng.",

                  "Kiểm tra tồn thực tế và mức dự trữ tối thiểu trước khi lập phiếu nhập.",

                  "Xác nhận quy cách đóng gói, hạn sử dụng và thời gian giao hàng.",

                  "Dự báo chỉ hỗ trợ quyết định, không tự động tạo phiếu nhập hoặc thay đổi tồn kho.",
                ].map((text, i) => (

                  <div key={i}>

                    <span>{i + 1}</span>

                    <p>{text}</p>

                  </div>

                ))}

              </div>

              <button
                className="dba-btn primary"
                onClick={() =>
                  navigate("/quan-ly-kho")
                }
              >

                <Icon name="package" size={17} />

                Đi đến quản lý kho

              </button>

            </section>

            {/* PHƯƠNG PHÁP AI */}

            <section className="dba-panel">

              <div className="dba-panel-heading">

                <div>

                  <h2>Phương pháp dự báo</h2>

                  <p>

                    Nguồn dữ liệu và mô hình tính toán

                  </p>

                </div>

                <div className="dba-panel-icon">

                  <Icon name="spark" />

                </div>

              </div>

              <div className="dba-model-list">

                <div>

                  <small>Nguồn dữ liệu</small>

                  <strong>

                    Phiếu xuất tiêu dùng hằng ngày

                  </strong>

                </div>

                <div>

                  <small>Thuật toán</small>

                  <strong>

                    Naive Forecast,
                    Moving Average,
                    Seasonal Naive,
                    Hybrid Forecast

                  </strong>

                </div>

                <div>

                  <small>Điều kiện dữ liệu</small>

                  <strong>

                    Tối thiểu 28 ngày lịch sử và
                    14 ngày có tiêu dùng

                  </strong>

                </div>

                <div>

                  <small>Đề xuất nhập</small>

                  <strong>

                    Nhu cầu dự báo + tồn tối thiểu
                    − tồn hiện tại

                  </strong>

                </div>

                <div>

                  <small>Ước tính chi phí</small>

                  <strong>

                    Số lượng đề xuất nhập
                    × đơn giá nhập gần nhất

                  </strong>

                </div>

              </div>

            </section>

          </div>

          <div className="dba-disclaimer">

            <Icon name="warning" size={18} />

            <div>

              <p>{ketQua.ghiChu}</p>

              <p>

                Nếu sử dụng dữ liệu kiểm thử,
                kết quả chỉ có giá trị minh họa.
                Dự báo không đảm bảo nhu cầu
                thực tế trong tương lai.

              </p>

            </div>

          </div>

        </>

      )}

      <footer className="dba-footer">

        <strong>RestoRevenue AI</strong>

        {" — Intelligent Inventory Forecast"}

      </footer>

      {chiTiet && (

        <ChiTietNguyenLieu
          key={chiTiet.maNguyenLieu}
          item={chiTiet}
          onClose={() => setChiTiet(null)}
        />

      )}

    </main>

  );
}

// ==============================================
// COMPONENT CHÍNH
// ==============================================

export default function DuBaoNguyenLieuPage() {
 

  const [phuongPhap, setPhuongPhap] =
    useState<"truc-tiep" | "bom">(
      "truc-tiep"
    );

  const chuQuan = laChuQuan();

  return (

    <div className="dba-page">

      

      {chuQuan && (

        <div className="dba-owner-navigation">

          <nav className="dba-tabs">

            <button
              className={
                phuongPhap === "truc-tiep"
                  ? "active"
                  : ""
              }
              onClick={() =>
                setPhuongPhap("truc-tiep")
              }
            >

              <Icon name="chart" size={18} />

              Dự báo theo tiêu dùng

            </button>

            <button
              className={
                phuongPhap === "bom"
                  ? "active"
                  : ""
              }
              onClick={() =>
                setPhuongPhap("bom")
              }
            >

              <Icon name="layers" size={18} />

              Dự báo theo BOM

            </button>

          </nav>

        </div>

      )}

      {phuongPhap === "bom" && chuQuan ? (

        <div className="dba-bom-content">

          <DuBaoBOMTab />

        </div>

      ) : (

        <DuBaoTrucTiep />

      )}

    </div>

  );
}
