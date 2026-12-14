
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";

import { useNavigate } from "react-router-dom";
import axios from "axios";
import api from "../services/api";
import "./ChiNhanhPage.css";

// =============================================
// KIỂU DỮ LIỆU
// =============================================

type ChiNhanh = {
  maChiNhanh: number;
  tenChiNhanh: string;
  diaChi: string;
  soDienThoai: string | null;
  trangThai: boolean;
  ngayTao: string;
};

type FormData = {
  tenChiNhanh: string;
  diaChi: string;
  soDienThoai: string;
  trangThai: boolean;
};

type IconName =
  | "store"
  | "check"
  | "power"
  | "chart"
  | "location"
  | "phone"
  | "calendar"
  | "edit"
  | "plus"
  | "refresh"
  | "search"
  | "grid"
  | "list"
  | "close"
  | "arrow";

const formMacDinh: FormData = {
  tenChiNhanh: "",
  diaChi: "",
  soDienThoai: "",
  trangThai: true,
};

// =============================================
// ICON SVG
// =============================================

function Icon({
  name,
  size = 22,
}: {
  name: IconName;
  size?: number;
}) {
  const paths: Record<IconName, React.ReactNode> = {
    store: (
      <>
        <path d="M3 9 5 3h14l2 6" />
        <path d="M3 9v2a3 3 0 0 0 6 0V9a3 3 0 0 0 6 0v2a3 3 0 0 0 6 0V9" />
        <path d="M5 14v7h14v-7M9 21v-6h6v6" />
      </>
    ),

    check: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="m8 12 3 3 5-6" />
      </>
    ),

    power: (
      <>
        <path d="M12 2v10M6 5a9 9 0 1 0 12 0" />
      </>
    ),

    chart: (
      <>
        <path d="M3 3v18h18M7 16l5-6 4 3 5-8" />
        <path d="M16 5h5v5" />
      </>
    ),

    location: (
      <>
        <path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z" />
        <circle cx="12" cy="10" r="3" />
      </>
    ),

    phone: (
      <path d="M7 3H4a1 1 0 0 0-1 1 17 17 0 0 0 17 17 1 1 0 0 0 1-1v-3l-5-2-2 3a13 13 0 0 1-8-8l3-2Z" />
    ),

    calendar: (
      <>
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M7 3v4M17 3v4M3 10h18" />
      </>
    ),

    edit: (
      <>
        <path d="m15 5 4 4M4 20l5-1L21 7l-4-4L5 15Z" />
      </>
    ),

    plus: <path d="M12 5v14M5 12h14" />,

    refresh: (
      <path d="M20 10a8 8 0 1 0-2 8M20 4v6h-6" />
    ),

    search: (
      <>
        <circle cx="10" cy="10" r="6" />
        <path d="m15 15 6 6" />
      </>
    ),

    grid: (
      <>
        <rect x="3" y="3" width="7" height="7" rx="1" />
        <rect x="14" y="3" width="7" height="7" rx="1" />
        <rect x="3" y="14" width="7" height="7" rx="1" />
        <rect x="14" y="14" width="7" height="7" rx="1" />
      </>
    ),

    list: (
      <path d="M8 5h13M8 12h13M8 19h13M3 5h.01M3 12h.01M3 19h.01" />
    ),

    close: <path d="m6 6 12 12M18 6 6 18" />,

    arrow: <path d="M20 12H4m6-6-6 6 6 6" />,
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

// =============================================
// HÀM TIỆN ÍCH
// =============================================

function boDau(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase();
}

function dinhDangNgay(value: string) {
  if (!value) return "—";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString("vi-VN");
}

function layLoi(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data;

    if (error.response?.status === 401) {
      return "Phiên đăng nhập đã hết hạn.";
    }

    if (error.response?.status === 403) {
      return "Bạn không có quyền thực hiện thao tác này.";
    }

    if (typeof data?.message === "string") {
      return data.message;
    }

    if (data?.errors) {
      return Object.values(data.errors)
        .flat()
        .join(" ");
    }

    return error.response
      ? `Lỗi API: ${error.response.status}`
      : "Không thể kết nối Backend.";
  }

  return error instanceof Error
    ? error.message
    : "Có lỗi xảy ra. Vui lòng thử lại.";
}

// =============================================
// TRẠNG THÁI CHI NHÁNH
// =============================================

