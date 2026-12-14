
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";

import { useNavigate } from "react-router-dom";
import axios from "axios";
import api from "../services/api";
import "./QuanLyMonAnPage.css";

// ============================================
// KIỂU DỮ LIỆU
// ============================================

type MonAn = {
  maMon: number;
  tenMon: string;
  maDanhMuc: number;
  tenDanhMuc: string;
  giaBan: number;
  hinhAnh: string | null;
  moTa: string | null;
  trangThai: boolean;
};

type DanhMuc = {
  maDanhMuc: number;
  tenDanhMuc: string;
  moTa: string | null;
  trangThai: boolean;
};

type FormMonAn = {
  tenMon: string;
  maDanhMuc: string;
  giaBan: string;
  hinhAnh: string;
  moTa: string;
  trangThai: boolean;
};

type FormDanhMuc = {
  tenDanhMuc: string;
  moTa: string;
  trangThai: boolean;
};

type Tab = "mon-an" | "danh-muc";

type IconName =
  | "food"
  | "check"
  | "power"
  | "layers"
  | "edit"
  | "plus"
  | "refresh"
  | "search"
  | "grid"
  | "list"
  | "close"
  | "arrow"
  | "image"
  | "money"
  | "warning";

const formMonMacDinh: FormMonAn = {
  tenMon: "",
  maDanhMuc: "",
  giaBan: "",
  hinhAnh: "",
  moTa: "",
  trangThai: true,
};

const formDanhMucMacDinh: FormDanhMuc = {
  tenDanhMuc: "",
  moTa: "",
  trangThai: true,
};

// ============================================
// ICON
// ============================================

