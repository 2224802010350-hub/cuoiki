import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  useSearchParams,
} from "react-router-dom";

import axios from "axios";

import api from "../services/api";

import DuBaoBOMTab from "./DuBaoBOMTab";
import NhapHangTuAI from "./NhapHangTuAI";

import "./QuanLyMonAnPage.css";
import "./DoanhThuPage.css";
import "./AIPage.css";
import "./DuBaoNguyenLieuPage.css";

// =====================================================
// TYPES
// =====================================================

type ChiNhanh = {
  maChiNhanh: number;
  tenChiNhanh: string;
  trangThai: boolean;
};

type NhanVien = {
  maTaiKhoan?: number;
  tenDangNhap?: string;
  maChiNhanh: number;
  tenChiNhanh: string;
  trangThai?: boolean;
};

type User = {
  maTaiKhoan?: number;
  MaTaiKhoan?: number;

  vaiTro?: string;
  VaiTro?: string;

  tenDangNhap?: string;
  TenDangNhap?: string;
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

type NguyenLieu = {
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

  nhuCauDuBao?: number | null;
  tieuDungTrungBinhNgay?: number | null;

  deXuatNhap?: number | null;

  soNgayDuTon?: number | null;

  ngayDuKienHetHang?: string | null;

  donGiaNhapGanNhat?: number | null;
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

  danhSach: NguyenLieu[];

  ghiChu?: string;
};

type MucDo =
  | "HetHang"
  | "NguyCap"
  | "SapHet"
  | "CanNhap"
  | "AnToan"
  | "ChuaXacDinh";

type BoLoc =
  | "all"
  | "urgent"
  | "warning"
  | "safe"
  | "unknown"
  | "risk";

type TrangThaiTai = {
  key: string;
  data: KetQua | null;
  error: string;
};

// =====================================================
// HELPERS
// =====================================================

function layUser(): User {
  try {
    return JSON.parse(
      localStorage.getItem("user") || "{}"
    );
  } catch {
    return {};
  }
}

function so(value?: number | null) {
  if (
    value == null ||
    !Number.isFinite(value)
  ) {
    return "—";
  }

  return value.toLocaleString("vi-VN", {
    maximumFractionDigits: 2,
  });
}

function tien(value?: number | null) {
  if (
    value == null ||
    !Number.isFinite(value)
  ) {
    return "—";
  }

  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(value);
}

function soLuong(
  value: number | null | undefined,
  donVi: string
) {
  return value == null
    ? "—"
    : `${so(value)} ${donVi}`;
}

function ngay(value?: string | null) {
  if (!value) return "—";

  const parts = value
    .slice(0, 10)
    .split("-");

  if (parts.length !== 3)
    return value;

  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function boDau(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim();
}

function layLoi(error: unknown) {
  if (axios.isAxiosError(error)) {
    return (
      error.response?.data?.message ||
      error.response?.data?.title ||
      "Không thể kết nối với máy chủ."
    );
  }

  if (error instanceof Error)
    return error.message;

  return "Đã xảy ra lỗi.";
}

// =====================================================
// PHÂN LOẠI NGUY CƠ
// =====================================================

function layMucDo(
  item: NguyenLieu
): MucDo {
  const ton = item.tonHienTai;
  const toiThieu = item.mucTonToiThieu;
  const soNgayDuTon = item.soNgayDuTon;

  if (ton == null)
    return "ChuaXacDinh";

  if (ton <= 0)
    return "HetHang";

  if (
    item.trangThai === "NguyCap" ||
    (
      soNgayDuTon != null &&
      soNgayDuTon <= 1
    )
  ) {
    return "NguyCap";
  }

  if (
    (
      toiThieu != null &&
      ton <= toiThieu
    ) ||
    item.trangThai === "SapHet" ||
    (
      soNgayDuTon != null &&
      soNgayDuTon <= 3
    )
  ) {
    return "SapHet";
  }

  if (
    (item.deXuatNhap ?? 0) > 0 ||
    item.trangThai === "CanNhap"
  ) {
    return "CanNhap";
  }

  if (
    !item.duDuLieu ||
    toiThieu == null
  ) {
    return "ChuaXacDinh";
  }

  return "AnToan";
}

const MUC_DO_LABEL: Record<
  MucDo,
  string
> = {
  HetHang: "Hết hàng",
  NguyCap: "Nguy cấp",
  SapHet: "Sắp hết",
  CanNhap: "Cần nhập",
  AnToan: "An toàn",
  ChuaXacDinh: "Chưa xác định",
};

const MUC_DO_ORDER: Record<
  MucDo,
  number
> = {
  HetHang: 0,
  NguyCap: 1,
  SapHet: 2,
  CanNhap: 3,
  ChuaXacDinh: 4,
  AnToan: 5,
};

function laCanXuLy(item: NguyenLieu) {
  const mucDo = layMucDo(item);

  return (
    mucDo === "HetHang" ||
    mucDo === "NguyCap" ||
    mucDo === "SapHet" ||
    mucDo === "CanNhap"
  );
}

function lyDoCanhBao(
  item: NguyenLieu
) {
  const mucDo = layMucDo(item);

  const donVi = item.donViTinh;

  if (mucDo === "HetHang") {
    return "Nguyên liệu đã hết hàng. Cần kiểm tra và bổ sung.";
  }

  if (mucDo === "NguyCap") {
    return item.soNgayDuTon != null
      ? `Dự kiến chỉ đủ sử dụng trong ${so(
          item.soNgayDuTon
        )} ngày.`
      : "Nguyên liệu có nguy cơ hết hàng cao.";
  }

  if (
    item.tonHienTai != null &&
    item.mucTonToiThieu != null &&
    item.tonHienTai <=
      item.mucTonToiThieu
  ) {
    return (
      `Tồn kho ${so(item.tonHienTai)} ${donVi} ` +
      "đã chạm hoặc thấp hơn mức tối thiểu " +
      `${so(item.mucTonToiThieu)} ${donVi}.`
    );
  }

  if (mucDo === "SapHet") {
    return "Nguyên liệu có nguy cơ thiếu trong những ngày tới.";
  }

  if (mucDo === "CanNhap") {
    return (
      `Dự báo cần bổ sung ${so(
        item.deXuatNhap
      )} ${donVi} trong kỳ đã chọn.`
    );
  }

  if (mucDo === "ChuaXacDinh") {
    return "Chưa đủ dữ liệu tồn kho hoặc lịch sử tiêu dùng.";
  }

  return "Chưa phát hiện nguy cơ thiếu nguyên liệu trong kỳ dự báo.";
}

function dungBoLoc(
  item: NguyenLieu,
  filter: BoLoc
) {
  const mucDo = layMucDo(item);

  switch (filter) {
    case "urgent":
      return (
        mucDo === "HetHang" ||
        mucDo === "NguyCap"
      );

    case "warning":
      return (
        mucDo === "SapHet" ||
        mucDo === "CanNhap"
      );

    case "safe":
      return mucDo === "AnToan";

    case "unknown":
      return mucDo === "ChuaXacDinh";

    case "risk":
      return laCanXuLy(item);

    default:
      return true;
  }
}

// =====================================================
// STATUS BADGE
// =====================================================

function StatusBadge({
  item,
}: {
  item: NguyenLieu;
}) {
  const mucDo = layMucDo(item);

  return (
    <span
      className={
        `rring-status ${mucDo}`
      }
    >
      <span className="rring-status-dot" />

      {MUC_DO_LABEL[mucDo]}
    </span>
  );
}

// =====================================================
// THẺ THỐNG KÊ
// =====================================================

function StatCard({
  title,
  value,
  note,
  color,
  active,
  onClick,
}: {
  title: string;
  value: number;
  note: string;
  color: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={
        `rring-stat ${color}` +
        (active ? " selected" : "")
      }
      onClick={onClick}
      aria-pressed={active}
    >
      <span>{title}</span>

      <strong>
        {so(value)}
      </strong>

      <small>
        {note}
      </small>
    </button>
  );
}

// =====================================================
// CHI TIẾT CHỈ SỐ
// =====================================================

function Info({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="rring-info">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

// =====================================================
// BIỂU ĐỒ ĐƠN GIẢN
// =====================================================

function DailyChart({
  data,
  donVi,
}: {
  data: DataPoint[];
  donVi: string;
}) {
  if (!data.length) {
    return (
      <div className="rring-empty">
        Chưa có dữ liệu để hiển thị.
      </div>
    );
  }

  const max = Math.max(
    1,
    ...data.map((d) =>
      Math.max(0, d.giaTri)
    )
  );

  return (
    <div className="rring-chart">
      {data.map((d, index) => (
        <div
          className="rring-chart-row"
          key={`${d.ngay}-${index}`}
        >
          <span>
            {ngay(d.ngay)}
          </span>

          <div className="rring-chart-track">
            <div
              className="rring-chart-fill"
              style={{
                width: `${
                  Math.max(
                    0,
                    d.giaTri
                  ) / max * 100
                }%`,
              }}
            />
          </div>

          <strong>
            {soLuong(d.giaTri, donVi)}
          </strong>
        </div>
      ))}
    </div>
  );
}

// =====================================================
// MODAL CHI TIẾT NGUYÊN LIỆU
// =====================================================

function ChiTietNguyenLieu({
  item,
  maChiNhanh,
  tenChiNhanh,
  onClose,
  onNhapThanhCong,
}: {
  item: NguyenLieu;

  maChiNhanh: number;
  tenChiNhanh: string;

  onClose: () => void;

  onNhapThanhCong: (
    result: {
      maPhieuNhap: number;
      tongTien: number;
    }
  ) => void;
}) {
  const dialogRef =
    useRef<HTMLDialogElement>(null);

  const [tab, setTab] = useState<
    "du-bao" |
    "lich-su" |
    "mo-hinh"
  >("du-bao");

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog)
      return;

    const oldOverflow =
      document.body.style.overflow;

    document.body.style.overflow =
      "hidden";

    if (!dialog.open) {
      dialog.showModal();
    }

    return () => {
      document.body.style.overflow =
        oldOverflow;

      if (dialog.open)
        dialog.close();
    };
  }, []);

  const mucDo = layMucDo(item);

  return (
    <dialog
      ref={dialogRef}
      className="rring-dialog"
      aria-labelledby="rring-detail-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <div className="rring-detail">

        {/* HEADER */}

        <header className="rring-detail-header">
          <div>
            <small>
              {tenChiNhanh}
            </small>

            <h2 id="rring-detail-title">
              {item.tenNguyenLieu}
            </h2>

            <div className="rring-detail-meta">
              <StatusBadge item={item} />

              <span>
                {item.tenDanhMucNguyenLieu ||
                  "Chưa phân loại"}
              </span>
            </div>
          </div>

          <button
            type="button"
            className="rring-close"
            onClick={onClose}
            aria-label="Đóng chi tiết"
          >
            ×
          </button>
        </header>

        {/* CẢNH BÁO */}

        <div
          className={
            `rring-alert ${mucDo}`
          }
        >
          <strong>
            {MUC_DO_LABEL[mucDo]}
          </strong>

          <p>
            {lyDoCanhBao(item)}
          </p>
        </div>

        {/* CHỈ SỐ */}

        <div className="rring-detail-metrics">
          <div>
            <span>
              Tồn hiện tại
            </span>

            <strong>
              {so(item.tonHienTai)}
            </strong>

            <small>
              {item.donViTinh}
            </small>
          </div>

          <div>
            <span>
              Nhu cầu dự báo
            </span>

            <strong>
              {so(item.nhuCauDuBao)}
            </strong>

            <small>
              {item.donViTinh}
            </small>
          </div>

          <div>
            <span>
              Đề xuất nhập
            </span>

            <strong>
              {so(item.deXuatNhap)}
            </strong>

            <small>
              {item.donViTinh}
            </small>
          </div>
        </div>

        {/* ===================================
            NHẬP HÀNG TRỰC TIẾP TỪ AI
        =================================== */}

        <NhapHangTuAI
          key={
            `${maChiNhanh}-${item.maNguyenLieu}`
          }
          item={item}
          maChiNhanh={maChiNhanh}
          onNhapThanhCong={
            onNhapThanhCong
          }
        />

        {/* THÔNG TIN CHI TIẾT */}

        <div className="rring-detail-info">
          <Info
            label="Tồn tối thiểu"
            value={soLuong(
              item.mucTonToiThieu,
              item.donViTinh
            )}
          />

          <Info
            label="Tiêu dùng trung bình/ngày"
            value={soLuong(
              item.tieuDungTrungBinhNgay,
              item.donViTinh
            )}
          />

          <Info
            label="Số ngày đủ tồn"
            value={
              item.soNgayDuTon == null
                ? "—"
                : `${so(
                    item.soNgayDuTon
                  )} ngày`
            }
          />

          <Info
            label="Ngày dự kiến hết hàng"
            value={ngay(
              item.ngayDuKienHetHang
            )}
          />

          <Info
            label="Đơn giá nhập gần nhất"
            value={tien(
              item.donGiaNhapGanNhat
            )}
          />

          <Info
            label="Chi phí nhập dự kiến"
            value={tien(
              item.chiPhiNhapDuKien
            )}
          />

          <Info
            label="Số ngày lịch sử"
            value={so(
              item.soNgayLichSu
            )}
          />

          <Info
            label="Số ngày có tiêu dùng"
            value={so(
              item.soNgayCoTieuDung
            )}
          />
        </div>

        {/* TAB CHI TIẾT */}

        <nav className="rring-detail-tabs">
          <button
            type="button"
            className={
              tab === "du-bao"
                ? "active"
                : ""
            }
            onClick={() =>
              setTab("du-bao")
            }
          >
            Dự báo từng ngày
          </button>

          <button
            type="button"
            className={
              tab === "lich-su"
                ? "active"
                : ""
            }
            onClick={() =>
              setTab("lich-su")
            }
          >
            Lịch sử tiêu dùng
          </button>

          <button
            type="button"
            className={
              tab === "mo-hinh"
                ? "active"
                : ""
            }
            onClick={() =>
              setTab("mo-hinh")
            }
          >
            Mô hình AI
          </button>
        </nav>

        {tab === "du-bao" && (
          <DailyChart
            data={item.duBao || []}
            donVi={item.donViTinh}
          />
        )}

        {tab === "lich-su" && (
          <>
            <p className="rring-note">
              Tối đa 14 ngày ghi nhận tiêu dùng gần nhất.
            </p>

            <DailyChart
              data={[
                ...(item.lichSu || []),
              ]
                .sort((a, b) =>
                  a.ngay.localeCompare(b.ngay)
                )
                .slice(-14)}
              donVi={item.donViTinh}
            />
          </>
        )}

        {tab === "mo-hinh" && (
          <div className="rring-models">
            <div className="rring-model-current">
              <small>
                Mô hình được lựa chọn
              </small>

              <strong>
                {item.moHinh ||
                  "Chưa xác định"}
              </strong>

              <p>
                WAPE kiểm thử:{" "}
                {item.wape == null
                  ? "—"
                  : `${so(item.wape)}%`}
              </p>
            </div>

            {item.soSanhMoHinh?.length ? (
              <div className="rring-table-scroll">
                <table className="rring-table">
                  <thead>
                    <tr>
                      <th>Mô hình</th>
                      <th>MAE</th>
                      <th>RMSE</th>
                      <th>WAPE</th>
                      <th>Số ngày kiểm thử</th>
                    </tr>
                  </thead>

                  <tbody>
                    {item.soSanhMoHinh.map(
                      (m) => (
                        <tr
                          key={m.maMoHinh}
                        >
                          <td>
                            <strong>
                              {m.tenMoHinh}
                            </strong>

                            {m.totNhat && (
                              <small className="rring-best">
                                Tốt nhất
                              </small>
                            )}
                          </td>

                          <td>
                            {so(m.mae)}
                          </td>

                          <td>
                            {so(m.rmse)}
                          </td>

                          <td>
                            {m.wape == null
                              ? "—"
                              : `${so(
                                  m.wape
                                )}%`}
                          </td>

                          <td>
                            {so(
                              m.soNgayKiemThu
                            )}
                          </td>
                        </tr>
                      )
                    )}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="rring-empty">
                Chưa có kết quả so sánh mô hình.
              </div>
            )}
          </div>
        )}

        <footer className="rring-detail-footer">
          <button
            type="button"
            className="rring-btn secondary"
            onClick={onClose}
          >
            Đóng chi tiết
          </button>
        </footer>
      </div>
    </dialog>
  );
}

// =====================================================
// MAIN PAGE
// =====================================================

export default function DuBaoNguyenLieuPage() {
  const [searchParams, setSearchParams] =
    useSearchParams();

  const [user] =
    useState<User>(layUser);

  const isOwner =
    (user.vaiTro || user.VaiTro) ===
    "ChuQuan";

  const tab =
    isOwner &&
    searchParams.get("tab") === "bom"
      ? "bom"
      : "direct";

  const [chiNhanhs, setChiNhanhs] =
    useState<ChiNhanh[]>([]);

  const [khoiTao, setKhoiTao] =
    useState(true);

  const [loiKhoiTao, setLoiKhoiTao] =
    useState("");

  const [horizon, setHorizon] =
    useState("7");

  const [history, setHistory] =
    useState("180");

  const [version, setVersion] =
    useState(0);

  const [bootVersion, setBootVersion] =
    useState(0);

  const [trangThaiTai, setTrangThaiTai] =
    useState<TrangThaiTai | null>(null);

  const [tuKhoa, setTuKhoa] =
    useState("");

  const [danhMuc, setDanhMuc] =
    useState("all");

  const [filter, setFilter] =
    useState<BoLoc>("all");

  const [limit, setLimit] =
    useState(12);

  const [thongBaoNhap, setThongBaoNhap] =
    useState("");

  const tableRef =
    useRef<HTMLElement>(null);

  // ==========================================
  // THAM SỐ TỪ THÔNG BÁO
  // ==========================================

  const requestedBranch =
    searchParams.get("maChiNhanh");

  const requestedIngredient =
    searchParams.get("maNguyenLieu");

  const chiNhanhDuocChon =
    requestedBranch
      ? chiNhanhs.find(
          (cn) =>
            String(cn.maChiNhanh) ===
            requestedBranch
        )
      : chiNhanhs[0];

  const branch =
    chiNhanhDuocChon?.maChiNhanh ?? 0;

  const key =
    `${branch}-${horizon}-${history}-${version}`;

  const data =
    trangThaiTai?.key === key
      ? trangThaiTai.data
      : null;

  const error =
    trangThaiTai?.key === key
      ? trangThaiTai.error
      : "";

  const loading =
    branch > 0 &&
    trangThaiTai?.key !== key;

  // ==========================================
  // KHỞI TẠO CHI NHÁNH THEO QUYỀN
  // ==========================================

  useEffect(() => {
    const controller =
      new AbortController();

    async function taiChiNhanh() {
      try {
        setKhoiTao(true);
        setLoiKhoiTao("");

        if (isOwner) {
          const response =
            await api.get<ChiNhanh[]>(
              "/ChiNhanh",
              {
                signal:
                  controller.signal,
              }
            );

          if (controller.signal.aborted)
            return;

          const danhSach =
            response.data.filter(
              (cn) => cn.trangThai
            );

          setChiNhanhs(danhSach);

          if (!danhSach.length) {
            setLoiKhoiTao(
              "Không có chi nhánh đang hoạt động."
            );
          }
        } else {
          const response =
            await api.get<NhanVien[]>(
              "/NhanVien",
              {
                signal:
                  controller.signal,
              }
            );

          if (controller.signal.aborted)
            return;

          const maTaiKhoan =
            user.maTaiKhoan ??
            user.MaTaiKhoan;

          const tenDangNhap =
            user.tenDangNhap ??
            user.TenDangNhap;

          const nhanVien =
            response.data.find((nv) => {
              if (
                nv.trangThai === false
              ) {
                return false;
              }

              if (
                maTaiKhoan != null &&
                nv.maTaiKhoan != null
              ) {
                return (
                  String(
                    nv.maTaiKhoan
                  ) ===
                  String(maTaiKhoan)
                );
              }

              return (
                !!tenDangNhap &&
                nv.tenDangNhap ===
                  tenDangNhap
              );
            });

          if (!nhanVien?.maChiNhanh) {
            throw new Error(
              "Không xác định được chi nhánh của tài khoản."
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
        }
      } catch (error) {
        if (
          !controller.signal.aborted &&
          !axios.isCancel(error)
        ) {
          setLoiKhoiTao(
            layLoi(error)
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setKhoiTao(false);
        }
      }
    }

    void taiChiNhanh();

    return () => {
      controller.abort();
    };
  }, [
    isOwner,
    user,
    bootVersion,
  ]);

  // ==========================================
  // TẢI DỮ LIỆU DỰ BÁO
  // ==========================================

  useEffect(() => {
    if (
      !branch ||
      khoiTao ||
      tab !== "direct"
    ) {
      return;
    }

    const controller =
      new AbortController();

    async function taiDuBao() {
      try {
        const response =
          await api.get<KetQua>(
            "/DuBaoNguyenLieu/du-bao",
            {
              params: {
                maChiNhanh: branch,

                soNgay:
                  Number(horizon),

                lichSu:
                  Number(history),
              },

              signal:
                controller.signal,
            }
          );

        if (controller.signal.aborted)
          return;

        if (
          Number(
            response.data.maChiNhanh
          ) !== branch
        ) {
          throw new Error(
            "Dữ liệu trả về không đúng chi nhánh."
          );
        }

        setTrangThaiTai({
          key,

          data: response.data,

          error: "",
        });
      } catch (error) {
        if (
          !controller.signal.aborted &&
          !axios.isCancel(error)
        ) {
          setTrangThaiTai({
            key,
            data: null,
            error: layLoi(error),
          });
        }
      }
    }

    void taiDuBao();

    return () => {
      controller.abort();
    };
  }, [
    branch,
    horizon,
    history,
    key,
    khoiTao,
    tab,
  ]);

  // ==========================================
  // THAY ĐỔI TAB
  // ==========================================

  function doiTab(
    value: "direct" | "bom"
  ) {
    const params =
      new URLSearchParams(
        searchParams
      );

    if (value === "bom") {
      params.set("tab", "bom");
      params.delete("maNguyenLieu");
    } else {
      params.delete("tab");
    }

    setSearchParams(params, {
      replace: true,
    });
  }

  // ==========================================
  // ĐỔI CHI NHÁNH
  // ==========================================

  function doiChiNhanh(
    value: string
  ) {
    const params =
      new URLSearchParams(
        searchParams
      );

    params.set(
      "maChiNhanh",
      value
    );

    params.delete(
      "maNguyenLieu"
    );

    params.delete("tab");

    setSearchParams(params, {
      replace: true,
    });

    setTuKhoa("");
    setDanhMuc("all");
    setFilter("all");
    setLimit(12);
    setThongBaoNhap("");
  }

  // ==========================================
  // MỞ CHI TIẾT
  // ==========================================

  function moChiTiet(
    item: NguyenLieu
  ) {
    const params =
      new URLSearchParams(
        searchParams
      );

    params.set(
      "maChiNhanh",
      String(branch)
    );

    params.set(
      "maNguyenLieu",
      String(item.maNguyenLieu)
    );

    params.delete("tab");

    setSearchParams(params, {
      replace: true,
    });
  }

  // ==========================================
  // ĐÓNG CHI TIẾT
  // ==========================================

  function dongChiTiet() {
    const params =
      new URLSearchParams(
        searchParams
      );

    params.delete(
      "maNguyenLieu"
    );

    setSearchParams(params, {
      replace: true,
    });
  }

  // ==========================================
  // LÀM MỚI
  // ==========================================

  function lamMoi() {
    if (
      loiKhoiTao ||
      !chiNhanhs.length
    ) {
      setBootVersion(
        (v) => v + 1
      );

      return;
    }

    setVersion(
      (v) => v + 1
    );
  }

  // ==========================================
  // NHẬP HÀNG THÀNH CÔNG
  // ==========================================

  function xuLyNhapThanhCong(
    result: {
      maPhieuNhap: number;
      tongTien: number;
    }
  ) {
    setThongBaoNhap(
      `Nhập hàng thành công. ` +
      `Phiếu nhập #${result.maPhieuNhap} ` +
      `— ${tien(result.tongTien)}.`
    );

    dongChiTiet();

    setVersion(
      (v) => v + 1
    );
  }

  // ==========================================
  // THỐNG KÊ
  // ==========================================

  const toanBo =
    data?.danhSach || [];

  const canXuLyGap =
    toanBo.filter(
      (n) =>
        layMucDo(n) === "HetHang" ||
        layMucDo(n) === "NguyCap"
    );

  const sapHet =
    toanBo.filter(
      (n) =>
        layMucDo(n) === "SapHet" ||
        layMucDo(n) === "CanNhap"
    );

  const anToan =
    toanBo.filter(
      (n) =>
        layMucDo(n) === "AnToan"
    );

  const chuaXacDinh =
    toanBo.filter(
      (n) =>
        layMucDo(n) === "ChuaXacDinh"
    );

  const canXuLy =
    toanBo
      .filter(laCanXuLy)
      .sort(
        (a, b) =>
          MUC_DO_ORDER[
            layMucDo(a)
          ] -
          MUC_DO_ORDER[
            layMucDo(b)
          ]
      );

  const danhMucs =
    Array.from(
      new Set(
        toanBo.map(
          (n) =>
            n.tenDanhMucNguyenLieu ||
            "Chưa phân loại"
        )
      )
    ).sort(
      (a, b) =>
        a.localeCompare(b, "vi")
    );

  const tongChiPhi =
    data?.tongChiPhiNhapDuKien ??
    0;

  const soThieuGia =
    toanBo.filter(
      (n) =>
        (n.deXuatNhap ?? 0) > 0 &&
        n.donGiaNhapGanNhat == null
    ).length;

  // ==========================================
  // BỘ LỌC
  // ==========================================

  const danhSachLoc =
    toanBo
      .filter((n) => {
        const dungTuKhoa =
          !tuKhoa.trim() ||
          boDau(
            n.tenNguyenLieu
          ).includes(
            boDau(tuKhoa)
          );

        const dungDanhMuc =
          danhMuc === "all" ||
          (
            n.tenDanhMucNguyenLieu ||
            "Chưa phân loại"
          ) === danhMuc;

        return (
          dungTuKhoa &&
          dungDanhMuc &&
          dungBoLoc(n, filter)
        );
      })
      .sort(
        (a, b) =>
          MUC_DO_ORDER[
            layMucDo(a)
          ] -
          MUC_DO_ORDER[
            layMucDo(b)
          ] ||
          a.tenNguyenLieu.localeCompare(
            b.tenNguyenLieu,
            "vi"
          )
      );

  const selected =
    requestedIngredient && data
      ? toanBo.find(
          (n) =>
            String(
              n.maNguyenLieu
            ) === requestedIngredient
        )
      : undefined;

  function chonLoc(value: BoLoc) {
    setFilter(value);
    setLimit(12);

    tableRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <div className="rring-page">

      <style>{PAGE_CSS}</style>

      {/* HEADER */}

      <header className="rring-header">
        <div>
          <h1>
            Trợ lý nguyên liệu AI
          </h1>

          <p>
            Theo dõi tồn kho, phát hiện nguy cơ
            thiếu hàng và hỗ trợ nhập nguyên liệu.
          </p>
        </div>

        {tab === "direct" && (
          <button
            type="button"
            className="rring-btn secondary"
            disabled={
              khoiTao || loading
            }
            onClick={lamMoi}
          >
            {loading
              ? "Đang cập nhật..."
              : "↻ Làm mới"}
          </button>
        )}
      </header>

      {/* TAB CHÍNH */}

      {isOwner && (
        <nav className="rring-tabs">
          <button
            type="button"
            className={
              tab === "direct"
                ? "active"
                : ""
            }
            onClick={() =>
              doiTab("direct")
            }
          >
            Cảnh báo & nhu cầu
          </button>

          <button
            type="button"
            className={
              tab === "bom"
                ? "active"
                : ""
            }
            onClick={() =>
              doiTab("bom")
            }
          >
            Dự báo theo BOM
          </button>
        </nav>
      )}

      {tab === "bom" ? (
        <DuBaoBOMTab />
      ) : (
        <>

          {/* THÔNG BÁO NHẬP THÀNH CÔNG */}

          {thongBaoNhap && (
            <div
              className="rring-success"
              role="status"
            >
              <div>
                <strong>
                  Nhập hàng thành công
                </strong>

                <p>
                  {thongBaoNhap}
                </p>
              </div>

              <button
                type="button"
                aria-label="Đóng thông báo"
                onClick={() =>
                  setThongBaoNhap("")
                }
              >
                ×
              </button>
            </div>
          )}

          {/* BỘ LỌC CHI NHÁNH */}

          <section className="rring-card">
            <div className="rring-config">
              <label>
                <span>Chi nhánh</span>

                <select
                  value={
                    branch
                      ? String(branch)
                      : ""
                  }
                  disabled={khoiTao}
                  onChange={(e) =>
                    doiChiNhanh(
                      e.target.value
                    )
                  }
                >
                  <option value="">
                    Chọn chi nhánh
                  </option>

                  {chiNhanhs.map(
                    (cn) => (
                      <option
                        key={
                          cn.maChiNhanh
                        }
                        value={
                          cn.maChiNhanh
                        }
                      >
                        {cn.tenChiNhanh}
                      </option>
                    )
                  )}
                </select>
              </label>

              <label>
                <span>
                  Thời gian dự báo
                </span>

                <select
                  value={horizon}
                  onChange={(e) =>
                    setHorizon(
                      e.target.value
                    )
                  }
                >
                  <option value="7">
                    7 ngày
                  </option>

                  <option value="14">
                    14 ngày
                  </option>

                  <option value="30">
                    30 ngày
                  </option>
                </select>
              </label>

              <label>
                <span>
                  Dữ liệu lịch sử
                </span>

                <select
                  value={history}
                  onChange={(e) =>
                    setHistory(
                      e.target.value
                    )
                  }
                >
                  <option value="90">
                    90 ngày
                  </option>

                  <option value="180">
                    180 ngày
                  </option>

                  <option value="365">
                    365 ngày
                  </option>
                </select>
              </label>
            </div>
          </section>

          {/* LOADING */}

          {(khoiTao || loading) && (
            <div className="rring-card rring-loading">
              <div className="rring-spinner" />

              <h3>
                Đang phân tích nguyên liệu
              </h3>

              <p>
                Hệ thống đang kiểm tra tồn kho
                và dữ liệu tiêu dùng.
              </p>
            </div>
          )}

          {/* LỖI */}

          {(loiKhoiTao || error) && (
            <div
              className="rring-error"
              role="alert"
            >
              <p>
                {loiKhoiTao || error}
              </p>

              <button
                type="button"
                className="rring-btn secondary"
                onClick={lamMoi}
              >
                Thử lại
              </button>
            </div>
          )}

          {!khoiTao &&
            requestedBranch &&
            !chiNhanhDuocChon &&
            !loiKhoiTao && (
              <div className="rring-error">
                Chi nhánh trong thông báo
                không hoạt động hoặc bạn không
                có quyền truy cập.
                Vui lòng chọn chi nhánh hợp lệ.
              </div>
            )}

          {data && (
            <>

              {/* THỐNG KÊ */}

              <section className="rring-stats">
                <StatCard
                  title="Cần xử lý gấp"
                  value={
                    canXuLyGap.length
                  }
                  note="Hết hàng hoặc nguy cấp"
                  color="danger"
                  active={
                    filter === "urgent"
                  }
                  onClick={() =>
                    chonLoc("urgent")
                  }
                />

                <StatCard
                  title="Cần bổ sung"
                  value={sapHet.length}
                  note="Sắp hết hoặc cần nhập"
                  color="warning"
                  active={
                    filter === "warning"
                  }
                  onClick={() =>
                    chonLoc("warning")
                  }
                />

                <StatCard
                  title="Tồn kho an toàn"
                  value={anToan.length}
                  note="Chưa phát hiện nguy cơ"
                  color="safe"
                  active={
                    filter === "safe"
                  }
                  onClick={() =>
                    chonLoc("safe")
                  }
                />

                <StatCard
                  title="Chưa xác định"
                  value={
                    chuaXacDinh.length
                  }
                  note="Cần bổ sung dữ liệu"
                  color="neutral"
                  active={
                    filter === "unknown"
                  }
                  onClick={() =>
                    chonLoc("unknown")
                  }
                />
              </section>

              {/* CẢNH BÁO VÀ CHI PHÍ */}

              <section className="rring-overview">

                <div className="rring-card">
                  <div className="rring-section-heading">
                    <div>
                      <h2>
                        Nguyên liệu cần xử lý
                      </h2>

                      <p>
                        Ưu tiên theo mức độ
                        thiếu hàng.
                      </p>
                    </div>

                    <span className="rring-count">
                      {canXuLy.length}
                    </span>
                  </div>

                  {canXuLy.length === 0 ? (
                    <div className="rring-empty">
                      Không có cảnh báo cần
                      xử lý trong kỳ dự báo.
                    </div>
                  ) : (
                    <div className="rring-alert-list">
                      {canXuLy
                        .slice(0, 8)
                        .map((n) => (
                          <button
                            type="button"
                            key={
                              n.maNguyenLieu
                            }
                            className={
                              `rring-alert-item ${layMucDo(n)}`
                            }
                            onClick={() =>
                              moChiTiet(n)
                            }
                          >
                            <div className="rring-alert-icon">
                              !
                            </div>

                            <div className="rring-alert-name">
                              <strong>
                                {n.tenNguyenLieu}
                              </strong>

                              <p>
                                {lyDoCanhBao(n)}
                              </p>
                            </div>

                            <div className="rring-alert-stock">
                              <strong>
                                {soLuong(
                                  n.tonHienTai,
                                  n.donViTinh
                                )}
                              </strong>

                              <small>
                                Tồn hiện tại
                              </small>
                            </div>

                            <StatusBadge
                              item={n}
                            />

                            <span className="rring-arrow">
                              ›
                            </span>
                          </button>
                        ))}
                    </div>
                  )}

                  {canXuLy.length > 8 && (
                    <button
                      type="button"
                      className="rring-btn secondary rring-view-all"
                      onClick={() =>
                        chonLoc("risk")
                      }
                    >
                      Xem tất cả{" "}
                      {canXuLy.length}{" "}
                      nguyên liệu cần xử lý
                    </button>
                  )}
                </div>

                {/* CHI PHÍ */}

                <aside className="rring-summary">
                  <div className="rring-cost">
                    <span>
                      Chi phí nhập dự kiến
                    </span>

                    <strong>
                      {tien(tongChiPhi)}
                    </strong>

                    <p>
                      Trong{" "}
                      {data.soNgayDuBao}{" "}
                      ngày tiếp theo.
                    </p>

                    <div className="rring-cost-divider" />

                    <div className="rring-cost-row">
                      <span>
                        Nguyên liệu đề xuất nhập
                      </span>

                      <b>
                        {
                          toanBo.filter(
                            (n) =>
                              (n.deXuatNhap ??
                                0) > 0
                          ).length
                        }
                      </b>
                    </div>

                    <div className="rring-cost-row">
                      <span>
                        Chưa có giá nhập
                      </span>

                      <b>
                        {soThieuGia}
                      </b>
                    </div>

                    {soThieuGia > 0 && (
                      <small>
                        Tổng dự kiến chưa bao gồm
                        nguyên liệu thiếu đơn giá.
                      </small>
                    )}
                  </div>

                  <div className="rring-card">
                    <h3>
                      Tổng quan dữ liệu
                    </h3>

                    <Info
                      label="Tổng nguyên liệu"
                      value={so(
                        data.tongNguyenLieu
                      )}
                    />

                    <Info
                      label="Đủ dữ liệu dự báo"
                      value={so(
                        data.soDuDuLieu
                      )}
                    />

                    <Info
                      label="Chưa đủ dữ liệu"
                      value={so(
                        data.soChuaDuDuLieu
                      )}
                    />

                    <Info
                      label="Kỳ dự báo"
                      value={
                        `${ngay(
                          data.tuNgayDuBao
                        )} - ${ngay(
                          data.denNgayDuBao
                        )}`
                      }
                    />
                  </div>
                </aside>
              </section>

              {/* KHÔNG TÌM THẤY NGUYÊN LIỆU */}

              {requestedIngredient &&
                !selected && (
                  <div className="rring-error">
                    Không tìm thấy nguyên liệu
                    được liên kết trong thông báo.

                    <button
                      type="button"
                      className="rring-btn secondary"
                      onClick={dongChiTiet}
                    >
                      Bỏ liên kết
                    </button>
                  </div>
                )}

              {/* DANH SÁCH NGUYÊN LIỆU */}

              <section
                className="rring-card"
                ref={tableRef}
              >
                <div className="rring-section-heading">
                  <div>
                    <h2>
                      Kế hoạch nhập nguyên liệu
                    </h2>

                    <p>
                      {danhSachLoc.length} /{" "}
                      {toanBo.length}{" "}
                      nguyên liệu
                    </p>
                  </div>
                </div>

                {/* FILTERS */}

                <div className="rring-filters">
                  <input
                    type="search"
                    placeholder="Tìm nguyên liệu..."
                    value={tuKhoa}
                    onChange={(e) => {
                      setTuKhoa(
                        e.target.value
                      );

                      setLimit(12);
                    }}
                  />

                  <select
                    value={danhMuc}
                    onChange={(e) => {
                      setDanhMuc(
                        e.target.value
                      );

                      setLimit(12);
                    }}
                  >
                    <option value="all">
                      Tất cả danh mục
                    </option>

                    {danhMucs.map((dm) => (
                      <option
                        key={dm}
                        value={dm}
                      >
                        {dm}
                      </option>
                    ))}
                  </select>

                  <select
                    value={filter}
                    onChange={(e) => {
                      setFilter(
                        e.target.value as BoLoc
                      );

                      setLimit(12);
                    }}
                  >
                    <option value="all">
                      Tất cả trạng thái
                    </option>

                    <option value="urgent">
                      Cần xử lý gấp
                    </option>

                    <option value="warning">
                      Cần bổ sung
                    </option>

                    <option value="risk">
                      Tất cả cảnh báo
                    </option>

                    <option value="safe">
                      An toàn
                    </option>

                    <option value="unknown">
                      Chưa xác định
                    </option>
                  </select>
                </div>

                {/* TABLE */}

                <div className="rring-table-scroll">
                  <table className="rring-table">
                    <thead>
                      <tr>
                        <th>
                          Nguyên liệu
                        </th>

                        <th>
                          Tồn hiện tại
                        </th>

                        <th>
                          Nhu cầu dự báo
                        </th>

                        <th>
                          Đề xuất nhập
                        </th>

                        <th>
                          Chi phí dự kiến
                        </th>

                        <th>
                          Trạng thái
                        </th>

                        <th>
                          Thao tác
                        </th>
                      </tr>
                    </thead>

                    <tbody>
                      {danhSachLoc
                        .slice(0, limit)
                        .map((n) => (
                          <tr
                            key={
                              n.maNguyenLieu
                            }
                          >
                            <td>
                              <button
                                type="button"
                                className="rring-name-button"
                                onClick={() =>
                                  moChiTiet(n)
                                }
                              >
                                {n.tenNguyenLieu}
                              </button>

                              <small className="rring-category">
                                {
                                  n.tenDanhMucNguyenLieu ||
                                  "Chưa phân loại"
                                }
                              </small>
                            </td>

                            <td>
                              {soLuong(
                                n.tonHienTai,
                                n.donViTinh
                              )}
                            </td>

                            <td>
                              {soLuong(
                                n.nhuCauDuBao,
                                n.donViTinh
                              )}
                            </td>

                            <td>
                              <strong className={
                                (n.deXuatNhap ??
                                  0) > 0
                                  ? "rring-needed"
                                  : ""
                              }>
                                {soLuong(
                                  n.deXuatNhap,
                                  n.donViTinh
                                )}
                              </strong>
                            </td>

                            <td>
                              {tien(
                                n.chiPhiNhapDuKien
                              )}
                            </td>

                            <td>
                              <StatusBadge
                                item={n}
                              />
                            </td>

                            <td>
                              <button
                                type="button"
                                className={
                                  "rring-action " +
                                  (
                                    laCanXuLy(n)
                                      ? "primary"
                                      : ""
                                  )
                                }
                                onClick={() =>
                                  moChiTiet(n)
                                }
                              >
                                {laCanXuLy(n)
                                  ? "Nhập hàng ›"
                                  : "Chi tiết ›"}
                              </button>
                            </td>
                          </tr>
                        ))}

                      {danhSachLoc.length ===
                        0 && (
                        <tr>
                          <td colSpan={7}>
                            <div className="rring-empty">
                              Không tìm thấy
                              nguyên liệu phù hợp.
                            </div>
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {/* XEM THÊM */}

                {limit <
                  danhSachLoc.length && (
                  <div className="rring-load-more">
                    <button
                      type="button"
                      className="rring-btn secondary"
                      onClick={() =>
                        setLimit(
                          (v) => v + 20
                        )
                      }
                    >
                      Xem thêm nguyên liệu
                    </button>
                  </div>
                )}
              </section>

              <p className="rring-note">
                Dự báo sử dụng dữ liệu tiêu dùng
                trong lịch sử. Số lượng và giá
                nhập cần được kiểm tra trước
                khi xác nhận nhận hàng.
              </p>
            </>
          )}

          {/* MODAL */}

          {selected && data && (
            <ChiTietNguyenLieu
              key={
                `${data.maChiNhanh}-${selected.maNguyenLieu}`
              }

              item={selected}

              maChiNhanh={
                data.maChiNhanh
              }

              tenChiNhanh={
                data.tenChiNhanh
              }

              onClose={dongChiTiet}

              onNhapThanhCong={
                xuLyNhapThanhCong
              }
            />
          )}
        </>
      )}
    </div>
  );
}

// =====================================================
// CSS RIÊNG CỦA TRANG
// Không ảnh hưởng Sidebar và các trang khác.
// =====================================================

const PAGE_CSS = `

.rring-page {
  --green: #193d30;
  --dark: #0f3024;
  --gold: #d6b879;
  --muted: #738078;
  --border: #e3e7df;

  min-height: 100vh;
  padding: 32px;
  background: #f5f4ee;
  color: var(--green);
  font-family: inherit;
}

.rring-page *,
.rring-dialog * {
  box-sizing: border-box;
}

.rring-page button,
.rring-page input,
.rring-page select {
  font-family: inherit;
}

.rring-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  margin-bottom: 26px;
}

.rring-header h1 {
  margin: 0 0 10px;
  color: var(--green);
  font-size: clamp(26px, 3vw, 36px);
  line-height: 1.2;
  letter-spacing: -1.2px;
  font-weight: 800;
}

.rring-header p,
.rring-section-heading p {
  margin: 0;
  font-size: 13px;
  color: var(--muted);
  line-height: 1.7;
}

/* BUTTONS */

.rring-btn {
  min-height: 42px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 11px 17px;
  border: 1px solid #193d30;
  border-radius: 9px;
  background: #193d30;
  color: #fff;
  font-size: 13px;
  font-weight: 750;
  cursor: pointer;
  transition: .2s;
}

.rring-btn.secondary {
  background: #fff;
  color: #193d30;
  border-color: #dce4da;
}

.rring-btn:hover:not(:disabled) {
  box-shadow: 0 3px 12px #193d3010;
  transform: translateY(-1px);
}

.rring-btn:disabled {
  opacity: .5;
  cursor: not-allowed;
}

/* TABS */

.rring-tabs,
.rring-detail-tabs {
  display: flex;
  gap: 24px;
  margin-bottom: 24px;
  border-bottom: 1px solid #dfe5db;
  overflow-x: auto;
}

.rring-tabs button,
.rring-detail-tabs button {
  padding: 14px 4px;
  border: 0;
  border-bottom: 3px solid transparent;
  background: transparent;
  color: #718075;
  font-size: 13px;
  font-weight: 700;
  white-space: nowrap;
  cursor: pointer;
}

.rring-tabs button.active,
.rring-detail-tabs button.active {
  color: #193d30;
  border-bottom-color: #193d30;
}

/* CARDS */

.rring-card {
  min-width: 0;
  padding: 23px;
  margin-bottom: 20px;
  background: #fff;
  border: 1px solid #e3e7df;
  border-radius: 15px;
}

.rring-card h3 {
  margin: 0 0 12px;
  color: #193d30;
  font-size: 16px;
}

/* CONFIG */

.rring-config {
  display: grid;
  grid-template-columns: 1.5fr 1fr 1fr;
  gap: 16px;
}

.rring-config label {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.rring-config label span {
  font-size: 13px;
  font-weight: 700;
  color: #617267;
}

.rring-config select,
.rring-filters input,
.rring-filters select {
  width: 100%;
  min-width: 0;
  min-height: 45px;
  padding: 11px 13px;
  border-radius: 9px;
  border: 1px solid #dce4dc;
  outline: none;
  background: #fff;
  color: #233f34;
  font-size: 13px;
}

.rring-config select:focus,
.rring-filters input:focus,
.rring-filters select:focus {
  border-color: #51836a;
  box-shadow: 0 0 0 3px #193d300b;
}

/* STATS */

.rring-stats {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
  margin-bottom: 22px;
}

.rring-stat {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: space-between;
  min-width: 0;
  min-height: 150px;
  gap: 10px;
  padding: 20px;
  text-align: left;
  border: 1px solid #e3e7df;
  border-radius: 15px;
  background: #fff;
  cursor: pointer;
  transition: .2s;
}

.rring-stat:hover {
  transform: translateY(-3px);
  box-shadow: 0 7px 18px rgba(25,61,48,.07);
}

.rring-stat.selected {
  outline: 2px solid #ae925b;
  outline-offset: 2px;
}

.rring-stat > span {
  font-size: 13px;
  font-weight: 750;
  color: #647369;
}

.rring-stat strong {
  font-size: 38px;
  line-height: 1.2;
  letter-spacing: -1.5px;
}

.rring-stat small {
  color: #788379;
  font-size: 12px;
  line-height: 1.5;
}

.rring-stat.danger {
  background: #fff8f5;
  border-color: #efded8;
}

.rring-stat.danger strong {
  color: #bc5545;
}

.rring-stat.warning {
  background: #fcf8ed;
  border-color: #eee3cb;
}

.rring-stat.warning strong {
  color: #ac8134;
}

.rring-stat.safe {
  background: #193d30;
  border-color: #193d30;
}

.rring-stat.safe strong {
  color: #e3c98e;
}

.rring-stat.safe span,
.rring-stat.safe small {
  color: #d2e2d5;
}

.rring-stat.neutral strong {
  color: #718075;
}

/* OVERVIEW */

.rring-overview {
  display: grid;
  grid-template-columns: minmax(0, 2.2fr) minmax(260px, 1fr);
  align-items: start;
  gap: 18px;
}

.rring-section-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 20px;
}

.rring-section-heading h2 {
  margin: 0 0 7px;
  color: #193d30;
  font-size: 20px;
  font-weight: 800;
  letter-spacing: -.4px;
}

.rring-count {
  padding: 9px 13px;
  border-radius: 9px;
  color: #8e7139;
  background: #f5edda;
  font-size: 15px;
  font-weight: 800;
}

.rring-alert-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.rring-alert-item {
  width: 100%;
  display: grid;
  grid-template-columns: 38px minmax(0,1fr) auto auto 10px;
  align-items: center;
  gap: 12px;
  padding: 15px 12px;
  background: #fafbf8;
  border: 1px solid #e4e8df;
  border-left: 3px solid #c9a961;
  border-radius: 11px;
  text-align: left;
  color: #193d30;
  cursor: pointer;
  transition: .18s;
}

.rring-alert-item:hover {
  border-color: #b6c5b6;
  background: #f0f5ed;
}

.rring-alert-item.HetHang,
.rring-alert-item.NguyCap {
  border-left-color: #c15e4e;
}

.rring-alert-icon {
  width: 36px;
  height: 36px;
  display: grid;
  place-items: center;
  background: #f5ecda;
  border-radius: 10px;
  color: #a37b35;
  font-weight: 800;
  font-size: 19px;
}

.rring-alert-item.HetHang .rring-alert-icon,
.rring-alert-item.NguyCap .rring-alert-icon {
  color: #b64a3e;
  background: #f9e4df;
}

.rring-alert-name strong {
  font-size: 14px;
}

.rring-alert-name p {
  margin: 5px 0 0;
  color: #778379;
  font-size: 12px;
  line-height: 1.6;
}

.rring-alert-stock {
  text-align: right;
}

.rring-alert-stock strong {
  display: block;
  font-size: 15px;
  white-space: nowrap;
}

.rring-alert-stock small {
  display: block;
  margin-top: 4px;
  color: #7d887e;
  font-size: 10px;
  white-space: nowrap;
}

.rring-arrow {
  font-size: 22px;
  color: #819082;
}

.rring-view-all {
  width: 100%;
  margin-top: 14px;
}

/* STATUS */

.rring-status {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 6px 9px;
  border-radius: 20px;
  white-space: nowrap;
  font-size: 11px;
  font-weight: 750;
}

.rring-status-dot {
  width: 7px;
  height: 7px;
  flex-shrink: 0;
  border-radius: 50%;
  background: currentColor;
}

.rring-status.HetHang,
.rring-status.NguyCap {
  background: #fbe7e2;
  color: #b94c3e;
}

.rring-status.SapHet,
.rring-status.CanNhap {
  background: #f8efdb;
  color: #9b7430;
}

.rring-status.AnToan {
  background: #e5f1e7;
  color: #3d794e;
}

.rring-status.ChuaXacDinh {
  background: #eef0ed;
  color: #768077;
}

/* COST */

.rring-cost {
  padding: 24px;
  margin-bottom: 20px;
  background: linear-gradient(145deg,#244d3c,#0f3024);
  color: #fff;
  border-radius: 15px;
}

.rring-cost > span {
  color: #cbdacc;
  font-size: 13px;
  font-weight: 650;
}

.rring-cost > strong {
  display: block;
  margin: 15px 0;
  font-size: clamp(22px,2.5vw,30px);
  line-height: 1.3;
  color: #e3c98e;
  font-weight: 800;
  letter-spacing: -.8px;
  overflow-wrap: anywhere;
}

.rring-cost p,
.rring-cost small {
  color: #c1d1c3;
  font-size: 12px;
  line-height: 1.6;
}

.rring-cost-divider {
  height: 1px;
  margin: 20px 0;
  background: #ffffff26;
}

.rring-cost-row {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  padding: 8px 0;
  font-size: 12px;
}

/* TABLE */

.rring-filters {
  display: grid;
  grid-template-columns: 1.5fr 1fr 1fr;
  gap: 12px;
  margin-bottom: 18px;
}

.rring-table-scroll {
  width: 100%;
  overflow-x: auto;
  border: 1px solid #e6eae3;
  border-radius: 11px;
}

.rring-table {
  width: 100%;
  border-collapse: collapse;
  text-align: left;
  background: #fff;
  font-size: 13px;
}

.rring-table th {
  padding: 15px 13px;
  background: #f2f5ef;
  color: #617566;
  font-size: 11px;
  font-weight: 750;
  white-space: nowrap;
}

.rring-table td {
  padding: 16px 13px;
  border-top: 1px solid #edf0ea;
  color: #355044;
  white-space: nowrap;
}

.rring-table tbody tr:hover {
  background: #fafbf8;
}

.rring-name-button {
  border: 0;
  padding: 0;
  background: transparent;
  color: #193d30;
  text-align: left;
  font-weight: 750;
  font-size: 13px;
  cursor: pointer;
}

.rring-name-button:hover {
  text-decoration: underline;
}

.rring-category {
  display: block;
  margin-top: 5px;
  color: #879387;
  font-size: 11px;
}

.rring-needed {
  color: #aa7830;
}

.rring-action {
  padding: 8px 12px;
  border: 1px solid #dce5db;
  background: #f1f5ef;
  color: #193d30;
  border-radius: 8px;
  font-size: 12px;
  font-weight: 700;
  white-space: nowrap;
  cursor: pointer;
}

.rring-action.primary {
  border-color: #193d30;
  background: #193d30;
  color: #fff;
}

.rring-action:hover {
  opacity: .85;
}

.rring-load-more {
  text-align: center;
  margin-top: 18px;
}

/* MODAL */

.rring-dialog {
  position: fixed;
  inset: 0;
  width: min(970px,calc(100vw - 32px));
  max-width: calc(100vw - 32px);
  max-height: 92vh;
  margin: auto;
  padding: 0;
  border: 1px solid #e0e6dc;
  border-radius: 20px;
  background: #fdfcf8;
  color: #193d30;
  overflow: auto;
  box-shadow: 0 24px 80px #0f30243d;
}

.rring-dialog::backdrop {
  background: rgba(14,40,28,.58);
  backdrop-filter: blur(4px);
}

.rring-detail {
  padding: 26px;
}

.rring-detail-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 15px;
  margin-bottom: 20px;
}

.rring-detail-header small {
  color: #829084;
  font-size: 12px;
}

.rring-detail-header h2 {
  margin: 7px 0 12px;
  color: #193d30;
  font-size: 30px;
  font-weight: 800;
}

.rring-detail-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  color: #768577;
  font-size: 12px;
}

.rring-close {
  width: 37px;
  height: 37px;
  flex-shrink: 0;
  border: 0;
  border-radius: 10px;
  background: #eaf0e8;
  color: #45614f;
  font-size: 25px;
  cursor: pointer;
}

/* ALERT MODAL */

.rring-alert {
  margin-bottom: 16px;
  padding: 16px;
  border: 1px solid #eee0c7;
  border-radius: 12px;
  background: #fcf3df;
  color: #917133;
  font-size: 13px;
}

.rring-alert p {
  margin: 6px 0 0;
  line-height: 1.7;
}

.rring-alert.HetHang,
.rring-alert.NguyCap {
  background: #fff0eb;
  color: #a94839;
  border-color: #efd7d0;
}

.rring-alert.AnToan {
  background: #edf6eb;
  color: #3d7348;
  border-color: #dbe9d7;
}

.rring-alert.ChuaXacDinh {
  background: #f1f2ef;
  color: #6f7c71;
  border-color: #e0e4dd;
}

/* DETAIL METRICS */

.rring-detail-metrics {
  display: grid;
  grid-template-columns: repeat(3,minmax(0,1fr));
  gap: 12px;
  margin-bottom: 20px;
}

.rring-detail-metrics > div {
  padding: 17px;
  border: 1px solid #e5e9df;
  border-radius: 13px;
  background: #f1f5ed;
}

.rring-detail-metrics span {
  display: block;
  color: #748275;
  font-size: 12px;
  font-weight: 650;
}

.rring-detail-metrics strong {
  display: block;
  margin: 10px 0 5px;
  color: #193d30;
  font-size: 29px;
  font-weight: 800;
}

.rring-detail-metrics small {
  color: #859187;
  font-size: 12px;
}

.rring-detail-info {
  display: grid;
  grid-template-columns: repeat(2,minmax(0,1fr));
  gap: 0 25px;
  margin: 20px 0 24px;
}

.rring-info {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 13px 0;
  border-bottom: 1px solid #e9ede5;
  font-size: 12px;
}

.rring-info span {
  color: #7a877b;
}

.rring-info strong {
  color: #345444;
  text-align: right;
  font-size: 12px;
}

.rring-detail-footer {
  display: flex;
  justify-content: flex-end;
  padding-top: 20px;
  margin-top: 20px;
  border-top: 1px solid #e5e9e1;
}

/* CHART */

.rring-chart {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 10px 0;
}

.rring-chart-row {
  display: grid;
  grid-template-columns: 90px minmax(0,1fr) 100px;
  align-items: center;
  gap: 12px;
  font-size: 12px;
}

.rring-chart-row > span {
  color: #788478;
}

.rring-chart-row > strong {
  text-align: right;
  color: #355844;
}

.rring-chart-track {
  height: 12px;
  overflow: hidden;
  border-radius: 20px;
  background: #e8ede5;
}

.rring-chart-fill {
  height: 100%;
  border-radius: 20px;
  background: linear-gradient(90deg,#285440,#82a68a);
}

/* AI MODEL */

.rring-model-current {
  padding: 20px;
  margin-bottom: 18px;
  border: 1px solid #e2e9de;
  border-radius: 12px;
  background: #eef4eb;
}

.rring-model-current small {
  color: #7d8b7e;
}

.rring-model-current strong {
  display: block;
  margin: 7px 0;
  color: #193d30;
  font-size: 21px;
}

.rring-model-current p {
  margin: 0;
  font-size: 12px;
  color: #5e7161;
}

.rring-best {
  display: block;
  margin-top: 5px;
  color: #3d794e;
  font-weight: 700;
}

/* STATES */

.rring-empty {
  padding: 28px 15px;
  text-align: center;
  color: #879185;
  font-size: 13px;
}

.rring-note {
  margin: 20px 0 0;
  color: #849084;
  font-size: 12px;
  line-height: 1.7;
}

.rring-loading {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 45px 15px;
  text-align: center;
}

.rring-loading h3 {
  margin: 17px 0 5px;
  color: #193d30;
}

.rring-loading p {
  color: #829084;
  font-size: 13px;
}

.rring-spinner {
  width: 35px;
  height: 35px;
  border: 3px solid #e2e9e0;
  border-top-color: #193d30;
  border-radius: 50%;
  animation: rring-spin .8s linear infinite;
}

@keyframes rring-spin {
  to {
    transform: rotate(360deg);
  }
}

.rring-error,
.rring-success {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 15px;
  padding: 16px;
  margin: 15px 0;
  border-radius: 12px;
  font-size: 13px;
  line-height: 1.7;
}

.rring-error {
  background: #fdf0ec;
  border: 1px solid #efd9d3;
  color: #a84e42;
}

.rring-success {
  background: #edf6ed;
  border: 1px solid #d4e7d3;
  color: #31653e;
}

.rring-success p,
.rring-error p {
  margin: 4px 0;
}

.rring-success button {
  border: 0;
  background: transparent;
  color: #31653e;
  font-size: 22px;
  cursor: pointer;
}

/* RESPONSIVE */

@media(max-width:1250px) {
  .rring-page {
    padding: 24px;
  }

  .rring-overview {
    grid-template-columns: minmax(0,1.8fr) minmax(240px,1fr);
  }

  .rring-alert-item {
    grid-template-columns: 32px minmax(0,1fr) auto 10px;
  }

  .rring-alert-stock {
    display: none;
  }

  .rring-alert-icon {
    width: 32px;
    height: 32px;
  }

  .rring-stat {
    padding: 15px;
  }
}

@media(max-width:1050px) {
  .rring-overview {
    grid-template-columns: 1fr;
    gap: 0;
  }

  .rring-summary {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 15px;
  }

  .rring-stats {
    grid-template-columns: repeat(2,minmax(0,1fr));
  }
}

@media(max-width:900px) {
  .rring-page {
    padding-top: 70px;
  }
}

@media(max-width:650px) {
  .rring-page {
    padding: 70px 12px 25px;
  }

  .rring-header {
    align-items: flex-start;
    flex-direction: column;
    gap: 14px;
  }

  .rring-header h1 {
    font-size: 27px;
  }

  .rring-header > button {
    align-self: flex-end;
  }

  .rring-card {
    padding: 15px;
    border-radius: 12px;
    margin-bottom: 14px;
  }

  .rring-config,
  .rring-filters {
    grid-template-columns: 1fr;
  }

  .rring-stats {
    gap: 10px;
  }

  .rring-stat {
    min-height: 120px;
    padding: 14px;
  }

  .rring-stat strong {
    font-size: 30px;
  }

  .rring-summary {
    grid-template-columns: 1fr;
    gap: 0;
  }

  .rring-alert-item {
    grid-template-columns: 30px minmax(0,1fr) auto;
    gap: 8px;
    padding: 12px 9px;
  }

  .rring-alert-name strong {
    font-size: 13px;
  }

  .rring-alert-name p {
    font-size: 11px;
  }

  .rring-alert-item .rring-status {
    grid-column: 2;
    justify-self: start;
  }

  .rring-arrow {
    grid-column: 3;
    grid-row: 1;
  }

  .rring-dialog {
    width: calc(100vw - 16px);
    max-width: calc(100vw - 16px);
    max-height: 95vh;
    border-radius: 14px;
  }

  .rring-detail {
    padding: 15px;
  }

  .rring-detail-header h2 {
    font-size: 23px;
  }

  .rring-detail-metrics {
    gap: 7px;
  }

  .rring-detail-metrics > div {
    padding: 11px;
  }

  .rring-detail-metrics strong {
    font-size: 23px;
  }

  .rring-detail-metrics span {
    font-size: 10px;
  }

  .rring-detail-info {
    grid-template-columns: 1fr;
  }

  .rring-detail-tabs {
    gap: 14px;
  }

  .rring-detail-tabs button {
    font-size: 11px;
  }

  .rring-chart-row {
    grid-template-columns: 75px minmax(0,1fr) 65px;
    gap: 8px;
    font-size: 10px;
  }
}

`;