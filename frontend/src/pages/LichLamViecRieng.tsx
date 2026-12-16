import DangKyCaTuan from "./DangKyCaTuan";
import { useEffect, useState, type ReactNode } from "react";
import { useSearchParams } from "react-router-dom";
import axios from "axios";
import api from "../services/api";
import "./LichLamViecRieng.css";

type Props = {
  editor: ReactNode;
};

type NhanVien = {
  maNhanVien: number;
  hoTen: string;
};

type LichCa = {
  maNhanVien: number;
  batDau: string;
  ketThuc: string;
};

type LichTuan = {
  tuanBatDau: string;
  maNhanVien: number;
  quanLy: boolean;
  daCongBo: boolean;
  nhanViens: NhanVien[];
  lichChinhThuc: LichCa[];
};

const CA = [
  {
    ma: "A1",
    ten: "Ca sáng",
    batDau: "08:30",
    ketThuc: "12:00",
    gio: 3.5,
  },
  {
    ma: "A2",
    ten: "Ca chiều",
    batDau: "12:00",
    ketThuc: "17:00",
    gio: 5,
  },
  {
    ma: "A3",
    ten: "Ca tối",
    batDau: "17:00",
    ketThuc: "22:30",
    gio: 5.5,
  },
];

const THU = [
  "Thứ hai",
  "Thứ ba",
  "Thứ tư",
  "Thứ năm",
  "Thứ sáu",
  "Thứ bảy",
  "Chủ nhật",
];

function homNay() {
  return new Date(Date.now() + 7 * 3600000)
    .toISOString()
    .slice(0, 10);
}

function congNgay(ngay: string, soNgay: number) {
  const date = new Date(ngay + "T00:00:00Z");

  date.setUTCDate(date.getUTCDate() + soNgay);

  return date.toISOString().slice(0, 10);
}

function dauTuan() {
  const date = new Date(homNay() + "T00:00:00Z");
  const thu = date.getUTCDay();

  return congNgay(homNay(), -((thu + 6) % 7));
}

function formatNgay(value: string) {
  return value
    .slice(0, 10)
    .split("-")
    .reverse()
    .join("/");
}

function laQuanLy() {
  try {
    const user = JSON.parse(
      localStorage.getItem("user") || "{}"
    );

    return user.vaiTro === "QuanLyChiNhanh";
  } catch {
    return false;
  }
}

function getError(error: unknown) {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.message;

    if (typeof message === "string") {
      return message;
    }

    if (error.response) {
      return `Không tải được lịch. Lỗi API ${error.response.status}.`;
    }
  }

  return "Không kết nối được máy chủ.";
}