function TrangThai({
  active,
}: {
  active: boolean;
}) {
  return (
    <span
      className={`cn-status ${
        active ? "active" : "inactive"
      }`}
    >
      {active
        ? "Đang hoạt động"
        : "Ngừng hoạt động"}
    </span>
  );
}

// =============================================
// THẺ THỐNG KÊ
// =============================================

function Stat({
  label,
  value,
  note,
  icon,
  color = "green",
}: {
  label: string;
  value: string | number;
  note: string;
  icon: IconName;
  color?: "green" | "gold" | "red" | "blue";
}) {
  return (
    <article className={`cn-stat ${color}`}>

      <div className="cn-stat-icon">
        <Icon name={icon} size={25} />
      </div>

      <div className="cn-stat-content">

        <span>{label}</span>

        <strong>{value}</strong>

        <small>{note}</small>

      </div>

    </article>
  );
}

// =============================================
// THẺ CHI NHÁNH
// =============================================

function BranchCard({
  item,
  saving,
  onEdit,
  onToggle,
}: {
  item: ChiNhanh;
  saving: boolean;
  onEdit: () => void;
  onToggle: () => void;
}) {
  return (
    <article
      className={`cn-branch-card ${
        !item.trangThai ? "is-inactive" : ""
      }`}
    >

      <div className="cn-card-banner">

        <div className="cn-store-icon">

          <Icon name="store" size={40} />

        </div>

        <span className="cn-branch-code">

          CN{String(item.maChiNhanh)
            .padStart(3, "0")}

        </span>

        <TrangThai active={item.trangThai} />

      </div>

      <div className="cn-card-content">

        <small className="cn-card-label">
          RESTAURANT BRANCH
        </small>

        <h3>{item.tenChiNhanh}</h3>

        <div className="cn-card-info">

          <div>

            <span className="cn-info-icon">
              <Icon name="location" size={18} />
            </span>

            <div>

              <small>Địa chỉ</small>

              <p>{item.diaChi}</p>

            </div>

          </div>

          <div>

            <span className="cn-info-icon">
              <Icon name="phone" size={18} />
            </span>

            <div>

              <small>Số điện thoại</small>

              <p>
                {item.soDienThoai ||
                  "Chưa cập nhật"}
              </p>

            </div>

          </div>

          <div>

            <span className="cn-info-icon">
              <Icon name="calendar" size={18} />
            </span>

            <div>

              <small>Ngày khởi tạo</small>

              <p>
                {dinhDangNgay(item.ngayTao)}
              </p>

            </div>

          </div>

        </div>

        <div className="cn-card-footer">

          <button
            className="cn-btn cn-btn-outline"
            disabled={saving}
            onClick={onEdit}
          >

            <Icon name="edit" size={16} />

            Chỉnh sửa

          </button>

          <button
            className={`cn-btn ${
              item.trangThai
                ? "cn-btn-danger"
                : "cn-btn-primary"
            }`}
            disabled={saving}
            onClick={onToggle}
          >

            <Icon name="power" size={16} />

            {item.trangThai
              ? "Ngừng hoạt động"
              : "Kích hoạt"}

          </button>

        </div>

      </div>

    </article>
  );
}

// =============================================
// COMPONENT CHÍNH
// =============================================

