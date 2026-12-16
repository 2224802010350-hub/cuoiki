import {
  useEffect,
  useState,
  type ReactNode,
} from "react";

import { useNavigate } from "react-router-dom";
import axios from "axios";
import api from "../services/api";

import "./AIPage.css";
import "./AIVanHanhPage.css";

// ============================================
// TYPES
// ============================================

type Branch = {
  maChiNhanh: number;
  tenChiNhanh: string;
  trangThai: boolean;
};

type Summary = {
  doanhThuHomNay: number;
  soHoaDonHomNay: number;
  hoaDonTrungBinh: number | null;

  soNgaySoSanh: number;

  doanhThuThamChieu: number | null;
  soHoaDonThamChieu: number | null;
  hoaDonTrungBinhThamChieu: number | null;

  chenhLechDoanhThu: number | null;
  chenhLechHoaDon: number | null;
  chenhLechGiaTriHoaDon: number | null;

  uocTinhCuoiNgay: number | null;
  uocTinhThap: number | null;
  uocTinhCao: number | null;

  doanhThu7Ngay: number | null;
  doanhThu7NgayTruoc: number | null;
  tangTruong7Ngay: number | null;

  gioCaoDiem: number | null;
  tuNgayCoDuLieu: string | null;
};

type Hour = {
  gio: number;
  doanhThu: number | null;
  soHoaDon: number | null;
  trungBinh: number | null;
};

type Day = {
  ngay: string;
  doanhThu: number | null;
  soHoaDon: number | null;
};

type BranchReport = Branch & {
  tongQuan: Summary;
};

type Operation = {
  ngay: string;
  capNhatLuc: string;
  maChiNhanh: number | null;

  tongQuan: Summary;

  theoGio: Hour[];

  lichSu14Ngay: Day[];

  chiNhanhs: BranchReport[];
};

type Point = {
  ngay: string;
  giaTri: number;
};

type Metric = {
  mae: number;
  rmse: number;
  wape: number | null;
  soNgayKiemThu: number;
};

type Model = Metric & {
  maMoHinh: string;
  tenMoHinh: string;
  totNhat: boolean;
};

type Forecast = {
  duDuLieu: boolean;
  message?: string;

  moHinh?: string;

  soNgayLichSu: number;
  soNgayCoDoanhThu: number;

  soNgayDuBao?: number;
  tongDoanhThuDuBao?: number;
  doanhThuTrungBinhDuBao?: number;

  ngayCaoNhat?: Point;

  danhGia?: Metric | null;

  soSanhMoHinh?: Model[];

  lichSu?: Point[];

  duBao?: Point[];

  khuyenNghi?: string[];

  theoThu?: {
    thu: number;
    doanhThuTrungBinh: number;
    soNgay: number;
  }[];
};

type Tab =
  | "overview"
  | "data"
  | "forecast";

type Question =
  | "revenue"
  | "drivers"
  | "peak"
  | "estimate"
  | "branch";

type IconName =
  | "spark"
  | "refresh"
  | "arrow"
  | "chart"
  | "clock"
  | "target"
  | "alert"
  | "users"
  | "wallet"
  | "box"
  | "check"
  | "receipt"
  | "building";

// ============================================
// ICONS
// ============================================

const iconPaths: Record<IconName, ReactNode> = {
  spark: (
    <path d="M12 2l2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4L12 2Z M19 2v4M17 4h4" />
  ),

  refresh: (
    <>
      <path d="M20 7v5h-5M4 17v-5h5" />
      <path d="M6 7a8 8 0 0 1 14 5M4 12a8 8 0 0 0 14 5" />
    </>
  ),

  arrow: (
    <path d="M5 12h14m-6-6 6 6-6 6" />
  ),

  chart: (
    <path d="M3 3v18h18M7 15l5-5 4 3 5-7" />
  ),

  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),

  target: (
    <>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="5" />
      <circle cx="12" cy="12" r="1" />
    </>
  ),

  alert: (
    <path d="M12 3 2 20h20L12 3ZM12 9v4m0 4h.01" />
  ),

  users: (
    <>
      <circle cx="9" cy="7" r="4" />
      <path d="M2 21v-2a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v2M16 3a4 4 0 0 1 0 8m3 4a4 4 0 0 1 3 4v2" />
    </>
  ),

  wallet: (
    <>
      <rect
        x="3"
        y="5"
        width="18"
        height="14"
        rx="3"
      />

      <path d="M16 11h5m-5 2h.01" />
    </>
  ),

  box: (
    <path d="m12 2 9 5v10l-9 5-9-5V7l9-5ZM3 7l9 5 9-5m-9 5v10M7 4l10 6" />
  ),

  check: (
    <path d="m5 12 4 4L19 6" />
  ),

  receipt: (
    <path d="M5 3h14v18l-3-2-4 2-4-2-3 2V3Zm3 5h8m-8 4h8m-8 4h4" />
  ),

  building: (
    <>
      <rect
        x="5"
        y="3"
        width="14"
        height="18"
        rx="2"
      />

      <path d="M9 7h1m4 0h1M9 11h1m4 0h1m-6 4h1m4 0h1" />
    </>
  ),
};

function Icon({
  name,
}: {
  name: IconName;
}) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {iconPaths[name]}
    </svg>
  );
}

// ============================================
// FORMAT DATA
// ============================================

function vnd(value?: number | null) {
  if (
    value == null ||
    !Number.isFinite(value)
  ) {
    return "—";
  }

  return (
    Math.round(value)
      .toLocaleString("vi-VN") + " đ"
  );
}

function num(value?: number | null) {
  if (
    value == null ||
    !Number.isFinite(value)
  ) {
    return "—";
  }

  return value.toLocaleString(
    "vi-VN",
    {
      maximumFractionDigits: 1,
    }
  );
}

function pct(value?: number | null) {
  if (
    value == null ||
    !Number.isFinite(value)
  ) {
    return "Chưa đủ cơ sở";
  }

  return (
    (value > 0 ? "+" : "") +
    num(value) +
    "%"
  );
}

function dateVN(value?: string | null) {
  if (!value) return "—";

  return value
    .slice(0, 10)
    .split("-")
    .reverse()
    .join("/");
}

function hourVN(value: number) {
  return (
    String(value).padStart(2, "0") +
    ":00"
  );
}

