import { useEffect, useState, type ReactNode } from "react";
import axios from "axios";
import api from "../services/api";
import "./LichLamViecTuan.css";

const ROOT = "/LichLamViecTuan";

const CA = [
  {
    id: "A1",
    ten: "Ca sáng",
    batDau: "08:30",
    ketThuc: "12:00",
    soGio: 3.5,
  },
  {
    id: "A2",
    ten: "Ca chiều",
    batDau: "12:00",
    ketThuc: "17:00",
    soGio: 5,
  },
  {
    id: "A3",
    ten: "Ca tối",
    batDau: "17:00",
    ketThuc: "22:30",
    soGio: 5.5,
  },
] as const;

const THU = [
  "Thứ Hai",
  "Thứ Ba",
  "Thứ Tư",
  "Thứ Năm",
  "Thứ Sáu",
  "Thứ Bảy",
  "Chủ nhật",
];

type MaCa = (typeof CA)[number]["id"];

type NhanVien = {
  maNhanVien: number;
  hoTen: string;
};

type CaLam = {
  maNhanVien: number;
  batDau: string;
  ketThuc: string;
};

type LuaChon = {
  maNhanVien: number;
  ngay: string;
  maCa: MaCa;
};

type LichTuan = {
  tuanBatDau: string;
  tuanHienTai: string;
  tuanSau: string;
  ngayHienTai: string;

  maNhanVien: number;
  quanLy: boolean;
  phienBan: number;

  daCongBo: boolean;
  duocDangKy: boolean;
  duocXepLich: boolean;

  nhanViens: NhanVien[];

  daDangKy: {
    maNhanVien: number;
    ngayGui: string;
  }[];

  dangKyCa: CaLam[];
  lichNhap: CaLam[];
  lichChinhThuc: CaLam[];
};

type Props = {
  onPublished?: () => void;
};

// ==========================================
// HÀM TIỆN ÍCH
// ==========================================

function congNgay(ngay: string, soNgay: number) {
  const date = new Date(ngay + "T00:00:00Z");

  date.setUTCDate(date.getUTCDate() + soNgay);

  return date.toISOString().slice(0, 10);
}

function formatNgay(ngay: string) {
  return ngay.slice(8, 10) + "/" + ngay.slice(5, 7);
}

function keyCa(ca: LuaChon) {
  return `${ca.maNhanVien}-${ca.ngay}-${ca.maCa}`;
}

function docCa(ca: CaLam): LuaChon | null {
  const result = CA.find(
    (item) =>
      item.batDau === ca.batDau.slice(11, 16) &&
      item.ketThuc === ca.ketThuc.slice(11, 16) &&
      ca.batDau.slice(0, 10) ===
        ca.ketThuc.slice(0, 10)
  );

  if (!result) return null;

  return {
    maNhanVien: ca.maNhanVien,
    ngay: ca.batDau.slice(0, 10),
    maCa: result.id,
  };
}

function chuyenDanhSach(list: CaLam[]): LuaChon[] {
  const result = new Map<string, LuaChon>();

  for (const ca of list) {
    const item = docCa(ca);

    if (item) {
      result.set(keyCa(item), item);
    }
  }

  return [...result.values()];
}

function layLoi(error: unknown) {
  if (axios.isAxiosError(error)) {
    return (
      error.response?.data?.message ||
      error.response?.data?.title ||
      `Lỗi API: ${error.response?.status || "mất kết nối"}`
    );
  }

  return "Có lỗi xảy ra. Vui lòng thử lại.";
}

// ==========================================
// BẢNG LỊCH THEO CA
// ==========================================

