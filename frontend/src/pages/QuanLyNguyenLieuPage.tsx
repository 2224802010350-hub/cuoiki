
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";

import axios from "axios";
import api from "../services/api";
import "./QuanLyNguyenLieuPage.css";

// ============================================
// KIỂU DỮ LIỆU
// ============================================

type NguyenLieu = {
  maNguyenLieu: number;
  tenNguyenLieu: string;
  donViTinh: string;
  maDanhMucNguyenLieu: number | null;
  tenDanhMucNguyenLieu: string;
  trangThai: boolean;
  ngayTao: string;
};

type DanhMuc = {
  maDanhMucNguyenLieu: number;
  tenDanhMuc: string;
  moTa: string | null;
  trangThai: boolean;
  soNguyenLieu: number;
};

type NhaCungCap = {
  maNhaCungCap: number;
  tenNhaCungCap: string;
  diaChi: string | null;
  soDienThoai: string | null;
  email: string | null;
  trangThai: boolean;
  ngayTao: string;
};

type Tab =
  | "nguyen-lieu"
  | "danh-muc"
  | "nha-cung-cap";

type FormData = {
  ten: string;
  donViTinh: string;
  maDanhMuc: string;
  moTa: string;
  diaChi: string;
  soDienThoai: string;
  email: string;
  trangThai: boolean;
};

type IconName =
  | "package"
  | "layers"
  | "truck"
  | "check"
  | "power"
  | "warning"
  | "search"
  | "refresh"
  | "plus"
  | "edit"
  | "close"
  | "arrow"
  | "location"
  | "phone"
  | "mail"
  | "snow"
  | "leaf"
  | "store"
  | "chart"
  | "list"
  | "grid";

const formMacDinh: FormData = {
  ten: "",
  donViTinh: "kg",
  maDanhMuc: "",
  moTa: "",
  diaChi: "",
  soDienThoai: "",
  email: "",
  trangThai: true,
};

const donViTinhPhoBien = [
  "kg", "g", "lít", "ml", "miếng",
  "cái", "quả", "chai", "lon", "gói",
  "hộp", "túi", "bịch", "bó", "thùng",
  "can", "bình", "cây", "bao", "cuộn",
];

// ============================================
// ICON SVG
// ============================================

