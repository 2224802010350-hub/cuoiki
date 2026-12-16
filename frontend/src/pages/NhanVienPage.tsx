import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";

import {
  useLocation,
  useNavigate,
} from "react-router-dom";

import axios from "axios";
import api from "../services/api";
import HoSoNhanVien from "./HoSoNhanVien";
import "./NhanVienPage.css";

type User = {
  maTaiKhoan: number;
  tenDangNhap: string;
  vaiTro: string;
};

type NhanVien = {
  maNhanVien: number;
  hoTen: string;
  soDienThoai: string | null;
  email: string | null;
  chucVu: string | null;
  ngayVaoLam: string | null;
  trangThai: boolean;
  maTaiKhoan: number;
  tenDangNhap: string;
  vaiTro: string;
  trangThaiTaiKhoan: boolean;
  maChiNhanh: number;
  tenChiNhanh: string;
};

type ChiNhanh = {
  maChiNhanh: number;
  tenChiNhanh: string;
  trangThai: boolean;
};

type TaiKhoan = {
  maTaiKhoan: number;
  tenDangNhap: string;
  vaiTro: string;
  trangThai: boolean;
};

type ThongKe = {
  tongGio: number | null;
  soCaDangLam: number | null;
  soCaCanXacMinh: number | null;
  soKhenThuong: number | null;
  soViPham: number | null;
  soChoDuyet: number | null;
  soThuongChoXuLy: number | null;
};

type GhiNhan = {
  maNhanVien: number;
  loaiGhiNhan: string;
  trangThai: string;
};

type GioCongResponse = {
  tongGio: number;
  soCaDangLam: number;
  soCaCanXacMinh: number;
};

type FormNhanVien = {
  hoTen: string;
  soDienThoai: string;
  email: string;
  chucVu: string;
  ngayVaoLam: string;
  tenDangNhap: string;
  matKhau: string;
  maChiNhanh: string;
  vaiTro: string;
};

type Tab = "nhan-vien" | "tai-khoan";

type LocCongViec = "all" | "cham-cong" | "khen-thuong";

const formMacDinh: FormNhanVien = {
  hoTen: "",
  soDienThoai: "",
  email: "",
  chucVu: "",
  ngayVaoLam: "",
  tenDangNhap: "",
  matKhau: "",
  maChiNhanh: "",
  vaiTro: "NhanVien",
};

function homNay() {
  return new Date(Date.now() + 7 * 3600000)
    .toISOString()
    .slice(0, 10);
}

function tenVaiTro(value: string) {
  const names: Record<string, string> = {
    ChuQuan: "Chủ quán",
    QuanLyChiNhanh: "Quản lý chi nhánh",
    NhanVien: "Nhân viên",
  };

  return names[value] || value;
}

function ngayVN(value?: string | null) {
  if (!value) return "Chưa cập nhật";

  const [y, m, d] = value.slice(0, 10).split("-");
  return `${d}/${m}/${y}`;
}

function vietTat(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(-2)
    .map(s => s[0])
    .join("")
    .toUpperCase() || "NV";
}

function boDau(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase();
}

function hienSo(value?: number | null) {
  return value == null
    ? "—"
    : value.toLocaleString("vi-VN", {
        maximumFractionDigits: 1,
      });
}