function BangCa({
  tuan,
  renderCell,
}: {
  tuan: string;
  renderCell: (ngay: string, maCa: MaCa) => ReactNode;
}) {
  const days = THU.map((_, index) =>
    congNgay(tuan, index)
  );

  return (
    <div className="lt-table-scroll">
      <table className="lt-table">
        <thead>
          <tr>
            <th scope="col" className="lt-shift-heading">
              Ca làm
            </th>

            {days.map((ngay, index) => (
              <th
                key={ngay}
                scope="col"
                className={
                  index >= 5 ? "lt-weekend" : ""
                }
              >
                <strong>{THU[index]}</strong>

                <small>{formatNgay(ngay)}</small>
              </th>
            ))}
          </tr>
        </thead>

        <tbody>
          {CA.map((ca) => (
            <tr key={ca.id}>
              <th scope="row" className="lt-shift">
                <span className="lt-shift-code">
                  {ca.id}
                </span>

                <strong>{ca.ten}</strong>

                <small>
                  {ca.batDau} – {ca.ketThuc}
                </small>
              </th>

              {days.map((ngay) => (
                <td key={ngay}>
                  {renderCell(ngay, ca.id)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ==========================================
// COMPONENT CHÍNH
// ==========================================

export default function LichLamViecTuan({
  onPublished,
}: Props) {
  const [tuan, setTuan] = useState("");

  const [data, setData] =
    useState<LichTuan | null>(null);

  const [luaChons, setLuaChons] =
    useState<LuaChon[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [refresh, setRefresh] = useState(0);

  // ==========================================
  // TẢI DỮ LIỆU TỪ API
  // ==========================================

  useEffect(() => {
    const controller = new AbortController();

    setLoading(true);
    setError("");

    api
      .get<LichTuan>(ROOT, {
        params: {
          tuanBatDau: tuan || undefined,
        },
        signal: controller.signal,
      })
      .then((response) => {
        if (controller.signal.aborted) return;

        const result = response.data;

        setData(result);

        const source = result.quanLy
          ? result.lichNhap
          : result.dangKyCa;

        const ids = new Set(
          result.nhanViens.map(
            (nv) => nv.maNhanVien
          )
        );

        setLuaChons(
          chuyenDanhSach(source).filter(
            (ca) =>
              !result.quanLy ||
              ids.has(ca.maNhanVien)
          )
        );

        setDirty(false);
      })
      .catch((e: unknown) => {
        if (!controller.signal.aborted) {
          setError(layLoi(e));
          setData(null);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [tuan, refresh]);

  function chuyenTuan(value: string) {
    if (
      dirty &&
      !window.confirm(
        "Bạn chưa lưu thay đổi. Chuyển sang tuần khác?"
      )
    ) {
      return;
    }

    setMessage("");
    setError("");
    setTuan(value);
  }

  function lamMoi() {
    if (
      dirty &&
      !window.confirm(
        "Bạn chưa lưu thay đổi. Làm mới dữ liệu?"
      )
    ) {
      return;
    }

    setRefresh((old) => old + 1);
    setMessage("");
  }

  // ==========================================
  // NHÂN VIÊN CHỌN Ô ĐĂNG KÝ
  // ==========================================

  function chonCa(ngay: string, maCa: MaCa) {
    if (
      !data ||
      !data.duocDangKy ||
      saving ||
      loading
    ) {
      return;
    }

    const item: LuaChon = {
      maNhanVien: data.maNhanVien,
      ngay,
      maCa,
    };

    setLuaChons((old) =>
      old.some((ca) => keyCa(ca) === keyCa(item))
        ? old.filter(
            (ca) => keyCa(ca) !== keyCa(item)
          )
        : [...old, item]
    );

    setDirty(true);
    setMessage("");
  }

  // ==========================================
  // QUẢN LÝ THÊM NHÂN VIÊN VÀO Ô CA
  // ==========================================

  function themNhanVien(
    maNhanVien: number,
    ngay: string,
    maCa: MaCa
  ) {
    if (
      !data ||
      !data.duocXepLich ||
      saving ||
      loading ||
      !maNhanVien
    ) {
      return;
    }

    const item: LuaChon = {
      maNhanVien,
      ngay,
      maCa,
    };

    setLuaChons((old) => {
      if (old.some((ca) => keyCa(ca) === keyCa(item))) {
        return old;
      }

      return [...old, item];
    });

    setDirty(true);
    setMessage("");
  }

  function xoaNhanVien(item: LuaChon) {
    if (
      !data ||
      !data.duocXepLich ||
      saving
    ) {
      return;
    }

    setLuaChons((old) =>
      old.filter(
        (ca) => keyCa(ca) !== keyCa(item)
      )
    );

    setDirty(true);
    setMessage("");
  }

  function layTuDangKy() {
    if (
      !data ||
      !data.duocXepLich ||
      saving
    ) {
      return;
    }

    if (
      luaChons.length > 0 &&
      !window.confirm(
        "Thay thế lịch nháp bằng các ca nhân viên đã đăng ký?"
      )
    ) {
      return;
    }

    const ids = new Set(
      data.nhanViens.map((nv) => nv.maNhanVien)
    );

    setLuaChons(
      chuyenDanhSach(data.dangKyCa).filter(
        (ca) => ids.has(ca.maNhanVien)
      )
    );

    setDirty(true);

    setMessage(
      "Đã đưa các ca đăng ký hợp lệ vào bảng phân công."
    );
  }

  // ==========================================
  // GỬI ĐĂNG KÝ / LƯU NHÁP / CÔNG BỐ
  // ==========================================

  async function luu(
    action: "dang-ky" | "lich-nhap" | "cong-bo"
  ) {
    if (!data || saving || loading) return;

    if (
      action === "dang-ky" &&
      !data.duocDangKy
    ) {
      return;
    }

    if (
      action !== "dang-ky" &&
      !data.duocXepLich
    ) {
      return;
    }

    if (
      action === "cong-bo" &&
      luaChons.length === 0
    ) {
      setError("Vui lòng phân công ít nhất một ca.");
      return;
    }

    if (
      action === "dang-ky" &&
      luaChons.length === 0 &&
      !window.confirm(
        "Xác nhận không thể làm ca nào trong tuần?"
      )
    ) {
      return;
    }

    const oldSource = data.quanLy
      ? data.lichNhap
      : data.dangKyCa;

    const activeIds = new Set(
      data.nhanViens.map((nv) => nv.maNhanVien)
    );

    if (
      oldSource.some(
        (ca) =>
          !docCa(ca) ||
          (data.quanLy &&
            !activeIds.has(ca.maNhanVien))
      ) &&
      !window.confirm(
        "Có dữ liệu lịch cũ không phù hợp ba ca mới. Bạn có đồng ý thay bằng các ca đang chọn?"
      )
    ) {
      return;
    }

    if (action === "cong-bo") {
      const registered = new Set(
        chuyenDanhSach(data.dangKyCa).map(keyCa)
      );

      const ngoaiDangKy = luaChons.filter(
        (ca) => !registered.has(keyCa(ca))
      ).length;

      const warning = ngoaiDangKy
        ? `Có ${ngoaiDangKy} ca ngoài đăng ký của nhân viên.\n\n`
        : "";

      if (
        !window.confirm(
          warning +
            "Công bố bảng lịch tuần và gửi thông báo cho nhân viên?"
        )
      ) {
        return;
      }
    }

    const caLam = luaChons.map((item) => {
      const ca = CA.find(
        (c) => c.id === item.maCa
      )!;

      return {
        maNhanVien: item.maNhanVien,

        batDau:
          `${item.ngay}T${ca.batDau}:00`,

        ketThuc:
          `${item.ngay}T${ca.ketThuc}:00`,
      };
    });

    setError("");
    setMessage("");
    setSaving(true);

    try {
      const payload = {
        tuanBatDau: data.tuanBatDau,
        phienBan: data.phienBan,
        caLam,
      };

      const response =
        action === "cong-bo"
          ? await api.post(
              `${ROOT}/cong-bo`,
              payload
            )
          : await api.put(
              `${ROOT}/${action}`,
              payload
            );

      setDirty(false);

      setMessage(
        response.data.message ||
          "Đã lưu thành công."
      );

      setRefresh((old) => old + 1);

      if (action === "cong-bo") {
        onPublished?.();
      }
    } catch (e) {
      setError(layLoi(e));
    } finally {
      setSaving(false);
    }
  }

  // ==========================================
  // TRẠNG THÁI TẢI
  // ==========================================

  if (loading) {
    return (
      <div className="lt-loading">
        Đang tải lịch làm việc...
      </div>
    );
  }

  if (!data) {
    return (
      <div className="lt-section">
        <p className="lt-error">
          {error || "Không tải được dữ liệu lịch."}
        </p>

        <button
          className="lt-btn outline"
          onClick={lamMoi}
        >
          Thử lại
        </button>
      </div>
    );
  }

  const model = data;

  const danhSachDangKy =
    chuyenDanhSach(model.dangKyCa);

  const danhSachChinhThuc =
    chuyenDanhSach(model.lichChinhThuc);

  const lichHienThi = model.daCongBo
    ? danhSachChinhThuc
    : luaChons;

  const registeredKeys = new Set(
    danhSachDangKy.map(keyCa)
  );

  const selectedKeys = new Set(
    luaChons.map(keyCa)
  );

  const daGui = model.daDangKy.some(
    (item) =>
      item.maNhanVien === model.maNhanVien
  );

  const tongGio = lichHienThi.reduce(
    (sum, item) =>
      sum +
      (CA.find((ca) =>
        ca.id === item.maCa
      )?.soGio || 0),
    0
  );

  const caNgoaiKhung =
    model.lichChinhThuc.filter(
      (ca) => !docCa(ca)
    );

  const dangKyNgoaiKhung =
    model.dangKyCa.filter(
      (ca) => !docCa(ca)
    );

  function tenNhanVien(id: number) {
    return (
      model.nhanViens.find(
        (nv) => nv.maNhanVien === id
      )?.hoTen || `NV-${id}`
    );
  }

  function daDangKy(id: number) {
    return model.daDangKy.some(
      (item) => item.maNhanVien === id
    );
  }

  // ==========================================
  // Ô ĐĂNG KÝ CỦA NHÂN VIÊN
  // ==========================================

  function renderONhanVien(
    ngay: string,
    maCa: MaCa
  ) {
    const key = keyCa({
      maNhanVien: model.maNhanVien,
      ngay,
      maCa,
    });

    const checked = selectedKeys.has(key);

    return (
      <button
        type="button"
        className={
          `lt-cell ${checked ? "selected" : ""}`
        }
        aria-pressed={checked}
        disabled={
          !model.duocDangKy || saving
        }
        onClick={() => chonCa(ngay, maCa)}
      >
        <span className="lt-cell-mark">
          {checked ? "✓" : "+"}
        </span>

        <small>
          {checked ? "Đã chọn" : "Chọn ca"}
        </small>
      </button>
    );
  }

  // ==========================================
  // Ô PHÂN CÔNG CỦA QUẢN LÝ
  // ==========================================

  function renderOQuanLy(
    ngay: string,
    maCa: MaCa
  ) {
    const people = lichHienThi.filter(
      (item) =>
        item.ngay === ngay &&
        item.maCa === maCa
    );

    const coTheSua =
      model.duocXepLich &&
      !model.daCongBo &&
      !saving;

    const available = model.nhanViens
      .filter(
        (nv) =>
          !people.some(
            (item) =>
              item.maNhanVien === nv.maNhanVien
          )
      )
      .map((nv) => ({
        ...nv,

        registered: registeredKeys.has(
          keyCa({
            maNhanVien: nv.maNhanVien,
            ngay,
            maCa,
          })
        ),
      }))
      .sort(
        (a, b) =>
          Number(b.registered) -
          Number(a.registered)
      );

    return (
      <div
        style={{
          display: "grid",
          gap: 6,
          minHeight: 90,
          alignContent: "start",
        }}
      >
        {people.length > 0 ? (
          <>
            <small
              style={{
                fontSize: 11,
                fontWeight: 700,
                color: "#66786d",
              }}
            >
              {people.length} nhân viên
            </small>

            {people.map((item) => {
              const registered =
                registeredKeys.has(keyCa(item));

              return (
                <div
                  key={keyCa(item)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 4,
                    padding: "7px 5px",
                    borderRadius: 7,
                    fontSize: 11,
                    fontWeight: 650,

                    background:
                      model.daCongBo || registered
                        ? "#e5f1e7"
                        : "#f8eed8",

                    color:
                      model.daCongBo || registered
                        ? "#193d30"
                        : "#886123",
                  }}
                >
                  <span
                    style={{
                      flex: 1,
                      overflowWrap: "anywhere",
                    }}
                  >
                    {tenNhanVien(item.maNhanVien)}
                  </span>

                  {coTheSua && (
                    <button
                      type="button"
                      title="Bỏ phân công nhân viên"
                      aria-label={
                        "Xóa " +
                        tenNhanVien(item.maNhanVien)
                      }
                      onClick={() =>
                        xoaNhanVien(item)
                      }
                      style={{
                        border: 0,
                        padding: "2px 4px",
                        background: "transparent",
                        color: "#a84c43",
                        cursor: "pointer",
                        fontSize: 16,
                      }}
                    >
                      ×
                    </button>
                  )}
                </div>
              );
            })}
          </>
        ) : (
          <small
            style={{
              padding: 8,
              color: "#96a298",
            }}
          >
            Chưa phân công
          </small>
        )}

        {coTheSua && (
          <select
            aria-label={
              `Thêm nhân viên ${maCa} ngày ` +
              formatNgay(ngay)
            }
            value=""
            disabled={available.length === 0}
            onChange={(e) => {
              const id = Number(e.target.value);

              if (id > 0) {
                themNhanVien(id, ngay, maCa);
              }
            }}
            style={{
              width: "100%",
              minWidth: 0,
              padding: "9px 3px",
              borderRadius: 7,
              border: "1px dashed #b9cabc",
              background: "#f8faf6",
              color: "#193d30",
              fontSize: 11,
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            <option value="">
              {available.length
                ? "+ Thêm NV"
                : "Đã chọn hết"}
            </option>

            {available.map((nv) => (
              <option
                key={nv.maNhanVien}
                value={nv.maNhanVien}
              >
                {nv.hoTen}
                {nv.registered
                  ? " ✓ Đã đăng ký"
                  : " — Chưa đăng ký ca"}
              </option>
            ))}
          </select>
        )}
      </div>
    );
  }

  // ==========================================
  // GIAO DIỆN CHÍNH
  // ==========================================

  return (
    <div className="lt-page">

      <section className="lt-top">
        <div>
          <h2>Lịch làm việc theo tuần</h2>

          <p>
            {formatNgay(model.tuanBatDau)} –{" "}
            {formatNgay(
              congNgay(model.tuanBatDau, 6)
            )}
            /{model.tuanBatDau.slice(0, 4)}
          </p>
        </div>

        <span
          className={[
            "lt-status",
            model.daCongBo ? "success" : "pending",
          ].join(" ")}
        >
          {model.daCongBo
            ? "Đã công bố"
            : "Chưa công bố"}
        </span>

        <div className="lt-actions">
          <button
            className="lt-btn outline"
            disabled={
              saving ||
              model.tuanBatDau <=
                congNgay(model.tuanHienTai, -364)
            }
            onClick={() =>
              chuyenTuan(
                congNgay(model.tuanBatDau, -7)
              )
            }
          >
            ‹ Tuần trước
          </button>

          <button
            className="lt-btn outline"
            disabled={saving}
            onClick={() =>
              chuyenTuan(model.tuanHienTai)
            }
          >
            Tuần này
          </button>

          <button
            className="lt-btn primary"
            disabled={saving}
            onClick={() =>
              chuyenTuan(model.tuanSau)
            }
          >
            Tuần sau
          </button>

          <button
            className="lt-btn outline"
            disabled={saving}
            onClick={lamMoi}
          >
            ↻ Làm mới
          </button>
        </div>
      </section>

      {error && (
        <div className="lt-error" role="alert">
          {error}
        </div>
      )}

      {message && (
        <div className="lt-success" role="status">
          {message}
        </div>
      )}

      {/* ======================================
          GIAO DIỆN QUẢN LÝ
      ====================================== */}

      {model.quanLy ? (
        <>
          {/* BẢNG ĐĂNG KÝ CỦA TOÀN CHI NHÁNH */}

          <section className="lt-section">
            <div className="lt-section-heading">
              <div>
                <h3>Đăng ký của nhân viên</h3>

                <p>
                  {model.daDangKy.length}/
                  {model.nhanViens.length} nhân viên
                  đã gửi đăng ký.
                </p>
              </div>

              {model.duocXepLich && (
                <button
                  className="lt-btn primary"
                  disabled={saving}
                  onClick={layTuDangKy}
                >
                  Lấy lịch từ đăng ký
                </button>
              )}
            </div>

            <BangCa
              tuan={model.tuanBatDau}
              renderCell={(ngay, maCa) => {
                const people =
                  danhSachDangKy.filter(
                    (item) =>
                      item.ngay === ngay &&
                      item.maCa === maCa
                  );

                return (
                  <div className="lt-people-cell">
                    {people.length > 0 ? (
                      <>
                        <b>{people.length} NV</b>

                        {people.map((item) => (
                          <span key={keyCa(item)}>
                            {tenNhanVien(
                              item.maNhanVien
                            )}
                          </span>
                        ))}
                      </>
                    ) : (
                      <small>—</small>
                    )}
                  </div>
                );
              }}
            />

            <div className="lt-staff-status">
              {model.nhanViens.map((nv) => (
                <span
                  key={nv.maNhanVien}
                  className={[
                    "lt-status",
                    daDangKy(nv.maNhanVien)
                      ? "success"
                      : "pending",
                  ].join(" ")}
                >
                  {nv.hoTen} ·{" "}
                  {daDangKy(nv.maNhanVien)
                    ? "Đã gửi"
                    : "Chưa gửi"}
                </span>
              ))}
            </div>
          </section>

          {/* BẢNG XẾP LỊCH VÀ CÔNG BỐ */}

          <section className="lt-section">
            <div className="lt-section-heading">
              <div>
                <h3>
                  {model.daCongBo
                    ? "Bảng lịch đã công bố"
                    : "Bảng phân công nhân viên"}
                </h3>

                <p>
                  {model.daCongBo
                    ? "Danh sách nhân viên làm việc trong từng ca."
                    : "Thêm nhân viên trực tiếp vào từng ô ca làm."}
                </p>
              </div>

              <span
                className={[
                  "lt-status",
                  model.daCongBo
                    ? "success"
                    : "pending",
                ].join(" ")}
              >
                {model.daCongBo
                  ? "Lịch chính thức"
                  : "Lịch nháp"}
              </span>
            </div>

            {!model.duocXepLich &&
              !model.daCongBo && (
                <div className="lt-note">
                  Quản lý được xếp lịch và công bố
                  lịch tuần sau vào Chủ nhật.
                  Hiện tại chỉ có thể xem lịch.
                </div>
              )}

            <BangCa
              tuan={model.tuanBatDau}
              renderCell={renderOQuanLy}
            />

            {!model.daCongBo && (
              <div className="lt-legend">
                <span>
                  <i className="lt-dot green" />
                  Có đăng ký
                </span>

                <span>
                  <i className="lt-dot gold" />
                  Phân công ngoài đăng ký
                </span>
              </div>
            )}

            <div className="lt-summary">
              <div>
                <small>Tổng số ca phân công</small>
                <strong>
                  {lichHienThi.length}
                </strong>
              </div>

              <div>
                <small>Nhân viên được phân công</small>

                <strong>
                  {
                    new Set(
                      lichHienThi.map(
                        (item) => item.maNhanVien
                      )
                    ).size
                  }
                </strong>
              </div>

              <div>
                <small>Tổng giờ dự kiến</small>

                <strong>
                  {tongGio.toLocaleString("vi-VN")} giờ
                </strong>
              </div>
            </div>

            {model.duocXepLich &&
              !model.daCongBo && (
                <div className="lt-actions">
                  <button
                    className="lt-btn outline"
                    disabled={saving}
                    onClick={() =>
                      void luu("lich-nhap")
                    }
                  >
                    Lưu lịch nháp
                  </button>

                  <button
                    className="lt-btn primary"
                    disabled={
                      saving ||
                      luaChons.length === 0
                    }
                    onClick={() =>
                      void luu("cong-bo")
                    }
                  >
                    {saving
                      ? "Đang xử lý..."
                      : "Công bố và gửi lịch"}
                  </button>
                </div>
              )}
          </section>
        </>
      ) : (
        <>
          {/* ====================================
              GIAO DIỆN NHÂN VIÊN
          ==================================== */}

          <section className="lt-section">
            <div className="lt-section-heading">
              <div>
                <h3>Đăng ký ca làm</h3>

                <p>
                  Chọn các ô tương ứng với ca
                  mà bạn có thể làm việc.
                </p>
              </div>

              <span
                className={[
                  "lt-status",
                  model.duocDangKy
                    ? "success"
                    : "pending",
                ].join(" ")}
              >
                {model.duocDangKy
                  ? "Đang mở đăng ký"
                  : "Đang khóa"}
              </span>
            </div>

            {!model.duocDangKy && (
              <div className="lt-note">
                Chức năng đăng ký lịch tuần sau
                mở vào thứ Bảy hằng tuần.
              </div>
            )}

            <BangCa
              tuan={model.tuanBatDau}
              renderCell={renderONhanVien}
            />

            <div className="lt-summary">
              <div>
                <small>Số ca đăng ký</small>

                <strong>
                  {luaChons.length}
                </strong>
              </div>

              <div>
                <small>Tổng giờ đăng ký</small>

                <strong>
                  {luaChons
                    .reduce(
                      (sum, item) =>
                        sum +
                        (CA.find(
                          (ca) =>
                            ca.id === item.maCa
                        )?.soGio || 0),
                      0
                    )
                    .toLocaleString("vi-VN")} giờ
                </strong>
              </div>
            </div>

            {daGui && (
              <div className="lt-success">
                Bạn đã gửi đăng ký của tuần này.
              </div>
            )}

            {model.duocDangKy && (
              <div className="lt-actions">
                <button
                  className="lt-btn outline"
                  disabled={saving}
                  onClick={() => {
                    setLuaChons([]);
                    setDirty(true);
                    setMessage("");
                  }}
                >
                  Bỏ chọn tất cả
                </button>

                <button
                  className="lt-btn primary"
                  disabled={saving}
                  onClick={() =>
                    void luu("dang-ky")
                  }
                >
                  {saving
                    ? "Đang gửi..."
                    : daGui
                      ? "Cập nhật đăng ký"
                      : "Gửi đăng ký lịch"}
                </button>
              </div>
            )}
          </section>

          {/* LỊCH CHÍNH THỨC CỦA NHÂN VIÊN */}

          <section className="lt-section">
            <div className="lt-section-heading">
              <div>
                <h3>Lịch làm việc của tôi</h3>

                <p>
                  Các ca đã được quản lý phân công.
                </p>
              </div>
            </div>

            <BangCa
              tuan={model.tuanBatDau}
              renderCell={(ngay, maCa) => {
                const coCa =
                  danhSachChinhThuc.some(
                    (item) =>
                      item.ngay === ngay &&
                      item.maCa === maCa
                  );

                return coCa ? (
                  <div className="lt-official">
                    <strong>✓ Có ca làm</strong>
                  </div>
                ) : (
                  <div className="lt-empty">—</div>
                );
              }}
            />
          </section>
        </>
      )}

      {/* ======================================
          HIỂN THỊ LỊCH CŨ NGOÀI BA CA
      ====================================== */}

      {caNgoaiKhung.length > 0 && (
        <section className="lt-section">
          <h3>Lịch riêng lẻ đã lưu</h3>

          <p>
            Các ca thuộc khung giờ cũ, chưa chuyển
            sang A1, A2, A3.
          </p>

          {caNgoaiKhung.map((item, index) => (
            <div className="lt-note" key={index}>
              {model.quanLy &&
                tenNhanVien(item.maNhanVien) + " · "}

              {formatNgay(item.batDau)} ·{" "}
              {item.batDau.slice(11, 16)} –{" "}
              {item.ketThuc.slice(11, 16)}
            </div>
          ))}
        </section>
      )}

      {dangKyNgoaiKhung.length > 0 && (
        <div className="lt-note">
          Có {dangKyNgoaiKhung.length} đăng ký
          theo khung giờ cũ, chưa được đưa vào
          bảng ba ca mới.
        </div>
      )}

      {model.quanLy &&
        !model.daCongBo &&
        danhSachChinhThuc.length > 0 && (
          <section className="lt-section">
            <h3>Các ca đã phân công riêng</h3>

            <BangCa
              tuan={model.tuanBatDau}
              renderCell={(ngay, maCa) => {
                const people =
                  danhSachChinhThuc.filter(
                    (ca) =>
                      ca.ngay === ngay &&
                      ca.maCa === maCa
                  );

                return people.length > 0 ? (
                  <div className="lt-official">
                    {people.map((item) => (
                      <span key={keyCa(item)}>
                        {tenNhanVien(
                          item.maNhanVien
                        )}
                      </span>
                    ))}
                  </div>
                ) : (
                  <div className="lt-empty">—</div>
                );
              }}
            />
          </section>
        )}
    </div>
  );
}