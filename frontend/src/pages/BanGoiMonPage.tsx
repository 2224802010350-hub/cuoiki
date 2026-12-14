
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { useNavigate } from "react-router-dom";
import axios from "axios";
import api from "../services/api";
import "./BanGoiMonPage.css";

// ==========================================
// KIỂU DỮ LIỆU
// ==========================================

type Ban = {
  maBan: number;
  tenBan: string;
  maChiNhanh: number;
  tenChiNhanh: string;
  trangThai: string;
};

type MonAn = {
  maMonChiNhanh: number;
  maMon: number;
  tenMon: string;
  giaBan: number;
  maChiNhanh: number;
  tenChiNhanh: string;
  dangBan: boolean;
  maDanhMuc?: number;
  tenDanhMuc?: string;
  hinhAnh?: string | null;
};

type MonDaChon = MonAn & {
  soLuong: number;
  ghiChu: string;
};

type ChiTietDonHang = {
  maChiTiet: number;
  maMon: number;
  tenMon: string;
  hinhAnh?: string | null;
  soLuong: number;
  donGia: number;
  thanhTien: number;
  ghiChu?: string | null;
  thoiGianGoiMon: string | null;
  thoiGianLenMon: string | null;
  trangThaiMon: string;
  soPhutCho: number | null;
};

type DonHang = {
  maDonHang: number;
  maBan: number;
  tenBan: string;
  maChiNhanh: number;
  tenChiNhanh: string;
  thoiGianTao: string;
  thoiGianMayChu: string;
  trangThai: string;
  ghiChu?: string | null;
  tongTien: number;
  chiTiet: ChiTietDonHang[];
};

type NhomMon =
  | "all"
  | "combo"
  | "bun-dau"
  | "an-vat"
  | "mon-them"
  | "do-uong";

type TrangHienThi =
  | "ban"
  | "da-goi"
  | "thuc-don";

// ==========================================
// DANH MỤC
// ==========================================

const danhMucs: {
  id: NhomMon;
  ten: string;
  icon: string;
}[] = [
  { id: "all", ten: "Tất cả", icon: "🍽️" },
  { id: "combo", ten: "Combo", icon: "🍱" },
  { id: "bun-dau", ten: "Bún đậu", icon: "🥢" },
  { id: "an-vat", ten: "Ăn vặt", icon: "🍟" },
  { id: "mon-them", ten: "Đồ thêm", icon: "🥟" },
  { id: "do-uong", ten: "Thức uống", icon: "🥤" },
];

// ==========================================
// HÀM HỖ TRỢ
// ==========================================

function tien(value: number) {
  return new Intl.NumberFormat("vi-VN")
    .format(value) + " đ";
}

function chuanHoa(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .trim();
}

function hienThiGio(value?: string | null) {
  if (!value) return "Không xác định";

  const date = new Date(value);

  if (!Number.isFinite(date.getTime())) {
    return "Không xác định";
  }

  return date.toLocaleTimeString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Ho_Chi_Minh",
  });
}

function layNhomMon(mon: MonAn): NhomMon {
  const map: Record<number, NhomMon> = {
    1: "bun-dau",
    2: "do-uong",
    3: "mon-them",
    4: "combo",
    5: "an-vat",
  };

  if (
    mon.maDanhMuc != null &&
    map[mon.maDanhMuc]
  ) {
    return map[mon.maDanhMuc];
  }

  const dm = chuanHoa(mon.tenDanhMuc || "");

  if (dm.includes("combo")) return "combo";

  if (
    dm.includes("do uong") ||
    dm.includes("thuc uong")
  ) return "do-uong";

  if (dm.includes("an vat")) return "an-vat";

  if (
    dm.includes("mon an them") ||
    dm.includes("do them") ||
    dm.includes("mon them")
  ) return "mon-them";

  if (dm.includes("bun dau")) return "bun-dau";

  const ten = chuanHoa(mon.tenMon);

  if (ten.includes("combo")) return "combo";

  if (
    ten.includes("bun dau") ||
    ten === "nem nuong"
  ) return "bun-dau";

  if (
    ten.startsWith("tra") ||
    ten.startsWith("nuoc") ||
    ten.startsWith("bia") ||
    ten.includes("coca") ||
    ten.includes("pepsi") ||
    ten.includes("sting")
  ) return "do-uong";

  if (
    ten.includes("khoai tay") ||
    ten.includes("an vat") ||
    ten.includes("chan ga") ||
    ten.includes("oc nhoi") ||
    ten.includes("pho mai") ||
    ten.includes("xuc xich") ||
    ten.includes("banh tom")
  ) return "an-vat";

  return "mon-them";
}

// ==========================================
// ICON SVG
// ==========================================

function Icon({ name }: { name: string }) {
  const paths: Record<string, ReactNode> = {
    chef: (
      <>
        <path d="M6 13a4 4 0 0 1-1-8 5 5 0 0 1 9-2 4.5 4.5 0 0 1 4 8.5L17 21H7L6 13Z" />
        <path d="M7 17h10M10 11v3M14 11v3" />
      </>
    ),

    back: (
      <path d="M20 12H4M10 6l-6 6 6 6" />
    ),

    arrow: (
      <path d="M4 12h16m-6-6 6 6-6 6" />
    ),

    search: (
      <>
        <circle cx="10.5" cy="10.5" r="6.5" />
        <path d="m16 16 5 5" />
      </>
    ),

    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),

    check: (
      <path d="m5 12 4 4L19 6" />
    ),

    cart: (
      <>
        <path d="M3 3h2l3 12h11l3-9H6" />
        <circle cx="9" cy="21" r="1" />
        <circle cx="18" cy="21" r="1" />
      </>
    ),

    refresh: (
      <>
        <path d="M20 7v5h-5M4 17v-5h5" />
        <path d="M5 8a8 8 0 0 1 14-1l1 5M4 12l1 5a8 8 0 0 0 14-1" />
      </>
    ),

    receipt: (
      <>
        <path d="M5 3h14v18l-3-2-4 2-4-2-3 2V3Z" />
        <path d="M8 8h8M8 12h8M8 16h4" />
      </>
    ),

    trash: (
      <>
        <path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7" />
      </>
    ),

    close: (
      <path d="m6 6 12 12M18 6 6 18" />
    ),

    food: (
      <>
        <circle cx="12" cy="12" r="6" />
        <path d="M3 3v7M1 3v4a2 2 0 0 0 4 0V3M3 10v11M21 3v18M18 3v8h3" />
      </>
    ),

    plus: (
      <path d="M12 5v14M5 12h14" />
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
      <>
        <path d="M9 5h12M9 12h12M9 19h12" />
        <circle cx="4" cy="5" r="1" />
        <circle cx="4" cy="12" r="1" />
        <circle cx="4" cy="19" r="1" />
      </>
    ),
  };

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}

// ==========================================
// HÌNH MINH HỌA BÀN
// ==========================================