export default function ChiNhanhPage() {
  const navigate = useNavigate();

  const [danhSach, setDanhSach] =
    useState<ChiNhanh[]>([]);

  const [tuKhoa, setTuKhoa] =
    useState("");

  const [boLoc, setBoLoc] =
    useState("all");

  const [kieuHienThi, setKieuHienThi] =
    useState<"grid" | "list">("grid");

  const [loading, setLoading] =
    useState(true);

  const [saving, setSaving] =
    useState(false);

  const [loi, setLoi] =
    useState("");

  const [loiForm, setLoiForm] =
    useState("");

  const [thongBao, setThongBao] =
    useState("");

  const [moModal, setMoModal] =
    useState(false);

  const [dangSua, setDangSua] =
    useState<ChiNhanh | null>(null);

  const [form, setForm] =
    useState<FormData>({
      ...formMacDinh,
    });

  const [chiNhanhXacNhan, setChiNhanhXacNhan] =
    useState<ChiNhanh | null>(null);

  const [canKiemTraLai, setCanKiemTraLai] =
    useState(false);

  const requestLock = useRef(false);

  const taiLock = useRef(false);

  // ===========================================
  // XỬ LÝ LỖI
  // ===========================================

  function xuLyLoi(error: unknown) {
    if (
      axios.isAxiosError(error) &&
      error.response?.status === 401
    ) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");

      navigate("/login", {
        replace: true,
      });
    }

    return layLoi(error);
  }

  function laLoiKhongRoKetQua(
    error: unknown
  ) {
    return (
      axios.isAxiosError(error) &&
      (
        !error.response ||
        error.response.status >= 500
      )
    );
  }

  // ===========================================
  // TẢI DANH SÁCH CHI NHÁNH
  // ===========================================

  async function taiDanhSach() {
    const response =
      await api.get<ChiNhanh[]>("/ChiNhanh");

    const data = [...response.data]
      .sort((a, b) =>
        a.maChiNhanh - b.maChiNhanh
      );

    setDanhSach(data);

    return data;
  }

  async function lamMoi() {
    if (
      taiLock.current ||
      requestLock.current
    ) return;

    taiLock.current = true;

    try {

      setLoading(true);
      setLoi("");

      await taiDanhSach();

      setCanKiemTraLai(false);

    } catch (error) {

      setLoi(xuLyLoi(error));

    } finally {

      taiLock.current = false;
      setLoading(false);

    }
  }

  useEffect(() => {
    void lamMoi();
  }, []);

  async function taiLaiSauKhiLuu() {
    try {

      await taiDanhSach();

    } catch {

      setCanKiemTraLai(true);

      setLoi(
        "Đã lưu thành công nhưng chưa tải lại " +
        "được danh sách. Hãy nhấn Làm mới."
      );

    }
  }

  // ===========================================
  // THỐNG KÊ VÀ BỘ LỌC
  // ===========================================

  const tongChiNhanh =
    danhSach.length;

  const dangHoatDong =
    danhSach.filter(cn =>
      cn.trangThai
    ).length;

  const ngungHoatDong =
    danhSach.filter(cn =>
      !cn.trangThai
    ).length;

  const tyLeHoatDong =
    tongChiNhanh
      ? dangHoatDong / tongChiNhanh * 100
      : 0;

  const danhSachLoc =
    danhSach.filter(cn => {

      const keyword =
        boDau(tuKhoa.trim());

      const dungTuKhoa =
        boDau([
          cn.tenChiNhanh,
          cn.diaChi,
          cn.soDienThoai || "",
          `CN${cn.maChiNhanh}`,
          `CN${String(cn.maChiNhanh)
            .padStart(3, "0")}`,
        ].join(" "))
          .includes(keyword);

      const dungTrangThai =
        boLoc === "all" ||

        (
          boLoc === "active" &&
          cn.trangThai
        ) ||

        (
          boLoc === "inactive" &&
          !cn.trangThai
        );

      return (
        dungTuKhoa &&
        dungTrangThai
      );

    });

  const khoaThaoTac =
    loading ||
    saving ||
    canKiemTraLai;

  // ===========================================
  // THÊM CHI NHÁNH
  // ===========================================

  function moThemMoi() {
    if (khoaThaoTac) return;

    setDangSua(null);

    setForm({
      ...formMacDinh,
    });

    setLoiForm("");
    setLoi("");
    setThongBao("");
    setMoModal(true);
  }

  // ===========================================
  // CHỈNH SỬA
  // ===========================================

  function moChinhSua(cn: ChiNhanh) {
    if (khoaThaoTac) return;

    setDangSua(cn);

    setForm({
      tenChiNhanh: cn.tenChiNhanh,
      diaChi: cn.diaChi,
      soDienThoai: cn.soDienThoai || "",
      trangThai: cn.trangThai,
    });

    setLoiForm("");
    setLoi("");
    setThongBao("");
    setMoModal(true);
  }

  function dongModal() {
    if (requestLock.current) return;

    setMoModal(false);
    setDangSua(null);
    setLoiForm("");
    setForm({ ...formMacDinh });
  }

  // ===========================================
  // LƯU THÔNG TIN
  // ===========================================

  async function luuChiNhanh(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (
      requestLock.current ||
      khoaThaoTac
    ) return;

    setLoiForm("");
    setThongBao("");

    const ten =
      form.tenChiNhanh.trim();

    const diaChi =
      form.diaChi.trim();

    if (!ten) {

      setLoiForm(
        "Tên chi nhánh không được để trống."
      );

      return;
    }

    if (!diaChi) {

      setLoiForm(
        "Địa chỉ không được để trống."
      );

      return;
    }

    requestLock.current = true;

    let daGuiYeuCauLuu = false;

    try {

      setSaving(true);
      setLoi("");

      const payload = {
        tenChiNhanh: ten,
        diaChi,
        soDienThoai:
          form.soDienThoai.trim() || null,
        trangThai: form.trangThai,
      };

      if (dangSua) {

        // Đọc trạng thái hiện tại trước khi sửa
        // để hạn chế ghi đè trạng thái cũ.

        const response =
          await api.get<ChiNhanh[]>("/ChiNhanh");

        const hienTai =
          response.data.find(cn =>
            cn.maChiNhanh ===
              dangSua.maChiNhanh
          );

        if (!hienTai) {

          throw new Error(
            "Không tìm thấy chi nhánh cần cập nhật."
          );

        }

        daGuiYeuCauLuu = true;

        await api.put(
          `/ChiNhanh/${dangSua.maChiNhanh}`,
          {
            ...payload,

            trangThai: hienTai.trangThai,
          }
        );

        setThongBao(
          "Cập nhật chi nhánh thành công."
        );

      } else {

        daGuiYeuCauLuu = true;

        await api.post(
          "/ChiNhanh",
          payload
        );

        setThongBao(
          "Thêm chi nhánh thành công."
        );

      }

      setMoModal(false);
      setDangSua(null);
      setForm({ ...formMacDinh });

      await taiLaiSauKhiLuu();

    } catch (error) {

      if (
        daGuiYeuCauLuu &&
        laLoiKhongRoKetQua(error)
      ) {

        setMoModal(false);

        setCanKiemTraLai(true);

        setLoi(
          "Chưa xác định được thao tác vừa gửi " +
          "đã thành công hay chưa. Hãy làm mới " +
          "và kiểm tra danh sách trước khi thực hiện lại."
        );

      } else {

        setLoiForm(xuLyLoi(error));

      }

    } finally {

      requestLock.current = false;
      setSaving(false);

    }
  }

  // ===========================================
  // THAY ĐỔI TRẠNG THÁI
  // ===========================================

  function moXacNhanTrangThai(cn: ChiNhanh) {
    if (khoaThaoTac) return;

    setLoi("");
    setThongBao("");
    setChiNhanhXacNhan(cn);
  }

  async function doiTrangThai() {
    if (
      !chiNhanhXacNhan ||
      requestLock.current ||
      khoaThaoTac
    ) return;

    const cn = chiNhanhXacNhan;

    const trangThaiMoi =
      !cn.trangThai;

    requestLock.current = true;

    try {

      setSaving(true);
      setLoi("");
      setThongBao("");

      await api.patch(
        `/ChiNhanh/${cn.maChiNhanh}/trang-thai`,
        trangThaiMoi,
        {
          headers: {
            "Content-Type":
              "application/json",
          },
        }
      );

      setThongBao(
        trangThaiMoi
          ? "Đã kích hoạt chi nhánh."
          : "Đã ngừng hoạt động chi nhánh."
      );

      setChiNhanhXacNhan(null);

      await taiLaiSauKhiLuu();

    } catch (error) {

      setChiNhanhXacNhan(null);

      if (laLoiKhongRoKetQua(error)) {

        setCanKiemTraLai(true);

        setLoi(
          "Chưa xác định được trạng thái mới. " +
          "Hãy làm mới danh sách để kiểm tra."
        );

      } else {

        setLoi(xuLyLoi(error));

      }

    } finally {

      requestLock.current = false;
      setSaving(false);

    }
  }

  // ===========================================
  // KHÓA CUỘN NỀN KHI MỞ MODAL
  // ===========================================

  useEffect(() => {

    if (
      !moModal &&
      !chiNhanhXacNhan
    ) return;

    const oldOverflow =
      document.body.style.overflow;

    document.body.style.overflow =
      "hidden";

    function handleEscape(
      event: KeyboardEvent
    ) {
      if (
        event.key === "Escape" &&
        !requestLock.current
      ) {

        setMoModal(false);
        setChiNhanhXacNhan(null);
        setDangSua(null);
        setLoiForm("");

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

  }, [moModal, chiNhanhXacNhan]);

  // ===========================================
  // GIAO DIỆN
  // ===========================================

  return (

    <div className="cn-page">

      

      <main className="cn-main">

        {/* BANNER */}

        <section className="cn-hero">

          <div className="cn-hero-content">

            <small>
              BRANCH MANAGEMENT
            </small>

            <h1>Quản lý chi nhánh</h1>

            <p>

              Quản lý thông tin, trạng thái hoạt động
              và mở rộng hệ thống nhà hàng.

            </p>

            <span className="cn-hero-tag">

              <Icon name="store" size={15} />

              Quản trị toàn hệ thống

            </span>

          </div>

          <div
            className="cn-hero-art"
            aria-hidden="true"
          />

        </section>

        {/* THÔNG BÁO */}

        {loi && (

          <div
            className="cn-alert-error"
            role="alert"
          >

            {loi}

          </div>

        )}

        {thongBao && (

          <div
            className="cn-alert-success"
            role="status"
          >

            <Icon name="check" size={20} />

            {thongBao}

          </div>

        )}

        {canKiemTraLai && (

          <div className="cn-alert-warning">

            <p>

              Các thao tác cập nhật đang tạm khóa.
              Hãy tải lại danh sách để kiểm tra
              dữ liệu mới nhất.

            </p>

            <button
              className="cn-btn cn-btn-outline"
              onClick={() => void lamMoi()}
              disabled={loading || saving}
            >

              <Icon name="refresh" size={16} />

              Làm mới

            </button>

          </div>

        )}

        {/* THỐNG KÊ */}

        <section className="cn-stats">

          <Stat
            label="Tổng chi nhánh"
            value={loading ? "—" : tongChiNhanh}
            note="Chi nhánh trong hệ thống"
            icon="store"
          />

          <Stat
            label="Đang hoạt động"
            value={loading ? "—" : dangHoatDong}
            note="Trạng thái đã kích hoạt"
            icon="check"
          />

          <Stat
            label="Ngừng hoạt động"
            value={loading ? "—" : ngungHoatDong}
            note="Chi nhánh đã vô hiệu hóa"
            icon="power"
            color="red"
          />

          <Stat
            label="Tỷ lệ hoạt động"
            value={
              loading || !tongChiNhanh
                ? "—"
                : `${Math.round(tyLeHoatDong)}%`
            }
            note="Trên tổng số chi nhánh"
            icon="chart"
            color="gold"
          />

        </section>

        {/* TỔNG QUAN HỆ THỐNG */}

        <section className="cn-system-overview">

          <div className="cn-system-content">

            <span className="cn-system-label">

              NETWORK OVERVIEW

            </span>

            <h2>Tổng quan hệ thống nhà hàng</h2>

            <p>

              Theo dõi trạng thái kích hoạt
              của các chi nhánh từ một
              không gian quản lý tập trung.

            </p>

            <div className="cn-system-numbers">

              <div>

                <small>Đang hoạt động</small>

                <strong>

                  {loading
                    ? "—"
                    : dangHoatDong}

                </strong>

              </div>

              <div>

                <small>Ngừng hoạt động</small>

                <strong>

                  {loading
                    ? "—"
                    : ngungHoatDong}

                </strong>

              </div>

            </div>

          </div>

          <div className="cn-system-chart">

            <div
              className="cn-donut"
              style={{
                background: loading || !tongChiNhanh
                  ? "#ffffff20"
                  : `conic-gradient(
                    #edc675 0% ${tyLeHoatDong}%,
                    #ffffff25 ${tyLeHoatDong}% 100%
                  )`,
              }}
            >

              <div>

                <small>Tỷ lệ hoạt động</small>

                <strong>

                  {loading || !tongChiNhanh
                    ? "—"
                    : `${Math.round(tyLeHoatDong)}%`}

                </strong>

                <span>

                  {loading
                    ? "Đang tải"
                    : `${dangHoatDong}/${tongChiNhanh} chi nhánh`}

                </span>

              </div>

            </div>

          </div>

        </section>

        {/* DANH SÁCH CHI NHÁNH */}

        <section className="cn-panel">

          <div className="cn-section-heading">

            <div className="cn-section-title">

              <small>
                BRANCH DIRECTORY
              </small>

              <h2>Danh sách chi nhánh</h2>

              <p>

                {danhSachLoc.length}
                {" / "}
                {tongChiNhanh}
                {" "}chi nhánh

              </p>

            </div>

            <div className="cn-buttons">

              <button
                className="cn-btn cn-btn-outline"
                onClick={() => void lamMoi()}
                disabled={loading || saving}
              >

                <Icon name="refresh" size={17} />

                Làm mới

              </button>

              <button
                className="cn-btn cn-btn-primary"
                onClick={moThemMoi}
                disabled={khoaThaoTac}
              >

                <Icon name="plus" size={18} />

                Thêm chi nhánh

              </button>

            </div>

          </div>

          {/* BỘ LỌC */}

          <div className="cn-filters">

            <div className="cn-search">

              <Icon name="search" size={19} />

              <input
                value={tuKhoa}
                onChange={e =>
                  setTuKhoa(e.target.value)
                }
                placeholder={
                  "Tìm tên, địa chỉ hoặc số điện thoại..."
                }
                aria-label="Tìm chi nhánh"
              />

            </div>

            <select
              value={boLoc}
              onChange={e =>
                setBoLoc(e.target.value)
              }
              aria-label="Lọc trạng thái chi nhánh"
            >

              <option value="all">
                Tất cả trạng thái
              </option>

              <option value="active">
                Đang hoạt động
              </option>

              <option value="inactive">
                Ngừng hoạt động
              </option>

            </select>

            <div className="cn-view-switch">

              <button
                className={
                  kieuHienThi === "grid"
                    ? "active"
                    : ""
                }
                onClick={() =>
                  setKieuHienThi("grid")
                }
                aria-label="Hiển thị dạng thẻ"
                aria-pressed={kieuHienThi === "grid"}
                title="Dạng thẻ"
              >

                <Icon name="grid" size={18} />

              </button>

              <button
                className={
                  kieuHienThi === "list"
                    ? "active"
                    : ""
                }
                onClick={() =>
                  setKieuHienThi("list")
                }
                aria-label="Hiển thị dạng bảng"
                aria-pressed={kieuHienThi === "list"}
                title="Dạng bảng"
              >

                <Icon name="list" size={20} />

              </button>

            </div>

          </div>

          {/* TAB TRẠNG THÁI */}

          <div className="cn-filter-tabs">

            {[
              {
                value: "all",
                label: "Tất cả",
                count: tongChiNhanh,
              },

              {
                value: "active",
                label: "Đang hoạt động",
                count: dangHoatDong,
              },

              {
                value: "inactive",
                label: "Ngừng hoạt động",
                count: ngungHoatDong,
              },
            ].map(t => (

              <button
                key={t.value}
                className={
                  boLoc === t.value
                    ? "active"
                    : ""
                }
                onClick={() =>
                  setBoLoc(t.value)
                }
              >

                {t.label}

                <span>
                  {loading ? "—" : t.count}
                </span>

              </button>

            ))}

          </div>

          {/* HIỂN THỊ DỮ LIỆU */}

          {loading ? (

            <div className="cn-loading">

              <span />

              Đang tải danh sách chi nhánh...

            </div>

          ) : !danhSachLoc.length ? (

            <div className="cn-empty-state">

              <div>

                <Icon name="store" size={42} />

              </div>

              <h3>

                {tongChiNhanh
                  ? "Không tìm thấy chi nhánh"
                  : "Chưa có chi nhánh được tải"}

              </h3>

              <p>

                {tongChiNhanh
                  ? "Thử thay đổi từ khóa hoặc bộ lọc."
                  : "Kiểm tra kết nối hoặc thêm chi nhánh mới."}

              </p>

              <button
                className="cn-btn cn-btn-outline"
                disabled={saving}
                onClick={() => {

                  setTuKhoa("");
                  setBoLoc("all");

                  if (!tongChiNhanh) {
                    void lamMoi();
                  }

                }}
              >

                {tongChiNhanh
                  ? "Xóa bộ lọc"
                  : "Tải lại danh sách"}

              </button>

            </div>

          ) : kieuHienThi === "grid" ? (

            <div className="cn-branch-grid">

              {danhSachLoc.map(cn => (

                <BranchCard
                  key={cn.maChiNhanh}
                  item={cn}
                  saving={khoaThaoTac}
                  onEdit={() =>
                    moChinhSua(cn)
                  }
                  onToggle={() =>
                    moXacNhanTrangThai(cn)
                  }
                />

              ))}

              {boLoc === "all" &&
                !tuKhoa.trim() && (

                  <button
                    className="cn-add-card"
                    disabled={khoaThaoTac}
                    onClick={moThemMoi}
                  >

                    <span>

                      <Icon name="plus" size={32} />

                    </span>

                    <strong>Thêm chi nhánh mới</strong>

                    <small>

                      Mở rộng hệ thống nhà hàng

                    </small>

                  </button>

                )}

            </div>

          ) : (

            <div className="cn-table-scroll">

              <table className="cn-table">

                <thead>

                  <tr>

                    <th>Mã chi nhánh</th>
                    <th>Tên chi nhánh</th>
                    <th>Địa chỉ</th>
                    <th>Số điện thoại</th>
                    <th>Ngày tạo</th>
                    <th>Trạng thái</th>
                    <th>Thao tác</th>

                  </tr>

                </thead>

                <tbody>

                  {danhSachLoc.map(cn => (

                    <tr key={cn.maChiNhanh}>

                      <td>

                        CN{String(cn.maChiNhanh)
                          .padStart(3, "0")}

                      </td>

                      <td>

                        <div className="cn-table-name">

                          <span>

                            <Icon
                              name="store"
                              size={21}
                            />

                          </span>

                          <strong>

                            {cn.tenChiNhanh}

                          </strong>

                        </div>

                      </td>

                      <td>{cn.diaChi}</td>

                      <td className="cn-nowrap">

                        {cn.soDienThoai || "—"}

                      </td>

                      <td className="cn-nowrap">

                        {dinhDangNgay(cn.ngayTao)}

                      </td>

                      <td>

                        <TrangThai
                          active={cn.trangThai}
                        />

                      </td>

                      <td>

                        <div className="cn-buttons">

                          <button
                            className="cn-btn cn-btn-outline cn-btn-small"
                            onClick={() =>
                              moChinhSua(cn)
                            }
                            disabled={khoaThaoTac}
                          >

                            <Icon
                              name="edit"
                              size={14}
                            />

                            Sửa

                          </button>

                          <button
                            className={`cn-btn cn-btn-small ${
                              cn.trangThai
                                ? "cn-btn-danger"
                                : "cn-btn-primary"
                            }`}
                            onClick={() =>
                              moXacNhanTrangThai(cn)
                            }
                            disabled={khoaThaoTac}
                          >

                            {cn.trangThai
                              ? "Ngừng"
                              : "Kích hoạt"}

                          </button>

                        </div>

                      </td>

                    </tr>

                  ))}

                </tbody>

              </table>

            </div>

          )}

          <div className="cn-panel-footer">

            <span>

              Hiển thị {danhSachLoc.length}
              {" / "}
              {tongChiNhanh} chi nhánh

            </span>

            <span>

              Quản trị toàn hệ thống

            </span>

          </div>

        </section>

        {/* FOOTER */}

        <footer className="cn-footer">

          <strong>RestoRevenue AI</strong>

          {" — Restaurant Branch Management"}

        </footer>

      </main>

      {/* =========================================
          MODAL THÊM VÀ CHỈNH SỬA
      ========================================= */}

      {moModal && (

        <div
          className="cn-modal-overlay"
          onMouseDown={e => {

            if (e.target === e.currentTarget) {
              dongModal();
            }

          }}
        >

          <section
            className="cn-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="cn-form-title"
          >

            <div className="cn-modal-header">

              <div className="cn-modal-heading">

                <span>

                  <Icon name="store" size={27} />

                </span>

                <div>

                  <small>

                    BRANCH INFORMATION

                  </small>

                  <h2 id="cn-form-title">

                    {dangSua
                      ? "Chỉnh sửa chi nhánh"
                      : "Thêm chi nhánh mới"}

                  </h2>

                </div>

              </div>

              <button
                className="cn-close"
                onClick={dongModal}
                disabled={saving}
                aria-label="Đóng"
              >

                <Icon name="close" />

              </button>

            </div>

            <form onSubmit={luuChiNhanh}>

              <div className="cn-modal-body">

                {loiForm && (

                  <div
                    className="cn-alert-error"
                    role="alert"
                  >

                    {loiForm}

                  </div>

                )}

                <div className="cn-field">

                  <label htmlFor="cn-name">

                    Tên chi nhánh *

                  </label>

                  <input
                    id="cn-name"
                    autoFocus
                    required
                    value={form.tenChiNhanh}
                    onChange={e =>
                      setForm(prev => ({
                        ...prev,
                        tenChiNhanh:
                          e.target.value,
                      }))
                    }
                    placeholder="Nhập tên chi nhánh"
                    disabled={saving}
                  />

                </div>

                <div className="cn-field">

                  <label htmlFor="cn-address">

                    Địa chỉ *

                  </label>

                  <textarea
                    id="cn-address"
                    required
                    value={form.diaChi}
                    onChange={e =>
                      setForm(prev => ({
                        ...prev,
                        diaChi: e.target.value,
                      }))
                    }
                    placeholder="Nhập địa chỉ chi nhánh"
                    rows={3}
                    disabled={saving}
                  />

                </div>

                <div className="cn-field">

                  <label htmlFor="cn-phone">

                    Số điện thoại

                  </label>

                  <input
                    id="cn-phone"
                    type="tel"
                    value={form.soDienThoai}
                    onChange={e =>
                      setForm(prev => ({
                        ...prev,
                        soDienThoai:
                          e.target.value,
                      }))
                    }
                    placeholder="Nhập số điện thoại"
                    disabled={saving}
                  />

                </div>

                {!dangSua && (

                  <div className="cn-field">

                    <label htmlFor="cn-state">

                      Trạng thái ban đầu

                    </label>

                    <select
                      id="cn-state"
                      value={String(form.trangThai)}
                      onChange={e =>
                        setForm(prev => ({
                          ...prev,

                          trangThai:
                            e.target.value === "true",
                        }))
                      }
                      disabled={saving}
                    >

                      <option value="true">

                        Đang hoạt động

                      </option>

                      <option value="false">

                        Ngừng hoạt động

                      </option>

                    </select>

                  </div>

                )}

                {dangSua && (

                  <div className="cn-form-note">

                    <TrangThai
                      active={dangSua.trangThai}
                    />

                    <p>

                      Trạng thái chi nhánh được quản lý
                      bằng nút Ngừng hoạt động hoặc
                      Kích hoạt riêng.

                    </p>

                  </div>

                )}

              </div>

              <div className="cn-actions">

                <button
                  type="button"
                  className="cn-btn cn-btn-outline"
                  onClick={dongModal}
                  disabled={saving}
                >

                  Hủy

                </button>

                <button
                  type="submit"
                  className="cn-btn cn-btn-primary"
                  disabled={
                    saving ||
                    !form.tenChiNhanh.trim() ||
                    !form.diaChi.trim()
                  }
                >

                  <Icon name="check" size={18} />

                  {saving
                    ? "Đang lưu..."
                    : dangSua
                      ? "Lưu thay đổi"
                      : "Thêm chi nhánh"}

                </button>

              </div>

            </form>

          </section>

        </div>

      )}

      {/* =========================================
          MODAL XÁC NHẬN TRẠNG THÁI
      ========================================= */}

      {chiNhanhXacNhan && (

        <div
          className="cn-modal-overlay"
          onMouseDown={e => {

            if (
              e.target === e.currentTarget &&
              !requestLock.current
            ) {
              setChiNhanhXacNhan(null);
            }

          }}
        >

          <section
            className="cn-confirm-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="cn-confirm-title"
          >

            <div className={`cn-confirm-icon ${
              chiNhanhXacNhan.trangThai
                ? "danger"
                : "success"
            }`}>

              <Icon name="power" size={32} />

            </div>

            <h2 id="cn-confirm-title">

              {chiNhanhXacNhan.trangThai
                ? "Ngừng hoạt động chi nhánh?"
                : "Kích hoạt lại chi nhánh?"}

            </h2>

            <p>

              {chiNhanhXacNhan.tenChiNhanh}

            </p>

            {chiNhanhXacNhan.trangThai ? (

              <div className="cn-confirm-warning">

                Hãy đảm bảo chi nhánh không còn
                ca làm việc đang mở hoặc đơn hàng
                đang phục vụ trước khi ngừng hoạt động.

                <br />

                <br />

                Thao tác này thay đổi trạng thái
                chi nhánh, không xóa dữ liệu lịch sử.

              </div>

            ) : (

              <div className="cn-form-note">

                Chi nhánh sẽ được chuyển lại
                sang trạng thái hoạt động.

              </div>

            )}

            <div className="cn-confirm-actions">

              <button
                autoFocus
                className="cn-btn cn-btn-outline"
                disabled={saving}
                onClick={() =>
                  setChiNhanhXacNhan(null)
                }
              >

                Hủy

              </button>

              <button
                className={`cn-btn ${
                  chiNhanhXacNhan.trangThai
                    ? "cn-btn-confirm-danger"
                    : "cn-btn-primary"
                }`}
                disabled={saving}
                onClick={() =>
                  void doiTrangThai()
                }
              >

                {saving
                  ? "Đang cập nhật..."
                  : chiNhanhXacNhan.trangThai
                    ? "Xác nhận ngừng"
                    : "Xác nhận kích hoạt"}

              </button>

            </div>

          </section>

        </div>

      )}

    </div>
  );
}