function compact(value?: number | null) {
  if (
    value == null ||
    !Number.isFinite(value)
  ) return "—";

  if (Math.abs(value) >= 1e9)
    return num(value / 1e9) + " tỷ";

  if (Math.abs(value) >= 1e6)
    return num(value / 1e6) + " tr";

  if (Math.abs(value) >= 1000)
    return num(value / 1000) + " nghìn";

  return num(value);
}

function errorText(error: unknown) {
  if (axios.isAxiosError(error)) {
    if (
      typeof error.response?.data?.message === "string"
    ) {
      return error.response.data.message;
    }

    if (error.response?.status === 401) {
      return "Phiên đăng nhập đã hết hạn.";
    }

    if (error.response?.status === 403) {
      return "Chỉ chủ quán có quyền xem phân tích.";
    }

    if (error.response?.status === 404) {
      return "Không tìm thấy API. Kiểm tra AIVanHanhController.cs.";
    }

    return error.response
      ? "API trả về lỗi " +
          error.response.status
      : "Không kết nối được Backend.";
  }

  return "Không tải được dữ liệu.";
}

// ============================================
// COMPONENT THỐNG KÊ
// ============================================

function Change({
  value,
}: {
  value?: number | null;
}) {
  return (
    <span
      className={
        "aiv-change " +
        (
          value == null || value === 0
            ? "neutral"
            : value > 0
              ? "positive"
              : "negative"
        )
      }
    >
      {pct(value)}
    </span>
  );
}

function Stat({
  title,
  value,
  caption,
  icon,
  change,
}: {
  title: string;
  value: string;
  caption: string;
  icon: IconName;
  change?: number | null;
}) {
  return (
    <article className="aiv-stat">

      <div className="aiv-stat-top">
        <span>{title}</span>

        <span className="aiv-icon soft">
          <Icon name={icon} />
        </span>
      </div>

      <strong>{value}</strong>

      <div className="aiv-stat-foot">

        {change !== undefined && (
          <Change value={change} />
        )}

        <small>{caption}</small>
      </div>

    </article>
  );
}

function Empty({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div className="aiv-empty">
      {children}
    </div>
  );
}

// ============================================
// BIỂU ĐỒ DOANH THU THEO GIỜ
// ============================================

function HourChart({
  hours,
  update,
}: {
  hours: Hour[];
  update: string;
}) {
  const max = Math.max(
    0,
    ...hours.flatMap(h => [
      h.doanhThu ?? 0,
      h.trungBinh ?? 0,
    ])
  );

  return (
    <section
      className="aiv-panel"
      id="aiv-hours"
    >

      <div className="aiv-panel-head">
        <div>
          <h2>Nhịp doanh thu theo giờ</h2>

          <p>
            Doanh thu hôm nay và trung bình
            các ngày cùng thứ.
          </p>
        </div>

        <span className="aiv-tag">
          <Icon name="clock" />

          {update.slice(11, 16)}
        </span>
      </div>

      <div className="aiv-legend">

        <span>
          <i />
          Hôm nay
        </span>

        <span>
          <i className="reference" />
          Trung bình cùng thứ
        </span>

      </div>

      <div className="aiv-chart-scroll">

        <div className="aiv-chart">

          <div className="aiv-axis">
            <span>{compact(max)}</span>
            <span>{compact(max / 2)}</span>
            <span>0</span>
          </div>

          <div className="aiv-plot">

            {hours.map(h => (
              <div
                key={h.gio}
                className="aiv-hour"
                title={
                  hourVN(h.gio) +
                  " | Hôm nay: " +
                  vnd(h.doanhThu) +
                  " | Tham chiếu: " +
                  vnd(h.trungBinh)
                }
              >

                <div className="aiv-bars">

                  <div
                    className="aiv-bar actual"
                    style={{
                      height:
                        (
                          max > 0

                            ? Math.max(
                                0,
                                h.doanhThu ?? 0
                              ) / max * 100

                            : 0
                        ) + "%",
                    }}
                  />

                  <div
                    className="aiv-bar reference"
                    style={{
                      height:
                        (
                          max > 0

                            ? Math.max(
                                0,
                                h.trungBinh ?? 0
                              ) / max * 100

                            : 0
                        ) + "%",
                    }}
                  />

                </div>

                <small>
                  {h.gio % 2 === 0
                    ? String(h.gio)
                        .padStart(2, "0")
                    : ""}
                </small>

              </div>
            ))}

          </div>

        </div>

      </div>

      <p className="aiv-note">
        Giờ hiện tại chưa kết thúc.
        Các giờ tương lai chưa có doanh thu thực tế.
      </p>

      <details className="aiv-details">

        <summary>
          Xem số liệu từng giờ
        </summary>

        <div className="aiv-table-scroll">

          <table className="aiv-table">

            <thead>
              <tr>
                <th>Khung giờ</th>
                <th>Hôm nay</th>
                <th>Hóa đơn</th>
                <th>Trung bình</th>
              </tr>
            </thead>

            <tbody>

              {hours.map(h => (
                <tr key={h.gio}>

                  <td>
                    {hourVN(h.gio)}
                  </td>

                  <td>
                    {vnd(h.doanhThu)}
                  </td>

                  <td>
                    {num(h.soHoaDon)}
                  </td>

                  <td>
                    {vnd(h.trungBinh)}
                  </td>

                </tr>
              ))}

            </tbody>

          </table>

        </div>

      </details>

    </section>
  );
}

// ============================================
// BIỂU ĐỒ DOANH THU THEO NGÀY
// ============================================

function DayChart({
  days,
}: {
  days: Point[];
}) {
  const max = Math.max(
    1,
    ...days.map(d =>
      Math.max(0, d.giaTri))
  );

  return (
    <div className="aiv-day-chart">

      {days.map(d => (
        <div
          className="aiv-day"
          key={d.ngay}
        >

          <div>
            <span>
              {dateVN(d.ngay)}
            </span>

            <strong>
              {vnd(d.giaTri)}
            </strong>
          </div>

          <div className="aiv-track">

            <i
              style={{
                width:
                  Math.max(0, d.giaTri) /
                  max *
                  100 +
                  "%",
              }}
            />

          </div>

        </div>
      ))}

    </div>
  );
}