function TableIcon({
  available,
}: {
  available: boolean;
}) {
  const color = available
    ? "#397c52"
    : "#c69a43";

  return (
    <svg
      viewBox="0 0 140 105"
      className="rrb-table-svg"
      aria-hidden="true"
    >
      <ellipse
        cx="70" cy="94"
        rx="52" ry="7"
        fill="#253b25"
        opacity=".08"
      />

      <g fill="#bd9562">
        <rect x="53" y="2" width="34" height="22" rx="6" />
        <rect x="53" y="80" width="34" height="22" rx="6" />
        <rect x="5" y="35" width="24" height="34" rx="6" />
        <rect x="111" y="35" width="24" height="34" rx="6" />
      </g>

      <g fill="#e2bd86">
        <rect x="58" y="6" width="24" height="13" rx="4" />
        <rect x="58" y="85" width="24" height="12" rx="4" />
        <rect x="9" y="40" width="14" height="24" rx="4" />
        <rect x="117" y="40" width="14" height="24" rx="4" />
      </g>

      <rect
        x="29" y="23"
        width="82" height="60"
        rx="13"
        fill={color}
        opacity=".65"
      />

      <rect
        x="29" y="18"
        width="82" height="60"
        rx="13"
        fill={color}
      />

      <rect
        x="35" y="24"
        width="70" height="48"
        rx="9"
        fill="none"
        stroke="white"
        strokeOpacity=".2"
      />

      <circle
        cx="70" cy="48"
        r="18"
        fill="#fffaf0"
      />

      <circle
        cx="70" cy="48"
        r="13"
        fill="none"
        stroke="#d8c9a8"
        strokeWidth="1.5"
      />

      <path
        d="M43 34v28M97 34v28"
        stroke="#f3e0a4"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

// ==========================================
// HÌNH ẢNH MÓN ĂN
// ==========================================

function FoodImage({
  maMon,
  tenMon,
  hinhAnh,
  nhom,
}: {
  maMon: number;
  tenMon: string;
  hinhAnh?: string | null;
  nhom?: NhomMon;
}) {
  const [step, setStep] = useState(0);

  const images = Array.from(
    new Set([
      `/images/menu/mon-${maMon}.webp`,
      hinhAnh,
      nhom && nhom !== "all"
        ? `/images/menu/${nhom}.webp`
        : null,
    ].filter(
      (src): src is string => Boolean(src)
    ))
  );

  return (
    <div className="rrb-food-image">
      {step < images.length ? (
        <img
          key={images[step]}
          src={images[step]}
          alt={tenMon}
          loading="lazy"
          onError={() => setStep(s => s + 1)}
        />
      ) : (
        <div className="rrb-food-placeholder">
          <Icon name="food" />
        </div>
      )}
    </div>
  );
}

// ==========================================
// TRANG BÀN VÀ GỌI MÓN
// ==========================================

export default function BanGoiMonPage() {
  const navigate = useNavigate();

  const requestLock = useRef(false);

  const [trang, setTrang] =
    useState<TrangHienThi>("ban");

  const [danhSachBan, setDanhSachBan] =
    useState<Ban[]>([]);

  const [danhSachMon, setDanhSachMon] =
    useState<MonAn[]>([]);

  const [banDaChon, setBanDaChon] =
    useState<Ban | null>(null);

  const [donHienTai, setDonHienTai] =
    useState<DonHang | null>(null);

  const [monDaChon, setMonDaChon] =
    useState<MonDaChon[]>([]);

  const [ghiChuDon, setGhiChuDon] =
    useState("");

  const [dangTai, setDangTai] =
    useState(true);

  const [dangTaoDon, setDangTaoDon] =
    useState(false);

  const [dangLenMon, setDangLenMon] =
    useState<number | null>(null);

  const [canLamMoi, setCanLamMoi] =
    useState(false);

  const [loi, setLoi] =
    useState("");

  const [thongBao, setThongBao] =
    useState("");

  const [tuKhoa, setTuKhoa] =
    useState("");

  const [nhomMon, setNhomMon] =
    useState<NhomMon>("all");

  const [locBan, setLocBan] =
    useState<"all" | "trong" | "phuc-vu">("all");

  const [locTrangThaiMon, setLocTrangThaiMon] =
    useState("all");

  const [kieuHienThi, setKieuHienThi] =
    useState<"grid" | "list">("list");

  const [hienGioHang, setHienGioHang] =
    useState(false);

  const [thoiGianHienTai, setThoiGianHienTai] =
    useState(Date.now());

  const [lechGioMayChu, setLechGioMayChu] =
    useState(0);

  const dangXuLy =
    dangTai ||
    dangTaoDon ||
    dangLenMon !== null;

  // ========================================
  // BỘ ĐẾM THỜI GIAN
  // ========================================

  useEffect(() => {
    const timer = window.setInterval(() => {
      setThoiGianHienTai(Date.now());
    }, 1000);

    return () => window.clearInterval(timer);
  }, []);

  function tinhPhutCho(mon: ChiTietDonHang) {
    if (
      !mon.thoiGianGoiMon ||
      mon.trangThaiMon === "ChuaXacDinh"
    ) {
      return null;
    }

    const batDau =
      new Date(mon.thoiGianGoiMon).getTime();

    let ketThuc: number;

    if (mon.trangThaiMon === "DaLenMon") {
      if (!mon.thoiGianLenMon) return null;

      ketThuc =
        new Date(mon.thoiGianLenMon).getTime();
    } else {
      ketThuc =
        thoiGianHienTai + lechGioMayChu;
    }

    if (
      !Number.isFinite(batDau) ||
      !Number.isFinite(ketThuc)
    ) {
      return null;
    }

    return Math.max(
      0,
      Math.floor((ketThuc - batDau) / 60000)
    );
  }

  // ========================================
  // XỬ LÝ LỖI
  // ========================================

  function xuLyLoi(
    error: unknown,
    message: string
  ) {
    if (axios.isAxiosError(error)) {
      if (error.response?.status === 401) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");

        navigate("/login", {
          replace: true,
        });

        return;
      }

      setLoi(
        error.response?.data?.message ||
        message
      );

      return;
    }

    setLoi(message);
  }

  // ========================================
  // CẬP NHẬT DỮ LIỆU ĐƠN
  // ========================================

  function capNhatDon(don: DonHang) {
    setDonHienTai(don);

    const serverTime =
      new Date(don.thoiGianMayChu).getTime();

    const now = Date.now();

    setLechGioMayChu(
      Number.isFinite(serverTime)
        ? serverTime - now
        : 0
    );

    setThoiGianHienTai(now);
  }

  // ========================================
  // TẢI DANH SÁCH BÀN
  // ========================================

  async function taiDanhSachBan() {
    try {
      setDangTai(true);
      setLoi("");

      // Giữ nguyên chi nhánh 1
      // theo phiên bản hiện tại.
      const response = await api.get<Ban[]>(
        "/Ban/chi-nhanh/1"
      );

      setDanhSachBan(
        [...response.data].sort(
          (a, b) => a.maBan - b.maBan
        )
      );

      setCanLamMoi(false);

    } catch (error) {
      xuLyLoi(
        error,
        "Không thể tải danh sách bàn."
      );
    } finally {
      setDangTai(false);
    }
  }

  useEffect(() => {
    void taiDanhSachBan();
  }, []);

  // ========================================
  // CHỌN BÀN
  // ========================================

  async function chonBan(ban: Ban) {
    if (dangXuLy || requestLock.current) {
      return;
    }

    if (
      ban.trangThai !== "Trong" &&
      ban.trangThai !== "DangPhucVu"
    ) {
      return;
    }

    requestLock.current = true;

    try {
      setDangTai(true);
      setLoi("");
      setThongBao("");

      let don: DonHang | null = null;

      // Nếu bàn đang phục vụ thì lấy đơn cũ.
      if (ban.trangThai === "DangPhucVu") {
        const response =
          await api.get<DonHang>(
            `/DonHang/ban/${ban.maBan}/dang-phuc-vu`
          );

        don = response.data;
      }

      const menuResponse =
        await api.get<MonAn[]>(
          `/MonAnChiNhanh/chi-nhanh/${ban.maChiNhanh}`
        );

      setDanhSachMon(
        menuResponse.data
          .filter(mon => mon.dangBan)
          .sort((a, b) =>
            a.tenMon.localeCompare(b.tenMon, "vi")
          )
      );

      setBanDaChon(ban);

      if (don) {
        capNhatDon(don);
      } else {
        setDonHienTai(null);
      }

      setMonDaChon([]);
      setGhiChuDon("");
      setTuKhoa("");
      setNhomMon("all");
      setLocTrangThaiMon("all");
      setHienGioHang(false);
      setCanLamMoi(false);

      setTrang(don ? "da-goi" : "thuc-don");

      window.scrollTo(0, 0);

    } catch (error) {
      xuLyLoi(
        error,
        "Không thể mở bàn. Hãy làm mới danh sách."
      );
    } finally {
      requestLock.current = false;
      setDangTai(false);
    }
  }

  // ========================================
  // QUAY LẠI SƠ ĐỒ BÀN
  // ========================================

  function chonBanKhac() {
    if (dangXuLy || requestLock.current) return;

    if (
      (monDaChon.length > 0 || ghiChuDon.trim()) &&
      !window.confirm(
        "Các món chưa được gửi. Bạn có muốn bỏ lượt gọi đang chọn không?"
      )
    ) {
      return;
    }

    setTrang("ban");
    setBanDaChon(null);
    setDonHienTai(null);
    setDanhSachMon([]);
    setMonDaChon([]);
    setGhiChuDon("");
    setHienGioHang(false);
    setTuKhoa("");
    setNhomMon("all");
    setCanLamMoi(false);
    setLoi("");
    setThongBao("");

    window.scrollTo(0, 0);

    void taiDanhSachBan();
  }

  // ========================================
  // TẢI LẠI ĐƠN
  // ========================================

  async function taiLaiDon(maDonHang: number) {
    const response =
      await api.get<DonHang>(
        `/DonHang/${maDonHang}`
      );

    capNhatDon(response.data);

    return response.data;
  }

  async function lamMoiDon() {
    if (
      !banDaChon ||
      dangXuLy ||
      requestLock.current
    ) return;

    requestLock.current = true;

    try {
      setDangTai(true);
      setLoi("");

      if (donHienTai) {
        await taiLaiDon(
          donHienTai.maDonHang
        );
      } else {
        const response =
          await api.get<DonHang>(
            `/DonHang/ban/${banDaChon.maBan}/dang-phuc-vu`
          );

        capNhatDon(response.data);

        setBanDaChon(cu =>
          cu
            ? { ...cu, trangThai: "DangPhucVu" }
            : null
        );
      }

      setCanLamMoi(false);
      setTrang("da-goi");

    } catch (error) {
      setCanLamMoi(true);

      xuLyLoi(
        error,
        "Không thể cập nhật đơn. Hãy quay lại sơ đồ bàn để kiểm tra."
      );
    } finally {
      requestLock.current = false;
      setDangTai(false);
    }
  }

  // ========================================
  // GỌI THÊM MÓN
  // ========================================

  function moThucDon() {
    if (
      dangXuLy ||
      canLamMoi ||
      donHienTai?.trangThai !== "DangPhucVu"
    ) return;

    setTrang("thuc-don");
    setNhomMon("all");
    setTuKhoa("");
    setLoi("");
    setThongBao("");

    window.scrollTo(0, 0);
  }

  function xemMonDaGoi() {
    if (dangXuLy || !donHienTai) return;

    setTrang("da-goi");
    setHienGioHang(false);

    window.scrollTo(0, 0);
  }

  // ========================================
  // TĂNG GIẢM SỐ LƯỢNG
  // ========================================

  function tangMon(mon: MonAn) {
    if (dangXuLy || canLamMoi) return;

    setMonDaChon(cu => {
      const daCo = cu.find(
        item => item.maMon === mon.maMon
      );

      if (daCo) {
        return cu.map(item =>
          item.maMon === mon.maMon
            ? {
                ...item,
                soLuong: item.soLuong + 1,
              }
            : item
        );
      }

      return [
        ...cu,
        {
          ...mon,
          soLuong: 1,
          ghiChu: "",
        },
      ];
    });
  }

  function giamMon(maMon: number) {
    if (dangXuLy || canLamMoi) return;

    setMonDaChon(cu =>
      cu
        .map(item =>
          item.maMon === maMon
            ? {
                ...item,
                soLuong: item.soLuong - 1,
              }
            : item
        )
        .filter(item => item.soLuong > 0)
    );
  }

  function xoaMon(maMon: number) {
    if (dangXuLy || canLamMoi) return;

    setMonDaChon(cu =>
      cu.filter(m => m.maMon !== maMon)
    );
  }

  function suaGhiChu(
    maMon: number,
    ghiChu: string
  ) {
    if (dangXuLy || canLamMoi) return;

    setMonDaChon(cu =>
      cu.map(m =>
        m.maMon === maMon
          ? { ...m, ghiChu }
          : m
      )
    );
  }

  // ========================================
  // TÍNH TỔNG TIỀN
  // ========================================

  const tongTienMoi = useMemo(
    () => monDaChon.reduce(
      (s, m) => s + m.giaBan * m.soLuong,
      0
    ),
    [monDaChon]
  );

  const tongSoLuongMoi = useMemo(
    () => monDaChon.reduce(
      (s, m) => s + m.soLuong,
      0
    ),
    [monDaChon]
  );

  const tongTienCu = donHienTai?.tongTien || 0;

  const chiTiet = donHienTai?.chiTiet || [];

  const tongPhan = chiTiet.reduce(
    (s, m) => s + m.soLuong,
    0
  );

  const chuaLen = chiTiet
    .filter(m => m.trangThaiMon === "ChuaLenMon")
    .reduce((s, m) => s + m.soLuong, 0);

  const daLen = chiTiet
    .filter(m => m.trangThaiMon === "DaLenMon")
    .reduce((s, m) => s + m.soLuong, 0);

  const chuaXacDinh =
    tongPhan - chuaLen - daLen;

  const quaHan = chiTiet
    .filter(m =>
      m.trangThaiMon === "ChuaLenMon" &&
      (tinhPhutCho(m) ?? -1) >= 15
    )
    .reduce((s, m) => s + m.soLuong, 0);

  // ========================================
  // LỌC BÀN
  // ========================================

  const soBanTrong = danhSachBan.filter(
    b => b.trangThai === "Trong"
  ).length;

  const soBanDangPhucVu = danhSachBan.filter(
    b => b.trangThai === "DangPhucVu"
  ).length;

  const banLoc = danhSachBan.filter(b => {
    if (locBan === "trong") {
      return b.trangThai === "Trong";
    }

    if (locBan === "phuc-vu") {
      return b.trangThai === "DangPhucVu";
    }

    return true;
  });

  // ========================================
  // LỌC THỰC ĐƠN
  // ========================================

  const demDanhMuc = useMemo(() => {
    const result: Record<NhomMon, number> = {
      all: danhSachMon.length,
      combo: 0,
      "bun-dau": 0,
      "an-vat": 0,
      "mon-them": 0,
      "do-uong": 0,
    };

    danhSachMon.forEach(mon => {
      result[layNhomMon(mon)]++;
    });

    return result;
  }, [danhSachMon]);

  const monLoc = useMemo(
    () => danhSachMon.filter(mon => {
      const dungNhom =
        nhomMon === "all" ||
        layNhomMon(mon) === nhomMon;

      const dungTen =
        chuanHoa(mon.tenMon)
          .includes(chuanHoa(tuKhoa));

      return dungNhom && dungTen;
    }),
    [danhSachMon, nhomMon, tuKhoa]
  );

  // ========================================
  // NHÓM MÓN THEO TỪNG LƯỢT GỌI
  // ========================================

  const cacLuotGoi = useMemo(() => {
    const groups =
      new Map<string, ChiTietDonHang[]>();

    const sorted = [
      ...(donHienTai?.chiTiet || []),
    ].sort((a, b) => {
      const timeA = a.thoiGianGoiMon
        ? new Date(a.thoiGianGoiMon).getTime()
        : 0;

      const timeB = b.thoiGianGoiMon
        ? new Date(b.thoiGianGoiMon).getTime()
        : 0;

      return timeA - timeB ||
        a.maChiTiet - b.maChiTiet;
    });

    sorted.forEach(mon => {
      const key =
        mon.thoiGianGoiMon || "unknown";

      const group = groups.get(key) || [];

      group.push(mon);
      groups.set(key, group);
    });

    return Array.from(groups.entries())
      .map(([key, items], index) => ({
        key,
        index: index + 1,
        items,
      }));
  }, [donHienTai]);

  // ========================================
  // TẠO ĐƠN HOẶC GỌI THÊM
  // ========================================

  async function taoDonHang() {
    if (
      !banDaChon ||
      dangXuLy ||
      canLamMoi ||
      requestLock.current
    ) return;

    if (monDaChon.length === 0) {
      setLoi("Vui lòng chọn ít nhất một món.");
      return;
    }

    if (
      donHienTai &&
      donHienTai.trangThai !== "DangPhucVu"
    ) {
      setLoi("Đơn hàng không còn phục vụ.");
      return;
    }

    requestLock.current = true;

    let daLuu = false;

    try {
      setDangTaoDon(true);
      setLoi("");
      setThongBao("");

      const monAn = monDaChon.map(mon => ({
        maMon: mon.maMon,
        soLuong: mon.soLuong,
        ghiChu: mon.ghiChu.trim() || null,
      }));

      let maDonHang: number;

      if (donHienTai) {
        maDonHang = donHienTai.maDonHang;

        await api.post(
          `/DonHang/${maDonHang}/them-nhieu-mon`,
          { monAn }
        );

        daLuu = true;

        setThongBao(
          "Gọi thêm món thành công."
        );

      } else {
        const response = await api.post(
          "/DonHang",
          {
            maBan: banDaChon.maBan,
            ghiChu: ghiChuDon.trim() || null,
            monAn,
          }
        );

        daLuu = true;

        maDonHang = response.data.maDonHang;

        setThongBao(
          "Tạo đơn hàng thành công."
        );
      }

      // Xóa giỏ ngay sau khi server xác nhận.
      // Không gửi lại món đã lưu.
      setMonDaChon([]);
      setGhiChuDon("");
      setHienGioHang(false);

      setBanDaChon(cu =>
        cu
          ? { ...cu, trangThai: "DangPhucVu" }
          : null
      );

      setDanhSachBan(cu =>
        cu.map(b =>
          b.maBan === banDaChon.maBan
            ? { ...b, trangThai: "DangPhucVu" }
            : b
        )
      );

      await taiLaiDon(maDonHang);

      setCanLamMoi(false);
      setTrang("da-goi");
      setLocTrangThaiMon("all");

      window.scrollTo(0, 0);

    } catch (error) {
      const status = axios.isAxiosError(error)
        ? error.response?.status
        : undefined;

      // Nếu không biết chắc server đã lưu hay chưa,
      // khóa gửi lại để tránh gọi món trùng.
      if (
        daLuu ||
        !status ||
        status >= 500 ||
        status === 409 ||
        status === 408
      ) {
        setCanLamMoi(true);
        setHienGioHang(false);
      }

      if (daLuu) {
        setLoi(
          "Món đã được lưu nhưng chưa tải lại được đơn. Hãy nhấn Làm mới đơn hàng."
        );
      } else {
        xuLyLoi(
          error,
          "Chưa xác định được kết quả gọi món. Hãy kiểm tra đơn trước khi gửi lại."
        );
      }
    } finally {
      requestLock.current = false;
      setDangTaoDon(false);
    }
  }

  // ========================================
  // XÁC NHẬN ĐÃ LÊN MÓN
  // ========================================

  async function xacNhanLenMon(
    mon: ChiTietDonHang
  ) {
    if (
      !donHienTai ||
      dangXuLy ||
      canLamMoi ||
      requestLock.current ||
      mon.trangThaiMon === "DaLenMon" ||
      donHienTai.trangThai !== "DangPhucVu"
    ) return;

    if (
      !window.confirm(
        `Xác nhận đã phục vụ đủ ${mon.soLuong} phần ${mon.tenMon}?`
      )
    ) return;

    requestLock.current = true;

    try {
      setDangLenMon(mon.maChiTiet);
      setLoi("");
      setThongBao("");

      await api.patch(
        `/DonHang/${donHienTai.maDonHang}/chi-tiet/${mon.maChiTiet}/len-mon`
      );

      await taiLaiDon(
        donHienTai.maDonHang
      );

      setThongBao(
        `Đã xác nhận phục vụ ${mon.tenMon}.`
      );

    } catch (error) {
      setCanLamMoi(true);

      xuLyLoi(
        error,
        "Không thể xác nhận trạng thái món. Hãy làm mới đơn hàng."
      );
    } finally {
      requestLock.current = false;
      setDangLenMon(null);
    }
  }

  // ========================================
  // CHUYỂN SANG THANH TOÁN
  // ========================================

  function chuyenThanhToan() {
    if (
      !donHienTai ||
      dangXuLy ||
      canLamMoi ||
      donHienTai.trangThai !== "DangPhucVu"
    ) return;

    if (monDaChon.length > 0) {
      setLoi(
        "Bạn còn món chưa gửi. Hãy xác nhận gọi thêm hoặc xóa các món đang chọn trước khi thanh toán."
      );

      setTrang("thuc-don");
      return;
    }

    if (
      (chuaLen > 0 || chuaXacDinh > 0) &&
      !window.confirm(
        "Bàn vẫn còn món chưa xác nhận phục vụ. Bạn có muốn chuyển sang thanh toán không?"
      )
    ) return;

    navigate("/thanh-toan", {
      state: {
        maDonHang: donHienTai.maDonHang,
        maBan: donHienTai.maBan,
      },
    });
  }

  // ========================================
  // HEADER
  // ========================================

  const header = (
    <header className="rrb-header">

      <div className="rrb-brand">

        <div className="rrb-brand-icon">
          <Icon name="chef" />
        </div>

        <div>
          <strong>
            RestoRevenue <span>AI</span>
          </strong>

          <small>
            Bún đậu Hà Nội Phố
          </small>
        </div>

      </div>

      <div className="rrb-header-actions">

        <span className="rrb-role">
          Không gian phục vụ
        </span>

        <button
          type="button"
          className="rrb-back"
          disabled={dangXuLy}
          onClick={() => {
            if (trang === "ban") {
              navigate("/dashboard");
            } else {
              chonBanKhac();
            }
          }}
        >
          <Icon name="back" />

          {trang === "ban"
            ? "Dashboard"
            : "Sơ đồ bàn"}
        </button>

      </div>

    </header>
  );

  // ========================================
  // THÔNG BÁO DÙNG CHUNG
  // ========================================

  const alerts = (
    <>
      {loi && (
        <div
          className="rrb-error"
          role="alert"
        >
          <span>{loi}</span>

          <button
            type="button"
            onClick={() => setLoi("")}
            aria-label="Đóng thông báo lỗi"
          >
            <Icon name="close" />
          </button>
        </div>
      )}

      {thongBao && (
        <div
          className="rrb-success"
          role="status"
        >
          <Icon name="check" />

          <span>{thongBao}</span>

          <button
            type="button"
            onClick={() => setThongBao("")}
            aria-label="Đóng thông báo"
          >
            <Icon name="close" />
          </button>
        </div>
      )}

      {canLamMoi && trang !== "ban" && (
        <div className="rrb-reload-warning">

          <div>
            <strong>
              Cần cập nhật lại đơn hàng
            </strong>

            <p>
              Kiểm tra các món đã lưu
              trước khi thực hiện thao tác tiếp theo.
            </p>
          </div>

          <button
            type="button"
            className="rrb-secondary"
            disabled={dangXuLy}
            onClick={() => void lamMoiDon()}
          >
            <Icon name="refresh" />
            Làm mới đơn hàng
          </button>

        </div>
      )}
    </>
  );

  // ========================================
  // GIAO DIỆN 1: SƠ ĐỒ BÀN
  // ========================================

  if (trang === "ban") {
    return (
      <div className="rrb-page">

        {header}

        <section className="rrb-hero">

          <div className="rrb-hero-photo" />

          <div className="rrb-hero-content">

            <small className="rrb-eyebrow">
              BÚN ĐẬU HÀ NỘI PHỐ
            </small>

            <h1>Không gian phục vụ</h1>

            <p>
              Quản lý bàn ăn, gọi món và
              theo dõi tiến độ phục vụ khách hàng.
            </p>

            <span className="rrb-hero-tag">
              ✦ Phục vụ nhanh chóng và chuyên nghiệp
            </span>

          </div>

        </section>

        <main className="rrb-main">

          <div className="rrb-stats">

            <div className="rrb-stat">

              <div className="rrb-stat-icon">
                <TableIcon available={true} />
              </div>

              <div>
                <span>Tổng số bàn</span>
                <strong>
                  {danhSachBan.length}
                </strong>
              </div>

            </div>

            <div className="rrb-stat">

              <div className="rrb-stat-icon">
                <Icon name="check" />
              </div>

              <div>
                <span>Bàn trống</span>
                <strong>{soBanTrong}</strong>
              </div>

            </div>

            <div className="rrb-stat gold">

              <div className="rrb-stat-icon">
                <TableIcon available={false} />
              </div>

              <div>
                <span>Đang phục vụ</span>
                <strong>
                  {soBanDangPhucVu}
                </strong>
              </div>

            </div>

          </div>

          {alerts}

          <section className="rrb-panel">

            <div className="rrb-panel-heading">

              <div>
                <h2>Sơ đồ bàn ăn</h2>

                <p>
                  Chọn bàn trống để gọi món hoặc
                  bàn đang phục vụ để xem đơn hàng.
                </p>
              </div>

              <button
                type="button"
                className="rrb-secondary"
                disabled={dangXuLy}
                onClick={() =>
                  void taiDanhSachBan()
                }
              >
                <Icon name="refresh" />
                Làm mới
              </button>

            </div>

            <div className="rrb-table-filters">

              <button
                type="button"
                className={
                  locBan === "all" ? "active" : ""
                }
                onClick={() => setLocBan("all")}
              >
                Tất cả ({danhSachBan.length})
              </button>

              <button
                type="button"
                className={
                  locBan === "trong" ? "active" : ""
                }
                onClick={() => setLocBan("trong")}
              >
                <i className="rrb-dot green" />
                Bàn trống ({soBanTrong})
              </button>

              <button
                type="button"
                className={
                  locBan === "phuc-vu" ? "active" : ""
                }
                onClick={() =>
                  setLocBan("phuc-vu")
                }
              >
                <i className="rrb-dot gold" />

                Đang phục vụ
                ({soBanDangPhucVu})
              </button>

            </div>

            {dangTai ? (
              <div className="rrb-empty">
                <span className="rrb-spinner" />
                <p>Đang tải dữ liệu...</p>
              </div>
            ) : banLoc.length === 0 ? (
              <div className="rrb-empty">
                Không có bàn phù hợp.
              </div>
            ) : (

              <div className="rrb-table-grid">

                {banLoc.map(ban => {
                  const banTrong =
                    ban.trangThai === "Trong";

                  const dangPhucVu =
                    ban.trangThai === "DangPhucVu";

                  const coTheChon =
                    banTrong || dangPhucVu;

                  return (
                    <button
                      type="button"
                      key={ban.maBan}
                      className={`rrb-table-card ${
                        banTrong
                          ? "available"
                          : dangPhucVu
                            ? "serving"
                            : "unavailable"
                      }`}

                      disabled={
                        !coTheChon || dangXuLy
                      }

                      onClick={() => void chonBan(ban)}
                    >

                      <div className="rrb-table-top">

                        <span>#{ban.maBan}</span>

                        <span className="rrb-table-status">

                          <i />

                          {banTrong
                            ? "Bàn trống"
                            : dangPhucVu
                              ? "Đang phục vụ"
                              : "Không khả dụng"}

                        </span>

                      </div>

                      <TableIcon
                        available={banTrong}
                      />

                      <h3>{ban.tenBan}</h3>

                      <p>
                        {banTrong
                          ? "Sẵn sàng phục vụ"
                          : dangPhucVu
                            ? "Bàn đang có khách"
                            : "Tạm ngừng sử dụng"}
                      </p>

                      <div className="rrb-table-action">

                        {banTrong
                          ? "Chọn bàn"
                          : dangPhucVu
                            ? "Xem đơn & gọi thêm"
                            : "Không khả dụng"}

                        {coTheChon && (
                          <Icon name="arrow" />
                        )}

                      </div>

                    </button>
                  );
                })}

              </div>
            )}

          </section>

        </main>

        <footer className="rrb-footer">
          RestoRevenue AI — Bún đậu Hà Nội Phố
        </footer>

      </div>
    );
  }

  // ========================================
  // GIAO DIỆN 2: MÓN ĐÃ GỌI
  // ========================================

  if (
    trang === "da-goi" &&
    banDaChon &&
    donHienTai
  ) {
    return (
      <div className="rrb-page rrb-serving-page">

        {header}

        <main className="rrb-main">

          <div className="rrb-order-heading">

            <div>

              <small className="rrb-eyebrow">
                THEO DÕI PHỤC VỤ
              </small>

              <h1>{banDaChon.tenBan}</h1>

              <p>
                Đơn hàng #{donHienTai.maDonHang}
                {" · "}
                Mở lúc {hienThiGio(donHienTai.thoiGianTao)}
              </p>

            </div>

            <div className="rrb-current-table">

              <TableIcon available={false} />

              <div>

                <small>Trạng thái bàn</small>

                <strong>
                  {donHienTai.trangThai === "DangPhucVu"
                    ? "Đang phục vụ"
                    : "Đã kết thúc"}
                </strong>

              </div>

            </div>

          </div>

          {alerts}

          {quaHan > 0 &&
            donHienTai.trangThai === "DangPhucVu" && (
              <div className="rrb-late-alert">

                <Icon name="clock" />

                <div>
                  <strong>
                    Có {quaHan} phần đang chờ từ 15 phút
                  </strong>

                  <p>
                    Vui lòng kiểm tra tiến độ với bếp.
                  </p>
                </div>

              </div>
          )}

          <div className="rrb-serving-stats">

            <div className="rrb-stat">
              <div>
                <span>Tổng số phần</span>
                <strong>{tongPhan}</strong>
              </div>
            </div>

            <div className="rrb-stat gold">
              <div>
                <span>Chưa lên món</span>
                <strong>{chuaLen}</strong>
              </div>
            </div>

            <div className="rrb-stat">
              <div>
                <span>Đã lên món</span>
                <strong>{daLen}</strong>
              </div>
            </div>

            <div className="rrb-stat red">
              <div>
                <span>Chờ từ 15 phút</span>
                <strong>{quaHan}</strong>
              </div>
            </div>

          </div>

          <section className="rrb-panel">

            <div className="rrb-panel-heading">

              <div>
                <h2>Danh sách món đã gọi</h2>

                <p>
                  Thời gian chờ được cập nhật tự động.
                  Mỗi lượt gọi được lưu riêng.
                </p>
              </div>

              <button
                type="button"
                className="rrb-secondary"
                disabled={dangXuLy}
                onClick={() => void lamMoiDon()}
              >
                <Icon name="refresh" />
                {dangTai ? "Đang tải..." : "Làm mới"}
              </button>

            </div>

            <div className="rrb-table-filters">

              {[
                ["all", `Tất cả (${tongPhan})`],
                ["ChuaLenMon", `Chưa lên (${chuaLen})`],
                ["DaLenMon", `Đã lên (${daLen})`],
                [
                  "ChuaXacDinh",
                  `Chưa xác định (${chuaXacDinh})`,
                ],
              ].map(([id, label]) => (
                <button
                  type="button"
                  key={id}
                  className={
                    locTrangThaiMon === id
                      ? "active"
                      : ""
                  }
                  onClick={() =>
                    setLocTrangThaiMon(id)
                  }
                >
                  {label}
                </button>
              ))}

            </div>

            {!chiTiet.some(mon =>
              locTrangThaiMon === "all" ||
              mon.trangThaiMon === locTrangThaiMon
            ) && (
              <div className="rrb-empty">

                <Icon name="food" />

                <p>Không có món phù hợp.</p>

              </div>
            )}

            {/* TỪNG LƯỢT GỌI MÓN */}

            {cacLuotGoi.map(luot => {

              const items = luot.items.filter(mon =>
                locTrangThaiMon === "all" ||
                mon.trangThaiMon === locTrangThaiMon
              );

              if (items.length === 0) return null;

              return (
                <div
                  className="rrb-order-round"
                  key={luot.key}
                >

                  <div className="rrb-round-heading">

                    <Icon name="clock" />

                    <strong>
                      {luot.key === "unknown"
                        ? "Món từ đơn hàng cũ"
                        : `Lượt gọi ${luot.index}`}
                    </strong>

                    <span>
                      {luot.key === "unknown"
                        ? "Chưa có thời gian gọi"
                        : hienThiGio(luot.key)}
                    </span>

                  </div>

                  {items.map(mon => {

                    const phut = tinhPhutCho(mon);

                    const daPhucVu =
                      mon.trangThaiMon === "DaLenMon";

                    const muc =
                      daPhucVu
                        ? "served"
                        : phut === null
                          ? "unknown"
                          : phut >= 15
                            ? "late"
                            : phut >= 10
                              ? "warning"
                              : "normal";

                    return (
                      <article
                        key={mon.maChiTiet}
                        className={`rrb-served-item ${muc}`}
                      >

                        <div className="rrb-served-image">

                          <FoodImage
                            maMon={mon.maMon}
                            tenMon={mon.tenMon}
                            hinhAnh={mon.hinhAnh}
                          />

                        </div>

                        <div className="rrb-served-info">

                          <h3>
                            {mon.tenMon}

                            <span>
                              {" × "}
                              {mon.soLuong}
                            </span>
                          </h3>

                          <p>
                            Gọi lúc: {
                              hienThiGio(
                                mon.thoiGianGoiMon
                              )
                            }
                          </p>

                          {mon.ghiChu && (
                            <small>
                              Ghi chú: {mon.ghiChu}
                            </small>
                          )}

                          <strong>
                            {tien(mon.thanhTien)}
                          </strong>

                        </div>

                        <div className="rrb-served-status">

                          <span className="rrb-wait">

                            <Icon
                              name={
                                daPhucVu
                                  ? "check"
                                  : "clock"
                              }
                            />

                            {daPhucVu
                              ? "Đã lên món"
                              : phut === null
                                ? "Chưa xác định"
                                : `Đã chờ ${phut} phút`}

                          </span>

                          {daPhucVu ? (

                            <small>
                              Lên lúc {
                                hienThiGio(
                                  mon.thoiGianLenMon
                                )
                              }

                              {phut !== null &&
                                ` · Chờ ${phut} phút`}
                            </small>

                          ) : (

                            <button
                              type="button"
                              className="rrb-serve-button"

                              disabled={
                                dangXuLy ||
                                canLamMoi ||
                                donHienTai.trangThai !==
                                  "DangPhucVu"
                              }

                              onClick={() =>
                                void xacNhanLenMon(mon)
                              }
                            >
                              <Icon name="check" />

                              {dangLenMon === mon.maChiTiet
                                ? "Đang cập nhật..."
                                : "Đã lên món"}
                            </button>

                          )}

                        </div>

                      </article>
                    );
                  })}

                </div>
              );
            })}

            {donHienTai.ghiChu && (
              <div className="rrb-order-note">
                <strong>Ghi chú đơn hàng</strong>
                <p>{donHienTai.ghiChu}</p>
              </div>
            )}

            {/* TỔNG TIỀN VÀ THAO TÁC */}

            <div className="rrb-serving-bottom">

              <div>
                <small>Tổng tiền của bàn</small>
                <strong>
                  {tien(donHienTai.tongTien)}
                </strong>

                {tongSoLuongMoi > 0 && (
                  <p>
                    Còn {tongSoLuongMoi} phần
                    chưa gửi gọi món.
                  </p>
                )}
              </div>

              <div className="rrb-serving-actions">

                <button
                  type="button"
                  className="rrb-add-more"
                  disabled={
                    dangXuLy ||
                    canLamMoi ||
                    donHienTai.trangThai !==
                      "DangPhucVu"
                  }
                  onClick={moThucDon}
                >
                  <Icon name="plus" />

                  {tongSoLuongMoi > 0
                    ? "Tiếp tục gọi món"
                    : "Gọi thêm món"}

                </button>

                <button
                  type="button"
                  className="rrb-payment"
                  disabled={
                    dangXuLy ||
                    canLamMoi ||
                    donHienTai.trangThai !==
                      "DangPhucVu"
                  }
                  onClick={chuyenThanhToan}
                >
                  <Icon name="receipt" />
                  Thanh toán
                  <Icon name="arrow" />
                </button>

              </div>

            </div>

          </section>

        </main>

        <footer className="rrb-footer">
          RestoRevenue AI — Bún đậu Hà Nội Phố
        </footer>

      </div>
    );
  }

  // ========================================
  // GIAO DIỆN 3: THỰC ĐƠN VÀ GỌI THÊM
  // ========================================

  return (
    <div className="rrb-page rrb-order-page">

      {header}

      <main className="rrb-main">

        <div className="rrb-order-heading">

          <div>

            <small className="rrb-eyebrow">
              BÚN ĐẬU HÀ NỘI PHỐ
            </small>

            <h1>
              {donHienTai
                ? "Gọi thêm món"
                : "Gọi món"}

              {" — "}

              {banDaChon?.tenBan}
            </h1>

            <p>
              Chọn danh mục và món ăn
              theo yêu cầu của khách hàng.
            </p>

          </div>

          <div className="rrb-current-table">

            <TableIcon
              available={!donHienTai}
            />

            <div>
              <small>Bàn đang chọn</small>
              <strong>{banDaChon?.tenBan}</strong>
            </div>

          </div>

        </div>

        {alerts}

        {donHienTai && (
          <div className="rrb-existing-order">

            <div>

              <strong>
                Đơn hàng #{donHienTai.maDonHang}
              </strong>

              <p>
                Đã gọi {tongPhan} phần
                {" · "}
                Tổng tiền: {tien(tongTienCu)}
              </p>

            </div>

            <button
              type="button"
              className="rrb-secondary"
              disabled={dangXuLy}
              onClick={xemMonDaGoi}
            >
              <Icon name="receipt" />
              Xem món đã gọi
            </button>

          </div>
        )}

        <div className="rrb-order-layout">

          {/* ==================================
              KHU VỰC THỰC ĐƠN
          ================================== */}

          <section className="rrb-menu-section">

            <div className="rrb-menu-heading">

              <div>
                <h2>Thực đơn</h2>

                <p>
                  {danhSachMon.length} món đang bán
                </p>
              </div>

              <div className="rrb-menu-tools">

                <div className="rrb-search">

                  <Icon name="search" />

                  <input
                    value={tuKhoa}
                    onChange={e =>
                      setTuKhoa(e.target.value)
                    }
                    placeholder="Tìm món ăn..."
                    aria-label="Tìm món ăn"
                  />

                  {tuKhoa && (
                    <button
                      type="button"
                      onClick={() => setTuKhoa("")}
                      aria-label="Xóa tìm kiếm"
                    >
                      <Icon name="close" />
                    </button>
                  )}

                </div>

                <div className="rrb-view-toggle">

                  <button
                    type="button"
                    className={
                      kieuHienThi === "list"
                        ? "active"
                        : ""
                    }
                    onClick={() =>
                      setKieuHienThi("list")
                    }
                    aria-label="Dạng danh sách"
                  >
                    <Icon name="list" />
                  </button>

                  <button
                    type="button"
                    className={
                      kieuHienThi === "grid"
                        ? "active"
                        : ""
                    }
                    onClick={() =>
                      setKieuHienThi("grid")
                    }
                    aria-label="Dạng lưới"
                  >
                    <Icon name="grid" />
                  </button>

                </div>

              </div>

            </div>

            {/* DANH MỤC MÓN */}

            <div className="rrb-categories">

              {danhMucs.map(dm => (
                <button
                  type="button"
                  key={dm.id}
                  className={`rrb-category ${
                    nhomMon === dm.id
                      ? "active"
                      : ""
                  }`}
                  onClick={() =>
                    setNhomMon(dm.id)
                  }
                >

                  <span className="rrb-category-icon">
                    {dm.icon}
                  </span>

                  <span>{dm.ten}</span>

                  <small>
                    {demDanhMuc[dm.id]}
                  </small>

                </button>
              ))}

            </div>

            <div className="rrb-category-heading">

              <h3>
                {
                  danhMucs.find(
                    dm => dm.id === nhomMon
                  )?.ten
                }
              </h3>

              <span>{monLoc.length} món</span>

            </div>

            {/* DANH SÁCH MÓN */}

            <div
              className={`rrb-food-grid ${
                kieuHienThi === "list"
                  ? "rrb-list-mode"
                  : "rrb-grid-mode"
              }`}
            >

              {monLoc.map(mon => {

                const soLuong =
                  monDaChon.find(
                    item =>
                      item.maMon === mon.maMon
                  )?.soLuong || 0;

                return (
                  <article
                    key={mon.maMon}
                    className={`rrb-food-card ${
                      soLuong > 0 ? "selected" : ""
                    }`}
                  >

                    <div className="rrb-food-media">

                      <FoodImage
                        maMon={mon.maMon}
                        tenMon={mon.tenMon}
                        hinhAnh={mon.hinhAnh}
                        nhom={layNhomMon(mon)}
                      />

                      {soLuong > 0 && (
                        <span className="rrb-food-selected">
                          {soLuong}
                        </span>
                      )}

                    </div>

                    <div className="rrb-food-content">

                      <small className="rrb-food-category">
                        {
                          danhMucs.find(
                            dm => dm.id === layNhomMon(mon)
                          )?.ten
                        }
                      </small>

                      <h3>{mon.tenMon}</h3>

                      <strong className="rrb-food-price">
                        {tien(mon.giaBan)}
                      </strong>

                      <div className="rrb-food-bottom">

                        {soLuong === 0 ? (

                          <button
                            type="button"
                            className="rrb-add-food"
                            disabled={
                              dangXuLy || canLamMoi
                            }
                            onClick={() => tangMon(mon)}
                            aria-label={`Thêm ${mon.tenMon}`}
                          >
                            +
                          </button>

                        ) : (

                          <div className="rrb-quantity">

                            <button
                              type="button"
                              disabled={
                                dangXuLy || canLamMoi
                              }
                              onClick={() =>
                                giamMon(mon.maMon)
                              }
                              aria-label={`Giảm ${mon.tenMon}`}
                            >
                              −
                            </button>

                            <span>{soLuong}</span>

                            <button
                              type="button"
                              className="rrb-plus"
                              disabled={
                                dangXuLy || canLamMoi
                              }
                              onClick={() => tangMon(mon)}
                              aria-label={`Thêm ${mon.tenMon}`}
                            >
                              +
                            </button>

                          </div>

                        )}

                      </div>

                    </div>

                  </article>
                );
              })}

            </div>

            {monLoc.length === 0 && (
              <div className="rrb-empty">

                <Icon name="food" />

                <strong>
                  Không tìm thấy món ăn
                </strong>

                <p>
                  Thử chọn danh mục khác
                  hoặc thay đổi từ khóa.
                </p>

                <button
                  type="button"
                  className="rrb-secondary"
                  onClick={() => {
                    setTuKhoa("");
                    setNhomMon("all");
                  }}
                >
                  Xem tất cả món
                </button>

              </div>
            )}

          </section>

          {/* ==================================
              GIỎ HÀNG
          ================================== */}

          {hienGioHang && (
            <div
              className="rrb-cart-overlay"
              onClick={() => {
                if (!dangXuLy) {
                  setHienGioHang(false);
                }
              }}
            />
          )}

          <aside
            className={`rrb-cart ${
              hienGioHang ? "mobile-open" : ""
            }`}
          >

            <div className="rrb-cart-header">

              <div className="rrb-cart-title">

                <div className="rrb-cart-icon">
                  <Icon name="cart" />
                </div>

                <div>

                  <h2>
                    {donHienTai
                      ? "Món gọi thêm"
                      : "Đơn hàng"}
                  </h2>

                  <small>
                    {tongSoLuongMoi} phần đã chọn
                  </small>

                </div>

              </div>

              <span className="rrb-cart-table">
                {banDaChon?.tenBan}
              </span>

              <button
                type="button"
                className="rrb-close-cart"
                disabled={dangXuLy}
                onClick={() =>
                  setHienGioHang(false)
                }
                aria-label="Đóng giỏ hàng"
              >
                <Icon name="close" />
              </button>

            </div>

            <div className="rrb-cart-items">

              {monDaChon.length === 0 ? (

                <div className="rrb-cart-empty">

                  <Icon name="cart" />

                  <strong>Chưa chọn món ăn</strong>

                  <p>
                    Thêm món từ thực đơn
                    để tiếp tục.
                  </p>

                </div>

              ) : (

                monDaChon.map(mon => (
                  <div
                    className="rrb-cart-item"
                    key={mon.maMon}
                  >

                    <div className="rrb-cart-item-top">

                      <strong>
                        {mon.tenMon}
                      </strong>

                      <button
                        type="button"
                        className="rrb-remove"
                        disabled={dangXuLy || canLamMoi}
                        onClick={() =>
                          xoaMon(mon.maMon)
                        }
                        aria-label={`Xóa ${mon.tenMon}`}
                      >
                        <Icon name="trash" />
                      </button>

                    </div>

                    <small className="rrb-cart-unit-price">
                      {tien(mon.giaBan)} / phần
                    </small>

                    <div className="rrb-cart-item-bottom">

                      <div className="rrb-quantity small">

                        <button
                          type="button"
                          disabled={dangXuLy || canLamMoi}
                          onClick={() =>
                            giamMon(mon.maMon)
                          }
                        >
                          −
                        </button>

                        <span>{mon.soLuong}</span>

                        <button
                          type="button"
                          disabled={dangXuLy || canLamMoi}
                          onClick={() => tangMon(mon)}
                        >
                          +
                        </button>

                      </div>

                      <strong>
                        {tien(mon.giaBan * mon.soLuong)}
                      </strong>

                    </div>

                    <input
                      className="rrb-item-note"
                      value={mon.ghiChu}
                      maxLength={500}
                      disabled={dangXuLy || canLamMoi}
                      onChange={e =>
                        suaGhiChu(
                          mon.maMon,
                          e.target.value
                        )
                      }
                      placeholder="Ghi chú món..."
                    />

                  </div>
                ))

              )}

            </div>

            <div className="rrb-cart-footer">

              {loi && hienGioHang && (
                <div className="rrb-error">
                  {loi}
                </div>
              )}

              {!donHienTai && (

                <div className="rrb-note">

                  <label htmlFor="rrb-order-note">
                    Ghi chú đơn hàng
                  </label>

                  <textarea
                    id="rrb-order-note"
                    value={ghiChuDon}
                    maxLength={500}
                    disabled={dangXuLy || canLamMoi}
                    onChange={e =>
                      setGhiChuDon(e.target.value)
                    }
                    placeholder="Ví dụ: ít mắm, không hành..."
                  />

                </div>

              )}

              {donHienTai && (
                <div className="rrb-subtotal">
                  <span>Tiền món đã gọi</span>
                  <strong>{tien(tongTienCu)}</strong>
                </div>
              )}

              <div className="rrb-subtotal">
                <span>Số phần đang chọn</span>
                <strong>{tongSoLuongMoi}</strong>
              </div>

              <div className="rrb-subtotal">
                <span>Tiền món đang chọn</span>
                <strong>{tien(tongTienMoi)}</strong>
              </div>

              <div className="rrb-total">
                <span>
                  {donHienTai
                    ? "Tổng tiền dự kiến"
                    : "Tổng tiền"}
                </span>

                <strong>
                  {tien(tongTienCu + tongTienMoi)}
                </strong>
              </div>

              <button
                type="button"
                className="rrb-create"
                disabled={
                  dangXuLy ||
                  canLamMoi ||
                  monDaChon.length === 0 ||
                  (
                    donHienTai !== null &&
                    donHienTai.trangThai !==
                      "DangPhucVu"
                  )
                }
                onClick={() => void taoDonHang()}
              >

                <Icon name="receipt" />

                {dangTaoDon
                  ? "Đang gửi món..."
                  : donHienTai
                    ? "Xác nhận gọi thêm món"
                    : "Xác nhận gọi món"}

                <Icon name="arrow" />

              </button>

              <p className="rrb-cart-info">
                Thời gian chờ bắt đầu được tính
                khi server xác nhận gọi món.
              </p>

            </div>

          </aside>

        </div>

      </main>

      {/* THANH GIỎ HÀNG ĐIỆN THOẠI */}

      <div className="rrb-mobile-cart-bar">

        <div>
          <small>
            {tongSoLuongMoi} phần đang chọn
          </small>

          <strong>{tien(tongTienMoi)}</strong>
        </div>

        <button
          type="button"
          disabled={dangXuLy}
          onClick={() => setHienGioHang(true)}
        >
          <Icon name="cart" />

          Xem đơn hàng

          <span>{tongSoLuongMoi}</span>
        </button>

      </div>

    </div>
  );
}
