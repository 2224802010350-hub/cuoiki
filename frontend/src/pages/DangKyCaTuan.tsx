import { useEffect, useState } from "react";
import axios from "axios";
import api from "../services/api";
import "./DangKyCaTuan.css";

type CaChon = {
  ngay: string;
  maCa: string;
};

type DangKyResponse = {
  tuanBatDau: string;
  tuanKetThuc: string;
  hanDangKy: string;
  duocDangKy: boolean;
  daGui: boolean;
  ngayGui: string | null;
  caDaChon: CaChon[];
};

const CA = [
  {
    ma: "A1",
    ten: "Ca sáng",
    gio: "08:30 – 12:00",
    soGio: 3.5,
  },
  {
    ma: "A2",
    ten: "Ca chiều",
    gio: "12:00 – 17:00",
    soGio: 5,
  },
  {
    ma: "A3",
    ten: "Ca tối",
    gio: "17:00 – 22:30",
    soGio: 5.5,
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

function congNgay(value: string, days: number) {
  const date = new Date(value + "T00:00:00Z");

  date.setUTCDate(date.getUTCDate() + days);

  return date.toISOString().slice(0, 10);
}

function formatNgay(value: string) {
  return value
    .slice(0, 10)
    .split("-")
    .reverse()
    .join("/");
}

function getError(error: unknown) {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.message;

    if (typeof message === "string") {
      return message;
    }

    if (error.response) {
      return `Lỗi API: ${error.response.status}`;
    }
  }

  return "Không kết nối được máy chủ.";
}

export default function DangKyCaTuan() {
  const [data, setData] =
    useState<DangKyResponse | null>(null);

  const [selected, setSelected] =
    useState<CaChon[]>([]);

  const [loading, setLoading] = useState(true);

  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");

  const [success, setSuccess] = useState("");

  const [reload, setReload] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    setLoading(true);
    setError("");

    api
      .get<DangKyResponse>("/DangKyCaTuan", {
        signal: controller.signal,
      })
      .then((response) => {
        if (controller.signal.aborted) {
          return;
        }

        setData(response.data);

        setSelected(
          response.data.caDaChon || []
        );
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
  }, [reload]);

  function daChon(ngay: string, maCa: string) {
    return selected.some(
      (item) =>
        item.ngay === ngay &&
        item.maCa === maCa
    );
  }

  function toggleCa(ngay: string, maCa: string) {
    if (
      !data?.duocDangKy ||
      saving
    ) {
      return;
    }

    setSuccess("");
    setError("");

    setSelected((previous) => {
      const exists = previous.some(
        (item) =>
          item.ngay === ngay &&
          item.maCa === maCa
      );

      if (exists) {
        return previous.filter(
          (item) =>
            item.ngay !== ngay ||
            item.maCa !== maCa
        );
      }

      return [...previous, { ngay, maCa }];
    });
  }

  async function guiDangKy() {
    if (
      !data ||
      !data.duocDangKy ||
      saving ||
      loading
    ) {
      return;
    }

    if (
      selected.length === 0 &&
      !window.confirm(
        "Bạn xác nhận không thể làm ca nào trong tuần sau?"
      )
    ) {
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      await api.put("/DangKyCaTuan", {
        tuanBatDau: data.tuanBatDau,
        caDaChon: selected,
      });

      setSuccess(
        "Đã gửi đăng ký lịch làm việc thành công."
      );

      setReload((previous) => previous + 1);

    } catch (err) {
      setError(getError(err));
    } finally {
      setSaving(false);
    }
  }

  const tongGio = selected.reduce(
    (total, item) => {
      const ca = CA.find(
        (entry) => entry.ma === item.maCa
      );

      return total + (ca?.soGio || 0);
    },
    0
  );

  if (loading) {
    return (
      <div className="rrdk-loading">
        Đang tải bảng đăng ký...
      </div>
    );
  }

  if (!data) {
    return (
      <div className="rrdk-error" role="alert">
        {error || "Không tải được lịch."}

        <button
          type="button"
          onClick={() => setReload((n) => n + 1)}
        >
          Thử lại
        </button>
      </div>
    );
  }

  const ngayTrongTuan = Array.from(
    { length: 7 },
    (_, index) =>
      congNgay(data.tuanBatDau, index)
  );

  const daThayDoi =
    selected.length !== data.caDaChon.length ||
    selected.some(
      (item) =>
        !data.caDaChon.some(
          (saved) =>
            saved.ngay === item.ngay &&
            saved.maCa === item.maCa
        )
    );

  return (
    <div className="rrdk">

      <header className="rrdk-header">

        <div>
          <h3>
            {formatNgay(data.tuanBatDau)}
            {" – "}
            {formatNgay(data.tuanKetThuc)}
          </h3>

          <p>
            Hạn đăng ký: 23:59 ngày{" "}
            {formatNgay(data.hanDangKy)}
          </p>
        </div>

        <span className={
          "rrdk-status " + (
            !data.duocDangKy
              ? "locked"
              : data.daGui && !daThayDoi
                ? "saved"
                : "open"
          )
        }>
          {!data.duocDangKy
            ? "Đã khóa"
            : data.daGui && !daThayDoi
              ? "Đã gửi đăng ký"
              : "Đang mở đăng ký"}
        </span>

      </header>

      {error && (
        <div className="rrdk-error" role="alert">
          {error}
        </div>
      )}

      {success && (
        <div className="rrdk-success" role="status">
          {success}
        </div>
      )}

      <div className="rrdk-scroll">
        <table className="rrdk-table">

          <thead>
            <tr>
              <th scope="col">Ca làm</th>

              {ngayTrongTuan.map((ngay, index) => (
                <th key={ngay} scope="col">
                  <strong>{THU[index]}</strong>

                  <small>
                    {formatNgay(ngay).slice(0, 5)}
                  </small>
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {CA.map((ca) => (
              <tr key={ca.ma}>

                <th
                  scope="row"
                  className="rrdk-shift"
                >
                  <b>{ca.ma}</b>
                  <strong>{ca.ten}</strong>
                  <small>{ca.gio}</small>
                </th>

                {ngayTrongTuan.map((ngay) => {
                  const checked = daChon(
                    ngay,
                    ca.ma
                  );

                  return (
                    <td key={ngay}>
                      <button
                        type="button"
                        aria-pressed={checked}
                        aria-label={`${formatNgay(ngay)} ${ca.ma}`}
                        disabled={
                          !data.duocDangKy ||
                          saving
                        }
                        className={
                          checked
                            ? "rrdk-cell selected"
                            : "rrdk-cell"
                        }
                        onClick={() =>
                          toggleCa(ngay, ca.ma)
                        }
                      >
                        <span>
                          {checked ? "✓" : "+"}
                        </span>
                      </button>
                    </td>
                  );
                })}

              </tr>
            ))}
          </tbody>

        </table>
      </div>

      <footer className="rrdk-footer">

        <div className="rrdk-summary">
          <strong>{selected.length} ca</strong>
          <span className="rrdk-divider" />
          <strong>{tongGio} giờ</strong>
        </div>

        <button
          className="rrdk-submit"
          type="button"
          disabled={
            !data.duocDangKy ||
            saving ||
            (data.daGui && !daThayDoi)
          }
          onClick={() => void guiDangKy()}
        >
          {saving
            ? "Đang gửi..."
            : !data.duocDangKy
              ? "Đã khóa đăng ký"
              : data.daGui
                ? daThayDoi
                  ? "Cập nhật đăng ký"
                  : "Đã gửi đăng ký"
                : "Gửi đăng ký"}
        </button>

      </footer>

    </div>
  );
}