// ============================================
// NHẬN ĐỊNH THÔNG MINH
// ============================================

function assessment(s: Summary) {
  const value = s.chenhLechDoanhThu;

  if (value == null) {
    return {
      label:
        "Đang xây dựng dữ liệu so sánh",

      body:
        "Cần ít nhất 4 ngày cùng thứ đã kết thúc, " +
        "trong đó tối thiểu 3 ngày có hóa đơn, " +
        "và doanh thu tham chiếu lớn hơn 0.",
    };
  }

  const body =
    "Doanh thu tham chiếu tại cùng thời điểm là " +
    vnd(s.doanhThuThamChieu) +
    ", được tính từ " +
    s.soNgaySoSanh +
    " ngày cùng thứ.";

  if (value <= -15) {
    return {
      label:
        "Doanh thu thấp hơn tiến độ thường ngày",

      body,
    };
  }

  if (value >= 15) {
    return {
      label:
        "Doanh thu cao hơn tiến độ thường ngày",

      body,
    };
  }

  return {
    label:
      "Doanh thu gần mức thông thường",

    body,
  };
}

// ============================================
// PHÂN TÍCH YẾU TỐ DOANH THU
// ============================================

function driverText(s: Summary) {
  if (
    s.chenhLechHoaDon == null ||

    s.chenhLechGiaTriHoaDon == null
  ) {
    return (
      "Chưa đủ số liệu cùng giờ để so sánh " +
      "cả số hóa đơn và giá trị bình quân."
    );
  }

  const count = s.chenhLechHoaDon;

  const avg = s.chenhLechGiaTriHoaDon;

  let result =
    "Số hóa đơn " +
    pct(count) +

    ", giá trị hóa đơn bình quân " +
    pct(avg) +

    " so với cùng thời điểm.";

  if (count < -5 && avg >= -5) {
    result +=
      " Số hóa đơn thấp hơn là một yếu tố cần kiểm tra.";
  }

  else if (avg < -5 && count >= -5) {
    result +=
      " Giá trị mỗi hóa đơn thấp hơn là một yếu tố cần kiểm tra.";
  }

  else if (count < -5 && avg < -5) {
    result +=
      " Cả hai chỉ số đều thấp hơn mức tham chiếu.";
  }

  else if (count > 5 && avg > 5) {
    result +=
      " Cả số hóa đơn và giá trị bình quân đều tăng.";
  }

  return (
    result +
    " Đây là so sánh dữ liệu, không xác nhận nguyên nhân hoặc số khách."
  );
}

// ============================================
// CÂU HỎI GỢI Ý
// ============================================

const questions: {
  id: Question;
  text: string;
}[] = [
  {
    id: "revenue",
    text: "Hôm nay kinh doanh thế nào?",
  },
  {
    id: "drivers",
    text: "Doanh thu thay đổi từ đâu?",
  },
  {
    id: "peak",
    text: "Khung giờ nào nên chuẩn bị?",
  },
  {
    id: "estimate",
    text: "Cuối ngày dự kiến đạt bao nhiêu?",
  },
  {
    id: "branch",
    text: "Chi nhánh nào cần chú ý?",
  },
];

// ============================================
// MAIN PAGE
// ============================================