export default function LichLamViecRieng({
  editor,
}: Props) {
  const [params, setParams] = useSearchParams();

  const cheDo = params.get("cheDo") === "thao-tac"
    ? "thao-tac"
    : "chinh-thuc";

  const [tuan, setTuan] = useState(dauTuan);
  const [data, setData] = useState<LichTuan | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);

  const quanLy = data?.quanLy ?? laQuanLy();

  useEffect(() => {
    if (cheDo !== "chinh-thuc") {
      return;
    }

    const controller = new AbortController();

    setLoading(true);
    setError("");
    setData(null);

    api
      .get<LichTuan>("/LichLamViecTuan", {
        params: {
          tuanBatDau: tuan,
        },
        signal: controller.signal,
      })
      .then((response) => {
        if (!controller.signal.aborted) {
          setData(response.data);
        }
      })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) {
          setError(getError(err));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [tuan, refresh, cheDo]);

  function chuyenCheDo(
    mode: "chinh-thuc" | "thao-tac"
  ) {
    if (mode === cheDo) {
      return;
    }

    if (
      cheDo === "thao-tac" &&
      !window.confirm(
        "Chuyển màn hình? Những thay đổi chưa lưu có thể bị mất."
      )
    ) {
      return;
    }

    const next = new URLSearchParams(params);

    next.set("tab", "lich");
    next.set("cheDo", mode);
    next.delete("ref");

    setParams(next);
  }

  const ngayTrongTuan = Array.from(
    { length: 7 },
    (_, index) => congNgay(tuan, index)
  );

  const lich = data?.lichChinhThuc || [];

  const danhSachLich = quanLy
    ? lich
    : lich.filter(
        (item) => item.maNhanVien === data?.maNhanVien
      );

  function caTrongO(
    ngay: string,
    batDau: string,
    ketThuc: string
  ) {
    return danhSachLich.filter(
      (item) =>
        item.batDau.slice(0, 10) === ngay &&
        item.batDau.slice(11, 16) === batDau &&
        item.ketThuc.slice(11, 16) === ketThuc
    );
  }

  function tenNhanVien(id: number) {
    return (
      data?.nhanViens?.find(
        (item) => item.maNhanVien === id
      )?.hoTen || `NV-${id}`
    );
  }

  const caHopLe = danhSachLich.filter((item) =>
    CA.some(
      (ca) =>
        item.batDau.slice(11, 16) === ca.batDau &&
        item.ketThuc.slice(11, 16) === ca.ketThuc
    )
  );

  const tongGio = caHopLe.reduce((total, item) => {
    const ca = CA.find(
      (entry) =>
        entry.batDau === item.batDau.slice(11, 16)
    );

    return total + (ca?.gio || 0);
  }, 0);

  return (
    <div className="rrw">

      {/* MENU HAI MÀN HÌNH RIÊNG */}

      <nav className="rrw-navigation">

        <button
          type="button"
          className={
            cheDo === "chinh-thuc" ? "active" : ""
          }
          onClick={() => chuyenCheDo("chinh-thuc")}
        >
          <span className="rrw-nav-icon">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
            >
              <rect
                x="3" y="5"
                width="18" height="16"
                rx="3"
              />
              <path d="M7 3v5M17 3v5M3 11h18M8 15h3M14 15h3" />
            </svg>
          </span>

          <span>
            <strong>Lịch làm việc</strong>
            <small>Xem lịch chính thức</small>
          </span>

        </button>

        <button
          type="button"
          className={
            cheDo === "thao-tac" ? "active" : ""
          }
          onClick={() => chuyenCheDo("thao-tac")}
        >

          <span className="rrw-nav-icon">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
            >
              <rect
                x="4" y="4"
                width="16" height="17"
                rx="3"
              />
              <path d="M9 3h6M8 12l3 3 5-5" />
            </svg>
          </span>

          <span>
            <strong>
              {quanLy
                ? "Xếp lịch & công bố"
                : "Đăng ký ca làm"}
            </strong>

            <small>
              {quanLy
                ? "Phân công nhân viên vào Chủ nhật"
                : "Đăng ký từ thứ Hai đến thứ Bảy"}
            </small>
          </span>

        </button>
      </nav>

      {cheDo === "thao-tac" ? (

        <section className="rrw-editor">
    {quanLy ? editor : <DangKyCaTuan />}
</section>

      ) : (

        <section className="rrw-official">

          <div className="rrw-banner">
            <div>
              <h3>Lịch làm việc chính thức</h3>
              <p>
                {formatNgay(tuan)} –{" "}
                {formatNgay(congNgay(tuan, 6))}
              </p>
            </div>

            {data && (
              <span className={
                data.daCongBo
                  ? "rrw-status published"
                  : "rrw-status pending"
              }>
                {data.daCongBo
                  ? "Đã công bố"
                  : "Chưa công bố"}
              </span>
            )}
          </div>

          <div className="rrw-stats">

            <article>
              <span>
                {quanLy
                  ? "Lượt phân công"
                  : "Số ca làm"}
              </span>
              <strong>
                {loading ? "—" : caHopLe.length}
              </strong>
            </article>

            <article>
              <span>Tổng giờ theo lịch</span>
              <strong>
                {loading ? "—" : `${tongGio}h`}
              </strong>
            </article>

            <article>
              <span>Ngày có lịch</span>
              <strong>
                {loading
                  ? "—"
                  : new Set(
                      caHopLe.map(
                        (item) => item.batDau.slice(0, 10)
                      )
                    ).size}
                /7
              </strong>
            </article>

          </div>

          <div className="rrw-toolbar">

            <div className="rrw-week-control">
              <button
                type="button"
                aria-label="Tuần trước"
                onClick={() => setTuan(congNgay(tuan, -7))}
              >
                ‹
              </button>

              <strong>
                {formatNgay(tuan).slice(0, 5)}
                {" – "}
                {formatNgay(congNgay(tuan, 6))}
              </strong>

              <button
                type="button"
                aria-label="Tuần sau"
                onClick={() => setTuan(congNgay(tuan, 7))}
              >
                ›
              </button>
            </div>

            <div className="rrw-quick-control">
              <button
                type="button"
                onClick={() => setTuan(dauTuan())}
              >
                Tuần này
              </button>

              <button
                type="button"
                onClick={() =>
                  setTuan(congNgay(dauTuan(), 7))
                }
              >
                Tuần sau
              </button>

              <button
                type="button"
                onClick={() => setRefresh((prev) => prev + 1)}
              >
                Làm mới
              </button>
            </div>

          </div>

          {error && (
            <div className="rrw-error" role="alert">
              {error}
            </div>
          )}

          {loading && (
            <p className="rrw-message">
              Đang tải lịch làm việc...
            </p>
          )}

          {data && !data.daCongBo && (
            <p className="rrw-message">
              Quản lý chưa công bố lịch của tuần này.
            </p>
          )}

          {data && (
            <div className="rrw-table-scroll">
              <table className="rrw-table">

                <thead>
                  <tr>
                    <th scope="col">Ca làm</th>

                    {ngayTrongTuan.map((ngay, index) => (
                      <th
                        key={ngay}
                        scope="col"
                        className={
                          ngay === homNay()
                            ? "rrw-today"
                            : ""
                        }
                      >
                        <strong>{THU[index]}</strong>

                        <span>
                          {formatNgay(ngay).slice(0, 5)}
                        </span>
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {CA.map((ca) => (
                    <tr key={ca.ma}>

                      <th className="rrw-shift" scope="row">
                        <b>{ca.ma}</b>
                        <strong>{ca.ten}</strong>
                        <small>
                          {ca.batDau} – {ca.ketThuc}
                        </small>
                      </th>

                      {ngayTrongTuan.map((ngay) => {
                        const rows = caTrongO(
                          ngay,
                          ca.batDau,
                          ca.ketThuc
                        );

                        return (
                          <td key={ngay}>
                            {rows.length > 0 ? (
                              <div className="rrw-assigned">

                                {quanLy ? (
                                  rows.map((row) => (
                                    <span key={row.maNhanVien}>
                                      {tenNhanVien(row.maNhanVien)}
                                    </span>
                                  ))
                                ) : (
                                  <>
                                    <strong>✓ Đi làm</strong>
                                    <small>{ca.gio} giờ</small>
                                  </>
                                )}

                              </div>
                            ) : (
                              <div className="rrw-empty">
                                —
                              </div>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>

              </table>
            </div>
          )}

          {data && danhSachLich.length > caHopLe.length && (
            <p className="rrw-message">
              Có lịch ngoài ba khung ca cố định A1, A2, A3.
              Hãy kiểm tra lại dữ liệu phân công.
            </p>
          )}

          <div className="rrw-legend">
            <span>
              <i className="rrw-dot" />
              Được phân công
            </span>

            <span>— Không có ca</span>
          </div>

        </section>
      )}
    </div>
  );
}