function Icon({
  name,
  size = 22,
}: {
  name: IconName;
  size?: number;
}) {
  const paths: Record<IconName, ReactNode> = {
    food: (
      <>
        <path d="M3 15h18M5 15a7 7 0 0 1 14 0M12 6V4M3 19h18" />
      </>
    ),

    check: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="m8 12 3 3 5-6" />
      </>
    ),

    power: (
      <path d="M12 2v10M6 5a9 9 0 1 0 12 0" />
    ),

    layers: (
      <path d="m12 3 10 5-10 5L2 8ZM2 12l10 5 10-5M2 16l10 5 10-5" />
    ),

    edit: (
      <path d="m15 5 4 4M4 20l5-1L21 7l-4-4L5 15Z" />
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

    image: (
      <>
        <rect x="3" y="3" width="18" height="18" rx="2" />
        <circle cx="8" cy="8" r="2" />
        <path d="m3 18 6-6 4 4 3-3 5 5" />
      </>
    ),

    money: (
      <>
        <rect x="2" y="5" width="20" height="14" rx="2" />
        <circle cx="12" cy="12" r="3" />
        <path d="M6 9h.01M18 15h.01" />
      </>
    ),

    warning: (
      <path d="m12 3 10 18H2ZM12 9v5M12 17h.01" />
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

// ============================================
// HÀM TIỆN ÍCH
// ============================================

function dinhDangTien(gia: number) {
  return gia.toLocaleString("vi-VN") + " đ";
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
    const data = error.response?.data;

    if (error.response?.status === 401)
      return "Phiên đăng nhập đã hết hạn.";

    if (error.response?.status === 403)
      return "Bạn không có quyền thực hiện thao tác này.";

    if (typeof data?.message === "string")
      return data.message;

    if (data?.errors) {
      return Object.values(data.errors)
        .flat()
        .join(" ");
    }

    if (!error.response)
      return "Không thể kết nối Backend.";

    return `Lỗi API: ${error.response.status}`;
  }

  return error instanceof Error
    ? error.message
    : "Có lỗi xảy ra. Vui lòng thử lại.";
}

const sapXepTen = new Intl.Collator("vi", {
  numeric: true,
  sensitivity: "base",
});

// ============================================
// HÌNH ẢNH MÓN ĂN
// ============================================

function AnhMonAn({
  maMon,
  tenMon,
  hinhAnh,
}: {
  maMon?: number;
  tenMon: string;
  hinhAnh?: string | null;
}) {
  const sources = Array.from(
    new Set(
      [
        hinhAnh?.trim(),
        maMon
          ? `/images/menu/mon-${maMon}.webp`
          : undefined,
      ].filter((s): s is string => Boolean(s))
    )
  );

  const [index, setIndex] = useState(0);

  const sourceKey = sources.join("|");

  useEffect(() => {
    setIndex(0);
  }, [sourceKey]);

  return (
    <div className="oma-food-photo">

      <div className="oma-photo-placeholder">
        <Icon name="food" size={38} />
        <small>Chưa có hình ảnh</small>
      </div>

      {index < sources.length && (

        <img
          key={sources[index]}
          src={sources[index]}
          alt={tenMon}
          loading="lazy"
          onError={() => setIndex(v => v + 1)}
        />

      )}

    </div>
  );
}

// ============================================
// TRẠNG THÁI
// ============================================

function TrangThai({
  active,
  category = false,
}: {
  active: boolean;
  category?: boolean;
}) {
  return (
    <span
      className={`oma-status ${
        active ? "active" : "inactive"
      }`}
    >

      {active
        ? "Đang hoạt động"
        : category
          ? "Ngừng sử dụng"
          : "Ngừng bán"}

    </span>
  );
}

// ============================================
// THẺ THỐNG KÊ
// ============================================

function Stat({
  label,
  value,
  note,
  icon,
  color = "green",
}: {
  label: string;
  value: number | string;
  note: string;
  icon: IconName;
  color?: "green" | "red" | "gold" | "blue";
}) {
  return (
    <article className={`oma-stat ${color}`}>

      <div className="oma-stat-icon">
        <Icon name={icon} size={25} />
      </div>

      <div className="oma-stat-content">

        <span>{label}</span>

        <strong>{value}</strong>

        <small>{note}</small>

      </div>

    </article>
  );
}

// ============================================
// THẺ MÓN ĂN
// ============================================

function MonAnCard({
  mon,
  disabled,
  onEdit,
  onToggle,
}: {
  mon: MonAn;
  disabled: boolean;
  onEdit: () => void;
  onToggle: () => void;
}) {
  return (
    <article className="oma-food-card">

      <div
        className={`oma-photo-area ${
          !mon.trangThai ? "is-inactive" : ""
        }`}
      >

        <AnhMonAn
          maMon={mon.maMon}
          tenMon={mon.tenMon}
          hinhAnh={mon.hinhAnh}
        />

        <span className="oma-food-code">

          M{String(mon.maMon).padStart(3, "0")}

        </span>

        <TrangThai active={mon.trangThai} />

      </div>

      <div className="oma-food-content">

        <span className="oma-category-label">

          {mon.tenDanhMuc || "Chưa phân loại"}

        </span>

        <h3 title={mon.tenMon}>

          {mon.tenMon}

        </h3>

        <p className="oma-food-description">

          {mon.moTa || "Chưa có mô tả món ăn."}

        </p>

        <div className="oma-food-price">

          <small>Giá bán toàn chuỗi</small>

          <strong>

            {dinhDangTien(mon.giaBan)}

          </strong>

        </div>

        <div className="oma-food-actions">

          <button
            className="oma-btn outline"
            onClick={onEdit}
            disabled={disabled}
          >

            <Icon name="edit" size={15} />

            Chỉnh sửa

          </button>

          <button
            className={`oma-switch ${
              mon.trangThai ? "on" : ""
            }`}
            role="switch"
            aria-checked={mon.trangThai}
            aria-label={`Trạng thái ${mon.tenMon}`}
            title={
              mon.trangThai
                ? "Ngừng bán toàn chuỗi"
                : "Kích hoạt món ăn"
            }
            onClick={onToggle}
            disabled={disabled}
          >

            <span />

          </button>

        </div>

      </div>

    </article>
  );
}

// ============================================
// COMPONENT CHÍNH
// ============================================

export default function QuanLyMonAnPage() {
  const navigate = useNavigate();

  const [tab, setTab] = useState<Tab>("mon-an");

  const [monAns, setMonAns] =
    useState<MonAn[]>([]);

  const [danhMucs, setDanhMucs] =
    useState<DanhMuc[]>([]);

  const [dangTai, setDangTai] =
    useState(true);

  const [dangLuu, setDangLuu] =
    useState(false);

  const [duLieuDayDu, setDuLieuDayDu] =
    useState(false);

  const [canKiemTraLai, setCanKiemTraLai] =
    useState(false);

  const [loi, setLoi] = useState("");

  const [thanhCong, setThanhCong] =
    useState("");

  const [loiForm, setLoiForm] =
    useState("");

  const [tuKhoa, setTuKhoa] =
    useState("");

  const [locDanhMuc, setLocDanhMuc] =
    useState("all");

  const [locTrangThai, setLocTrangThai] =
    useState("all");

  const [sapXep, setSapXep] =
    useState("id");

  const [kieuHienThi, setKieuHienThi] =
    useState<"grid" | "list">("grid");

  const [hienFormMon, setHienFormMon] =
    useState(false);

  const [hienFormDanhMuc, setHienFormDanhMuc] =
    useState(false);

  const [monDangSua, setMonDangSua] =
    useState<MonAn | null>(null);

  const [danhMucDangSua, setDanhMucDangSua] =
    useState<DanhMuc | null>(null);

  const [formMon, setFormMon] =
    useState<FormMonAn>({
      ...formMonMacDinh,
    });

  const [formDanhMuc, setFormDanhMuc] =
    useState<FormDanhMuc>({
      ...formDanhMucMacDinh,
    });

  const requestLock = useRef(false);
  const loadLock = useRef(false);

  const khoaThaoTac =
    dangTai ||
    dangLuu ||
    !duLieuDayDu ||
    canKiemTraLai;

  // ==========================================
  // XỬ LÝ LỖI
  // ==========================================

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

  function ketQuaKhongRo(error: unknown) {
    return (
      axios.isAxiosError(error) &&
      (
        !error.response ||
        error.response.status >= 500
      )
    );
  }

  function xuLyLoiLuu(
    error: unknown,
    inForm: boolean
  ) {
    if (ketQuaKhongRo(error)) {

      setCanKiemTraLai(true);

      setHienFormMon(false);
      setHienFormDanhMuc(false);

      setLoi(
        "Chưa xác định được thao tác đã lưu hay chưa. " +
        "Hãy làm mới và kiểm tra danh sách trước khi thực hiện lại."
      );

      return;
    }

    if (inForm) {
      setLoiForm(xuLyLoi(error));
    } else {
      setLoi(xuLyLoi(error));
    }
  }

  // ==========================================
  // TẢI DỮ LIỆU
  // ==========================================

  async function taiDuLieu() {
    const ketQua = await Promise.allSettled([
      api.get<MonAn[]>("/MonAn"),
      api.get<DanhMuc[]>("/DanhMucMon"),
    ]);

    const cacLoi: string[] = [];

    if (ketQua[0].status === "fulfilled") {

      setMonAns(ketQua[0].value.data);

    } else {

      cacLoi.push(
        "Món ăn: " +
        xuLyLoi(ketQua[0].reason)
      );

    }

    if (ketQua[1].status === "fulfilled") {

      setDanhMucs(ketQua[1].value.data);

    } else {

      cacLoi.push(
        "Danh mục: " +
        xuLyLoi(ketQua[1].reason)
      );

    }

    const thanhCongTai =
      cacLoi.length === 0;

    setDuLieuDayDu(thanhCongTai);

    if (!thanhCongTai) {

      setLoi(cacLoi.join(" | "));

    }

    return thanhCongTai;
  }

  async function lamMoi() {
    if (
      loadLock.current ||
      requestLock.current
    ) return;

    loadLock.current = true;

    try {

      setDangTai(true);
      setLoi("");

      const ok = await taiDuLieu();

      if (ok)
        setCanKiemTraLai(false);

    } catch (error) {

      setDuLieuDayDu(false);
      setLoi(xuLyLoi(error));

    } finally {

      loadLock.current = false;
      setDangTai(false);

    }
  }

  useEffect(() => {
    void lamMoi();
  }, []);

  async function taiLaiSauKhiLuu() {
    try {

      const ok = await taiDuLieu();

      if (!ok) {
        setCanKiemTraLai(true);

        setLoi(
          "Đã lưu thành công nhưng dữ liệu chưa được " +
          "tải lại đầy đủ. Hãy nhấn Làm mới."
        );
      }

    } catch {

      setCanKiemTraLai(true);
      setDuLieuDayDu(false);

      setLoi(
        "Đã lưu thành công nhưng chưa tải lại được danh sách."
      );

    }
  }

  // ==========================================
  // THỐNG KÊ
  // ==========================================

  const tongMonAn = monAns.length;

  const soMonHoatDong = monAns.filter(
    m => m.trangThai
  ).length;

  const soMonNgung =
    tongMonAn - soMonHoatDong;

  const tongDanhMuc = danhMucs.length;

  const soDanhMucHoatDong =
    danhMucs.filter(dm =>
      dm.trangThai
    ).length;

  const soDanhMucNgung =
    tongDanhMuc - soDanhMucHoatDong;

  const monTheoDanhMuc = (
    maDanhMuc: number
  ) => monAns.filter(m =>
    m.maDanhMuc === maDanhMuc
  );

  const giaTrungBinh =
    soMonHoatDong > 0
      ? monAns
          .filter(m => m.trangThai)
          .reduce(
            (sum, m) => sum + m.giaBan,
            0
          ) / soMonHoatDong
      : 0;

  const hienSo = (n: number) =>
    dangTai || !duLieuDayDu ? "—" : n;

  // ==========================================
  // BỘ LỌC
  // ==========================================

  const keyword = boDau(tuKhoa.trim());

  const monAnHienThi = monAns
    .filter(mon => {

      const khopTuKhoa = boDau([
        mon.tenMon,
        mon.tenDanhMuc,
        mon.moTa || "",
        `M${mon.maMon}`,
        `M${String(mon.maMon).padStart(3, "0")}`,
      ].join(" ")).includes(keyword);

      const khopDanhMuc =
        locDanhMuc === "all" ||
        String(mon.maDanhMuc) === locDanhMuc;

      const khopTrangThai =
        locTrangThai === "all" ||
        (
          locTrangThai === "active" &&
          mon.trangThai
        ) ||
        (
          locTrangThai === "inactive" &&
          !mon.trangThai
        );

      return (
        khopTuKhoa &&
        khopDanhMuc &&
        khopTrangThai
      );
    })
    .sort((a, b) => {

      if (sapXep === "name")
        return sapXepTen.compare(
          a.tenMon,
          b.tenMon
        );

      if (sapXep === "price-asc")
        return a.giaBan - b.giaBan;

      if (sapXep === "price-desc")
        return b.giaBan - a.giaBan;

      return a.maMon - b.maMon;

    });

  const danhMucHienThi = danhMucs
    .filter(dm => {

      const khopTuKhoa = boDau([
        dm.tenDanhMuc,
        dm.moTa || "",
      ].join(" ")).includes(keyword);

      const khopTrangThai =
        locTrangThai === "all" ||
        (
          locTrangThai === "active" &&
          dm.trangThai
        ) ||
        (
          locTrangThai === "inactive" &&
          !dm.trangThai
        );

      return (
        khopTuKhoa &&
        khopTrangThai
      );
    })
    .sort((a, b) =>
      a.maDanhMuc - b.maDanhMuc
    );

  function xoaBoLoc() {
    setTuKhoa("");
    setLocDanhMuc("all");
    setLocTrangThai("all");
    setSapXep("id");
  }

  function doiTab(value: Tab) {
    if (dangLuu) return;

    setTab(value);
    xoaBoLoc();
    setThanhCong("");
  }

  // ==========================================
  // FORM MÓN ĂN
  // ==========================================

  function moThemMon() {
    if (khoaThaoTac) return;

    setMonDangSua(null);

    const dm =
      danhMucs.find(d =>
        d.trangThai &&
        String(d.maDanhMuc) === locDanhMuc
      );

    setFormMon({
      ...formMonMacDinh,
      maDanhMuc: dm
        ? String(dm.maDanhMuc)
        : "",
    });

    setLoiForm("");
    setThanhCong("");
    setHienFormMon(true);
  }

  function moSuaMon(mon: MonAn) {
    if (khoaThaoTac) return;

    setMonDangSua(mon);

    setFormMon({
      tenMon: mon.tenMon,
      maDanhMuc: String(mon.maDanhMuc),
      giaBan: String(mon.giaBan),
      hinhAnh: mon.hinhAnh || "",
      moTa: mon.moTa || "",
      trangThai: mon.trangThai,
    });

    setLoiForm("");
    setThanhCong("");
    setHienFormMon(true);
  }

  function dongFormMon() {
    if (requestLock.current) return;

    setHienFormMon(false);
    setMonDangSua(null);
    setLoiForm("");
    setFormMon({ ...formMonMacDinh });
  }

  async function luuMonAn(
    e: FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    if (
      khoaThaoTac ||
      requestLock.current
    ) return;

    setLoiForm("");
    setLoi("");
    setThanhCong("");

    if (!formMon.tenMon.trim()) {

      setLoiForm(
        "Vui lòng nhập tên món ăn."
      );

      return;
    }

    const maDanhMuc =
      Number(formMon.maDanhMuc);

    const danhMuc = danhMucs.find(
      dm => dm.maDanhMuc === maDanhMuc
    );

    if (!danhMuc || !danhMuc.trangThai) {

      setLoiForm(
        "Vui lòng chọn danh mục đang hoạt động."
      );

      return;
    }

    const giaBan =
      Number(formMon.giaBan);

    if (
      !formMon.giaBan.trim() ||
      !Number.isFinite(giaBan) ||
      giaBan <= 0
    ) {

      setLoiForm(
        "Giá bán phải lớn hơn 0."
      );

      return;
    }

    requestLock.current = true;

    let daGuiLuu = false;

    try {

      setDangLuu(true);

      let trangThai =
        formMon.trangThai;

      if (monDangSua) {

        const response =
          await api.get<MonAn[]>("/MonAn");

        const hienTai =
          response.data.find(m =>
            m.maMon === monDangSua.maMon
          );

        if (!hienTai) {
          throw new Error(
            "Không tìm thấy món ăn cần cập nhật."
          );
        }

        // Không ghi đè trạng thái cũ khi sửa thông tin.
        trangThai = hienTai.trangThai;

      }

      const payload = {
        tenMon: formMon.tenMon.trim(),
        maDanhMuc,
        giaBan,
        hinhAnh:
          formMon.hinhAnh.trim() || null,
        moTa:
          formMon.moTa.trim() || null,
        trangThai,
      };

      daGuiLuu = true;

      if (monDangSua) {

        await api.put(
          `/MonAn/${monDangSua.maMon}`,
          payload
        );

        setThanhCong(
          "Cập nhật món ăn thành công."
        );

      } else {

        await api.post("/MonAn", payload);

        setThanhCong(
          "Thêm món ăn thành công."
        );

      }

      setHienFormMon(false);
      setMonDangSua(null);
      setFormMon({ ...formMonMacDinh });

      await taiLaiSauKhiLuu();

    } catch (error) {

      if (daGuiLuu) {
        xuLyLoiLuu(error, true);
      } else {
        setLoiForm(xuLyLoi(error));
      }

    } finally {

      requestLock.current = false;
      setDangLuu(false);

    }
  }

  // ==========================================
  // BẬT / TẮT MÓN ĂN TOÀN CHUỖI
  // ==========================================

  async function doiTrangThaiMon(mon: MonAn) {
    if (
      khoaThaoTac ||
      requestLock.current
    ) return;

    const trangThaiMoi = !mon.trangThai;

    const danhMuc = danhMucs.find(
      dm => dm.maDanhMuc === mon.maDanhMuc
    );

    if (trangThaiMoi && !danhMuc?.trangThai) {

      setLoi(
        "Cần kích hoạt danh mục trước khi kích hoạt món."
      );

      setThanhCong("");
      return;
    }

    const xacNhan = window.confirm(
      trangThaiMoi
        ? `Kích hoạt món "${mon.tenMon}"?\n\nChi nhánh vẫn quản lý trạng thái bán riêng.`
        : `Ngừng bán món "${mon.tenMon}" trên toàn chuỗi?`
    );

    if (!xacNhan) return;

    requestLock.current = true;

    try {

      setDangLuu(true);
      setLoi("");
      setThanhCong("");

      await api.patch(
        `/MonAn/${mon.maMon}/trang-thai`,
        trangThaiMoi,
        {
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      setThanhCong(
        trangThaiMoi
          ? "Đã kích hoạt món ăn."
          : "Đã ngừng bán món ăn toàn chuỗi."
      );

      await taiLaiSauKhiLuu();

    } catch (error) {

      xuLyLoiLuu(error, false);

    } finally {

      requestLock.current = false;
      setDangLuu(false);

    }
  }

  // ==========================================
  // FORM DANH MỤC
  // ==========================================

  function moThemDanhMuc() {
    if (khoaThaoTac) return;

    setDanhMucDangSua(null);

    setFormDanhMuc({
      ...formDanhMucMacDinh,
    });

    setLoiForm("");
    setThanhCong("");
    setHienFormDanhMuc(true);
  }

  function moSuaDanhMuc(dm: DanhMuc) {
    if (khoaThaoTac) return;

    setDanhMucDangSua(dm);

    setFormDanhMuc({
      tenDanhMuc: dm.tenDanhMuc,
      moTa: dm.moTa || "",
      trangThai: dm.trangThai,
    });

    setLoiForm("");
    setThanhCong("");
    setHienFormDanhMuc(true);
  }

  function dongFormDanhMuc() {
    if (requestLock.current) return;

    setHienFormDanhMuc(false);
    setDanhMucDangSua(null);
    setLoiForm("");

    setFormDanhMuc({
      ...formDanhMucMacDinh,
    });
  }

  async function luuDanhMuc(
    e: FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    if (
      khoaThaoTac ||
      requestLock.current
    ) return;

    setLoiForm("");
    setLoi("");
    setThanhCong("");

    if (!formDanhMuc.tenDanhMuc.trim()) {

      setLoiForm(
        "Vui lòng nhập tên danh mục."
      );

      return;
    }

    requestLock.current = true;

    let daGuiLuu = false;

    try {

      setDangLuu(true);

      let trangThai =
        formDanhMuc.trangThai;

      if (danhMucDangSua) {

        const response =
          await api.get<DanhMuc[]>(
            "/DanhMucMon"
          );

        const hienTai =
          response.data.find(dm =>
            dm.maDanhMuc ===
              danhMucDangSua.maDanhMuc
          );

        if (!hienTai) {

          throw new Error(
            "Không tìm thấy danh mục cần sửa."
          );

        }

        trangThai = hienTai.trangThai;

      }

      const payload = {
        tenDanhMuc:
          formDanhMuc.tenDanhMuc.trim(),

        moTa:
          formDanhMuc.moTa.trim() || null,

        trangThai,
      };

      daGuiLuu = true;

      if (danhMucDangSua) {

        await api.put(
          `/DanhMucMon/${danhMucDangSua.maDanhMuc}`,
          payload
        );

        setThanhCong(
          "Cập nhật danh mục thành công."
        );

      } else {

        await api.post(
          "/DanhMucMon",
          payload
        );

        setThanhCong(
          "Thêm danh mục thành công."
        );

      }

      setHienFormDanhMuc(false);
      setDanhMucDangSua(null);

      setFormDanhMuc({
        ...formDanhMucMacDinh,
      });

      await taiLaiSauKhiLuu();

    } catch (error) {

      if (daGuiLuu) {
        xuLyLoiLuu(error, true);
      } else {
        setLoiForm(xuLyLoi(error));
      }

    } finally {

      requestLock.current = false;
      setDangLuu(false);

    }
  }

  // ==========================================
  // BẬT / TẮT DANH MỤC
  // ==========================================

  async function doiTrangThaiDanhMuc(
    dm: DanhMuc
  ) {
    if (
      khoaThaoTac ||
      requestLock.current
    ) return;

    const trangThaiMoi =
      !dm.trangThai;

    if (!trangThaiMoi) {

      const conMonHoatDong =
        monAns.some(mon =>
          mon.maDanhMuc === dm.maDanhMuc &&
          mon.trangThai
        );

      if (conMonHoatDong) {

        setThanhCong("");

        setLoi(
          "Danh mục vẫn còn món đang hoạt động. " +
          "Hãy ngừng các món trước."
        );

        return;
      }

    }

    const xacNhan = window.confirm(
      trangThaiMoi
        ? `Kích hoạt danh mục "${dm.tenDanhMuc}"?`
        : `Ngừng sử dụng danh mục "${dm.tenDanhMuc}"?`
    );

    if (!xacNhan) return;

    requestLock.current = true;

    try {

      setDangLuu(true);
      setLoi("");
      setThanhCong("");

      await api.patch(
        `/DanhMucMon/${dm.maDanhMuc}/trang-thai`,
        trangThaiMoi,
        {
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      setThanhCong(
        trangThaiMoi
          ? "Đã kích hoạt danh mục."
          : "Đã ngừng sử dụng danh mục."
      );

      await taiLaiSauKhiLuu();

    } catch (error) {

      xuLyLoiLuu(error, false);

    } finally {

      requestLock.current = false;
      setDangLuu(false);

    }
  }

  // ==========================================
  // XEM MÓN THEO DANH MỤC
  // ==========================================

  function xemMonDanhMuc(dm: DanhMuc) {
    setTab("mon-an");
    setLocDanhMuc(String(dm.maDanhMuc));
    setLocTrangThai("all");
    setTuKhoa("");
  }

  // ==========================================
  // KHÓA CUỘN NỀN KHI MỞ MODAL
  // ==========================================

  useEffect(() => {

    if (
      !hienFormMon &&
      !hienFormDanhMuc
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

        setHienFormMon(false);
        setHienFormDanhMuc(false);
        setMonDangSua(null);
        setDanhMucDangSua(null);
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

  }, [hienFormMon, hienFormDanhMuc]);

  // ==========================================
  // GIAO DIỆN
  // ==========================================

  return (

    <div className="oma-page">

      

      <main className="oma-main">

        {/* BANNER */}

        <section className="oma-hero">

          <div className="oma-hero-content">

            <small>MENU MANAGEMENT</small>

            <h1>Quản lý thực đơn toàn chuỗi</h1>

            <p>

              Quản lý món ăn, danh mục,
              hình ảnh và giá bán trong
              toàn hệ thống nhà hàng.

            </p>

            <span className="oma-hero-tag">

              <Icon name="food" size={15} />

              Quản trị thực đơn hệ thống

            </span>

          </div>

          <div
            className="oma-hero-art"
            aria-hidden="true"
          />

        </section>

        {/* TAB */}

        <nav className="oma-tabs">

          <button
            className={
              tab === "mon-an" ? "active" : ""
            }
            disabled={dangLuu}
            onClick={() => doiTab("mon-an")}
          >

            <Icon name="food" size={19} />

            Quản lý món ăn

            <span>{tongMonAn}</span>

          </button>

          <button
            className={
              tab === "danh-muc" ? "active" : ""
            }
            disabled={dangLuu}
            onClick={() => doiTab("danh-muc")}
          >

            <Icon name="layers" size={19} />

            Quản lý danh mục

            <span>{tongDanhMuc}</span>

          </button>

        </nav>

        {/* THỐNG KÊ */}

        <section className="oma-stats">

          <Stat
            label={
              tab === "mon-an"
                ? "Tổng món ăn"
                : "Tổng danh mục"
            }
            value={hienSo(
              tab === "mon-an"
                ? tongMonAn
                : tongDanhMuc
            )}
            note="Trong toàn hệ thống"
            icon={
              tab === "mon-an"
                ? "food"
                : "layers"
            }
          />

          <Stat
            label="Đang hoạt động"
            value={hienSo(
              tab === "mon-an"
                ? soMonHoatDong
                : soDanhMucHoatDong
            )}
            note="Đã được kích hoạt"
            icon="check"
          />

          <Stat
            label="Ngừng hoạt động"
            value={hienSo(
              tab === "mon-an"
                ? soMonNgung
                : soDanhMucNgung
            )}
            note="Đã vô hiệu hóa"
            icon="power"
            color="red"
          />

          <Stat
            label={
              tab === "mon-an"
                ? "Danh mục món"
                : "Tổng món thuộc hệ thống"
            }
            value={hienSo(
              tab === "mon-an"
                ? tongDanhMuc
                : tongMonAn
            )}
            note={
              tab === "mon-an"
                ? "Phân nhóm thực đơn"
                : "Bao gồm cả món ngừng bán"
            }
            icon="layers"
            color="gold"
          />

        </section>

        {/* THÔNG BÁO */}

        {loi && (

          <div
            className="oma-alert error"
            role="alert"
          >

            <Icon name="warning" size={20} />

            {loi}

          </div>

        )}

        {thanhCong && (

          <div
            className="oma-alert success"
            role="status"
          >

            <Icon name="check" size={20} />

            {thanhCong}

          </div>

        )}

        {canKiemTraLai && (

          <div className="oma-alert warning">

            <Icon name="warning" size={20} />

            <div>

              Cần làm mới và kiểm tra dữ liệu
              trước khi thực hiện thao tác tiếp theo.

            </div>

            <button
              className="oma-btn outline"
              onClick={() => void lamMoi()}
              disabled={dangTai || dangLuu}
            >

              Làm mới

            </button>

          </div>

        )}

        {/* ====================================
            DANH SÁCH MÓN VÀ DANH MỤC
        ==================================== */}

        <section className="oma-panel">

          <div className="oma-panel-heading">

            <div className="oma-section-title">

              <small>
                MENU DIRECTORY
              </small>

              <h2>

                {tab === "mon-an"
                  ? "Danh sách món ăn"
                  : "Danh sách danh mục"}

              </h2>

              <p>

                {tab === "mon-an"
                  ? `${monAnHienThi.length} / ${tongMonAn} món ăn`
                  : `${danhMucHienThi.length} / ${tongDanhMuc} danh mục`}

              </p>

            </div>

            <div className="oma-actions">

              <button
                className="oma-btn outline"
                onClick={() => void lamMoi()}
                disabled={dangTai || dangLuu}
              >

                <Icon
                  name="refresh"
                  size={17}
                />

                Làm mới

              </button>

              <button
                className="oma-btn primary"
                onClick={
                  tab === "mon-an"
                    ? moThemMon
                    : moThemDanhMuc
                }
                disabled={khoaThaoTac}
              >

                <Icon name="plus" size={18} />

                {tab === "mon-an"
                  ? "Thêm món ăn"
                  : "Thêm danh mục"}

              </button>

            </div>

          </div>

          {/* CHỌN DANH MỤC NHANH */}

          {tab === "mon-an" && (

            <div className="oma-categories">

              <button
                className={
                  locDanhMuc === "all"
                    ? "active"
                    : ""
                }
                onClick={() =>
                  setLocDanhMuc("all")
                }
              >

                Tất cả

                <span>{tongMonAn}</span>

              </button>

              {danhMucs.map(dm => (

                <button
                  key={dm.maDanhMuc}
                  className={
                    locDanhMuc ===
                    String(dm.maDanhMuc)
                      ? "active"
                      : ""
                  }
                  onClick={() =>
                    setLocDanhMuc(
                      String(dm.maDanhMuc)
                    )
                  }
                >

                  {dm.tenDanhMuc}

                  <span>

                    {
                      monTheoDanhMuc(
                        dm.maDanhMuc
                      ).length
                    }

                  </span>

                </button>

              ))}

            </div>

          )}

          {/* BỘ LỌC */}

          <div className="oma-filters">

            <div className="oma-search">

              <Icon name="search" size={19} />

              <input
                value={tuKhoa}
                onChange={e =>
                  setTuKhoa(e.target.value)
                }
                placeholder={
                  tab === "mon-an"
                    ? "Tìm món ăn, mã món..."
                    : "Tìm danh mục..."
                }
                aria-label="Tìm kiếm"
              />

            </div>

            <select
              value={locTrangThai}
              onChange={e =>
                setLocTrangThai(e.target.value)
              }
              aria-label="Trạng thái"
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

            {tab === "mon-an" && (

              <select
                value={sapXep}
                onChange={e =>
                  setSapXep(e.target.value)
                }
                aria-label="Sắp xếp món ăn"
              >

                <option value="id">
                  Theo mã món
                </option>

                <option value="name">
                  Tên A - Z
                </option>

                <option value="price-asc">
                  Giá thấp đến cao
                </option>

                <option value="price-desc">
                  Giá cao đến thấp
                </option>

              </select>

            )}

            <div className="oma-view-switch">

              <button
                className={
                  kieuHienThi === "grid"
                    ? "active"
                    : ""
                }
                onClick={() =>
                  setKieuHienThi("grid")
                }
                aria-label="Hiển thị dạng lưới"
                aria-pressed={kieuHienThi === "grid"}
                title="Dạng lưới"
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

          {/* TRẠNG THÁI TẢI */}

          {dangTai ? (

            <div className="oma-loading">

              <span />

              Đang tải thực đơn...

            </div>

          ) : (
            tab === "mon-an"
              ? !monAnHienThi.length
              : !danhMucHienThi.length
          ) ? (

            <div className="oma-empty">

              <Icon
                name={
                  tab === "mon-an"
                    ? "food"
                    : "layers"
                }
                size={40}
              />

              <h3>

                {!duLieuDayDu
                  ? "Chưa tải được đầy đủ dữ liệu"
                  : "Không tìm thấy kết quả phù hợp"}

              </h3>

              <p>

                Thử thay đổi từ khóa
                hoặc bộ lọc hiện tại.

              </p>

              <button
                className="oma-btn outline"
                onClick={
                  duLieuDayDu
                    ? xoaBoLoc
                    : () => void lamMoi()
                }
              >

                {duLieuDayDu
                  ? "Xóa bộ lọc"
                  : "Tải lại dữ liệu"}

              </button>

            </div>

          ) : tab === "mon-an" ? (

            /* =================================
               DANH SÁCH MÓN ĂN
            ================================= */

            kieuHienThi === "grid" ? (

              <div className="oma-food-grid">

                {monAnHienThi.map(mon => (

                  <MonAnCard
                    key={mon.maMon}
                    mon={mon}
                    disabled={khoaThaoTac}
                    onEdit={() =>
                      moSuaMon(mon)
                    }
                    onToggle={() =>
                      void doiTrangThaiMon(mon)
                    }
                  />

                ))}

              </div>

            ) : (

              <div className="oma-table-scroll">

                <table className="oma-table">

                  <thead>

                    <tr>

                      <th>Mã món</th>
                      <th>Tên món</th>
                      <th>Danh mục</th>
                      <th>Giá bán</th>
                      <th>Mô tả</th>
                      <th>Trạng thái</th>
                      <th>Thao tác</th>

                    </tr>

                  </thead>

                  <tbody>

                    {monAnHienThi.map(mon => (

                      <tr key={mon.maMon}>

                        <td>M{mon.maMon}</td>

                        <td>

                          <div className="oma-food-cell">

                            <AnhMonAn
                              maMon={mon.maMon}
                              tenMon={mon.tenMon}
                              hinhAnh={mon.hinhAnh}
                            />

                            <strong>

                              {mon.tenMon}

                            </strong>

                          </div>

                        </td>

                        <td>

                          {mon.tenDanhMuc}

                        </td>

                        <td className="oma-price">

                          {dinhDangTien(mon.giaBan)}

                        </td>

                        <td className="oma-description">

                          {mon.moTa || "—"}

                        </td>

                        <td>

                          <TrangThai
                            active={mon.trangThai}
                          />

                        </td>

                        <td>

                          <div className="oma-actions">

                            <button
                              className="oma-btn outline small"
                              onClick={() =>
                                moSuaMon(mon)
                              }
                              disabled={khoaThaoTac}
                            >

                              <Icon name="edit" size={14} />

                              Sửa

                            </button>

                            <button
                              className={`oma-btn small ${
                                mon.trangThai
                                  ? "danger"
                                  : "primary"
                              }`}
                              disabled={khoaThaoTac}
                              onClick={() =>
                                void doiTrangThaiMon(mon)
                              }
                            >

                              {mon.trangThai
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

            )

          ) : (

            /* =================================
               DANH SÁCH DANH MỤC
            ================================= */

            kieuHienThi === "grid" ? (

              <div className="oma-category-grid">

                {danhMucHienThi.map(dm => {

                  const mons =
                    monTheoDanhMuc(
                      dm.maDanhMuc
                    );

                  const activeCount =
                    mons.filter(m =>
                      m.trangThai
                    ).length;

                  const rate = mons.length
                    ? activeCount / mons.length * 100
                    : 0;

                  return (

                    <article
                      className="oma-category-card"
                      key={dm.maDanhMuc}
                    >

                      <div className="oma-category-top">

                        <span className="oma-category-icon">

                          <Icon
                            name="layers"
                            size={27}
                          />

                        </span>

                        <TrangThai
                          active={dm.trangThai}
                          category
                        />

                      </div>

                      <small>

                        DM{String(dm.maDanhMuc)
                          .padStart(3, "0")}

                      </small>

                      <h3>

                        {dm.tenDanhMuc}

                      </h3>

                      <p>

                        {dm.moTa ||
                          "Nhóm món ăn trong thực đơn."}

                      </p>

                      <div className="oma-category-numbers">

                        <div>

                          <span>Tổng số món</span>

                          <strong>
                            {mons.length}
                          </strong>

                        </div>

                        <div>

                          <span>Đang hoạt động</span>

                          <strong>
                            {activeCount}
                          </strong>

                        </div>

                      </div>

                      <div className="oma-progress">

                        <span
                          style={{
                            width: `${rate}%`,
                          }}
                        />

                      </div>

                      <div className="oma-category-progress-label">

                        {activeCount}/{mons.length}
                        {" "}món hoạt động

                      </div>

                      <div className="oma-category-actions">

                        <button
                          className="oma-btn outline"
                          disabled={khoaThaoTac}
                          onClick={() =>
                            moSuaDanhMuc(dm)
                          }
                        >

                          <Icon
                            name="edit"
                            size={15}
                          />

                          Sửa

                        </button>

                        <button
                          className={`oma-btn ${
                            dm.trangThai
                              ? "danger"
                              : "primary"
                          }`}
                          disabled={khoaThaoTac}
                          onClick={() =>
                            void doiTrangThaiDanhMuc(dm)
                          }
                        >

                          {dm.trangThai
                            ? "Ngừng"
                            : "Kích hoạt"}

                        </button>

                      </div>

                      <button
                        className="oma-category-link"
                        onClick={() =>
                          xemMonDanhMuc(dm)
                        }
                      >

                        Xem danh sách món →

                      </button>

                    </article>

                  );
                })}

              </div>

            ) : (

              <div className="oma-table-scroll">

                <table className="oma-table">

                  <thead>

                    <tr>

                      <th>Mã danh mục</th>
                      <th>Tên danh mục</th>
                      <th>Mô tả</th>
                      <th>Tổng món</th>
                      <th>Món hoạt động</th>
                      <th>Trạng thái</th>
                      <th>Thao tác</th>

                    </tr>

                  </thead>

                  <tbody>

                    {danhMucHienThi.map(dm => (

                      <tr key={dm.maDanhMuc}>

                        <td>DM{dm.maDanhMuc}</td>

                        <td>

                          <button
                            className="oma-text-button"
                            onClick={() =>
                              xemMonDanhMuc(dm)
                            }
                          >

                            {dm.tenDanhMuc}

                          </button>

                        </td>

                        <td className="oma-description">

                          {dm.moTa || "—"}

                        </td>

                        <td>

                          {
                            monTheoDanhMuc(
                              dm.maDanhMuc
                            ).length
                          }

                        </td>

                        <td>

                          {
                            monTheoDanhMuc(
                              dm.maDanhMuc
                            )
                            .filter(m => m.trangThai)
                            .length
                          }

                        </td>

                        <td>

                          <TrangThai
                            active={dm.trangThai}
                            category
                          />

                        </td>

                        <td>

                          <div className="oma-actions">

                            <button
                              className="oma-btn outline small"
                              disabled={khoaThaoTac}
                              onClick={() =>
                                moSuaDanhMuc(dm)
                              }
                            >

                              Sửa

                            </button>

                            <button
                              className={`oma-btn small ${
                                dm.trangThai
                                  ? "danger"
                                  : "primary"
                              }`}
                              disabled={khoaThaoTac}
                              onClick={() =>
                                void doiTrangThaiDanhMuc(dm)
                              }
                            >

                              {dm.trangThai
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

            )

          )}

          <div className="oma-panel-footer">

            <span>

              {tab === "mon-an"
                ? `Hiển thị ${monAnHienThi.length}/${tongMonAn} món`
                : `Hiển thị ${danhMucHienThi.length}/${tongDanhMuc} danh mục`}

            </span>

            <button
              className="oma-text-button"
              onClick={xoaBoLoc}
            >

              Xóa bộ lọc

            </button>

          </div>

        </section>

        {/* ====================================
            PHÂN TÍCH CƠ CẤU THỰC ĐƠN
        ==================================== */}

        {duLieuDayDu && !dangTai && (

          <div className="oma-analysis-grid">

            <section className="oma-panel">

              <div className="oma-panel-heading">

                <div>

                  <h2>Cơ cấu thực đơn</h2>

                  <p>

                    Số lượng món theo danh mục

                  </p>

                </div>

                <span className="oma-category-icon">

                  <Icon name="layers" />

                </span>

              </div>

              <div className="oma-category-chart">

                {danhMucs.map(dm => {

                  const count =
                    monTheoDanhMuc(
                      dm.maDanhMuc
                    ).length;

                  const rate = tongMonAn
                    ? count / tongMonAn * 100
                    : 0;

                  return (

                    <div
                      className="oma-chart-item"
                      key={dm.maDanhMuc}
                    >

                      <div>

                        <strong>

                          {dm.tenDanhMuc}

                        </strong>

                        <span>

                          {count} món
                          {" · "}
                          {rate.toFixed(1)}%

                        </span>

                      </div>

                      <div className="oma-progress">

                        <span
                          style={{
                            width: `${rate}%`,
                          }}
                        />

                      </div>

                    </div>

                  );
                })}

                {!danhMucs.length && (

                  <p>Chưa có danh mục.</p>

                )}

              </div>

            </section>

            <section className="oma-price-overview">

              <span className="oma-price-icon">

                <Icon name="money" size={29} />

              </span>

              <small>MENU PRICE OVERVIEW</small>

              <p>Giá bán trung bình</p>

              <h2>

                {soMonHoatDong
                  ? dinhDangTien(
                      Math.round(giaTrungBinh)
                    )
                  : "—"}

              </h2>

              <div className="oma-price-note">

                Tính trung bình giá niêm yết
                của các món đang hoạt động.

                Không phải giá trị trung bình
                hóa đơn hoặc doanh thu thực tế.

              </div>

              <div className="oma-price-bottom">

                <span>Món đang hoạt động</span>

                <strong>{soMonHoatDong}</strong>

              </div>

            </section>

          </div>

        )}

        <footer className="oma-footer">

          <strong>RestoRevenue AI</strong>

          {" — Restaurant Menu Management"}

        </footer>

      </main>

      {/* ======================================
          MODAL MÓN ĂN
      ====================================== */}

      {hienFormMon && (

        <div
          className="oma-overlay"
          onMouseDown={e => {

            if (e.target === e.currentTarget)
              dongFormMon();

          }}
        >

          <section
            className="oma-modal wide"
            role="dialog"
            aria-modal="true"
            aria-labelledby="oma-mon-title"
          >

            <header className="oma-modal-header">

              <div className="oma-modal-title">

                <span>

                  <Icon name="food" size={28} />

                </span>

                <div>

                  <small>FOOD INFORMATION</small>

                  <h2 id="oma-mon-title">

                    {monDangSua
                      ? "Chỉnh sửa món ăn"
                      : "Thêm món ăn mới"}

                  </h2>

                </div>

              </div>

              <button
                className="oma-close"
                onClick={dongFormMon}
                disabled={dangLuu}
                aria-label="Đóng"
              >

                <Icon name="close" />

              </button>

            </header>

            <form onSubmit={luuMonAn}>

              <div className="oma-modal-body">

                {loiForm && (

                  <div
                    className="oma-alert error"
                    role="alert"
                  >

                    {loiForm}

                  </div>

                )}

                <div className="oma-editor-grid">

                  {/* ẢNH XEM TRƯỚC */}

                  <div className="oma-preview">

                    <small>XEM TRƯỚC MÓN ĂN</small>

                    <AnhMonAn
                      maMon={monDangSua?.maMon}
                      tenMon={
                        formMon.tenMon ||
                        "Ảnh xem trước"
                      }
                      hinhAnh={formMon.hinhAnh}
                    />

                    <h3>

                      {formMon.tenMon ||
                        "Tên món ăn"}

                    </h3>

                    <p>

                      {danhMucs.find(dm =>
                        String(dm.maDanhMuc) ===
                          formMon.maDanhMuc
                      )?.tenDanhMuc ||
                        "Danh mục món"}

                    </p>

                    <strong>

                      {Number(formMon.giaBan) > 0
                        ? dinhDangTien(
                            Number(formMon.giaBan)
                          )
                        : "0 đ"}

                    </strong>

                    <div className="oma-preview-note">

                      <Icon name="image" size={18} />

                      Có thể sử dụng đường dẫn ảnh
                      có sẵn trong thư mục public/images/menu
                      hoặc URL hình ảnh.

                    </div>

                  </div>

                  {/* THÔNG TIN MÓN */}

                  <div className="oma-editor-fields">

                    <div className="oma-field">

                      <label htmlFor="oma-ten-mon">

                        Tên món ăn *

                      </label>

                      <input
                        id="oma-ten-mon"
                        autoFocus
                        required
                        value={formMon.tenMon}
                        onChange={e =>
                          setFormMon(prev => ({
                            ...prev,
                            tenMon: e.target.value,
                          }))
                        }
                        placeholder="Ví dụ: Bún đậu đặc biệt"
                        disabled={dangLuu}
                      />

                    </div>

                    <div className="oma-form-grid">

                      <div className="oma-field">

                        <label htmlFor="oma-danh-muc">

                          Danh mục *

                        </label>

                        <select
                          id="oma-danh-muc"
                          required
                          value={formMon.maDanhMuc}
                          onChange={e =>
                            setFormMon(prev => ({
                              ...prev,
                              maDanhMuc: e.target.value,
                            }))
                          }
                          disabled={dangLuu}
                        >

                          <option value="">

                            Chọn danh mục

                          </option>

                          {danhMucs
                            .filter(dm =>
                              dm.trangThai ||
                              dm.maDanhMuc ===
                                monDangSua?.maDanhMuc
                            )
                            .map(dm => (

                              <option
                                key={dm.maDanhMuc}
                                value={dm.maDanhMuc}
                                disabled={!dm.trangThai}
                              >

                                {dm.tenDanhMuc}

                                {!dm.trangThai
                                  ? " (Ngừng)"
                                  : ""}

                              </option>

                            ))}

                        </select>

                      </div>

                      <div className="oma-field">

                        <label htmlFor="oma-gia">

                          Giá bán (VNĐ) *

                        </label>

                        <input
                          id="oma-gia"
                          type="number"
                          min="1"
                          step="1"
                          required
                          value={formMon.giaBan}
                          onChange={e =>
                            setFormMon(prev => ({
                              ...prev,
                              giaBan: e.target.value,
                            }))
                          }
                          placeholder="50000"
                          disabled={dangLuu}
                        />

                      </div>

                    </div>

                    <div className="oma-field">

                      <label htmlFor="oma-image">

                        Đường dẫn hình ảnh

                      </label>

                      <input
                        id="oma-image"
                        value={formMon.hinhAnh}
                        onChange={e =>
                          setFormMon(prev => ({
                            ...prev,
                            hinhAnh: e.target.value,
                          }))
                        }
                        placeholder="/images/menu/mon-1.webp"
                        disabled={dangLuu}
                      />

                      {monDangSua && (

                        <button
                          type="button"
                          className="oma-text-button"
                          disabled={dangLuu}
                          onClick={() =>
                            setFormMon(prev => ({
                              ...prev,
                              hinhAnh:
                                `/images/menu/mon-${monDangSua.maMon}.webp`,
                            }))
                          }
                        >

                          Sử dụng đường dẫn ảnh theo mã món

                        </button>

                      )}

                    </div>

                    <div className="oma-field">

                      <label htmlFor="oma-mo-ta">

                        Mô tả món ăn

                      </label>

                      <textarea
                        id="oma-mo-ta"
                        rows={4}
                        value={formMon.moTa}
                        onChange={e =>
                          setFormMon(prev => ({
                            ...prev,
                            moTa: e.target.value,
                          }))
                        }
                        placeholder="Mô tả thành phần món ăn..."
                        disabled={dangLuu}
                      />

                    </div>

                    {monDangSua ? (

                      <div className="oma-form-note">

                        <TrangThai
                          active={monDangSua.trangThai}
                        />

                        <p>

                          Thay đổi giá bán và thông tin
                          sẽ áp dụng trên toàn hệ thống.

                          Trạng thái món được điều chỉnh
                          riêng tại danh sách món ăn.

                        </p>

                      </div>

                    ) : (

                      <div className="oma-form-note">

                        Món mới được tạo ở trạng thái
                        hoạt động. Có thể ngừng bán
                        sau khi tạo.

                      </div>

                    )}

                  </div>

                </div>

              </div>

              <footer className="oma-modal-actions">

                <button
                  type="button"
                  className="oma-btn outline"
                  disabled={dangLuu}
                  onClick={dongFormMon}
                >

                  Hủy

                </button>

                <button
                  type="submit"
                  className="oma-btn primary"
                  disabled={khoaThaoTac}
                >

                  <Icon name="check" size={18} />

                  {dangLuu
                    ? "Đang lưu..."
                    : monDangSua
                      ? "Lưu thay đổi"
                      : "Thêm món ăn"}

                </button>

              </footer>

            </form>

          </section>

        </div>

      )}

      {/* ======================================
          MODAL DANH MỤC
      ====================================== */}

      {hienFormDanhMuc && (

        <div
          className="oma-overlay"
          onMouseDown={e => {

            if (e.target === e.currentTarget)
              dongFormDanhMuc();

          }}
        >

          <section
            className="oma-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="oma-dm-title"
          >

            <header className="oma-modal-header">

              <div className="oma-modal-title">

                <span>

                  <Icon name="layers" size={28} />

                </span>

                <div>

                  <small>MENU CATEGORY</small>

                  <h2 id="oma-dm-title">

                    {danhMucDangSua
                      ? "Chỉnh sửa danh mục"
                      : "Thêm danh mục mới"}

                  </h2>

                </div>

              </div>

              <button
                className="oma-close"
                disabled={dangLuu}
                onClick={dongFormDanhMuc}
                aria-label="Đóng"
              >

                <Icon name="close" />

              </button>

            </header>

            <form onSubmit={luuDanhMuc}>

              <div className="oma-modal-body">

                {loiForm && (

                  <div
                    className="oma-alert error"
                    role="alert"
                  >

                    {loiForm}

                  </div>

                )}

                <div className="oma-field">

                  <label htmlFor="oma-dm-name">

                    Tên danh mục *

                  </label>

                  <input
                    id="oma-dm-name"
                    autoFocus
                    required
                    value={formDanhMuc.tenDanhMuc}
                    onChange={e =>
                      setFormDanhMuc(prev => ({
                        ...prev,
                        tenDanhMuc: e.target.value,
                      }))
                    }
                    placeholder="Ví dụ: Đồ uống"
                    disabled={dangLuu}
                  />

                </div>

                <div className="oma-field">

                  <label htmlFor="oma-dm-note">

                    Mô tả danh mục

                  </label>

                  <textarea
                    id="oma-dm-note"
                    rows={4}
                    value={formDanhMuc.moTa}
                    onChange={e =>
                      setFormDanhMuc(prev => ({
                        ...prev,
                        moTa: e.target.value,
                      }))
                    }
                    placeholder="Nhập mô tả danh mục..."
                    disabled={dangLuu}
                  />

                </div>

                <div className="oma-form-note">

                  <Icon
                    name="warning"
                    size={18}
                  />

                  <p>

                    Không thể ngừng sử dụng danh mục
                    nếu vẫn còn món ăn đang hoạt động
                    thuộc danh mục đó.

                  </p>

                </div>

              </div>

              <footer className="oma-modal-actions">

                <button
                  type="button"
                  className="oma-btn outline"
                  disabled={dangLuu}
                  onClick={dongFormDanhMuc}
                >

                  Hủy

                </button>

                <button
                  type="submit"
                  className="oma-btn primary"
                  disabled={khoaThaoTac}
                >

                  <Icon name="check" size={18} />

                  {dangLuu
                    ? "Đang lưu..."
                    : danhMucDangSua
                      ? "Lưu thay đổi"
                      : "Thêm danh mục"}

                </button>

              </footer>

            </form>

          </section>

        </div>

      )}

    </div>

  );
}