function Icon({
  name,
  size = 22,
}: {
  name: IconName;
  size?: number;
}) {
  const paths: Record<IconName, ReactNode> = {
    package: (
      <path d="m12 3 9 5v9l-9 5-9-5V8ZM3 8l9 5 9-5M12 13v9M7 5.8l9 5" />
    ),

    layers: (
      <path d="m12 3 10 5-10 5L2 8ZM2 12l10 5 10-5M2 16l10 5 10-5" />
    ),

    truck: (
      <>
        <path d="M2 4h13v13H2ZM15 9h4l3 4v4h-7" />
        <circle cx="6" cy="18" r="2.5" />
        <circle cx="18" cy="18" r="2.5" />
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

    warning: (
      <path d="m12 3 10 18H2ZM12 9v5M12 17h.01" />
    ),

    search: (
      <>
        <circle cx="10" cy="10" r="6" />
        <path d="m15 15 6 6" />
      </>
    ),

    refresh: (
      <path d="M20 10a8 8 0 1 0-2 8M20 4v6h-6" />
    ),

    plus: <path d="M12 5v14M5 12h14" />,

    edit: (
      <path d="m15 5 4 4M4 20l5-1L21 7l-4-4L5 15Z" />
    ),

    close: <path d="m6 6 12 12M18 6 6 18" />,

    arrow: <path d="M20 12H4m6-6-6 6 6 6" />,

    location: (
      <>
        <path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z" />
        <circle cx="12" cy="10" r="3" />
      </>
    ),

    phone: (
      <path d="M7 3H4a1 1 0 0 0-1 1 17 17 0 0 0 17 17 1 1 0 0 0 1-1v-3l-5-2-2 3a13 13 0 0 1-8-8l3-2Z" />
    ),

    mail: (
      <>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="m3 6 9 7 9-7" />
      </>
    ),

    snow: (
      <path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9 4l3 3 3-3M9 20l3-3 3 3M3 10l4-1-1-4M21 14l-4 1 1 4M3 14l4 1-1 4M21 10l-4-1 1-4" />
    ),

    leaf: (
      <>
        <path d="M20 3C8 3 3 8 5 15s15 9 15-12ZM4 21 15 10" />
      </>
    ),

    store: (
      <path d="M3 9 5 3h14l2 6M3 9v3h18V9M5 12v9h14v-9M9 21v-5h6v5" />
    ),

    chart: (
      <path d="M3 3v18h18M7 16l5-6 4 3 5-8M16 5h5v5" />
    ),

    list: (
      <path d="M8 5h13M8 12h13M8 19h13M3 5h.01M3 12h.01M3 19h.01" />
    ),

    grid: (
      <>
        <rect x="3" y="3" width="7" height="7" rx="1" />
        <rect x="14" y="3" width="7" height="7" rx="1" />
        <rect x="3" y="14" width="7" height="7" rx="1" />
        <rect x="14" y="14" width="7" height="7" rx="1" />
      </>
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
// TIỆN ÍCH
// ============================================

function boDau(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase();
}

function donViChuaXacDinh(value: string) {
  return (
    !value.trim() ||
    boDau(value.trim()) === "chua xac dinh"
  );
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

    if (typeof data?.message === "string")
      return data.message;

    if (data?.errors) {
      return Object.values(data.errors)
        .flat()
        .join(" ");
    }

    if (error.response?.status === 401)
      return "Phiên đăng nhập đã hết hạn.";

    if (error.response?.status === 403)
      return "Bạn không có quyền thực hiện thao tác.";

    return error.response
      ? `Lỗi API: ${error.response.status}`
      : "Không thể kết nối Backend.";
  }

  return error instanceof Error
    ? error.message
    : "Có lỗi xảy ra.";
}

function iconDanhMuc(ten: string): IconName {
  const value = boDau(ten);

  if (value.includes("dong")) return "snow";
  if (value.includes("rau")) return "leaf";
  if (value.includes("quay")) return "store";

  return "package";
}

function mauDanhMuc(ten: string) {
  const value = boDau(ten);

  if (value.includes("dong")) return "blue";
  if (value.includes("rau")) return "green";
  if (value.includes("quay")) return "gold";

  return "brown";
}

// ============================================
// COMPONENT THỐNG KÊ
// ============================================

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
  color?: string;
}) {
  return (
    <article className={`onl-stat ${color}`}>

      <div className="onl-stat-icon">
        <Icon name={icon} size={25} />
      </div>

      <div className="onl-stat-content">

        <span>{label}</span>

        <strong>{value}</strong>

        <small>{note}</small>

      </div>

    </article>
  );
}

function TrangThai({
  active,
}: {
  active: boolean;
}) {
  return (
    <span className={`onl-status ${
      active ? "active" : "inactive"
    }`}>

      {active
        ? "Đang sử dụng"
        : "Ngừng sử dụng"}

    </span>
  );
}

// ============================================
// COMPONENT CHÍNH
// ============================================

export default function QuanLyNguyenLieuPage() {
  

  const [tab, setTab] =
    useState<Tab>("nguyen-lieu");

  const [nguyenLieus, setNguyenLieus] =
    useState<NguyenLieu[]>([]);

  const [danhMucs, setDanhMucs] =
    useState<DanhMuc[]>([]);

  const [nhaCungCaps, setNhaCungCaps] =
    useState<NhaCungCap[]>([]);

  const [dangTai, setDangTai] =
    useState(true);

  const [dangLuu, setDangLuu] =
    useState(false);

  const [duLieuDayDu, setDuLieuDayDu] =
    useState(false);

  const [canKiemTraLai, setCanKiemTraLai] =
    useState(false);

  const [loi, setLoi] =
    useState("");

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

  const [locDonVi, setLocDonVi] =
    useState("all");

  const [sapXep, setSapXep] =
    useState("id");

  const [kieuHienThi, setKieuHienThi] =
    useState<"grid" | "list">("grid");

  const [trang, setTrang] =
    useState(1);

  const [soDong, setSoDong] =
    useState(20);

  const [hienForm, setHienForm] =
    useState(false);

  const [idDangSua, setIdDangSua] =
    useState<number | null>(null);

  const [form, setForm] =
    useState<FormData>({
      ...formMacDinh,
    });

  const requestLock = useRef(false);
  const loadLock = useRef(false);

  const khoaThaoTac =
    dangTai ||
    dangLuu ||
    !duLieuDayDu ||
    canKiemTraLai;

  // ==========================================
  // TẢI DỮ LIỆU
  // ==========================================

  async function taiDuLieu() {
    const ketQua = await Promise.allSettled([
      api.get<NguyenLieu[]>("/NguyenLieu"),
      api.get<DanhMuc[]>("/DanhMucNguyenLieu"),
      api.get<NhaCungCap[]>("/NhaCungCap"),
    ]);

    const cacLoi: string[] = [];

    if (ketQua[0].status === "fulfilled") {

      setNguyenLieus(ketQua[0].value.data);

    } else {

      cacLoi.push(
        "Nguyên liệu: " +
        layLoi(ketQua[0].reason)
      );

    }

    if (ketQua[1].status === "fulfilled") {

      setDanhMucs(ketQua[1].value.data);

    } else {

      cacLoi.push(
        "Danh mục: " +
        layLoi(ketQua[1].reason)
      );

    }

    if (ketQua[2].status === "fulfilled") {

      setNhaCungCaps(ketQua[2].value.data);

    } else {

      cacLoi.push(
        "Nhà cung cấp: " +
        layLoi(ketQua[2].reason)
      );

    }

    const ok = cacLoi.length === 0;

    setDuLieuDayDu(ok);
    setLoi(cacLoi.join(" | "));

    return ok;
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

      setLoi(layLoi(error));
      setDuLieuDayDu(false);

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
          "Đã lưu thành công nhưng chưa tải lại " +
          "đầy đủ dữ liệu. Hãy nhấn Làm mới."
        );

      }

    } catch {

      setCanKiemTraLai(true);
      setDuLieuDayDu(false);

      setLoi(
        "Đã lưu thành công nhưng chưa tải lại được dữ liệu."
      );

    }
  }

  function xuLyLoiLuu(
    error: unknown,
    trongForm: boolean
  ) {
    if (
      axios.isAxiosError(error) &&
      (
        !error.response ||
        error.response.status >= 500
      )
    ) {

      setCanKiemTraLai(true);
      setHienForm(false);

      setLoi(
        "Chưa xác định được thao tác đã lưu hay chưa. " +
        "Hãy làm mới danh sách trước khi thực hiện lại."
      );

      return;
    }

    if (trongForm) {
      setLoiForm(layLoi(error));
    } else {
      setLoi(layLoi(error));
    }
  }

  // ==========================================
  // THỐNG KÊ VÀ BỘ LỌC
  // ==========================================

  const tenDoiTuong =
    tab === "nguyen-lieu"
      ? "nguyên liệu"
      : tab === "danh-muc"
        ? "danh mục"
        : "nhà cung cấp";

  function xoaBoLoc() {
    setTuKhoa("");
    setLocDanhMuc("all");
    setLocTrangThai("all");
    setLocDonVi("all");
    setSapXep("id");
    setTrang(1);
  }

  function doiTab(value: Tab) {
    if (dangLuu || hienForm) return;

    setTab(value);
    xoaBoLoc();
    setThanhCong("");
  }

  const keyword = boDau(tuKhoa.trim());

  function khopTuKhoa(...values: string[]) {
    return boDau(values.join(" "))
      .includes(keyword);
  }

  function khopTrangThai(value: boolean) {
    return (
      locTrangThai === "all" ||
      (locTrangThai === "active" && value) ||
      (locTrangThai === "inactive" && !value)
    );
  }

  const danhSachDonVi = Array.from(
    new Set(
      nguyenLieus
        .map(n => n.donViTinh.trim())
        .filter(v => !donViChuaXacDinh(v))
    )
  ).sort((a, b) =>
    a.localeCompare(b, "vi")
  );

  const nguyenLieuHienThi = nguyenLieus
    .filter(n => {

      const dungDanhMuc =
        locDanhMuc === "all" ||

        (
          locDanhMuc === "none" &&
          n.maDanhMucNguyenLieu == null
        ) ||

        String(n.maDanhMucNguyenLieu)
          === locDanhMuc;

      const dungTrangThai =
        locTrangThai === "unknown-unit"
          ? donViChuaXacDinh(n.donViTinh)
          : khopTrangThai(n.trangThai);

      const dungDonVi =
        locDonVi === "all" ||
        n.donViTinh.trim() === locDonVi;

      return (
        dungDanhMuc &&
        dungTrangThai &&
        dungDonVi &&
        khopTuKhoa(
          n.tenNguyenLieu,
          n.donViTinh,
          n.tenDanhMucNguyenLieu || "",
          `NL${n.maNguyenLieu}`
        )
      );
    })
    .sort((a, b) => {

      if (sapXep === "name") {

        return a.tenNguyenLieu.localeCompare(
          b.tenNguyenLieu,
          "vi",
          { numeric: true }
        );

      }

      if (sapXep === "category") {

        return (
          (a.tenDanhMucNguyenLieu || "")
            .localeCompare(
              b.tenDanhMucNguyenLieu || "",
              "vi"
            ) ||

          a.tenNguyenLieu.localeCompare(
            b.tenNguyenLieu,
            "vi"
          )
        );

      }

      return a.maNguyenLieu - b.maNguyenLieu;

    });

  const danhMucHienThi = danhMucs
    .filter(d =>
      khopTrangThai(d.trangThai) &&
      khopTuKhoa(
        d.tenDanhMuc,
        d.moTa || "",
        `DM${d.maDanhMucNguyenLieu}`
      )
    )
    .sort((a, b) =>
      a.maDanhMucNguyenLieu -
      b.maDanhMucNguyenLieu
    );

  const nhaCungCapHienThi = nhaCungCaps
    .filter(n =>
      khopTrangThai(n.trangThai) &&
      khopTuKhoa(
        n.tenNhaCungCap,
        n.diaChi || "",
        n.soDienThoai || "",
        n.email || "",
        `NCC${n.maNhaCungCap}`
      )
    )
    .sort((a, b) =>
      a.maNhaCungCap - b.maNhaCungCap
    );

  const danhSachThongKe =
    tab === "nguyen-lieu"
      ? nguyenLieus
      : tab === "danh-muc"
        ? danhMucs
        : nhaCungCaps;

  const tongSo = danhSachThongKe.length;

  const soHoatDong = danhSachThongKe.filter(
    n => n.trangThai
  ).length;

  const soChuaCoDonVi = nguyenLieus.filter(
    n => donViChuaXacDinh(n.donViTinh)
  ).length;

  const soChuaPhanLoai = nguyenLieus.filter(
    n => n.maDanhMucNguyenLieu == null
  ).length;

  const soKetQua =
    tab === "nguyen-lieu"
      ? nguyenLieuHienThi.length
      : tab === "danh-muc"
        ? danhMucHienThi.length
        : nhaCungCapHienThi.length;

  const tongTrang = Math.max(
    1,
    Math.ceil(
      nguyenLieuHienThi.length / soDong
    )
  );

  const trangHienTai =
    Math.min(trang, tongTrang);

  const nguyenLieuTheoTrang =
    nguyenLieuHienThi.slice(
      (trangHienTai - 1) * soDong,
      trangHienTai * soDong
    );

  useEffect(() => {

    setTrang(1);

  }, [
    tuKhoa,
    locDanhMuc,
    locTrangThai,
    locDonVi,
    sapXep,
    soDong,
  ]);

  const hienSo = (n: number) =>
    dangTai || !duLieuDayDu ? "—" : n;

  function xemNguyenLieuDanhMuc(
    d: DanhMuc
  ) {
    setTab("nguyen-lieu");
    xoaBoLoc();

    setLocDanhMuc(
      String(d.maDanhMucNguyenLieu)
    );
  }

  // ==========================================
  // FORM THÊM / SỬA
  // ==========================================

  function capNhatForm<K extends keyof FormData>(
    field: K,
    value: FormData[K]
  ) {
    setForm(prev => ({
      ...prev,
      [field]: value,
    }));
  }

  function moThem() {
    if (khoaThaoTac) return;

    setIdDangSua(null);

    setForm({
      ...formMacDinh,

      maDanhMuc:
        tab === "nguyen-lieu" &&
        locDanhMuc !== "all" &&
        locDanhMuc !== "none" &&
        danhMucs.some(d =>
          d.trangThai &&
          String(d.maDanhMucNguyenLieu)
            === locDanhMuc
        )
          ? locDanhMuc
          : "",
    });

    setLoiForm("");
    setThanhCong("");
    setHienForm(true);
  }

  function moSuaNguyenLieu(n: NguyenLieu) {
    if (khoaThaoTac) return;

    setIdDangSua(n.maNguyenLieu);

    setForm({
      ...formMacDinh,
      ten: n.tenNguyenLieu,
      donViTinh: n.donViTinh,
      maDanhMuc: String(
        n.maDanhMucNguyenLieu ?? ""
      ),
      trangThai: n.trangThai,
    });

    setLoiForm("");
    setThanhCong("");
    setHienForm(true);
  }

  function moSuaDanhMuc(d: DanhMuc) {
    if (khoaThaoTac) return;

    setIdDangSua(d.maDanhMucNguyenLieu);

    setForm({
      ...formMacDinh,
      ten: d.tenDanhMuc,
      moTa: d.moTa || "",
      trangThai: d.trangThai,
    });

    setLoiForm("");
    setThanhCong("");
    setHienForm(true);
  }

  function moSuaNhaCungCap(n: NhaCungCap) {
    if (khoaThaoTac) return;

    setIdDangSua(n.maNhaCungCap);

    setForm({
      ...formMacDinh,
      ten: n.tenNhaCungCap,
      diaChi: n.diaChi || "",
      soDienThoai: n.soDienThoai || "",
      email: n.email || "",
      trangThai: n.trangThai,
    });

    setLoiForm("");
    setThanhCong("");
    setHienForm(true);
  }

  function dongForm() {
    if (requestLock.current) return;

    setHienForm(false);
    setIdDangSua(null);
    setLoiForm("");
    setForm({ ...formMacDinh });
  }

  // ==========================================
  // LƯU DỮ LIỆU
  // ==========================================

  async function luuForm(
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

    if (!form.ten.trim()) {

      setLoiForm("Vui lòng nhập tên.");
      return;

    }

    requestLock.current = true;

    try {

      setDangLuu(true);

      if (tab === "nguyen-lieu") {

        if (!form.maDanhMuc) {

          throw new Error(
            "Vui lòng chọn danh mục nguyên liệu."
          );

        }

        if (donViChuaXacDinh(form.donViTinh)) {

          throw new Error(
            "Vui lòng xác nhận đơn vị tính chính xác."
          );

        }

        if (!danhMucs.some(d =>
          d.trangThai &&
          d.maDanhMucNguyenLieu ===
            Number(form.maDanhMuc)
        )) {

          throw new Error(
            "Vui lòng chọn danh mục đang sử dụng."
          );

        }

        const payload = {
          tenNguyenLieu: form.ten.trim(),

          donViTinh: form.donViTinh.trim(),

          maDanhMucNguyenLieu:
            Number(form.maDanhMuc),

          trangThai: form.trangThai,
        };

        if (idDangSua !== null) {

          await api.put(
            `/NguyenLieu/${idDangSua}`,
            payload
          );

        } else {

          await api.post(
            "/NguyenLieu",
            payload
          );

        }
      }

      if (tab === "danh-muc") {

        if (
          idDangSua !== null &&
          !form.trangThai &&
          nguyenLieus.some(n =>
            n.maDanhMucNguyenLieu === idDangSua &&
            n.trangThai
          )
        ) {

          throw new Error(
            "Danh mục vẫn còn nguyên liệu đang sử dụng."
          );

        }

        const payload = {
          tenDanhMuc: form.ten.trim(),

          moTa: form.moTa.trim() || null,

          trangThai: form.trangThai,
        };

        if (idDangSua !== null) {

          await api.put(
            `/DanhMucNguyenLieu/${idDangSua}`,
            payload
          );

        } else {

          await api.post(
            "/DanhMucNguyenLieu",
            payload
          );

        }
      }

      if (tab === "nha-cung-cap") {

        const payload = {
          tenNhaCungCap: form.ten.trim(),

          diaChi: form.diaChi.trim() || null,

          soDienThoai:
            form.soDienThoai.trim() || null,

          email: form.email.trim() || null,

          trangThai: form.trangThai,
        };

        if (idDangSua !== null) {

          await api.put(
            `/NhaCungCap/${idDangSua}`,
            payload
          );

        } else {

          await api.post(
            "/NhaCungCap",
            payload
          );

        }
      }

      setThanhCong(
        idDangSua === null
          ? "Thêm mới thành công."
          : "Cập nhật thông tin thành công."
      );

      setHienForm(false);
      setIdDangSua(null);
      setForm({ ...formMacDinh });

      await taiLaiSauKhiLuu();

    } catch (error) {

      xuLyLoiLuu(error, true);

    } finally {

      requestLock.current = false;
      setDangLuu(false);

    }
  }

  // ==========================================
  // HÀM CẬP NHẬT TRẠNG THÁI DÙNG CHUNG
  // ==========================================

  async function thucHienCapNhat(
    action: () => Promise<unknown>,
    message: string
  ) {
    if (
      requestLock.current ||
      khoaThaoTac
    ) return;

    requestLock.current = true;

    try {

      setDangLuu(true);
      setLoi("");
      setThanhCong("");

      await action();

      setThanhCong(message);

      await taiLaiSauKhiLuu();

    } catch (error) {

      xuLyLoiLuu(error, false);

    } finally {

      requestLock.current = false;
      setDangLuu(false);

    }
  }

  // ==========================================
  // BẬT / TẮT NGUYÊN LIỆU
  // ==========================================

  async function doiTrangThaiNguyenLieu(
    n: NguyenLieu
  ) {
    if (khoaThaoTac) return;

    const moi = !n.trangThai;

    if (
      moi &&
      donViChuaXacDinh(n.donViTinh)
    ) {

      moSuaNguyenLieu(n);

      setForm(prev => ({
        ...prev,
        trangThai: true,
      }));

      setLoiForm(
        "Hãy xác nhận đơn vị tính trước khi kích hoạt."
      );

      return;
    }

    if (moi && !n.maDanhMucNguyenLieu) {

      moSuaNguyenLieu(n);

      setForm(prev => ({
        ...prev,
        trangThai: true,
      }));

      setLoiForm(
        "Vui lòng phân loại nguyên liệu."
      );

      return;
    }

    if (
      moi &&
      !danhMucs.some(d =>
        d.maDanhMucNguyenLieu ===
          n.maDanhMucNguyenLieu &&
        d.trangThai
      )
    ) {

      setLoi(
        "Cần kích hoạt danh mục hoặc chuyển nguyên liệu sang danh mục đang sử dụng."
      );

      return;
    }

    if (!window.confirm(
      `${moi ? "Kích hoạt" : "Ngừng sử dụng"} "${n.tenNguyenLieu}"?`
    )) return;

    await thucHienCapNhat(
      () => api.put(
        `/NguyenLieu/${n.maNguyenLieu}`,
        {
          tenNguyenLieu: n.tenNguyenLieu,

          donViTinh: n.donViTinh,

          maDanhMucNguyenLieu:
            n.maDanhMucNguyenLieu,

          trangThai: moi,
        }
      ),
      "Cập nhật trạng thái nguyên liệu thành công."
    );
  }

  // ==========================================
  // BẬT / TẮT DANH MỤC
  // ==========================================

  async function doiTrangThaiDanhMuc(
    d: DanhMuc
  ) {
    if (khoaThaoTac) return;

    const moi = !d.trangThai;

    if (
      !moi &&
      nguyenLieus.some(n =>
        n.maDanhMucNguyenLieu ===
          d.maDanhMucNguyenLieu &&
        n.trangThai
      )
    ) {

      setThanhCong("");

      setLoi(
        "Danh mục vẫn còn nguyên liệu đang sử dụng. " +
        "Hãy ngừng sử dụng hoặc chuyển nhóm các nguyên liệu trước."
      );

      return;
    }

    if (!window.confirm(
      `${moi ? "Kích hoạt" : "Ngừng sử dụng"} danh mục "${d.tenDanhMuc}"?`
    )) return;

    await thucHienCapNhat(
      () => api.put(
        `/DanhMucNguyenLieu/${d.maDanhMucNguyenLieu}`,
        {
          tenDanhMuc: d.tenDanhMuc,
          moTa: d.moTa,
          trangThai: moi,
        }
      ),
      "Cập nhật trạng thái danh mục thành công."
    );
  }

  // ==========================================
  // BẬT / TẮT NHÀ CUNG CẤP
  // ==========================================

  async function doiTrangThaiNhaCungCap(
    n: NhaCungCap
  ) {
    if (khoaThaoTac) return;

    const moi = !n.trangThai;

    if (!window.confirm(
      `${moi ? "Kích hoạt" : "Ngừng sử dụng"} "${n.tenNhaCungCap}"?`
    )) return;

    await thucHienCapNhat(
      () => api.patch(
        `/NhaCungCap/${n.maNhaCungCap}/trang-thai`,
        moi,
        {
          headers: {
            "Content-Type": "application/json",
          },
        }
      ),
      "Cập nhật trạng thái nhà cung cấp thành công."
    );
  }

  // ==========================================
  // KHÓA CUỘN NỀN
  // ==========================================

  useEffect(() => {
    if (!hienForm) return;

    const oldOverflow =
      document.body.style.overflow;

    document.body.style.overflow =
      "hidden";

    function handleEscape(
      e: KeyboardEvent
    ) {
      if (
        e.key === "Escape" &&
        !requestLock.current
      ) {

        setHienForm(false);
        setIdDangSua(null);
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
  }, [hienForm]);

  // ==========================================
  // THAO TÁC DÙNG CHUNG
  // ==========================================

  function hienThaoTac(
    active: boolean,
    sua: () => void,
    doiTrangThai: () => void
  ) {
    return (

      <div className="onl-row-actions">

        <button
          className="onl-btn outline small"
          onClick={sua}
          disabled={khoaThaoTac}
        >

          <Icon name="edit" size={14} />

          Sửa

        </button>

        <button
          className={`onl-btn small ${
            active ? "danger" : "primary"
          }`}
          onClick={doiTrangThai}
          disabled={khoaThaoTac}
        >

          {active ? "Ngừng" : "Kích hoạt"}

        </button>

      </div>

    );
  }

  // ==========================================
  // GIAO DIỆN
  // ==========================================

  return (

    <div className="onl-page">

     

      <main className="onl-main">

        {/* BANNER */}

        <section className="onl-hero">

          <div className="onl-hero-content">

            <small>
              INVENTORY & SUPPLY MANAGEMENT
            </small>

            <h1>
              Nguyên liệu & nhà cung cấp
            </h1>

            <p>

              Quản lý danh mục hàng hóa,
              nguyên liệu và mạng lưới nhà cung cấp
              trong toàn hệ thống nhà hàng.

            </p>

            <span className="onl-hero-tag">

              <Icon name="package" size={15} />

              Quản trị nguyên liệu toàn chuỗi

            </span>

          </div>

          <div
            className="onl-hero-art"
            aria-hidden="true"
          />

        </section>

        {/* TAB CHÍNH */}

        <nav className="onl-tabs">

          {([
            {
              value: "nguyen-lieu",
              label: "Nguyên liệu",
              icon: "package",
              count: nguyenLieus.length,
            },

            {
              value: "danh-muc",
              label: "Danh mục",
              icon: "layers",
              count: danhMucs.length,
            },

            {
              value: "nha-cung-cap",
              label: "Nhà cung cấp",
              icon: "truck",
              count: nhaCungCaps.length,
            },
          ] as const).map(t => (

            <button
              key={t.value}
              className={
                tab === t.value
                  ? "active"
                  : ""
              }
              disabled={dangLuu || hienForm}
              onClick={() => doiTab(t.value)}
            >

              <Icon name={t.icon} size={19} />

              {t.label}

              <span>{hienSo(t.count)}</span>

            </button>

          ))}

        </nav>

        {/* THỐNG KÊ */}

        <section className="onl-stats">

          <Stat
            label={`Tổng ${tenDoiTuong}`}
            value={hienSo(tongSo)}
            note="Trong toàn hệ thống"
            icon={
              tab === "nguyen-lieu"
                ? "package"
                : tab === "danh-muc"
                  ? "layers"
                  : "truck"
            }
          />

          <Stat
            label="Đang sử dụng"
            value={hienSo(soHoatDong)}
            note="Đã được kích hoạt"
            icon="check"
          />

          <Stat
            label="Ngừng sử dụng"
            value={hienSo(
              tongSo - soHoatDong
            )}
            note="Đã vô hiệu hóa"
            icon="power"
            color="red"
          />

          <Stat
            label={
              tab === "nguyen-lieu"
                ? "Chưa xác định ĐVT"
                : tab === "danh-muc"
                  ? "Tổng nguyên liệu"
                  : "Tỷ lệ hoạt động"
            }
            value={
              tab === "nguyen-lieu"
                ? hienSo(soChuaCoDonVi)
                : tab === "danh-muc"
                  ? hienSo(nguyenLieus.length)
                  : dangTai ||
                    !duLieuDayDu ||
                    !tongSo
                    ? "—"
                    : `${Math.round(
                        soHoatDong /
                        tongSo * 100
                      )}%`
            }
            note={
              tab === "nguyen-lieu"
                ? "Cần kiểm tra đơn vị tính"
                : tab === "danh-muc"
                  ? "Tất cả nguyên liệu hệ thống"
                  : "Trên tổng nhà cung cấp"
            }
            icon={
              tab === "nguyen-lieu"
                ? "warning"
                : tab === "danh-muc"
                  ? "package"
                  : "chart"
            }
            color="gold"
          />

        </section>

        {/* THÔNG BÁO */}

        {loi && (

          <div
            className="onl-alert error"
            role="alert"
          >

            <Icon name="warning" size={20} />

            {loi}

          </div>

        )}

        {thanhCong && (

          <div
            className="onl-alert success"
            role="status"
          >

            <Icon name="check" size={20} />

            {thanhCong}

          </div>

        )}

        {canKiemTraLai && (

          <div className="onl-alert warning">

            <Icon name="warning" />

            <div>

              Tạm khóa cập nhật.
              Hãy làm mới và kiểm tra dữ liệu.

            </div>

            <button
              className="onl-btn outline"
              onClick={() => void lamMoi()}
              disabled={dangTai || dangLuu}
            >

              Làm mới

            </button>

          </div>

        )}

        {/* CẢNH BÁO CHẤT LƯỢNG DỮ LIỆU */}

        {tab === "nguyen-lieu" &&
          duLieuDayDu &&
          !dangTai &&
          (
            soChuaCoDonVi > 0 ||
            soChuaPhanLoai > 0
          ) && (

            <div className="onl-data-warning">

              <div className="onl-warning-icon">

                <Icon name="warning" size={25} />

              </div>

              <div className="onl-warning-content">

                <strong>
                  Cần hoàn thiện dữ liệu nguyên liệu
                </strong>

                <p>

                  Có {soChuaCoDonVi} nguyên liệu
                  chưa xác định đơn vị tính và
                  {" "}
                  {soChuaPhanLoai} nguyên liệu
                  chưa được phân loại.

                </p>

              </div>

              <div className="onl-warning-actions">

                {soChuaCoDonVi > 0 && (

                  <button
                    className="onl-btn outline"
                    onClick={() => {

                      xoaBoLoc();

                      setLocTrangThai(
                        "unknown-unit"
                      );

                    }}
                  >

                    Kiểm tra ĐVT

                  </button>

                )}

                {soChuaPhanLoai > 0 && (

                  <button
                    className="onl-btn outline"
                    onClick={() => {

                      xoaBoLoc();
                      setLocDanhMuc("none");

                    }}
                  >

                    Phân loại

                  </button>

                )}

              </div>

            </div>

        )}

        {/* ====================================
            DANH SÁCH
        ==================================== */}

        <section className="onl-panel">

          <div className="onl-panel-heading">

            <div className="onl-section-title">

              <small>

                {tab === "nguyen-lieu"
                  ? "INGREDIENT DIRECTORY"
                  : tab === "danh-muc"
                    ? "INGREDIENT CATEGORIES"
                    : "SUPPLIER DIRECTORY"}

              </small>

              <h2>

                Danh sách {tenDoiTuong}

              </h2>

              <p>

                {soKetQua}/{tongSo}
                {" "}{tenDoiTuong}

              </p>

            </div>

            <div className="onl-actions">

              <button
                className="onl-btn outline"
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
                className="onl-btn primary"
                onClick={moThem}
                disabled={khoaThaoTac}
              >

                <Icon name="plus" size={18} />

                Thêm {tenDoiTuong}

              </button>

            </div>

          </div>

          {/* NHÓM NGUYÊN LIỆU */}

          {tab === "nguyen-lieu" && (

            <div className="onl-category-tabs">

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

                <Icon name="layers" size={16} />

                Tất cả

                <span>

                  {nguyenLieus.length}

                </span>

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
                  onClick={() =>
                    setLocDanhMuc(
                      String(
                        d.maDanhMucNguyenLieu
                      )
                    )
                  }
                >

                  <Icon
                    name={
                      iconDanhMuc(
                        d.tenDanhMuc
                      )
                    }
                    size={16}
                  />

                  {d.tenDanhMuc}

                  <span>

                    {
                      nguyenLieus.filter(
                        n =>
                          n.maDanhMucNguyenLieu ===
                            d.maDanhMucNguyenLieu
                      ).length
                    }

                  </span>

                </button>

              ))}

              {soChuaPhanLoai > 0 && (

                <button
                  className={
                    locDanhMuc === "none"
                      ? "active"
                      : ""
                  }
                  onClick={() =>
                    setLocDanhMuc("none")
                  }
                >

                  Chưa phân loại

                  <span>

                    {soChuaPhanLoai}

                  </span>

                </button>

              )}

            </div>

          )}

          {/* BỘ LỌC */}

          <div className="onl-filters">

            <div className="onl-search">

              <Icon name="search" size={19} />

              <input
                value={tuKhoa}
                onChange={e =>
                  setTuKhoa(e.target.value)
                }
                placeholder={
                  `Tìm kiếm ${tenDoiTuong}...`
                }
                aria-label="Tìm kiếm"
              />

            </div>

            <select
              value={locTrangThai}
              onChange={e =>
                setLocTrangThai(e.target.value)
              }
              aria-label="Lọc trạng thái"
            >

              <option value="all">
                Tất cả trạng thái
              </option>

              <option value="active">
                Đang sử dụng
              </option>

              <option value="inactive">
                Ngừng sử dụng
              </option>

              {tab === "nguyen-lieu" && (

                <option value="unknown-unit">

                  Chưa xác định ĐVT

                </option>

              )}

            </select>

            {tab === "nguyen-lieu" ? (

              <>

                <select
                  value={locDonVi}
                  onChange={e =>
                    setLocDonVi(e.target.value)
                  }
                  aria-label="Lọc đơn vị tính"
                >

                  <option value="all">

                    Tất cả ĐVT

                  </option>

                  {danhSachDonVi.map(d => (

                    <option
                      key={d}
                      value={d}
                    >

                      {d}

                    </option>

                  ))}

                </select>

                <select
                  value={sapXep}
                  onChange={e =>
                    setSapXep(e.target.value)
                  }
                  aria-label="Sắp xếp"
                >

                  <option value="id">

                    Theo mã nguyên liệu

                  </option>

                  <option value="name">

                    Tên A - Z

                  </option>

                  <option value="category">

                    Theo danh mục

                  </option>

                </select>

              </>

            ) : (

              <div className="onl-view-switch">

                <button
                  className={
                    kieuHienThi === "grid"
                      ? "active"
                      : ""
                  }
                  onClick={() =>
                    setKieuHienThi("grid")
                  }
                  aria-label="Dạng thẻ"
                  aria-pressed={
                    kieuHienThi === "grid"
                  }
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
                  aria-label="Dạng bảng"
                  aria-pressed={
                    kieuHienThi === "list"
                  }
                >

                  <Icon name="list" size={20} />

                </button>

              </div>

            )}

            <button
              className="onl-btn outline"
              onClick={xoaBoLoc}
            >

              Xóa lọc

            </button>

          </div>

          {/* LOADING / EMPTY */}

          {dangTai ? (

            <div className="onl-loading">

              <span />

              Đang tải dữ liệu...

            </div>

          ) : !soKetQua ? (

            <div className="onl-empty">

              <Icon
                name={
                  tab === "nha-cung-cap"
                    ? "truck"
                    : "package"
                }
                size={42}
              />

              <h3>

                Không tìm thấy {tenDoiTuong}

              </h3>

              <p>

                {duLieuDayDu
                  ? "Thử thay đổi từ khóa hoặc bộ lọc."
                  : "Kiểm tra kết nối và tải lại dữ liệu."}

              </p>

              <button
                className="onl-btn outline"
                onClick={
                  duLieuDayDu
                    ? xoaBoLoc
                    : () => void lamMoi()
                }
              >

                {duLieuDayDu
                  ? "Xóa bộ lọc"
                  : "Tải lại"}

              </button>

            </div>

          ) : tab === "nguyen-lieu" ? (

            /* ==============================
               BẢNG NGUYÊN LIỆU
            ============================== */

            <>

              <div className="onl-table-scroll">

                <table className="onl-table">

                  <thead>

                    <tr>

                      <th>Mã NL</th>
                      <th>Tên nguyên liệu</th>
                      <th>Danh mục</th>
                      <th>Đơn vị tính</th>
                      <th>Trạng thái</th>
                      <th>Thao tác</th>

                    </tr>

                  </thead>

                  <tbody>

                    {nguyenLieuTheoTrang.map(n => (

                      <tr key={n.maNguyenLieu}>

                        <td className="onl-code">

                          NL{String(
                            n.maNguyenLieu
                          ).padStart(3, "0")}

                        </td>

                        <td>

                          <div className="onl-ingredient-name">

                            <span className={`onl-item-icon ${
                              mauDanhMuc(
                                n.tenDanhMucNguyenLieu || ""
                              )
                            }`}>

                              <Icon
                                name={iconDanhMuc(
                                  n.tenDanhMucNguyenLieu || ""
                                )}
                                size={20}
                              />

                            </span>

                            <div>

                              <strong>

                                {n.tenNguyenLieu}

                              </strong>

                              <small>

                                Nguyên liệu hệ thống

                              </small>

                            </div>

                          </div>

                        </td>

                        <td>

                          <span className={`onl-category-label ${
                            mauDanhMuc(
                              n.tenDanhMucNguyenLieu || ""
                            )
                          }`}>

                            {n.tenDanhMucNguyenLieu ||
                              "Chưa phân loại"}

                          </span>

                        </td>

                        <td>

                          <span className={`onl-unit ${
                            donViChuaXacDinh(
                              n.donViTinh
                            )
                              ? "warning"
                              : ""
                          }`}>

                            {n.donViTinh ||
                              "Chưa xác định"}

                          </span>

                        </td>

                        <td>

                          <TrangThai
                            active={n.trangThai}
                          />

                        </td>

                        <td>

                          {hienThaoTac(
                            n.trangThai,
                            () =>
                              moSuaNguyenLieu(n),
                            () =>
                              void doiTrangThaiNguyenLieu(n)
                          )}

                        </td>

                      </tr>

                    ))}

                  </tbody>

                </table>

              </div>

              {/* PHÂN TRANG */}

              <div className="onl-pagination">

                <div className="onl-pagination-info">

                  <span>

                    Hiển thị
                    {" "}
                    {(trangHienTai - 1)
                      * soDong + 1}
                    {" – "}
                    {Math.min(
                      trangHienTai * soDong,
                      nguyenLieuHienThi.length
                    )}
                    {" / "}
                    {nguyenLieuHienThi.length}
                    {" "}nguyên liệu

                  </span>

                  <select
                    value={soDong}
                    onChange={e =>
                      setSoDong(
                        Number(e.target.value)
                      )
                    }
                    aria-label="Số dòng mỗi trang"
                  >

                    <option value={10}>
                      10 dòng
                    </option>

                    <option value={20}>
                      20 dòng
                    </option>

                    <option value={50}>
                      50 dòng
                    </option>

                    <option value={100}>
                      100 dòng
                    </option>

                  </select>

                </div>

                <div className="onl-page-buttons">

                  <button
                    disabled={trangHienTai <= 1}
                    onClick={() =>
                      setTrang(
                        trangHienTai - 1
                      )
                    }
                  >

                    ←

                  </button>

                  <strong>

                    {trangHienTai}/{tongTrang}

                  </strong>

                  <button
                    disabled={
                      trangHienTai >= tongTrang
                    }
                    onClick={() =>
                      setTrang(
                        trangHienTai + 1
                      )
                    }
                  >

                    →

                  </button>

                </div>

              </div>

            </>

          ) : tab === "danh-muc" ? (

            /* ==============================
               DANH MỤC NGUYÊN LIỆU
            ============================== */

            kieuHienThi === "grid" ? (

              <div className="onl-category-grid">

                {danhMucHienThi.map(d => {

                  const items =
                    nguyenLieus.filter(n =>
                      n.maDanhMucNguyenLieu ===
                        d.maDanhMucNguyenLieu
                    );

                  const active =
                    items.filter(n =>
                      n.trangThai
                    ).length;

                  const rate =
                    items.length
                      ? active /
                        items.length * 100
                      : 0;

                  return (

                    <article
                      className="onl-category-card"
                      key={d.maDanhMucNguyenLieu}
                    >

                      <div className="onl-card-top">

                        <span className={`onl-large-icon ${
                          mauDanhMuc(d.tenDanhMuc)
                        }`}>

                          <Icon
                            name={iconDanhMuc(
                              d.tenDanhMuc
                            )}
                            size={30}
                          />

                        </span>

                        <TrangThai
                          active={d.trangThai}
                        />

                      </div>

                      <small className="onl-card-code">

                        DM{String(
                          d.maDanhMucNguyenLieu
                        ).padStart(3, "0")}

                      </small>

                      <h3>{d.tenDanhMuc}</h3>

                      <p>

                        {d.moTa ||
                          "Nhóm nguyên liệu trong hệ thống."}

                      </p>

                      <div className="onl-card-metrics">

                        <div>

                          <small>
                            Tổng nguyên liệu
                          </small>

                          <strong>

                            {d.soNguyenLieu}

                          </strong>

                        </div>

                        <div>

                          <small>
                            Đang sử dụng
                          </small>

                          <strong>

                            {active}

                          </strong>

                        </div>

                      </div>

                      <div className="onl-progress">

                        <span
                          style={{
                            width: `${rate}%`,
                          }}
                        />

                      </div>

                      <small className="onl-progress-label">

                        {active}/{items.length}
                        {" "}nguyên liệu đang sử dụng

                      </small>

                      <div className="onl-card-footer">

                        {hienThaoTac(
                          d.trangThai,
                          () =>
                            moSuaDanhMuc(d),
                          () =>
                            void doiTrangThaiDanhMuc(d)
                        )}

                      </div>

                      <button
                        className="onl-text-button"
                        onClick={() =>
                          xemNguyenLieuDanhMuc(d)
                        }
                      >

                        Xem danh sách nguyên liệu →

                      </button>

                    </article>

                  );
                })}

              </div>

            ) : (

              <div className="onl-table-scroll">

                <table className="onl-table">

                  <thead>

                    <tr>

                      <th>Mã DM</th>
                      <th>Danh mục</th>
                      <th>Mô tả</th>
                      <th>Số nguyên liệu</th>
                      <th>Trạng thái</th>
                      <th>Thao tác</th>

                    </tr>

                  </thead>

                  <tbody>

                    {danhMucHienThi.map(d => (

                      <tr key={d.maDanhMucNguyenLieu}>

                        <td>

                          DM{d.maDanhMucNguyenLieu}

                        </td>

                        <td>

                          <button
                            className="onl-text-button"
                            onClick={() =>
                              xemNguyenLieuDanhMuc(d)
                            }
                          >

                            {d.tenDanhMuc}

                          </button>

                        </td>

                        <td className="onl-description">

                          {d.moTa || "—"}

                        </td>

                        <td>

                          {d.soNguyenLieu}

                        </td>

                        <td>

                          <TrangThai
                            active={d.trangThai}
                          />

                        </td>

                        <td>

                          {hienThaoTac(
                            d.trangThai,
                            () =>
                              moSuaDanhMuc(d),
                            () =>
                              void doiTrangThaiDanhMuc(d)
                          )}

                        </td>

                      </tr>

                    ))}

                  </tbody>

                </table>

              </div>

            )

          ) : (

            /* ==============================
               NHÀ CUNG CẤP
            ============================== */

            kieuHienThi === "grid" ? (

              <div className="onl-supplier-grid">

                {nhaCungCapHienThi.map(n => (

                  <article
                    className="onl-supplier-card"
                    key={n.maNhaCungCap}
                  >

                    <div className="onl-supplier-banner">

                      <span className="onl-card-code">

                        NCC{String(
                          n.maNhaCungCap
                        ).padStart(3, "0")}

                      </span>

                      <div className="onl-supplier-avatar">

                        <Icon
                          name="truck"
                          size={35}
                        />

                      </div>

                      <TrangThai
                        active={n.trangThai}
                      />

                    </div>

                    <div className="onl-supplier-content">

                      <small className="onl-card-code">

                        SUPPLIER INFORMATION

                      </small>

                      <h3>

                        {n.tenNhaCungCap}

                      </h3>

                      <div className="onl-contact-list">

                        <div>

                          <span className="onl-contact-icon">

                            <Icon
                              name="location"
                              size={18}
                            />

                          </span>

                          <div>

                            <small>Địa chỉ</small>

                            <p>

                              {n.diaChi ||
                                "Chưa cập nhật"}

                            </p>

                          </div>

                        </div>

                        <div>

                          <span className="onl-contact-icon">

                            <Icon
                              name="phone"
                              size={18}
                            />

                          </span>

                          <div>

                            <small>Số điện thoại</small>

                            <p>

                              {n.soDienThoai ||
                                "Chưa cập nhật"}

                            </p>

                          </div>

                        </div>

                        <div>

                          <span className="onl-contact-icon">

                            <Icon
                              name="mail"
                              size={18}
                            />

                          </span>

                          <div>

                            <small>Email</small>

                            <p>

                              {n.email ||
                                "Chưa cập nhật"}

                            </p>

                          </div>

                        </div>

                      </div>

                      <div className="onl-supplier-date">

                        Ngày tạo:
                        {" "}
                        {dinhDangNgay(n.ngayTao)}

                      </div>

                      <div className="onl-card-footer">

                        {hienThaoTac(
                          n.trangThai,
                          () =>
                            moSuaNhaCungCap(n),
                          () =>
                            void doiTrangThaiNhaCungCap(n)
                        )}

                      </div>

                    </div>

                  </article>

                ))}

              </div>

            ) : (

              <div className="onl-table-scroll">

                <table className="onl-table">

                  <thead>

                    <tr>

                      <th>Mã NCC</th>
                      <th>Nhà cung cấp</th>
                      <th>Địa chỉ</th>
                      <th>Liên hệ</th>
                      <th>Trạng thái</th>
                      <th>Thao tác</th>

                    </tr>

                  </thead>

                  <tbody>

                    {nhaCungCapHienThi.map(n => (

                      <tr key={n.maNhaCungCap}>

                        <td>

                          NCC{n.maNhaCungCap}

                        </td>

                        <td>

                          <div className="onl-ingredient-name">

                            <span className="onl-item-icon green">

                              <Icon
                                name="truck"
                                size={20}
                              />

                            </span>

                            <strong>

                              {n.tenNhaCungCap}

                            </strong>

                          </div>

                        </td>

                        <td className="onl-description">

                          {n.diaChi || "—"}

                        </td>

                        <td>

                          <div>

                            {n.soDienThoai || "—"}

                          </div>

                          <small>

                            {n.email || "—"}

                          </small>

                        </td>

                        <td>

                          <TrangThai
                            active={n.trangThai}
                          />

                        </td>

                        <td>

                          {hienThaoTac(
                            n.trangThai,
                            () =>
                              moSuaNhaCungCap(n),
                            () =>
                              void doiTrangThaiNhaCungCap(n)
                          )}

                        </td>

                      </tr>

                    ))}

                  </tbody>

                </table>

              </div>

            )

          )}

          {tab !== "nguyen-lieu" && (

            <div className="onl-panel-footer">

              Hiển thị {soKetQua}/{tongSo}
              {" "}{tenDoiTuong}

            </div>

          )}

        </section>

        {/* ====================================
            PHÂN TÍCH DANH MỤC
        ==================================== */}

        {tab !== "nha-cung-cap" &&
          duLieuDayDu &&
          !dangTai && (

            <div className="onl-analysis-grid">

              <section className="onl-panel">

                <div className="onl-panel-heading">

                  <div>

                    <h2>

                      Cơ cấu nguyên liệu

                    </h2>

                    <p>

                      Số mặt hàng theo từng danh mục

                    </p>

                  </div>

                  <span className="onl-large-icon green">

                    <Icon name="chart" />

                  </span>

                </div>

                <div className="onl-category-chart">

                  {danhMucs.map(d => {

                    const count =
                      nguyenLieus.filter(n =>
                        n.maDanhMucNguyenLieu ===
                          d.maDanhMucNguyenLieu
                      ).length;

                    const rate =
                      nguyenLieus.length
                        ? count /
                          nguyenLieus.length * 100
                        : 0;

                    return (

                      <div
                        className="onl-chart-item"
                        key={d.maDanhMucNguyenLieu}
                      >

                        <div className="onl-chart-label">

                          <strong>

                            {d.tenDanhMuc}

                          </strong>

                          <span>

                            {count} nguyên liệu
                            {" · "}
                            {rate.toFixed(1)}%

                          </span>

                        </div>

                        <div className={`onl-progress ${
                          mauDanhMuc(
                            d.tenDanhMuc
                          )
                        }`}>

                          <span
                            style={{
                              width: `${rate}%`,
                            }}
                          />

                        </div>

                      </div>

                    );
                  })}

                  {soChuaPhanLoai > 0 && (

                    <div className="onl-chart-item">

                      <div className="onl-chart-label">

                        <strong>

                          Chưa phân loại

                        </strong>

                        <span>

                          {soChuaPhanLoai} nguyên liệu

                        </span>

                      </div>

                      <div className="onl-progress gold">

                        <span
                          style={{
                            width: `${
                              soChuaPhanLoai /
                              nguyenLieus.length * 100
                            }%`,
                          }}
                        />

                      </div>

                    </div>

                  )}

                  {!nguyenLieus.length && (

                    <p>Chưa có nguyên liệu.</p>

                  )}

                </div>

              </section>

              {/* CHẤT LƯỢNG DANH MỤC */}

              <section className="onl-quality-card">

                <span className="onl-quality-icon">

                  <Icon
                    name="package"
                    size={28}
                  />

                </span>

                <small>
                  INVENTORY DATA QUALITY
                </small>

                <p>Tỷ lệ đã phân loại</p>

                <h2>

                  {nguyenLieus.length
                    ? `${Math.round(
                        (
                          nguyenLieus.length -
                          soChuaPhanLoai
                        ) /
                        nguyenLieus.length * 100
                      )}%`
                    : "—"}

                </h2>

                <div className="onl-quality-note">

                  Phản ánh mức độ hoàn thiện danh mục
                  nguyên liệu toàn hệ thống, không phải
                  số lượng tồn kho hoặc độ chính xác AI.

                </div>

                <div className="onl-quality-bottom">

                  <div>

                    <small>Đã phân loại</small>

                    <strong>

                      {nguyenLieus.length -
                        soChuaPhanLoai}

                    </strong>

                  </div>

                  <div>

                    <small>Chưa phân loại</small>

                    <strong>

                      {soChuaPhanLoai}

                    </strong>

                  </div>

                </div>

              </section>

            </div>

        )}

        <footer className="onl-footer">

          <strong>RestoRevenue AI</strong>

          {" — Inventory & Supply Management"}

        </footer>

      </main>

      {/* ======================================
          MODAL THÊM / SỬA
      ====================================== */}

      {hienForm && (

        <div
          className="onl-overlay"
          onMouseDown={e => {

            if (e.target === e.currentTarget)
              dongForm();

          }}
        >

          <section
            className="onl-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="onl-form-title"
          >

            <header className="onl-modal-header">

              <div className="onl-modal-title">

                <span>

                  <Icon
                    name={
                      tab === "nguyen-lieu"
                        ? "package"
                        : tab === "danh-muc"
                          ? "layers"
                          : "truck"
                    }
                    size={27}
                  />

                </span>

                <div>

                  <small>

                    INVENTORY INFORMATION

                  </small>

                  <h2 id="onl-form-title">

                    {idDangSua === null
                      ? `Thêm ${tenDoiTuong}`
                      : `Chỉnh sửa ${tenDoiTuong}`}

                  </h2>

                </div>

              </div>

              <button
                className="onl-close"
                onClick={dongForm}
                disabled={dangLuu}
                aria-label="Đóng"
              >

                <Icon name="close" />

              </button>

            </header>

            <form onSubmit={luuForm}>

              <div className="onl-modal-body">

                {loiForm && (

                  <div
                    className="onl-alert error"
                    role="alert"
                  >

                    {loiForm}

                  </div>

                )}

                {/* TÊN */}

                <div className="onl-field">

                  <label htmlFor="onl-name">

                    Tên {tenDoiTuong} *

                  </label>

                  <input
                    id="onl-name"
                    autoFocus
                    value={form.ten}
                    onChange={e =>
                      capNhatForm(
                        "ten",
                        e.target.value
                      )
                    }
                    maxLength={
                      tab === "danh-muc"
                        ? 100
                        : 150
                    }
                    placeholder={
                      `Nhập tên ${tenDoiTuong}`
                    }
                    required
                    disabled={dangLuu}
                  />

                </div>

                {/* FORM NGUYÊN LIỆU */}

                {tab === "nguyen-lieu" && (

                  <>

                    <div className="onl-field">

                      <label htmlFor="onl-category">

                        Danh mục nguyên liệu *

                      </label>

                      <select
                        id="onl-category"
                        value={form.maDanhMuc}
                        onChange={e =>
                          capNhatForm(
                            "maDanhMuc",
                            e.target.value
                          )
                        }
                        required
                        disabled={dangLuu}
                      >

                        <option value="">

                          Chọn danh mục

                        </option>

                        {danhMucs
                          .filter(d =>
                            d.trangThai ||
                            String(
                              d.maDanhMucNguyenLieu
                            ) === form.maDanhMuc
                          )
                          .map(d => (

                            <option
                              key={d.maDanhMucNguyenLieu}
                              value={d.maDanhMucNguyenLieu}
                              disabled={!d.trangThai}
                            >

                              {d.tenDanhMuc}

                              {!d.trangThai
                                ? " (Ngừng sử dụng)"
                                : ""}

                            </option>

                          ))}

                      </select>

                    </div>

                    <div className="onl-field">

                      <label htmlFor="onl-unit">

                        Đơn vị tính *

                      </label>

                      <input
                        id="onl-unit"
                        list="onl-unit-list"
                        value={form.donViTinh}
                        onChange={e =>
                          capNhatForm(
                            "donViTinh",
                            e.target.value
                          )
                        }
                        maxLength={50}
                        required
                        disabled={dangLuu}
                        placeholder="kg, g, chai, gói..."
                      />

                      <datalist id="onl-unit-list">

                        {Array.from(
                          new Set([
                            ...donViTinhPhoBien,
                            ...danhSachDonVi,
                          ])
                        ).map(d => (

                          <option
                            key={d}
                            value={d}
                          />

                        ))}

                      </datalist>

                    </div>

                    <div className="onl-form-note warning">

                      <Icon name="warning" size={19} />

                      <div>

                        <strong>

                          Lưu ý về đơn vị tính

                        </strong>

                        <p>

                          Không thay đổi đơn vị tính
                          tùy tiện. Backend sẽ kiểm tra
                          và từ chối các thay đổi không
                          hợp lệ khi nguyên liệu đã có
                          lịch sử tồn kho hoặc nhập xuất.

                        </p>

                      </div>

                    </div>

                  </>

                )}

                {/* FORM DANH MỤC */}

                {tab === "danh-muc" && (

                  <>

                    <div className="onl-field">

                      <label htmlFor="onl-description">

                        Mô tả danh mục

                      </label>

                      <textarea
                        id="onl-description"
                        rows={4}
                        value={form.moTa}
                        onChange={e =>
                          capNhatForm(
                            "moTa",
                            e.target.value
                          )
                        }
                        maxLength={255}
                        disabled={dangLuu}
                        placeholder="Nhập mô tả nhóm nguyên liệu..."
                      />

                    </div>

                    <div className="onl-form-note">

                      <Icon
                        name="warning"
                        size={19}
                      />

                      <p>

                        Không thể ngừng sử dụng danh mục
                        nếu vẫn còn nguyên liệu đang
                        hoạt động thuộc danh mục đó.

                      </p>

                    </div>

                  </>

                )}

                {/* FORM NHÀ CUNG CẤP */}

                {tab === "nha-cung-cap" && (

                  <>

                    <div className="onl-field">

                      <label htmlFor="onl-address">

                        Địa chỉ

                      </label>

                      <textarea
                        id="onl-address"
                        rows={3}
                        value={form.diaChi}
                        onChange={e =>
                          capNhatForm(
                            "diaChi",
                            e.target.value
                          )
                        }
                        maxLength={255}
                        disabled={dangLuu}
                        placeholder="Nhập địa chỉ nhà cung cấp"
                      />

                    </div>

                    <div className="onl-form-grid">

                      <div className="onl-field">

                        <label htmlFor="onl-phone">

                          Số điện thoại

                        </label>

                        <input
                          id="onl-phone"
                          type="tel"
                          value={form.soDienThoai}
                          onChange={e =>
                            capNhatForm(
                              "soDienThoai",
                              e.target.value
                            )
                          }
                          maxLength={20}
                          disabled={dangLuu}
                        />

                      </div>

                      <div className="onl-field">

                        <label htmlFor="onl-email">

                          Email

                        </label>

                        <input
                          id="onl-email"
                          type="email"
                          value={form.email}
                          onChange={e =>
                            capNhatForm(
                              "email",
                              e.target.value
                            )
                          }
                          maxLength={100}
                          disabled={dangLuu}
                        />

                      </div>

                    </div>

                  </>

                )}

                {/* TRẠNG THÁI */}

                {idDangSua !== null && (

                  <div className="onl-field onl-status-field">

                    <label htmlFor="onl-status">

                      Trạng thái

                    </label>

                    <select
                      id="onl-status"
                      value={String(form.trangThai)}
                      onChange={e =>
                        capNhatForm(
                          "trangThai",
                          e.target.value === "true"
                        )
                      }
                      disabled={dangLuu}
                    >

                      <option value="true">

                        Đang sử dụng

                      </option>

                      <option value="false">

                        Ngừng sử dụng

                      </option>

                    </select>

                  </div>

                )}

              </div>

              <footer className="onl-modal-actions">

                <button
                  type="button"
                  className="onl-btn outline"
                  onClick={dongForm}
                  disabled={dangLuu}
                >

                  Hủy

                </button>

                <button
                  type="submit"
                  className="onl-btn primary"
                  disabled={khoaThaoTac}
                >

                  <Icon name="check" size={18} />

                  {dangLuu
                    ? "Đang lưu..."
                    : "Lưu thông tin"}

                </button>

              </footer>

            </form>

          </section>

        </div>

      )}

    </div>
  );
}