export default function AIPage() {

  const navigate = useNavigate();

  const [tab, setTab] =
    useState<Tab>("overview");

  const [branches, setBranches] =
    useState<Branch[]>([]);

  const [branch, setBranch] =
    useState("all");

  const [refresh, setRefresh] =
    useState(0);

  const [operation, setOperation] =
    useState<Operation | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  const [question, setQuestion] =
    useState<Question>("revenue");

  const [targets, setTargets] =
    useState<Record<string, string>>({});

  const [soNgay, setSoNgay] =
    useState("7");

  const [lichSu, setLichSu] =
    useState("90");

  const [forecast, setForecast] =
    useState<Forecast | null>(null);

  const [forecastKey, setForecastKey] =
    useState("");

  const [forecastError, setForecastError] =
    useState("");

  const [forecastLoading, setForecastLoading] =
    useState(false);

  const key = [
    branch,
    soNgay,
    lichSu,
    refresh,
  ].join(":");

  // ==========================================
  // TẢI DANH SÁCH CHI NHÁNH
  // ==========================================

  useEffect(() => {
    const controller = new AbortController();

    api.get<Branch[]>("/ChiNhanh", {
      signal: controller.signal,
    })

      .then(res => {
        if (
          !controller.signal.aborted &&
          Array.isArray(res.data)
        ) {
          setBranches(res.data);
        }
      })

      .catch(() => {
        // Lấy danh sách dự phòng từ API vận hành.
      });

    return () => controller.abort();

  }, [refresh]);

  // ==========================================
  // TẢI DỮ LIỆU AI VẬN HÀNH
  // ==========================================

  useEffect(() => {
    const controller = new AbortController();

    setLoading(true);
    setError("");
    setOperation(null);

    api.get<Operation>("/AI/van-hanh", {
      params:
        branch === "all"

          ? {}

          : {
              maChiNhanh: Number(branch),
            },

      signal: controller.signal,
    })

      .then(res => {
        if (controller.signal.aborted)
          return;

        if (
          !res.data?.tongQuan ||

          !Array.isArray(res.data.theoGio) ||

          !Array.isArray(res.data.chiNhanhs) ||

          !Array.isArray(res.data.lichSu14Ngay)
        ) {
          throw new Error(
            "Dữ liệu API không hợp lệ."
          );
        }

        setOperation(res.data);

        if (branch === "all") {

          setBranches(old => {
            const result = new Map(
              old.map(b => [
                b.maChiNhanh,
                b,
              ])
            );

            res.data.chiNhanhs.forEach(b =>
              result.set(
                b.maChiNhanh,
                b
              )
            );

            return [...result.values()];
          });
        }
      })

      .catch(error => {
        if (!controller.signal.aborted)
          setError(errorText(error));
      })

      .finally(() => {
        if (!controller.signal.aborted)
          setLoading(false);
      });

    return () => controller.abort();

  }, [branch, refresh]);

  // ==========================================
  // DỰ BÁO DÀI HẠN
  // ==========================================

  useEffect(() => {

    if (tab !== "forecast")
      return;

    const controller = new AbortController();

    setForecastLoading(true);
    setForecastError("");
    setForecast(null);
    setForecastKey(key);

    api.get<Forecast>(
      "/AI/du-bao-doanh-thu",
      {
        params: {
          soNgay: Number(soNgay),

          lichSu: Number(lichSu),

          ...(
            branch === "all"

              ? {}

              : {
                  maChiNhanh: Number(branch),
                }
          ),
        },

        signal: controller.signal,
      }
    )

      .then(res => {
        if (!controller.signal.aborted)
          setForecast(res.data);
      })

      .catch(error => {
        if (!controller.signal.aborted)
          setForecastError(errorText(error));
      })

      .finally(() => {
        if (!controller.signal.aborted)
          setForecastLoading(false);
      });

    return () => controller.abort();

  }, [
    tab,
    branch,
    soNgay,
    lichSu,
    refresh,
    key,
  ]);

  // ==========================================
  // DATA HIỂN THỊ
  // ==========================================

  const data =

    operation &&

    (operation.maChiNhanh ?? null) ===
      (
        branch === "all"
          ? null
          : Number(branch)
      )

      ? operation
      : null;

  const s = data?.tongQuan;

  const selected =
    branch === "all"

      ? "Toàn bộ chi nhánh"

      : branches.find(
          b =>
            String(b.maChiNhanh) === branch
        )?.tenChiNhanh || "Chi nhánh";

  const status = s
    ? assessment(s)
    : null;

  const targetKey =
    branch + ":" + (data?.ngay ?? "");

  const targetText =
    targets[targetKey] ?? "";

  const target =

    Number(targetText) > 0 &&

    Number.isFinite(Number(targetText))

      ? Number(targetText)
      : null;

  const progress = s && target

    ? Math.max(
        0,
        s.doanhThuHomNay /
          target *
          100
      )

    : null;

  const alerts = data?.chiNhanhs

    .filter(b =>

      b.trangThai &&

      b.tongQuan.chenhLechDoanhThu != null &&

      b.tongQuan.chenhLechDoanhThu <= -15 &&

      (b.tongQuan.soHoaDonThamChieu ?? 0) >= 3

    )

    .sort((a, b) =>

      (a.tongQuan.chenhLechDoanhThu ?? 0) -

      (b.tongQuan.chenhLechDoanhThu ?? 0)

    ) ?? [];

  function changeBranch(value: string) {
    setBranch(value);
    setOperation(null);
    setLoading(true);
    setError("");
  }

  function goToTab(
    value: Tab,
    section = "aiv-content"
  ) {
    setTab(value);

    window.requestAnimationFrame(() => {
      document
        .getElementById(section)
        ?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
    });
  }

  // ==========================================
  // HỎI ĐÁP AI
  // ==========================================

  function answer(): string {

    if (!s || !data)
      return "Đang chờ dữ liệu.";

    switch (question) {

      case "drivers":

        return driverText(s);

      case "peak":

        return s.gioCaoDiem == null

          ? "Chưa đủ lịch sử để xác định khung giờ cao điểm."

          : "Khung giờ " +
            hourVN(s.gioCaoDiem) +
            "–" +
            hourVN((s.gioCaoDiem + 1) % 24) +

            " có tổng doanh thu lịch sử cao nhất " +

            "trong nhóm ngày cùng thứ. " +

            "Hãy kiểm tra lịch làm việc và khả năng phục vụ.";

      case "estimate":

        return s.uocTinhCuoiNgay == null

          ? "Chưa đủ ngày tương đương để ước lượng."

          : "Ước tính doanh thu cuối ngày là " +

            vnd(s.uocTinhCuoiNgay) +

            ". Khoảng tham khảo từ " +

            vnd(s.uocTinhThap) +

            " đến " +

            vnd(s.uocTinhCao) +

            ". Kết quả không phải cam kết doanh thu.";

      case "branch":

        return alerts.length

          ? alerts

              .slice(0, 3)

              .map(b =>

                b.tenChiNhanh +
                ": " +
                pct(b.tongQuan.chenhLechDoanhThu)

              )

              .join("; ") +

            ". Đây là chênh lệch cùng giờ, không phải kết luận về chất lượng quản lý."

          : "Không có chi nhánh đang hoạt động nào thỏa điều kiện cảnh báo. Chi nhánh thiếu dữ liệu chưa được đánh giá.";

      default:

        return "Hôm nay đã thu " +

          vnd(s.doanhThuHomNay) +

          " từ " +

          num(s.soHoaDonHomNay) +

          " hóa đơn. " +

          (
            s.chenhLechDoanhThu == null

              ? "Chưa đủ cơ sở so sánh cùng giờ."

              : "So với mức tham chiếu cùng giờ: " +
                pct(s.chenhLechDoanhThu) +
                "."
          );
    }
  }

  // ==========================================
  // GIAO DIỆN
  // ==========================================

  return (

    <main className="aiv-page">

      {/* HEADER */}

      <header className="aiv-header">

        <div className="aiv-header-copy">

          <span className="aiv-brand">
            <Icon name="spark" />
            RestoRevenue AI
          </span>

          <h1>Trợ lý vận hành</h1>

          <p>
            Hiểu doanh thu hôm nay và biết
            việc nào cần làm tiếp theo.
          </p>

        </div>

        <div className="aiv-header-actions">

          <label className="aiv-select">

            <Icon name="building" />

            <select
              aria-label="Chi nhánh"
              value={branch}
              onChange={e =>
                changeBranch(e.target.value)}
            >

              <option value="all">
                Toàn bộ chi nhánh
              </option>

              {branches.map(b => (
                <option
                  key={b.maChiNhanh}
                  value={b.maChiNhanh}
                >
                  {b.tenChiNhanh}

                  {!b.trangThai
                    ? " (ngừng hoạt động)"
                    : ""}
                </option>
              ))}

            </select>

          </label>

          <button
            className="aiv-button primary"
            onClick={() =>
              setRefresh(n => n + 1)}
            disabled={
              loading ||
              (
                tab === "forecast" &&
                forecastLoading
              )
            }
          >
            <Icon name="refresh" />
            Cập nhật
          </button>

        </div>

      </header>

      {/* TABS */}

      <nav
        className="aiv-tabs"
        aria-label="Chức năng AI"
      >

        <button
          className={
            tab === "overview"
              ? "active"
              : ""
          }
          aria-pressed={tab === "overview"}
          onClick={() => setTab("overview")}
        >
          <Icon name="spark" />
          Tổng quan
        </button>

        <button
          className={
            tab === "data"
              ? "active"
              : ""
          }
          aria-pressed={tab === "data"}
          onClick={() => setTab("data")}
        >
          <Icon name="chart" />
          Phân tích dữ liệu
        </button>

        <button
          className={
            tab === "forecast"
              ? "active"
              : ""
          }
          aria-pressed={tab === "forecast"}
          onClick={() => setTab("forecast")}
        >
          <Icon name="target" />
          Dự báo & mô hình
        </button>

      </nav>

      <div
        id="aiv-content"
        className="aiv-content"
      >

        {/* ERROR */}

        {tab !== "forecast" && error && (

          <div
            className="aiv-error"
            role="alert"
          >

            <Icon name="alert" />

            <div>
              <strong>
                Không tải được phân tích
              </strong>

              <p>{error}</p>
            </div>

            <button
              className="aiv-button secondary"
              onClick={() =>
                setRefresh(n => n + 1)}
            >
              Thử lại
            </button>

          </div>

        )}

        {tab !== "forecast" && loading && (

          <Empty>

            <div className="aiv-spinner" />

            <strong>
              Đang phân tích hóa đơn đã thanh toán...
            </strong>

          </Empty>

        )}

        {/* ===================================
            TAB TỔNG QUAN
        =================================== */}

        {tab === "overview" &&
          !loading &&
          s &&
          data &&
          status && (

          <>

            <section className="aiv-hero">

              <div className="aiv-hero-main">

                <div className="aiv-hero-meta">

                  <span>
                    <Icon name="spark" />

                    Nhận định hôm nay
                  </span>

                  <span>
                    {dateVN(data.ngay)}

                    {" · "}

                    {data.capNhatLuc.slice(11, 16)}
                  </span>

                </div>

                <h2>{status.label}</h2>

                <p>{status.body}</p>

                <div className="aiv-hero-values">

                  <div>

                    <span>
                      Doanh thu đã thu
                    </span>

                    <strong>
                      {vnd(s.doanhThuHomNay)}
                    </strong>

                    <small>

                      {s.chenhLechDoanhThu == null

                        ? "Chưa đủ lịch sử so sánh"

                        : pct(s.chenhLechDoanhThu) +
                          " so với cùng giờ"}

                    </small>

                  </div>

                  <div>

                    <span>
                      Ước tính cuối ngày
                    </span>

                    <strong className="gold">
                      {vnd(s.uocTinhCuoiNgay)}
                    </strong>

                    <small>

                      {s.uocTinhThap != null

                        ? "Khoảng " +
                          compact(s.uocTinhThap) +
                          " – " +
                          compact(s.uocTinhCao) +
                          " đ"

                        : "Chưa đủ dữ liệu"}

                    </small>

                  </div>

                </div>

                <p className="aiv-hero-note">
                  Ước tính từ các ngày cùng thứ.
                  Khoảng tham khảo không phải
                  khoảng tin cậy thống kê.
                </p>

              </div>

              {/* MỤC TIÊU */}

              <div className="aiv-target">

                <div className="aiv-panel-head">

                  <div>
                    <h2>Mục tiêu hôm nay</h2>

                    <p>{selected}</p>
                  </div>

                  <span className="aiv-icon gold">
                    <Icon name="target" />
                  </span>

                </div>

                <label htmlFor="aiv-target-value">
                  Nhập mục tiêu doanh thu (đ)
                </label>

                <input
                  id="aiv-target-value"
                  type="number"
                  min="0"
                  step="100000"
                  placeholder="Ví dụ: 10000000"
                  value={targetText}
                  onChange={e =>
                    setTargets(prev => ({
                      ...prev,

                      [targetKey]:
                        e.target.value,
                    }))
                  }
                />

                {target && progress != null ? (

                  <>

                    <div className="aiv-target-progress">

                      <strong>
                        {num(progress)}%
                      </strong>

                      <small>
                        đã hoàn thành
                      </small>

                    </div>

                    <div
                      className="aiv-track"
                      role="progressbar"
                      aria-label="Tiến độ mục tiêu"
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={
                        Math.min(100, progress)
                      }
                    >

                      <i
                        style={{
                          width:
                            Math.min(100, progress) +
                            "%",
                        }}
                      />

                    </div>

                    <p className="aiv-target-result">

                      {progress >= 100

                        ? "Đã đạt mục tiêu!"

                        : "Còn " +
                          vnd(
                            Math.max(
                              0,

                              target -
                                s.doanhThuHomNay
                            )
                          ) +
                          " để đạt mục tiêu."}

                    </p>

                  </>

                ) : (

                  <p className="aiv-target-result">
                    Nhập mục tiêu để theo dõi
                    số tiền còn thiếu.
                  </p>

                )}

                <small className="aiv-note">
                  Mục tiêu lưu trong phiên mở trang,
                  không ghi vào database.
                </small>

              </div>

            </section>

            {/* THỐNG KÊ */}

            <div className="aiv-stats">

              <Stat
                title="Hóa đơn hôm nay"
                value={num(s.soHoaDonHomNay)}
                caption="So với cùng giờ"
                icon="receipt"
                change={s.chenhLechHoaDon}
              />

              <Stat
                title="Giá trị hóa đơn TB"
                value={vnd(s.hoaDonTrungBinh)}
                caption="So với cùng giờ"
                icon="wallet"
                change={s.chenhLechGiaTriHoaDon}
              />

              <Stat
                title="7 ngày đã kết thúc"
                value={vnd(s.doanhThu7Ngay)}
                caption="So với 7 ngày trước"
                icon="chart"
                change={s.tangTruong7Ngay}
              />

            </div>

            <div className="aiv-overview-grid">

              {/* ĐỀ XUẤT HÀNH ĐỘNG */}

              <section className="aiv-panel aiv-action-panel">

                <div className="aiv-panel-head">

                  <div>

                    <h2>Việc cần xem xét</h2>

                    <p>
                      Đề xuất hành động
                      dựa trên dữ liệu.
                    </p>

                  </div>

                  <span className="aiv-icon gold">
                    <Icon name="alert" />
                  </span>

                </div>

                <button
                  className="aiv-action"
                  onClick={() =>
                    goToTab("data", "aiv-drivers")}
                >

                  <span className="aiv-icon soft">
                    <Icon name="chart" />
                  </span>

                  <span>

                    <strong>
                      {s.chenhLechDoanhThu != null &&
                      s.chenhLechDoanhThu <= -15

                        ? "Kiểm tra doanh thu giảm"

                        : "Xem các yếu tố doanh thu"}
                    </strong>

                    <small>
                      {driverText(s)}
                    </small>

                  </span>

                  <Icon name="arrow" />

                </button>

                <button
                  className="aiv-action"
                  onClick={() =>
                    goToTab("data", "aiv-hours")}
                >

                  <span className="aiv-icon gold">
                    <Icon name="clock" />
                  </span>

                  <span>

                    <strong>

                      {s.gioCaoDiem == null

                        ? "Xem phân bố doanh thu"

                        : "Chuẩn bị trước " +
                          hourVN(s.gioCaoDiem)}

                    </strong>

                    <small>

                      {s.gioCaoDiem == null

                        ? "Chưa đủ lịch sử khung giờ cao điểm."

                        : "Khung giờ có doanh thu lịch sử cao nhất trong nhóm ngày cùng thứ."}

                    </small>

                  </span>

                  <Icon name="arrow" />

                </button>

                {alerts.length > 0 && (

                  <button
                    className="aiv-action warning"
                    onClick={() =>
                      goToTab("data", "aiv-branches")}
                  >

                    <span className="aiv-icon gold">
                      <Icon name="alert" />
                    </span>

                    <span>

                      <strong>
                        {alerts.length} chi nhánh
                        thấp hơn tham chiếu
                      </strong>

                      <small>
                        {alerts[0].tenChiNhanh}

                        {": "}

                        {pct(
                          alerts[0].tongQuan
                            .chenhLechDoanhThu
                        )}

                        {" cùng giờ."}
                      </small>

                    </span>

                    <Icon name="arrow" />

                  </button>

                )}

                <button
                  className="aiv-action"
                  onClick={() =>
                    goToTab("forecast")}
                >

                  <span className="aiv-icon soft">
                    <Icon name="target" />
                  </span>

                  <span>

                    <strong>
                      Chuẩn bị kế hoạch
                      những ngày tới
                    </strong>

                    <small>
                      Xem dự báo 7, 14 hoặc 30 ngày
                      và sai số mô hình.
                    </small>

                  </span>

                  <Icon name="arrow" />

                </button>

              </section>

              {/* Resto AI */}

              <section className="aiv-panel aiv-assistant">

                <div className="aiv-panel-head">

                  <div className="aiv-assistant-title">

                    <span className="aiv-icon dark">
                      <Icon name="spark" />
                    </span>

                    <div>

                      <h2>Hỏi nhanh Resto AI</h2>

                      <p>
                        Trả lời theo dữ liệu thực tế
                      </p>

                    </div>

                  </div>

                </div>

                <div className="aiv-question-list">

                  {questions.map(q => (

                    <button
                      key={q.id}

                      className={
                        question === q.id
                          ? "selected"
                          : ""
                      }

                      aria-pressed={
                        question === q.id
                      }

                      onClick={() =>
                        setQuestion(q.id)}
                    >

                      {q.text}

                    </button>

                  ))}

                </div>

                <div
                  className="aiv-answer"
                  aria-live="polite"
                >

                  <span>
                    <Icon name="spark" />
                    Phân tích
                  </span>

                  <p>{answer()}</p>

                </div>

                <p className="aiv-note">
                  Hỏi đáp theo quy tắc có sẵn,
                  chưa kết nối mô hình ngôn ngữ.
                </p>

              </section>

            </div>

            <HourChart
              hours={data.theoGio}
              update={data.capNhatLuc}
            />

          </>

        )}

        {/* ===================================
            TAB PHÂN TÍCH DỮ LIỆU
        =================================== */}

        {tab === "data" &&
          !loading &&
          s &&
          data && (

          <>

            <section
              className="aiv-panel"
              id="aiv-drivers"
            >

              <div className="aiv-panel-head">

                <div>

                  <h2>Điều gì đang thay đổi?</h2>

                  <p>
                    So sánh cùng thời điểm,
                    không so ngày chưa kết thúc
                    với cả ngày.
                  </p>

                </div>

              </div>

              <div className="aiv-table-scroll">

                <table className="aiv-table">

                  <thead>

                    <tr>
                      <th>Chỉ số</th>
                      <th>Hôm nay</th>
                      <th>Tham chiếu</th>
                      <th>Chênh lệch</th>
                    </tr>

                  </thead>

                  <tbody>

                    <tr>

                      <td>Doanh thu</td>

                      <td>
                        {vnd(s.doanhThuHomNay)}
                      </td>

                      <td>
                        {vnd(s.doanhThuThamChieu)}
                      </td>

                      <td>
                        <Change
                          value={s.chenhLechDoanhThu}
                        />
                      </td>

                    </tr>

                    <tr>

                      <td>Số hóa đơn</td>

                      <td>
                        {num(s.soHoaDonHomNay)}
                      </td>

                      <td>
                        {num(s.soHoaDonThamChieu)}
                      </td>

                      <td>
                        <Change
                          value={s.chenhLechHoaDon}
                        />
                      </td>

                    </tr>

                    <tr>

                      <td>
                        Giá trị hóa đơn trung bình
                      </td>

                      <td>
                        {vnd(s.hoaDonTrungBinh)}
                      </td>

                      <td>
                        {vnd(s.hoaDonTrungBinhThamChieu)}
                      </td>

                      <td>
                        <Change
                          value={s.chenhLechGiaTriHoaDon}
                        />
                      </td>

                    </tr>

                    <tr>

                      <td>
                        7 ngày đã kết thúc
                      </td>

                      <td>
                        {vnd(s.doanhThu7Ngay)}
                      </td>

                      <td>
                        {vnd(s.doanhThu7NgayTruoc)}
                      </td>

                      <td>
                        <Change
                          value={s.tangTruong7Ngay}
                        />
                      </td>

                    </tr>

                  </tbody>

                </table>

              </div>

              <p className="aiv-analysis-note">
                {driverText(s)}
              </p>

            </section>

            <HourChart
              hours={data.theoGio}
              update={data.capNhatLuc}
            />

            {/* PHÂN TÍCH CHI NHÁNH */}

            <section
              className="aiv-panel"
              id="aiv-branches"
            >

              <div className="aiv-panel-head">

                <div>
                  <h2>Hiệu quả theo chi nhánh</h2>

                  <p>
                    Cảnh báo nếu doanh thu cùng giờ
                    giảm ít nhất 15% và mức tham chiếu
                    có từ 3 hóa đơn.
                  </p>
                </div>

              </div>

              <div className="aiv-table-scroll">

                <table className="aiv-table">

                  <thead>

                    <tr>
                      <th>Chi nhánh</th>
                      <th>Đã thu hôm nay</th>
                      <th>Tham chiếu cùng giờ</th>
                      <th>Chênh lệch</th>
                      <th>Ước tính cuối ngày</th>
                      <th>Thao tác</th>
                    </tr>

                  </thead>

                  <tbody>

                    {data.chiNhanhs.map(b => (

                      <tr key={b.maChiNhanh}>

                        <td>

                          <strong>
                            {b.tenChiNhanh}
                          </strong>

                          {!b.trangThai && (
                            <small className="aiv-subtext">
                              Ngừng hoạt động
                            </small>
                          )}

                        </td>

                        <td>
                          {vnd(
                            b.tongQuan.doanhThuHomNay
                          )}
                        </td>

                        <td>
                          {vnd(
                            b.tongQuan.doanhThuThamChieu
                          )}
                        </td>

                        <td>

                          <Change
                            value={
                              b.tongQuan
                                .chenhLechDoanhThu
                            }
                          />

                        </td>

                        <td>
                          {vnd(
                            b.tongQuan.uocTinhCuoiNgay
                          )}
                        </td>

                        <td>

                          <button
                            className="aiv-text-button"

                            disabled={
                              branch ===
                              String(b.maChiNhanh)
                            }

                            onClick={() =>
                              changeBranch(
                                String(b.maChiNhanh)
                              )
                            }
                          >

                            Xem riêng

                            <Icon name="arrow" />

                          </button>

                        </td>

                      </tr>

                    ))}

                  </tbody>

                </table>

              </div>

            </section>

            {/* LỊCH SỬ 14 NGÀY */}

            <section className="aiv-panel">

              <div className="aiv-panel-head">

                <div>

                  <h2>14 ngày gần nhất</h2>

                  <p>
                    Chỉ sử dụng các ngày đã kết thúc.
                  </p>

                </div>

              </div>

              <DayChart
                days={data.lichSu14Ngay

                  .filter(
                    (
                      d
                    ): d is Day & {
                      doanhThu: number;
                    } =>
                      d.doanhThu != null
                  )

                  .map(d => ({
                    ngay: d.ngay,

                    giaTri: d.doanhThu,
                  }))}
              />

              <details className="aiv-details">

                <summary>
                  Xem hóa đơn từng ngày
                </summary>

                <div className="aiv-table-scroll">

                  <table className="aiv-table">

                    <thead>

                      <tr>
                        <th>Ngày</th>
                        <th>Doanh thu</th>
                        <th>Hóa đơn</th>
                      </tr>

                    </thead>

                    <tbody>

                      {data.lichSu14Ngay.map(d => (

                        <tr key={d.ngay}>

                          <td>
                            {dateVN(d.ngay)}
                          </td>

                          <td>
                            {vnd(d.doanhThu)}
                          </td>

                          <td>
                            {num(d.soHoaDon)}
                          </td>

                        </tr>

                      ))}

                    </tbody>

                  </table>

                </div>

              </details>

              <p className="aiv-note">
                Ngày trước hóa đơn đầu tiên không
                có dữ liệu sẽ hiển thị dấu —.
                Các ngày sau đó không ghi nhận
                hóa đơn được tính bằng 0.
                Chưa phân biệt ngày nghỉ
                với ngày thiếu dữ liệu.
              </p>

            </section>

          </>

        )}

        {/* ===================================
            TAB DỰ BÁO VÀ MÔ HÌNH
        =================================== */}

        {tab === "forecast" && (

          <>

            <section className="aiv-panel">

              <div className="aiv-panel-head">

                <div>

                  <h2>Dự báo doanh thu</h2>

                  <p>
                    {selected}

                    {" · "}

                    ForecastService hiện tại
                  </p>

                </div>

                <div className="aiv-forecast-filters">

                  <label>

                    Thời hạn

                    <select
                      value={soNgay}
                      onChange={e =>
                        setSoNgay(e.target.value)}
                    >

                      {[7, 14, 30].map(n => (

                        <option
                          key={n}
                          value={String(n)}
                        >

                          {n} ngày

                        </option>

                      ))}

                    </select>

                  </label>

                  <label>

                    Dữ liệu lịch sử

                    <select
                      value={lichSu}
                      onChange={e =>
                        setLichSu(e.target.value)}
                    >

                      {[90, 180, 365].map(n => (

                        <option
                          key={n}
                          value={String(n)}
                        >

                          {n} ngày

                        </option>

                      ))}

                    </select>

                  </label>

                </div>

              </div>

              {forecastLoading ||
              forecastKey !== key ? (

                <Empty>
                  <div className="aiv-spinner" />

                  Đang chạy mô hình dự báo...
                </Empty>

              ) : forecastError ? (

                <div
                  className="aiv-error"
                  role="alert"
                >

                  {forecastError}

                  <button
                    className="aiv-button secondary"
                    onClick={() =>
                      setRefresh(n => n + 1)}
                  >
                    Thử lại
                  </button>

                </div>

              ) : !forecast?.duDuLieu ? (

                <Empty>

                  <Icon name="chart" />

                  <strong>
                    {forecast?.message ||
                      "Chưa có kết quả dự báo."}
                  </strong>

                  <span>
                    {num(forecast?.soNgayLichSu)}
                    {" ngày lịch sử · "}
                    {num(forecast?.soNgayCoDoanhThu)}
                    {" ngày có doanh thu"}
                  </span>

                </Empty>

              ) : (

                <>

                  <div className="aiv-stats forecast">

                    <Stat
                      title="Tổng doanh thu dự báo"
                      value={vnd(
                        forecast.tongDoanhThuDuBao
                      )}
                      caption={soNgay + " ngày"}
                      icon="wallet"
                    />

                    <Stat
                      title="Bình quân mỗi ngày"
                      value={vnd(
                        forecast.doanhThuTrungBinhDuBao
                      )}
                      caption="Dự báo"
                      icon="chart"
                    />

                    <Stat
                      title="Ngày dự kiến cao nhất"
                      value={dateVN(
                        forecast.ngayCaoNhat?.ngay
                      )}
                      caption={vnd(
                        forecast.ngayCaoNhat?.giaTri
                      )}
                      icon="target"
                    />

                  </div>

                  <DayChart
                    days={forecast.duBao ?? []}
                  />

                  <p className="aiv-note">
                    Dự báo là ước lượng,
                    chưa tính đầy đủ ngày lễ,
                    khuyến mãi hoặc sự kiện.
                    Không sử dụng làm căn cứ
                    duy nhất để nhập hàng
                    hoặc điều chỉnh nhân sự.
                  </p>

                  <details className="aiv-details">

                    <summary>
                      Doanh thu lịch sử
                      và mẫu theo thứ
                    </summary>

                    <DayChart
                      days={
                        (forecast.lichSu ?? [])
                          .slice(-14)
                      }
                    />

                    <div className="aiv-table-scroll">

                      <table className="aiv-table">

                        <thead>

                          <tr>
                            <th>Thứ</th>
                            <th>Doanh thu trung bình</th>
                            <th>Số ngày</th>
                          </tr>

                        </thead>

                        <tbody>

                          {(forecast.theoThu ?? [])

                            .slice()

                            .sort((a, b) =>
                              ((a.thu + 6) % 7) -
                              ((b.thu + 6) % 7)
                            )

                            .map(d => (

                              <tr key={d.thu}>

                                <td>
                                  {
                                    [
                                      "Chủ nhật",
                                      "Thứ hai",
                                      "Thứ ba",
                                      "Thứ tư",
                                      "Thứ năm",
                                      "Thứ sáu",
                                      "Thứ bảy",
                                    ][d.thu] ?? d.thu
                                  }
                                </td>

                                <td>
                                  {vnd(
                                    d.doanhThuTrungBinh
                                  )}
                                </td>

                                <td>
                                  {num(d.soNgay)}
                                </td>

                              </tr>

                            ))}

                        </tbody>

                      </table>

                    </div>

                  </details>

                </>

              )}

            </section>

            {/* SO SÁNH MÔ HÌNH */}

            {forecastKey === key &&
              !forecastLoading &&
              forecast?.duDuLieu && (

              <section className="aiv-panel">

                <div className="aiv-panel-head">

                  <div>

                    <h2>Kiểm tra mô hình</h2>

                    <p>
                      Đánh giá trên dữ liệu kiểm thử,
                      không phải xác suất dự báo đúng.
                    </p>

                  </div>

                </div>

                <div className="aiv-model-selected">

                  <span>
                    Mô hình được chọn
                  </span>

                  <strong>
                    {forecast.moHinh || "—"}
                  </strong>

                  <span>

                    WAPE: {

                      forecast.danhGia?.wape != null

                        ? num(
                            forecast.danhGia.wape
                          ) + "%"

                        : "—"

                    }

                    {" · "}

                    {num(
                      forecast.danhGia?.soNgayKiemThu
                    )}

                    {" ngày kiểm thử"}

                  </span>

                </div>

                <div className="aiv-table-scroll">

                  <table className="aiv-table">

                    <thead>

                      <tr>
                        <th>Mô hình</th>
                        <th>MAE</th>
                        <th>RMSE</th>
                        <th>WAPE</th>
                        <th>Kiểm thử</th>
                      </tr>

                    </thead>

                    <tbody>

                      {(forecast.soSanhMoHinh ?? [])

                        .map(m => (

                          <tr key={m.maMoHinh}>

                            <td>

                              {m.tenMoHinh}

                              {m.totNhat && (

                                <small className="aiv-subtext selected-model">

                                  Được chọn

                                </small>

                              )}

                            </td>

                            <td>
                              {vnd(m.mae)}
                            </td>

                            <td>
                              {vnd(m.rmse)}
                            </td>

                            <td>
                              {m.wape == null

                                ? "—"

                                : num(m.wape) + "%"}
                            </td>

                            <td>
                              {num(m.soNgayKiemThu)}
                              {" ngày"}
                            </td>

                          </tr>

                        ))}

                    </tbody>

                  </table>

                </div>

                {(forecast.khuyenNghi ?? []).length > 0 && (

                  <details className="aiv-details">

                    <summary>
                      Khuyến nghị và lưu ý của mô hình
                    </summary>

                    <ul>

                      {forecast.khuyenNghi?.map(
                        (item, index) => (

                          <li key={index}>
                            {item}
                          </li>

                        )
                      )}

                    </ul>

                  </details>

                )}

              </section>

            )}

          </>

        )}

      </div>

      {/* =====================================
          TRUY CẬP NHANH CÔNG VIỆC
      ===================================== */}

      <section className="aiv-shortcuts">

        <h2>Đi tới công việc</h2>

        <div>

          <button
            onClick={() =>
              navigate("/nhan-vien")}
          >

            <span className="aiv-icon soft">
              <Icon name="users" />
            </span>

            <strong>
              Nhân viên & chấm công
            </strong>

            <Icon name="arrow" />

          </button>

          <button
            onClick={() =>
              navigate("/bang-luong")}
          >

            <span className="aiv-icon soft">
              <Icon name="wallet" />
            </span>

            <strong>
              Bảng lương
            </strong>

            <Icon name="arrow" />

          </button>

          <button
            onClick={() =>
              navigate("/du-bao-nguyen-lieu")}
          >

            <span className="aiv-icon soft">
              <Icon name="box" />
            </span>

            <strong>
              Dự báo nguyên liệu
            </strong>

            <Icon name="arrow" />

          </button>

        </div>

      </section>

      <footer className="aiv-footer">

        <span>
          Chỉ tính hóa đơn đã thanh toán.
          Dữ liệu theo giờ Việt Nam.
        </span>

        <span>
          RestoRevenue AI
        </span>

      </footer>

    </main>

  );
}