function Icon({ name }: { name: string }) {
  const paths: Record<string, ReactNode> = {
    users: (
      <>
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M22 21v-2a4 4 0 0 0-3-4M16 3a4 4 0 0 1 0 8" />
      </>
    ),

    plus: <path d="M12 5v14M5 12h14" />,

    search: (
      <>
        <circle cx="10.5" cy="10.5" r="7" />
        <path d="m16 16 5 5" />
      </>
    ),

    refresh: (
      <>
        <path d="M20 7v5h-5M4 17v-5h5" />
        <path d="M6 7a8 8 0 0 1 14 5M4 12a8 8 0 0 0 14 5" />
      </>
    ),

    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),

    award: (
      <>
        <circle cx="12" cy="8" r="5" />
        <path d="m8 12-2 9 6-3 6 3-2-9" />
      </>
    ),

    arrow: <path d="m9 18 6-6-6-6" />,

    lock: (
      <>
        <rect x="4" y="10" width="16" height="11" rx="2" />
        <path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3" />
      </>
    ),

    close: <path d="m6 6 12 12M18 6 6 18" />,

    edit: (
      <>
        <path d="m15 5 4 4M4 20l4-1L21 6l-4-4L4 15z" />
      </>
    ),

    building: (
      <>
        <rect x="5" y="3" width="14" height="18" rx="2" />
        <path d="M9 7h1m4 0h1M9 11h1m4 0h1M9 15h1m4 0h1M10 21v-3h4v3" />
      </>
    ),

    check: <path d="m5 12 4 4L19 6" />,

    filter: <path d="M4 6h16M7 12h10M10 18h4" />,
  };

  return (
    <svg
      width="20"
      height="20"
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

function Avatar({ name, manager = false }: {
  name: string;
  manager?: boolean;
}) {
  return (
    <span
      className={`hr-avatar ${manager ? "manager" : ""}`}
      aria-hidden="true"
    >
      {vietTat(name)}
    </span>
  );
}

function TrangThai({
  active,
  activeText = "Hoạt động",
  inactiveText = "Ngừng hoạt động",
}: {
  active: boolean;
  activeText?: string;
  inactiveText?: string;
}) {
  return (
    <span className={`hr-status ${active ? "active" : "inactive"}`}>
      <i />
      {active ? activeText : inactiveText}
    </span>
  );
}

function Modal({
  title,
  subtitle,
  onClose,
  disabled,
  children,
}: {
  title: string;
  subtitle?: string;
  onClose: () => void;
  disabled: boolean;
  children: ReactNode;
}) {
  return (
    <div className="hr-modal-backdrop">
      <section
        className="hr-modal"
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <header className="hr-modal-header">
          <div>
            <h2>{title}</h2>
            {subtitle && <p>{subtitle}</p>}
          </div>

          <button
            type="button"
            className="hr-icon-button"
            onClick={onClose}
            disabled={disabled}
            aria-label="Đóng"
          >
            <Icon name="close" />
          </button>
        </header>

        {children}
      </section>
    </div>
  );
}

export default function NhanVienPage() {
  const navigate = useNavigate();
  const location = useLocation();

  const [user] = useState<User | null>(() => {
    try {
      return JSON.parse(
        localStorage.getItem("user") || "null"
      );
    } catch {
      return null;
    }
  });

  const laChuQuan = user?.vaiTro === "ChuQuan";
  const laQuanLy = user?.vaiTro === "QuanLyChiNhanh";

  const [tab, setTab] = useState<Tab>("nhan-vien");

  const [danhSach, setDanhSach] = useState<NhanVien[]>([]);
  const [chiNhanhs, setChiNhanhs] = useState<ChiNhanh[]>([]);
  const [taiKhoans, setTaiKhoans] = useState<TaiKhoan[]>([]);
  const [thongKe, setThongKe] =
    useState<Record<number, ThongKe>>({});

  const [dangTai, setDangTai] = useState(true);
  const [dangTaiThongKe, setDangTaiThongKe] = useState(true);
  const [dangLuu, setDangLuu] = useState(false);

  const [loi, setLoi] = useState("");
  const [thanhCong, setThanhCong] = useState("");
  const [loiForm, setLoiForm] = useState("");

  const [tuKhoa, setTuKhoa] = useState("");
  const [locChiNhanh, setLocChiNhanh] = useState("all");
  const [locVaiTro, setLocVaiTro] = useState("all");
  const [locTrangThai, setLocTrangThai] = useState("all");

  const [locCongViec, setLocCongViec] =
    useState<LocCongViec>("all");

  const [hienForm, setHienForm] = useState(false);

  const [nhanVienDangSua, setNhanVienDangSua] =
    useState<NhanVien | null>(null);

  const [form, setForm] =
    useState<FormNhanVien>({ ...formMacDinh });

  const [taiKhoanDatLai, setTaiKhoanDatLai] =
    useState<TaiKhoan | null>(null);

  const [matKhauMoi, setMatKhauMoi] = useState("");
  const [xacNhanMatKhau, setXacNhanMatKhau] = useState("");

  const mounted = useRef(false);
  const loadVersion = useRef(0);
  const requestLock = useRef(false);

  const [nam, thang] = homNay().split("-");

  const query = new URLSearchParams(location.search);

  const maNhanVienMo = Number(query.get("maNhanVien"));

  const nhanVienDangXem = danhSach.find(
    n => n.maNhanVien === maNhanVienMo
  );

  const chiNhanhQuanLy = danhSach.find(
    n => n.maTaiKhoan === user?.maTaiKhoan
  );

  const coTheThem =
    laChuQuan || (laQuanLy && !!chiNhanhQuanLy);

  function layLoi(error: unknown) {
    if (axios.isAxiosError(error)) {
      if (error.response?.status === 401) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");

        navigate("/login", { replace: true });

        return "Phiên đăng nhập đã hết hạn.";
      }

      if (error.response?.status === 403) {
        return "Bạn không có quyền thực hiện.";
      }

      const data = error.response?.data;

      if (typeof data?.message === "string")
        return data.message;

      if (data?.errors)
        return Object.values(data.errors).flat().join(" ");

      if (typeof data === "string")
        return data;
    }

    return "Có lỗi xảy ra. Vui lòng thử lại.";
  }

  function coTheThaoTac(nv: NhanVien) {
    if (nv.vaiTro === "ChuQuan") return false;
    if (laChuQuan) return true;

    return (
      laQuanLy &&
      nv.vaiTro === "NhanVien" &&
      nv.maTaiKhoan !== user?.maTaiKhoan &&
      nv.maChiNhanh === chiNhanhQuanLy?.maChiNhanh
    );
  }

  function moHoSo(
    nv: NhanVien,
    tabHoSo = "cham-cong"
  ) {
    const params = new URLSearchParams({
      maNhanVien: String(nv.maNhanVien),
      tab: tabHoSo,
      thang: String(Number(thang)),
      nam,
    });

    navigate(`${location.pathname}?${params.toString()}`);
  }

  function dongHoSo() {
    navigate(location.pathname, { replace: true });
    void lamMoi();
  }

  async function taiThongKe(
    employees: NhanVien[],
    version: number
  ) {
    let ghiNhans: GhiNhan[] | null = null;

    try {
      const response = await api.get<GhiNhan[]>(
        "/HoSoNhanVien/ghi-nhan",
        {
          params: {
            nam: Number(nam),
            thang: Number(thang),
          },
        }
      );

      if (Array.isArray(response.data))
        ghiNhans = response.data;

    } catch {
      // Giữ null nếu API không trả được dữ liệu.
    }

    const result: Record<number, ThongKe> = {};

    for (let i = 0; i < employees.length; i += 5) {
      if (
        !mounted.current ||
        version !== loadVersion.current
      ) return;

      const group = employees.slice(i, i + 5);

      await Promise.all(
        group.map(async nv => {
          let gioCong: GioCongResponse | null = null;

          try {
            const response =
              await api.get<GioCongResponse>(
                `/HoSoNhanVien/${nv.maNhanVien}/cham-cong`,
                {
                  params: {
                    cheDo: "thang",
                    ngay: homNay(),
                  },
                }
              );

            gioCong = response.data;
          } catch {
            // Không hiển thị số 0 giả.
          }

          const records = ghiNhans?.filter(
            g => g.maNhanVien === nv.maNhanVien
          );

          const pending = records?.filter(
            g =>
              g.trangThai === "ChoDuyet" ||
              g.trangThai === "CanBoSung"
          );

          result[nv.maNhanVien] = {
            tongGio: gioCong?.tongGio ?? null,

            soCaDangLam:
              gioCong?.soCaDangLam ?? null,

            soCaCanXacMinh:
              gioCong?.soCaCanXacMinh ?? null,

            soKhenThuong: records
              ? records.filter(
                  g => g.loaiGhiNhan === "KhenThuong"
                ).length
              : null,

            soViPham: records
              ? records.filter(
                  g => g.loaiGhiNhan === "ViPham"
                ).length
              : null,

            soChoDuyet: pending
              ? pending.length
              : null,

            soThuongChoXuLy: pending
              ? pending.filter(
                  g => g.loaiGhiNhan === "KhenThuong"
                ).length
              : null,
          };
        })
      );

      if (
        mounted.current &&
        version === loadVersion.current
      ) {
        setThongKe({ ...result });
      }
    }

    if (
      mounted.current &&
      version === loadVersion.current
    ) {
      setDangTaiThongKe(false);
    }
  }

  async function lamMoi() {
    const version = ++loadVersion.current;

    setDangTai(true);
    setDangTaiThongKe(true);
    setThongKe({});
    setLoi("");

    try {
      let employees: NhanVien[] = [];

      if (laChuQuan) {
        const [nv, cn, tk] = await Promise.all([
          api.get<NhanVien[]>("/NhanVien"),
          api.get<ChiNhanh[]>("/ChiNhanh"),
          api.get<TaiKhoan[]>("/Auth/tai-khoan"),
        ]);

        if (
          !mounted.current ||
          version !== loadVersion.current
        ) return;

        employees = Array.isArray(nv.data) ? nv.data : [];

        setChiNhanhs(Array.isArray(cn.data) ? cn.data : []);
        setTaiKhoans(Array.isArray(tk.data) ? tk.data : []);

      } else {
        const response =
          await api.get<NhanVien[]>("/NhanVien");

        if (
          !mounted.current ||
          version !== loadVersion.current
        ) return;

        employees = Array.isArray(response.data)
          ? response.data
          : [];
      }

      setDanhSach(employees);
      setDangTai(false);

      void taiThongKe(employees, version);

    } catch (error) {
      if (
        mounted.current &&
        version === loadVersion.current
      ) {
        setLoi(layLoi(error));
        setDangTaiThongKe(false);
      }

    } finally {
      if (
        mounted.current &&
        version === loadVersion.current
      ) {
        setDangTai(false);
      }
    }
  }

  useEffect(() => {
    mounted.current = true;
    void lamMoi();

    return () => {
      mounted.current = false;
      loadVersion.current++;
    };
  }, []);

  function xoaBoLoc() {
    setTuKhoa("");
    setLocChiNhanh("all");
    setLocVaiTro("all");
    setLocTrangThai("all");
    setLocCongViec("all");
  }

  function doiTab(value: Tab) {
    if (dangLuu) return;

    setTab(value);
    xoaBoLoc();
    setThanhCong("");
  }

  function moCongViec(value: LocCongViec) {
    setTab("nhan-vien");
    xoaBoLoc();
    setLocCongViec(value);

    window.requestAnimationFrame(() => {
      document
        .getElementById("hr-directory")
        ?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
    });
  }

  const keyword = boDau(tuKhoa.trim());

  const danhSachHienThi = danhSach.filter(n => {
    const tk = thongKe[n.maNhanVien];

    const search = boDau([
      n.hoTen,
      n.tenDangNhap,
      n.soDienThoai || "",
      n.email || "",
      n.chucVu || "",
      n.tenChiNhanh,
      n.maNhanVien,
      `NV-${String(n.maNhanVien).padStart(3, "0")}`,
    ].join(" "));

    return (
      search.includes(keyword) &&

      (locChiNhanh === "all" ||
        String(n.maChiNhanh) === locChiNhanh) &&

      (locVaiTro === "all" ||
        n.vaiTro === locVaiTro) &&

      (locTrangThai === "all" ||
        (locTrangThai === "active" && n.trangThai) ||
        (locTrangThai === "inactive" && !n.trangThai)) &&

      (locCongViec === "all" ||
        (locCongViec === "cham-cong" &&
          (tk?.soCaCanXacMinh ?? 0) > 0) ||
        (locCongViec === "khen-thuong" &&
          (tk?.soThuongChoXuLy ?? 0) > 0))
    );
  });

  const taiKhoanHienThi = taiKhoans.filter(t => {
    const nv = danhSach.find(
      n => n.maTaiKhoan === t.maTaiKhoan
    );

    return (
      boDau([
        t.tenDangNhap,
        nv?.hoTen || "",
        nv?.tenChiNhanh || "",
        tenVaiTro(t.vaiTro),
      ].join(" ")).includes(keyword) &&

      (locVaiTro === "all" ||
        t.vaiTro === locVaiTro) &&

      (locChiNhanh === "all" ||
        String(nv?.maChiNhanh) === locChiNhanh) &&

      (locTrangThai === "all" ||
        (locTrangThai === "active" && t.trangThai) ||
        (locTrangThai === "inactive" && !t.trangThai))
    );
  });

  function tongThongKe(field: keyof ThongKe) {
    if (dangTai || loi) return null;

    if (
      !danhSach.every(
        n => thongKe[n.maNhanVien]?.[field] != null
      )
    ) return null;

    return danhSach.reduce(
      (sum, n) => sum + (thongKe[n.maNhanVien]?.[field] ?? 0),
      0
    );
  }

  const soHoatDong = danhSach.filter(
    n => n.trangThai
  ).length;

  const soNgung = danhSach.length - soHoatDong;

  const soQuanLy = danhSach.filter(
    n => n.vaiTro === "QuanLyChiNhanh"
  ).length;

  const soCaCanXacMinh = tongThongKe("soCaCanXacMinh");
  const soThuongChoXuLy = tongThongKe("soThuongChoXuLy");

  const soTaiKhoanKhoa = taiKhoans.filter(
    t => !t.trangThai
  ).length;

  const tyLeHoatDong = danhSach.length
    ? (soHoatDong / danhSach.length) * 100
    : 0;

  function moFormThem() {
    if (!coTheThem) return;

    setNhanVienDangSua(null);

    setForm({
      ...formMacDinh,
      maChiNhanh: laChuQuan
        ? ""
        : String(chiNhanhQuanLy?.maChiNhanh || ""),
    });

    setLoiForm("");
    setHienForm(true);
  }

  function moFormSua(nv: NhanVien) {
    if (!coTheThaoTac(nv)) return;

    setNhanVienDangSua(nv);

    setForm({
      hoTen: nv.hoTen,
      soDienThoai: nv.soDienThoai || "",
      email: nv.email || "",
      chucVu: nv.chucVu || "",
      ngayVaoLam: nv.ngayVaoLam?.slice(0, 10) || "",
      tenDangNhap: nv.tenDangNhap,
      matKhau: "",
      maChiNhanh: String(nv.maChiNhanh),
      vaiTro: nv.vaiTro,
    });

    setLoiForm("");
    setHienForm(true);
  }

  function dongForm() {
    if (dangLuu) return;

    setHienForm(false);
    setNhanVienDangSua(null);
    setForm({ ...formMacDinh });
    setLoiForm("");
  }

  function capNhatForm(
    field: keyof FormNhanVien,
    value: string
  ) {
    setForm(prev => ({
      ...prev,
      [field]: value,
    }));
  }

  async function luuNhanVien(
    e: FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    if (requestLock.current) return;

    if (
      nhanVienDangSua
        ? !coTheThaoTac(nhanVienDangSua)
        : !coTheThem
    ) return;

    setLoiForm("");

    if (!form.hoTen.trim()) {
      setLoiForm("Vui lòng nhập họ tên.");
      return;
    }

    const maChiNhanh = laChuQuan
      ? Number(form.maChiNhanh)
      : nhanVienDangSua?.maChiNhanh ||
        chiNhanhQuanLy?.maChiNhanh ||
        0;

    if (!maChiNhanh) {
      setLoiForm("Vui lòng chọn chi nhánh.");
      return;
    }

    if (!nhanVienDangSua) {
      if (!form.tenDangNhap.trim()) {
        setLoiForm("Vui lòng nhập tên đăng nhập.");
        return;
      }

      if (
        form.matKhau.length < 6 ||
        new TextEncoder().encode(form.matKhau).length > 72
      ) {
        setLoiForm(
          "Mật khẩu cần ít nhất 6 ký tự và tối đa 72 byte."
        );
        return;
      }
    }

    requestLock.current = true;
    setDangLuu(true);
    setThanhCong("");

    try {
      const data = {
        hoTen: form.hoTen.trim(),
        soDienThoai: form.soDienThoai.trim() || null,
        email: form.email.trim() || null,
        chucVu: form.chucVu.trim() || null,
        ngayVaoLam: form.ngayVaoLam || null,
        maChiNhanh,
      };

      if (nhanVienDangSua) {
        await api.put(
          `/NhanVien/${nhanVienDangSua.maNhanVien}`,
          {
            ...data,
            trangThai: nhanVienDangSua.trangThai,
          }
        );

      } else {
        await api.post("/NhanVien/tao-kem-tai-khoan", {
          ...data,
          tenDangNhap: form.tenDangNhap.trim(),
          matKhau: form.matKhau,
          vaiTro: laChuQuan
            ? form.vaiTro
            : "NhanVien",
        });
      }

      setThanhCong(
        nhanVienDangSua
          ? "Cập nhật nhân viên thành công."
          : "Đã tạo nhân viên và tài khoản."
      );

      setHienForm(false);
      setNhanVienDangSua(null);
      setForm({ ...formMacDinh });

      await lamMoi();

    } catch (error) {
      setLoiForm(layLoi(error));

    } finally {
      requestLock.current = false;
      setDangLuu(false);
    }
  }

  async function doiTrangThaiNhanVien(nv: NhanVien) {
    if (
      !coTheThaoTac(nv) ||
      requestLock.current
    ) return;

    const moi = !nv.trangThai;

    if (!window.confirm(
      `${moi ? "Kích hoạt" : "Ngừng hoạt động"} ${nv.hoTen}?`
    )) return;

    requestLock.current = true;
    setDangLuu(true);
    setThanhCong("");
    setLoi("");

    try {
      await api.patch(
        `/NhanVien/${nv.maNhanVien}/trang-thai`,
        moi,
        {
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      setThanhCong("Đã cập nhật trạng thái nhân viên.");

      await lamMoi();

    } catch (error) {
      setLoi(layLoi(error));

    } finally {
      requestLock.current = false;
      setDangLuu(false);
    }
  }

  async function doiTrangThaiTaiKhoan(tk: TaiKhoan) {
    if (
      !laChuQuan ||
      tk.vaiTro === "ChuQuan" ||
      tk.maTaiKhoan === user?.maTaiKhoan ||
      requestLock.current
    ) return;

    const moi = !tk.trangThai;

    if (!window.confirm(
      `${moi ? "Mở khóa" : "Khóa"} ${tk.tenDangNhap}?`
    )) return;

    requestLock.current = true;
    setDangLuu(true);
    setThanhCong("");
    setLoi("");

    try {
      await api.patch(
        `/Auth/tai-khoan/${tk.maTaiKhoan}/trang-thai`,
        moi,
        {
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      setThanhCong("Đã cập nhật tài khoản.");
      await lamMoi();

    } catch (error) {
      setLoi(layLoi(error));

    } finally {
      requestLock.current = false;
      setDangLuu(false);
    }
  }

  function moDatLaiMatKhau(tk: TaiKhoan) {
    if (!laChuQuan || tk.vaiTro === "ChuQuan") return;

    setTaiKhoanDatLai(tk);
    setMatKhauMoi("");
    setXacNhanMatKhau("");
    setLoiForm("");
  }

  async function datLaiMatKhau(
    e: FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    if (
      !laChuQuan ||
      !taiKhoanDatLai ||
      taiKhoanDatLai.vaiTro === "ChuQuan" ||
      requestLock.current
    ) return;

    setLoiForm("");

    if (
      matKhauMoi.length < 6 ||
      new TextEncoder().encode(matKhauMoi).length > 72
    ) {
      setLoiForm(
        "Mật khẩu cần ít nhất 6 ký tự và tối đa 72 byte."
      );
      return;
    }

    if (matKhauMoi !== xacNhanMatKhau) {
      setLoiForm("Mật khẩu xác nhận không khớp.");
      return;
    }

    requestLock.current = true;
    setDangLuu(true);

    try {
      await api.patch(
        `/Auth/tai-khoan/${taiKhoanDatLai.maTaiKhoan}/mat-khau`,
        { matKhauMoi }
      );

      setTaiKhoanDatLai(null);
      setMatKhauMoi("");
      setXacNhanMatKhau("");
      setThanhCong("Đặt lại mật khẩu thành công.");

    } catch (error) {
      setLoiForm(layLoi(error));

    } finally {
      requestLock.current = false;
      setDangLuu(false);
    }
  }

  return (
    <div className="hr-page">

      {/* HEADER */}

      <header className="hr-header">
        <div>
          <div className="hr-header-caption">
            <Icon name="building" />

            {laChuQuan
              ? "Tất cả chi nhánh"
              : chiNhanhQuanLy?.tenChiNhanh ||
                "Nhân sự"}
          </div>

          <h1>Quản lý nhân sự</h1>

          <p>
            Theo dõi đội ngũ, giờ công và hoạt động nhân viên.
          </p>
        </div>

        <div className="hr-header-actions">
          <button
            className="hr-button secondary"
            disabled={dangTai || dangLuu}
            onClick={() => void lamMoi()}
          >
            <Icon name="refresh" />
            Làm mới
          </button>

          {coTheThem && (
            <button
              className="hr-button primary"
              disabled={dangTai || dangLuu}
              onClick={moFormThem}
            >
              <Icon name="plus" />
              Thêm nhân viên
            </button>
          )}
        </div>
      </header>

      {loi && (
        <div className="hr-alert error" role="alert">
          {loi}
        </div>
      )}

      {thanhCong && (
        <div className="hr-alert success" role="status">
          <Icon name="check" />
          {thanhCong}

          <button
            onClick={() => setThanhCong("")}
            aria-label="Đóng thông báo"
          >
            <Icon name="close" />
          </button>
        </div>
      )}

      {/* TỔNG QUAN */}

      <section className="hr-overview">

        <article className="hr-team-card">
          <div className="hr-team-top">
            <span className="hr-team-icon">
              <Icon name="users" />
            </span>

            <span>Tháng {Number(thang)}/{nam}</span>
          </div>

          <div className="hr-team-number">
            <strong>
              {dangTai ? "—" : danhSach.length}
            </strong>

            <span>Nhân viên trong hệ thống</span>
          </div>

          <div
            className="hr-team-progress"
            aria-hidden="true"
          >
            <div style={{ width: `${tyLeHoatDong}%` }} />
          </div>

          <div className="hr-team-bottom">
            <div>
              <strong>{dangTai ? "—" : soHoatDong}</strong>
              <span>Đang hoạt động</span>
            </div>

            <div>
              <strong>{dangTai ? "—" : soNgung}</strong>
              <span>Ngừng hoạt động</span>
            </div>

            <div>
              <strong>{dangTai ? "—" : soQuanLy}</strong>
              <span>Quản lý</span>
            </div>
          </div>
        </article>

        <article className="hr-work-card">

          <div className="hr-card-heading">
            <div>
              <h2>Công việc cần xử lý</h2>
              <p>Hoạt động trong tháng {Number(thang)}</p>
            </div>

            <span className="hr-work-indicator">
              <Icon name="clock" />
            </span>
          </div>

          <button
            className="hr-work-row"
            disabled={soCaCanXacMinh == null}
            onClick={() => moCongViec("cham-cong")}
          >
            <span className="hr-work-icon amber">
              <Icon name="clock" />
            </span>

            <span className="hr-work-info">
              <strong>Chấm công cần xác minh</strong>
              <small>Kiểm tra các ca có vấn đề</small>
            </span>

            <span className="hr-work-count">
              {hienSo(soCaCanXacMinh)}
            </span>

            <Icon name="arrow" />
          </button>

          <button
            className="hr-work-row"
            disabled={soThuongChoXuLy == null}
            onClick={() => moCongViec("khen-thuong")}
          >
            <span className="hr-work-icon green">
              <Icon name="award" />
            </span>

            <span className="hr-work-info">
              <strong>Khen thưởng cần xử lý</strong>
              <small>Xem đề xuất và xét duyệt</small>
            </span>

            <span className="hr-work-count">
              {hienSo(soThuongChoXuLy)}
            </span>

            <Icon name="arrow" />
          </button>

          <div className="hr-work-footer">
            {dangTaiThongKe
              ? "Đang cập nhật thống kê..."
              : soCaCanXacMinh == null ||
                soThuongChoXuLy == null
                ? "Một số thống kê chưa tải được."
                : "Chọn công việc để xem nhân viên liên quan."}
          </div>

        </article>

      </section>

      {/* DANH SÁCH */}

      <section className="hr-directory" id="hr-directory">

        <div className="hr-directory-nav">
          <nav className="hr-tabs" aria-label="Quản lý nhân sự">
            <button
              className={tab === "nhan-vien" ? "selected" : ""}
              onClick={() => doiTab("nhan-vien")}
            >
              <Icon name="users" />
              Nhân viên
              <span>{danhSach.length}</span>
            </button>

            {laChuQuan && (
              <button
                className={tab === "tai-khoan" ? "selected" : ""}
                onClick={() => doiTab("tai-khoan")}
              >
                <Icon name="lock" />
                Tài khoản
                <span>{taiKhoans.length}</span>
              </button>
            )}
          </nav>
        </div>

        <div className="hr-directory-heading">
          <div>
            <h2>
              {tab === "nhan-vien"
                ? "Danh sách nhân viên"
                : "Danh sách tài khoản"}
            </h2>

            <p>
              {tab === "nhan-vien"
                ? `${danhSachHienThi.length} nhân viên`
                : `${taiKhoanHienThi.length} tài khoản · ${soTaiKhoanKhoa} đã khóa`}
            </p>
          </div>

          {locCongViec !== "all" && (
            <button
              className="hr-filter-pill"
              onClick={() => setLocCongViec("all")}
            >
              {locCongViec === "cham-cong"
                ? "Ca cần xác minh"
                : "Khen thưởng cần xử lý"}

              <Icon name="close" />
            </button>
          )}
        </div>

        {/* BỘ LỌC */}

        <div className="hr-filters">
          <div className="hr-search">
            <Icon name="search" />

            <input
              value={tuKhoa}
              onChange={e => setTuKhoa(e.target.value)}
              placeholder="Tìm tên, mã, tài khoản..."
              aria-label="Tìm kiếm"
            />

            {tuKhoa && (
              <button
                onClick={() => setTuKhoa("")}
                aria-label="Xóa từ khóa"
              >
                <Icon name="close" />
              </button>
            )}
          </div>

          {laChuQuan && (
            <select
              value={locChiNhanh}
              onChange={e => setLocChiNhanh(e.target.value)}
              aria-label="Lọc chi nhánh"
            >
              <option value="all">Tất cả chi nhánh</option>

              {chiNhanhs.map(c => (
                <option
                  key={c.maChiNhanh}
                  value={c.maChiNhanh}
                >
                  {c.tenChiNhanh}
                </option>
              ))}
            </select>
          )}

          <select
            value={locVaiTro}
            onChange={e => setLocVaiTro(e.target.value)}
            aria-label="Lọc vai trò"
          >
            <option value="all">Tất cả vai trò</option>
            <option value="NhanVien">Nhân viên</option>
            <option value="QuanLyChiNhanh">Quản lý chi nhánh</option>

            {laChuQuan && (
              <option value="ChuQuan">Chủ quán</option>
            )}
          </select>

          <select
            value={locTrangThai}
            onChange={e => setLocTrangThai(e.target.value)}
            aria-label="Lọc trạng thái"
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="active">Đang hoạt động</option>

            <option value="inactive">
              {tab === "nhan-vien"
                ? "Ngừng hoạt động"
                : "Đã khóa"}
            </option>
          </select>

          <button
            className="hr-button secondary"
            onClick={xoaBoLoc}
          >
            <Icon name="filter" />
            Đặt lại
          </button>
        </div>

        {dangTai ? (
          <div className="hr-empty">
            <div className="hr-loader" />
            <strong>Đang tải dữ liệu nhân sự</strong>
          </div>

        ) : tab === "nhan-vien" ? (

          danhSachHienThi.length ? (

            <div className="hr-table-wrap">
              <table className="hr-table">
                <thead>
                  <tr>
                    <th>Nhân viên</th>
                    <th>Công việc</th>
                    <th>Thống kê tháng</th>
                    <th>Trạng thái</th>
                    <th>Thao tác</th>
                  </tr>
                </thead>

                <tbody>
                  {danhSachHienThi.map(nv => {
                    const tk = thongKe[nv.maNhanVien];

                    return (
                      <tr key={nv.maNhanVien}>

                        <td data-label="Nhân viên">
                          <div className="hr-person">
                            <Avatar
                              name={nv.hoTen}
                              manager={nv.vaiTro === "QuanLyChiNhanh"}
                            />

                            <div className="hr-person-info">
                              <button
                                className="hr-person-name"
                                onClick={() => moHoSo(nv)}
                              >
                                {nv.hoTen}
                              </button>

                              <span className="hr-person-code">
                                NV-{String(nv.maNhanVien).padStart(3, "0")}
                              </span>

                              <small>{nv.soDienThoai || "Chưa có số điện thoại"}</small>

                              {nv.email && (
                                <small className="hr-email">
                                  {nv.email}
                                </small>
                              )}
                            </div>
                          </div>
                        </td>

                        <td data-label="Công việc">
                          <div className="hr-cell-stack">
                            <strong>
                              {nv.chucVu || tenVaiTro(nv.vaiTro)}
                            </strong>

                            <span>{nv.tenChiNhanh}</span>

                            <small>
                              Vào làm: {ngayVN(nv.ngayVaoLam)}
                            </small>
                          </div>
                        </td>

                        <td data-label="Thống kê tháng">
                          <div className="hr-hours">
                            {hienSo(tk?.tongGio)}
                            {tk?.tongGio != null && (
                              <small> giờ</small>
                            )}
                          </div>

                          <div className="hr-mini-stats">
                            <span className="hr-reward">
                              Thưởng: {hienSo(tk?.soKhenThuong)}
                            </span>

                            <span className="hr-violation">
                              Vi phạm: {hienSo(tk?.soViPham)}
                            </span>
                          </div>

                          {(tk?.soCaDangLam ?? 0) > 0 && (
                            <span className="hr-current-shift">
                              {tk?.soCaDangLam} ca đang làm
                            </span>
                          )}

                          {(tk?.soCaCanXacMinh ?? 0) > 0 && (
                            <button
                              className="hr-task-link"
                              onClick={() => moHoSo(nv, "cham-cong")}
                            >
                              {tk?.soCaCanXacMinh} ca cần xác minh
                              <Icon name="arrow" />
                            </button>
                          )}

                          {(tk?.soThuongChoXuLy ?? 0) > 0 && (
                            <button
                              className="hr-task-link"
                              onClick={() => moHoSo(nv, "ghi-nhan")}
                            >
                              {tk?.soThuongChoXuLy} thưởng cần xử lý
                              <Icon name="arrow" />
                            </button>
                          )}

                          {(tk?.soChoDuyet ?? 0) >
                            (tk?.soThuongChoXuLy ?? 0) && (
                            <small className="hr-pending-note">
                              {tk?.soChoDuyet} đề xuất chưa xử lý
                            </small>
                          )}
                        </td>

                        <td data-label="Trạng thái">
                          <div className="hr-cell-stack">
                            <TrangThai active={nv.trangThai} />

                            <span className="hr-account-name">
                              @{nv.tenDangNhap}
                            </span>

                            <small>
                              {nv.trangThaiTaiKhoan
                                ? "Tài khoản hoạt động"
                                : "Tài khoản đã khóa"}
                            </small>
                          </div>
                        </td>

                        <td data-label="Thao tác">
                          <div className="hr-row-actions">
                            <button
                              className="hr-profile-button"
                              onClick={() => moHoSo(nv)}
                            >
                              Hồ sơ
                              <Icon name="arrow" />
                            </button>

                            {coTheThaoTac(nv) && (
                              <div className="hr-small-actions">
                                <button
                                  disabled={dangLuu}
                                  onClick={() => moFormSua(nv)}
                                >
                                  Sửa
                                </button>

                                <button
                                  className={nv.trangThai ? "danger-text" : ""}
                                  disabled={dangLuu}
                                  onClick={() => void doiTrangThaiNhanVien(nv)}
                                >
                                  {nv.trangThai ? "Ngừng" : "Kích hoạt"}
                                </button>
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

          ) : (
            <div className="hr-empty">
              <Icon name="users" />

              <strong>
                {dangTaiThongKe && locCongViec !== "all"
                  ? "Đang tải thống kê..."
                  : "Không tìm thấy nhân viên phù hợp"}
              </strong>

              <button
                className="hr-button secondary"
                onClick={xoaBoLoc}
              >
                Xóa bộ lọc
              </button>
            </div>
          )

        ) : (

          taiKhoanHienThi.length ? (

            <div className="hr-table-wrap">
              <table className="hr-table hr-account-table">
                <thead>
                  <tr>
                    <th>Tài khoản</th>
                    <th>Vai trò</th>
                    <th>Chi nhánh</th>
                    <th>Trạng thái</th>
                    <th>Thao tác</th>
                  </tr>
                </thead>

                <tbody>
                  {taiKhoanHienThi.map(tk => {
                    const nv = danhSach.find(
                      n => n.maTaiKhoan === tk.maTaiKhoan
                    );

                    const coTheSua =
                      laChuQuan &&
                      tk.vaiTro !== "ChuQuan" &&
                      tk.maTaiKhoan !== user?.maTaiKhoan;

                    return (
                      <tr key={tk.maTaiKhoan}>

                        <td data-label="Tài khoản">
                          <div className="hr-person">
                            <Avatar name={nv?.hoTen || tk.tenDangNhap} />

                            <div className="hr-cell-stack">
                              <strong>{tk.tenDangNhap}</strong>
                              <span>{nv?.hoTen || "—"}</span>
                            </div>
                          </div>
                        </td>

                        <td data-label="Vai trò">
                          <span className="hr-role">
                            {tenVaiTro(tk.vaiTro)}
                          </span>
                        </td>

                        <td data-label="Chi nhánh">
                          {nv?.tenChiNhanh || "—"}
                        </td>

                        <td data-label="Trạng thái">
                          <TrangThai
                            active={tk.trangThai}
                            inactiveText="Đã khóa"
                          />
                        </td>

                        <td data-label="Thao tác">
                          {coTheSua ? (
                            <div className="hr-account-actions">
                              <button
                                className="hr-profile-button"
                                disabled={dangLuu}
                                onClick={() => moDatLaiMatKhau(tk)}
                              >
                                Đổi mật khẩu
                              </button>

                              <button
                                className={`hr-button small ${
                                  tk.trangThai ? "danger" : "secondary"
                                }`}
                                disabled={dangLuu}
                                onClick={() => void doiTrangThaiTaiKhoan(tk)}
                              >
                                {tk.trangThai ? "Khóa" : "Mở khóa"}
                              </button>
                            </div>
                          ) : (
                            <span className="hr-muted">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

          ) : (
            <div className="hr-empty">
              <Icon name="lock" />
              <strong>Không tìm thấy tài khoản</strong>

              <button
                className="hr-button secondary"
                onClick={xoaBoLoc}
              >
                Xóa bộ lọc
              </button>
            </div>
          )
        )}

        <div className="hr-directory-footer">
          <span>
            {tab === "nhan-vien"
              ? `Hiển thị ${danhSachHienThi.length}/${danhSach.length} nhân viên`
              : `Hiển thị ${taiKhoanHienThi.length}/${taiKhoans.length} tài khoản`}
          </span>

          <span>RestoRevenue AI</span>
        </div>
      </section>

      {/* FORM NHÂN VIÊN */}

      {hienForm && (
        <Modal
          title={nhanVienDangSua
            ? "Chỉnh sửa nhân viên"
            : "Thêm nhân viên"}
          subtitle={nhanVienDangSua
            ? nhanVienDangSua.hoTen
            : "Tạo hồ sơ nhân viên và tài khoản đăng nhập"}
          onClose={dongForm}
          disabled={dangLuu}
        >
          <form onSubmit={luuNhanVien}>

            <div className="hr-modal-body">

              {loiForm && (
                <div className="hr-alert error">
                  {loiForm}
                </div>
              )}

              <h3>Thông tin cá nhân</h3>

              <div className="hr-form-grid">
                <label className="hr-field full">
                  <span>Họ và tên *</span>
                  <input
                    required
                    value={form.hoTen}
                    placeholder="Nhập họ và tên"
                    onChange={e => capNhatForm("hoTen", e.target.value)}
                  />
                </label>

                <label className="hr-field">
                  <span>Số điện thoại</span>
                  <input
                    type="tel"
                    value={form.soDienThoai}
                    onChange={e => capNhatForm("soDienThoai", e.target.value)}
                  />
                </label>

                <label className="hr-field">
                  <span>Email</span>
                  <input
                    type="email"
                    value={form.email}
                    onChange={e => capNhatForm("email", e.target.value)}
                  />
                </label>

                <label className="hr-field">
                  <span>Chức vụ</span>
                  <input
                    value={form.chucVu}
                    onChange={e => capNhatForm("chucVu", e.target.value)}
                  />
                </label>

                <label className="hr-field">
                  <span>Ngày vào làm</span>
                  <input
                    type="date"
                    value={form.ngayVaoLam}
                    onChange={e => capNhatForm("ngayVaoLam", e.target.value)}
                  />
                </label>

                {laChuQuan ? (
                  <label className="hr-field full">
                    <span>Chi nhánh *</span>

                    <select
                      required
                      value={form.maChiNhanh}
                      onChange={e => capNhatForm("maChiNhanh", e.target.value)}
                    >
                      <option value="">Chọn chi nhánh</option>

                      {chiNhanhs
                        .filter(c => c.trangThai ||
                          c.maChiNhanh === nhanVienDangSua?.maChiNhanh)
                        .map(c => (
                          <option
                            key={c.maChiNhanh}
                            value={c.maChiNhanh}
                          >
                            {c.tenChiNhanh}
                          </option>
                        ))}
                    </select>
                  </label>
                ) : (
                  <label className="hr-field full">
                    <span>Chi nhánh</span>
                    <input
                      readOnly
                      value={chiNhanhQuanLy?.tenChiNhanh || ""}
                    />
                  </label>
                )}
              </div>

              {!nhanVienDangSua && (
                <>
                  <h3>Thông tin đăng nhập</h3>

                  <div className="hr-form-grid">

                    <label className="hr-field full">
                      <span>Tên đăng nhập *</span>
                      <input
                        required
                        autoComplete="off"
                        value={form.tenDangNhap}
                        onChange={e => capNhatForm("tenDangNhap", e.target.value)}
                      />
                    </label>

                    <label className="hr-field">
                      <span>Mật khẩu *</span>

                      <input
                        required
                        type="password"
                        minLength={6}
                        autoComplete="new-password"
                        value={form.matKhau}
                        onChange={e => capNhatForm("matKhau", e.target.value)}
                      />
                    </label>

                    <label className="hr-field">
                      <span>Vai trò</span>

                      <select
                        disabled={!laChuQuan}
                        value={form.vaiTro}
                        onChange={e => capNhatForm("vaiTro", e.target.value)}
                      >
                        <option value="NhanVien">Nhân viên</option>

                        {laChuQuan && (
                          <option value="QuanLyChiNhanh">
                            Quản lý chi nhánh
                          </option>
                        )}
                      </select>
                    </label>

                  </div>
                </>
              )}

            </div>

            <footer className="hr-modal-footer">
              <button
                type="button"
                className="hr-button secondary"
                disabled={dangLuu}
                onClick={dongForm}
              >
                Hủy bỏ
              </button>

              <button
                className="hr-button primary"
                type="submit"
                disabled={dangLuu}
              >
                {dangLuu
                  ? "Đang lưu..."
                  : nhanVienDangSua
                    ? "Lưu thay đổi"
                    : "Tạo nhân viên"}
              </button>
            </footer>

          </form>
        </Modal>
      )}

      {/* FORM MẬT KHẨU */}

      {taiKhoanDatLai && (
        <Modal
          title="Đặt lại mật khẩu"
          subtitle={`Tài khoản: ${taiKhoanDatLai.tenDangNhap}`}
          disabled={dangLuu}
          onClose={() => {
            setTaiKhoanDatLai(null);
            setMatKhauMoi("");
            setXacNhanMatKhau("");
            setLoiForm("");
          }}
        >
          <form onSubmit={datLaiMatKhau}>

            <div className="hr-modal-body">
              {loiForm && (
                <div className="hr-alert error">
                  {loiForm}
                </div>
              )}

              <div className="hr-form-grid">

                <label className="hr-field full">
                  <span>Mật khẩu mới *</span>

                  <input
                    required
                    type="password"
                    minLength={6}
                    autoComplete="new-password"
                    value={matKhauMoi}
                    onChange={e => setMatKhauMoi(e.target.value)}
                  />
                </label>

                <label className="hr-field full">
                  <span>Xác nhận mật khẩu *</span>

                  <input
                    required
                    type="password"
                    autoComplete="new-password"
                    value={xacNhanMatKhau}
                    onChange={e => setXacNhanMatKhau(e.target.value)}
                  />
                </label>

              </div>
            </div>

            <footer className="hr-modal-footer">
              <button
                type="button"
                className="hr-button secondary"
                disabled={dangLuu}
                onClick={() => {
                  setTaiKhoanDatLai(null);
                  setMatKhauMoi("");
                  setXacNhanMatKhau("");
                  setLoiForm("");
                }}
              >
                Hủy bỏ
              </button>

              <button
                type="submit"
                className="hr-button primary"
                disabled={dangLuu}
              >
                {dangLuu ? "Đang lưu..." : "Xác nhận"}
              </button>
            </footer>

          </form>
        </Modal>
      )}

      {/* HỒ SƠ NHÂN VIÊN */}

      {nhanVienDangXem && (
        <HoSoNhanVien
          key={`${nhanVienDangXem.maNhanVien}-${location.search}`}
          nhanVien={nhanVienDangXem}
          laChuQuan={laChuQuan}
          maTaiKhoanHienTai={user?.maTaiKhoan}
          onClose={dongHoSo}
        />
      )}

    </div>
  );
}