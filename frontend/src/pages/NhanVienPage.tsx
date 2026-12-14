
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";

import { useNavigate } from "react-router-dom";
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
};

type GioCongResponse = {
  tongGio: number;
  soCaDangLam: number;
  soCaCanXacMinh: number;
};

type GhiNhan = {
  maNhanVien: number;
  loaiGhiNhan: string;
  trangThai: string;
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
  const roles: Record<string, string> = {
    ChuQuan: "Chủ quán",
    QuanLyChiNhanh: "Quản lý chi nhánh",
    NhanVien: "Nhân viên",
  };

  return roles[value] || value;
}

function ngayVN(value?: string | null) {
  if (!value) return "—";

  const [y, m, d] = value.slice(0, 10).split("-");

  return `${d}/${m}/${y}`;
}

function vietTat(value: string) {
  const names = value.trim().split(/\s+/);

  return names.length > 1
    ? (
        names[0][0] +
        names[names.length - 1][0]
      ).toUpperCase()
    : value.slice(0, 2).toUpperCase();
}

function boDau(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase();
}

function Icon({
  name,
}: {
  name: string;
}) {
  const paths: Record<string, React.ReactNode> = {
    users: (
      <>
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
      </>
    ),

    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),

    check: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="m8 12 3 3 5-6" />
      </>
    ),

    award: (
      <>
        <circle cx="12" cy="8" r="5" />
        <path d="m8 12-2 9 6-3 6 3-2-9" />
      </>
    ),

    alert: (
      <>
        <path d="m12 3 10 18H2L12 3Z" />
        <path d="M12 9v5M12 17v.1" />
      </>
    ),

    search: (
      <>
        <circle cx="10" cy="10" r="6" />
        <path d="m15 15 6 6" />
      </>
    ),

    arrow: (
      <>
        <path d="M4 12h16m-6-6 6 6-6 6" />
      </>
    ),

    phone: (
      <path d="M6 3h4l2 5-3 2a13 13 0 0 0 5 5l2-3 5 2v4c0 2-2 3-4 3C9 20 4 15 3 7c0-2 1-4 3-4Z" />
    ),

    mail: (
      <>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="m3 6 9 7 9-7" />
      </>
    ),

    edit: (
      <>
        <path d="m15 5 4 4M4 20l5-1L21 7l-4-4L5 15Z" />
      </>
    ),

    lock: (
      <>
        <rect x="5" y="10" width="14" height="11" rx="2" />
        <path d="M8 10V7a4 4 0 0 1 8 0v3" />
      </>
    ),

    plus: <path d="M12 5v14M5 12h14" />,

    refresh: (
      <>
        <path d="M20 7v5h-5" />
        <path d="M20 12a8 8 0 1 0-2 6" />
      </>
    ),
  };

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name] || paths.users}
    </svg>
  );
}

export default function NhanVienPage() {
  const navigate = useNavigate();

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

  const [tab, setTab] = useState<Tab>("nhan-vien");

  const [danhSach, setDanhSach] =
    useState<NhanVien[]>([]);

  const [chiNhanhs, setChiNhanhs] =
    useState<ChiNhanh[]>([]);

  const [taiKhoans, setTaiKhoans] =
    useState<TaiKhoan[]>([]);

  const [thongKe, setThongKe] =
    useState<Record<number, ThongKe>>({});

  const [dangTai, setDangTai] = useState(true);
  const [dangLuu, setDangLuu] = useState(false);

  const [loi, setLoi] = useState("");
  const [thanhCong, setThanhCong] = useState("");
  const [loiForm, setLoiForm] = useState("");

  const [tuKhoa, setTuKhoa] = useState("");
  const [locChiNhanh, setLocChiNhanh] = useState("all");
  const [locVaiTro, setLocVaiTro] = useState("all");
  const [locTrangThai, setLocTrangThai] = useState("all");

  const [hienForm, setHienForm] = useState(false);

  const [nhanVienDangSua, setNhanVienDangSua] =
    useState<NhanVien | null>(null);

  const [nhanVienDangXem, setNhanVienDangXem] =
    useState<NhanVien | null>(null);

  const [form, setForm] =
    useState<FormNhanVien>({ ...formMacDinh });

  const [taiKhoanDatLai, setTaiKhoanDatLai] =
    useState<TaiKhoan | null>(null);

  const [matKhauMoi, setMatKhauMoi] = useState("");
  const [xacNhanMatKhau, setXacNhanMatKhau] =
    useState("");

  const requestLock = useRef(false);

  const loadVersion = useRef(0);

  const mounted = useRef(true);

  const chiNhanhQuanLy = danhSach.find(
    n => n.maTaiKhoan === user?.maTaiKhoan
  );

  function layLoi(error: unknown): string {
    if (axios.isAxiosError(error)) {
      if (error.response?.status === 401) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/login", { replace: true });

        return "Phiên đăng nhập đã hết hạn.";
      }

      const data = error.response?.data;

      if (typeof data?.message === "string")
        return data.message;

      if (data?.errors)
        return Object.values(data.errors)
          .flat()
          .join(" ");

      if (error.response?.status === 403)
        return "Bạn không có quyền thực hiện.";
    }

    return "Có lỗi xảy ra. Vui lòng thử lại.";
  }

  // ==========================================
  // TẢI THỐNG KÊ THÁNG
  // ==========================================

  async function taiThongKe(
    employees: NhanVien[],
    version: number
  ) {
    const today = homNay();

    const [year, month] = today.split("-");

    let ghiNhans: GhiNhan[] | null = null;

    try {
      const result = await api.get<GhiNhan[]>(
        "/HoSoNhanVien/ghi-nhan",
        {
          params: {
            nam: Number(year),
            thang: Number(month),
          },
        }
      );

      ghiNhans = result.data;

    } catch {
      // Không hiển thị số 0 giả khi API lỗi.
    }

    const result: Record<number, ThongKe> = {};

    // Tải theo nhóm nhỏ để tránh gửi quá nhiều
    // request đồng thời lên Backend.

    for (let i = 0; i < employees.length; i += 5) {

      if (!mounted.current ||
          version !== loadVersion.current)
        return;

      const group = employees.slice(i, i + 5);

      await Promise.all(group.map(async nv => {

        let gioCong: GioCongResponse | null = null;

        try {
          const response =
            await api.get<GioCongResponse>(
              `/HoSoNhanVien/${nv.maNhanVien}/cham-cong`,
              {
                params: {
                  cheDo: "thang",
                  ngay: today,
                },
              }
            );

          gioCong = response.data;

        } catch {
          // Vẫn hiển thị hồ sơ nếu thống kê lỗi.
        }

        const records = ghiNhans?.filter(
          g => g.maNhanVien === nv.maNhanVien
        );

        result[nv.maNhanVien] = {
          tongGio: gioCong?.tongGio ?? null,

          soCaDangLam:
            gioCong?.soCaDangLam ?? null,

          soCaCanXacMinh:
            gioCong?.soCaCanXacMinh ?? null,

          soKhenThuong: records
            ? records.filter(g =>
                g.loaiGhiNhan === "KhenThuong"
              ).length
            : null,

          soViPham: records
            ? records.filter(g =>
                g.loaiGhiNhan === "ViPham"
              ).length
            : null,

          soChoDuyet: records
            ? records.filter(g =>
                g.trangThai === "ChoDuyet"
              ).length
            : null,
        };
      }));

      if (mounted.current &&
          version === loadVersion.current) {
        setThongKe({ ...result });
      }
    }
  }

  // ==========================================
  // TẢI DANH SÁCH NHÂN VIÊN
  // ==========================================

  async function lamMoi() {
    const version = ++loadVersion.current;

    try {
      setDangTai(true);
      setLoi("");
      setThongKe({});

      let employees: NhanVien[];

      if (laChuQuan) {

        const [nv, cn, tk] = await Promise.all([
          api.get<NhanVien[]>("/NhanVien"),
          api.get<ChiNhanh[]>("/ChiNhanh"),
          api.get<TaiKhoan[]>("/Auth/tai-khoan"),
        ]);

        if (!mounted.current ||
            version !== loadVersion.current)
          return;

        employees = nv.data;

        setChiNhanhs(cn.data);
        setTaiKhoans(tk.data);

      } else {

        const response =
          await api.get<NhanVien[]>("/NhanVien");

        if (!mounted.current ||
            version !== loadVersion.current)
          return;

        employees = response.data;
      }

      setDanhSach(employees);

      setDangTai(false);

      void taiThongKe(employees, version);

    } catch (error) {
      if (version === loadVersion.current)
        setLoi(layLoi(error));

    } finally {
      if (mounted.current &&
          version === loadVersion.current)
        setDangTai(false);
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

  function doiTab(value: Tab) {
    if (dangLuu) return;

    setTab(value);
    setTuKhoa("");
    setLocChiNhanh("all");
    setLocVaiTro("all");
    setLocTrangThai("all");
    setLoi("");
    setThanhCong("");
  }

  // ==========================================
  // PHÂN QUYỀN
  // ==========================================

  function coTheThaoTac(nv: NhanVien) {
    if (nv.vaiTro === "ChuQuan")
      return false;

    if (laChuQuan)
      return true;

    return (
      nv.vaiTro === "NhanVien" &&
      nv.maTaiKhoan !== user?.maTaiKhoan
    );
  }

  // ==========================================
  // BỘ LỌC
  // ==========================================

  const keyword = boDau(tuKhoa.trim());

  const danhSachHienThi = danhSach.filter(n => {

    const dungTuKhoa = boDau([
      n.hoTen,
      n.tenDangNhap,
      n.soDienThoai || "",
      n.email || "",
      n.chucVu || "",
      n.tenChiNhanh,
      String(n.maNhanVien),
    ].join(" ")).includes(keyword);

    return dungTuKhoa &&
      (
        locChiNhanh === "all" ||
        String(n.maChiNhanh) === locChiNhanh
      ) &&
      (
        locVaiTro === "all" ||
        n.vaiTro === locVaiTro
      ) &&
      (
        locTrangThai === "all" ||
        (locTrangThai === "active" && n.trangThai) ||
        (locTrangThai === "inactive" && !n.trangThai)
      );
  });

  const taiKhoanHienThi = taiKhoans.filter(t => {

    const nv = danhSach.find(
      n => n.maTaiKhoan === t.maTaiKhoan
    );

    return boDau([
      t.tenDangNhap,
      tenVaiTro(t.vaiTro),
      nv?.hoTen || "",
      nv?.tenChiNhanh || "",
    ].join(" ")).includes(keyword) &&

      (
        locVaiTro === "all" ||
        t.vaiTro === locVaiTro
      ) &&

      (
        locChiNhanh === "all" ||
        String(nv?.maChiNhanh) === locChiNhanh
      ) &&

      (
        locTrangThai === "all" ||
        (locTrangThai === "active" && t.trangThai) ||
        (locTrangThai === "inactive" && !t.trangThai)
      );
  });

  // ==========================================
  // FORM THÊM VÀ SỬA
  // ==========================================

  function moFormThem() {
    setNhanVienDangSua(null);

    setForm({
      ...formMacDinh,

      maChiNhanh: laChuQuan
        ? ""
        : String(
            chiNhanhQuanLy?.maChiNhanh || ""
          ),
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

      if (form.matKhau.length < 6 ||
          new TextEncoder()
            .encode(form.matKhau).length > 72) {
        setLoiForm(
          "Mật khẩu cần ít nhất 6 ký tự và tối đa 72 byte."
        );
        return;
      }
    }

    requestLock.current = true;

    try {
      setDangLuu(true);
      setLoi("");
      setThanhCong("");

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

        await api.post(
          "/NhanVien/tao-kem-tai-khoan",
          {
            ...data,
            tenDangNhap: form.tenDangNhap.trim(),
            matKhau: form.matKhau,

            vaiTro: laChuQuan
              ? form.vaiTro : "NhanVien",
          }
        );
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

  // ==========================================
  // TRẠNG THÁI NHÂN VIÊN
  // ==========================================

  async function doiTrangThaiNhanVien(nv: NhanVien) {
    if (!coTheThaoTac(nv) ||
        requestLock.current)
      return;

    const moi = !nv.trangThai;

    if (!window.confirm(
      `${moi ? "Kích hoạt" : "Ngừng hoạt động"} ${nv.hoTen}?`
    )) return;

    requestLock.current = true;

    try {
      setDangLuu(true);
      setLoi("");
      setThanhCong("");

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

  // ==========================================
  // KHÓA TÀI KHOẢN
  // ==========================================

  async function doiTrangThaiTaiKhoan(tk: TaiKhoan) {
    if (!laChuQuan ||
        tk.vaiTro === "ChuQuan" ||
        requestLock.current)
      return;

    const moi = !tk.trangThai;

    if (!window.confirm(
      `${moi ? "Mở khóa" : "Khóa"} ${tk.tenDangNhap}?`
    )) return;

    requestLock.current = true;

    try {
      setDangLuu(true);
      setLoi("");
      setThanhCong("");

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

  // ==========================================
  // ĐẶT LẠI MẬT KHẨU
  // ==========================================

  function moDatLaiMatKhau(tk: TaiKhoan) {
    setTaiKhoanDatLai(tk);
    setMatKhauMoi("");
    setXacNhanMatKhau("");
    setLoiForm("");
  }

  async function datLaiMatKhau(
    e: FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    if (!laChuQuan ||
        !taiKhoanDatLai ||
        requestLock.current)
      return;

    setLoiForm("");

    if (matKhauMoi.length < 6 ||
        new TextEncoder()
          .encode(matKhauMoi).length > 72) {
      setLoiForm("Mật khẩu không hợp lệ.");
      return;
    }

    if (matKhauMoi !== xacNhanMatKhau) {
      setLoiForm("Mật khẩu xác nhận không khớp.");
      return;
    }

    requestLock.current = true;

    try {
      setDangLuu(true);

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

  // ==========================================
  // THỐNG KÊ
  // ==========================================

  const soHoatDong = danhSach.filter(
    n => n.trangThai
  ).length;

  const duThongKe = danhSach.every(n =>
    thongKe[n.maNhanVien]?.soChoDuyet != null
  );

  const soChoDuyet = Object.values(thongKe)
    .reduce(
      (sum, n) => sum + (n.soChoDuyet || 0),
      0
    );

  const soQuanLy = danhSach.filter(
    n => n.vaiTro === "QuanLyChiNhanh"
  ).length;

  const soTaiKhoanKhoa = taiKhoans.filter(
    t => !t.trangThai
  ).length;

  const stats = tab === "nhan-vien"
    ? [
        {
          label: "Tổng nhân viên",
          value: danhSach.length,
          icon: "users",
          color: "green",
        },
        {
          label: "Đang hoạt động",
          value: soHoatDong,
          icon: "check",
          color: "green",
        },
        {
          label: "Đề xuất chờ duyệt",
          value: duThongKe ? soChoDuyet : "—",
          icon: "award",
          color: "gold",
        },
        {
          label: "Quản lý chi nhánh",
          value: soQuanLy,
          icon: "users",
          color: "green",
        },
      ]
    : [
        {
          label: "Tổng tài khoản",
          value: taiKhoans.length,
          icon: "users",
          color: "green",
        },
        {
          label: "Đang hoạt động",
          value: taiKhoans.length - soTaiKhoanKhoa,
          icon: "check",
          color: "green",
        },
        {
          label: "Đã khóa",
          value: soTaiKhoanKhoa,
          icon: "lock",
          color: "gold",
        },
      ];

  return (
    <div className="rnv-page">

      

      <section className="rnv-hero">

        <div className="rnv-hero-content">
          <small>HUMAN RESOURCE MANAGEMENT</small>

          <h1>Quản trị nhân sự</h1>

          <p>
            Quản lý đội ngũ, theo dõi giờ công
            và phát triển nhân viên.
          </p>

          <span className="rnv-hero-label">
            ✦ {laChuQuan
              ? "Quản trị toàn chuỗi"
              : chiNhanhQuanLy?.tenChiNhanh ||
                "Quản lý chi nhánh"}
          </span>
        </div>

        <div className="rnv-hero-art" aria-hidden="true" />

      </section>

      <main className="rnv-main">

        {laChuQuan && (
          <div className="rnv-tabs">
            <button
              className={tab === "nhan-vien" ? "active" : ""}
              onClick={() => doiTab("nhan-vien")}
            >
              <Icon name="users" />
              Quản lý nhân viên
            </button>

            <button
              className={tab === "tai-khoan" ? "active" : ""}
              onClick={() => doiTab("tai-khoan")}
            >
              <Icon name="lock" />
              Quản lý tài khoản
            </button>
          </div>
        )}

        <section className="rnv-stats">

          {stats.map(s => (
            <article className="rnv-stat" key={s.label}>

              <div className={`rnv-stat-icon ${s.color}`}>
                <Icon name={s.icon} />
              </div>

              <div>
                <small>{s.label}</small>
                <strong>
                  {dangTai ? "—" : s.value}
                </strong>
              </div>

            </article>
          ))}

        </section>

        {loi && (
          <div className="rnv-alert error">
            {loi}
          </div>
        )}

        {thanhCong && (
          <div className="rnv-alert success">
            ✓ {thanhCong}
          </div>
        )}

        <section className="rnv-toolbar">

          <div>
            <small>NHÂN SỰ & VẬN HÀNH</small>

            <h2>
              {tab === "nhan-vien"
                ? "Đội ngũ nhân viên"
                : "Tài khoản hệ thống"}
            </h2>

            <p>
              {tab === "nhan-vien"
                ? `${danhSachHienThi.length} nhân viên`
                : `${taiKhoanHienThi.length} tài khoản`}
            </p>
          </div>

          <div className="rnv-actions">

            <button
              className="rnv-btn outline"
              disabled={dangTai || dangLuu}
              onClick={() => void lamMoi()}
            >
              <Icon name="refresh" />
              Làm mới
            </button>

            <button
              className="rnv-btn primary"
              disabled={dangLuu || dangTai}
              onClick={moFormThem}
            >
              <Icon name="plus" />
              Thêm nhân viên
            </button>

          </div>

        </section>

        <div className="rnv-filters">

          <div className="rnv-search">
            <Icon name="search" />

            <input
              value={tuKhoa}
              onChange={e =>
                setTuKhoa(e.target.value)
              }
              placeholder="Tìm tên, mã nhân viên, tài khoản..."
            />
          </div>

          {laChuQuan && (
            <select
              value={locChiNhanh}
              onChange={e =>
                setLocChiNhanh(e.target.value)
              }
            >
              <option value="all">
                Tất cả chi nhánh
              </option>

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
            onChange={e =>
              setLocVaiTro(e.target.value)
            }
          >
            <option value="all">Tất cả vai trò</option>
            <option value="NhanVien">Nhân viên</option>

            <option value="QuanLyChiNhanh">
              Quản lý chi nhánh
            </option>

            {laChuQuan && tab === "tai-khoan" && (
              <option value="ChuQuan">Chủ quán</option>
            )}
          </select>

          <select
            value={locTrangThai}
            onChange={e =>
              setLocTrangThai(e.target.value)
            }
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="active">Đang hoạt động</option>

            <option value="inactive">
              {tab === "nhan-vien"
                ? "Ngừng hoạt động"
                : "Đã khóa"}
            </option>
          </select>

        </div>

        {dangTai ? (

          <div className="rnv-empty">
            Đang tải dữ liệu nhân sự...
          </div>

        ) : tab === "nhan-vien" ? (

          <section className="rnv-card-grid">

            {danhSachHienThi.map(nv => {

              const tk = thongKe[nv.maNhanVien];

              return (
                <article
                  className="rnv-card"
                  key={nv.maNhanVien}
                >

                  <div className="rnv-card-top">

                    <small>
                      NV-{String(nv.maNhanVien).padStart(3, "0")}
                    </small>

                    <span className={
                      `rnv-status ${
                        nv.trangThai ? "active" : "inactive"
                      }`
                    }>
                      ● {nv.trangThai
                        ? "Đang hoạt động"
                        : "Ngừng hoạt động"}
                    </span>

                  </div>

                  <button
                    type="button"
                    className="rnv-person"
                    onClick={() => setNhanVienDangXem(nv)}
                  >

                    <div className={`rnv-avatar ${
                      nv.vaiTro === "QuanLyChiNhanh"
                        ? "manager" : ""
                    }`}>
                      {vietTat(nv.hoTen)}
                    </div>

                    <div>
                      <h3>{nv.hoTen}</h3>

                      <p>
                        {nv.chucVu ||
                          tenVaiTro(nv.vaiTro)}
                      </p>

                      <small>
                        {nv.tenChiNhanh}
                      </small>
                    </div>

                  </button>

                  <div className="rnv-card-metrics">

                    <div>
                      <small>Giờ công tháng</small>

                      <strong>
                        {tk?.tongGio != null
                          ? `${tk.tongGio.toLocaleString(
                              "vi-VN",
                              { maximumFractionDigits: 1 }
                            )}h`
                          : "—"}
                      </strong>
                    </div>

                    <div>
                      <small>Khen thưởng</small>

                      <strong>
                        {tk?.soKhenThuong ?? "—"}
                      </strong>
                    </div>

                    <div>
                      <small>Vi phạm</small>

                      <strong className="gold">
                        {tk?.soViPham ?? "—"}
                      </strong>
                    </div>

                  </div>

                  <div className="rnv-contact">

                    <span>
                      <Icon name="phone" />
                      {nv.soDienThoai || "Chưa cập nhật"}
                    </span>

                    <span>
                      <Icon name="mail" />
                      {nv.email || "Chưa cập nhật"}
                    </span>

                    <span>
                      <Icon name="clock" />
                      Vào làm: {ngayVN(nv.ngayVaoLam)}
                    </span>

                  </div>

                  <div className="rnv-card-account">

                    <div>
                      <small>Tài khoản</small>
                      <strong>{nv.tenDangNhap}</strong>
                    </div>

                    <span className={
                      nv.trangThaiTaiKhoan
                        ? "green-text" : "red-text"
                    }>
                      {nv.trangThaiTaiKhoan
                        ? "● Đăng nhập được"
                        : "● Đã khóa"}
                    </span>

                  </div>

                  {(tk?.soChoDuyet ?? 0) > 0 && (
                    <div className="rnv-notice">
                      <Icon name="award" />

                      {tk?.soChoDuyet}
                      {" "}đề xuất chờ xét duyệt
                    </div>
                  )}

                  {(tk?.soCaCanXacMinh ?? 0) > 0 && (
                    <div className="rnv-notice">
                      <Icon name="alert" />

                      {tk?.soCaCanXacMinh}
                      {" "}ca cần xác minh
                    </div>
                  )}

                  <div className="rnv-card-actions">

                    <button
                      className="rnv-profile-button"
                      onClick={() =>
                        setNhanVienDangXem(nv)
                      }
                    >
                      Xem hồ sơ nhân viên
                      <Icon name="arrow" />
                    </button>

                    {coTheThaoTac(nv) && (

                      <div className="rnv-actions">

                        <button
                          className="rnv-btn outline"
                          disabled={dangLuu}
                          onClick={() => moFormSua(nv)}
                        >
                          <Icon name="edit" />
                          Chỉnh sửa
                        </button>

                        <button
                          className={
                            `rnv-btn ${
                              nv.trangThai
                                ? "danger" : "outline"
                            }`
                          }
                          disabled={dangLuu}
                          onClick={() =>
                            void doiTrangThaiNhanVien(nv)
                          }
                        >
                          {nv.trangThai
                            ? "Ngừng"
                            : "Kích hoạt"}
                        </button>

                      </div>

                    )}

                  </div>

                </article>
              );
            })}

            {!danhSachHienThi.length && (
              <div className="rnv-empty">
                Không tìm thấy nhân viên phù hợp.
              </div>
            )}

          </section>

        ) : (

          <section className="rnv-card-grid">

            {taiKhoanHienThi.map(tk => {

              const nv = danhSach.find(n =>
                n.maTaiKhoan === tk.maTaiKhoan
              );

              return (
                <article
                  className="rnv-card"
                  key={tk.maTaiKhoan}
                >

                  <div className="rnv-card-top">
                    <small>TK-{tk.maTaiKhoan}</small>

                    <span className={
                      `rnv-status ${
                        tk.trangThai ? "active" : "inactive"
                      }`
                    }>
                      {tk.trangThai
                        ? "● Hoạt động"
                        : "● Đã khóa"}
                    </span>
                  </div>

                  <div className="rnv-person">

                    <div className="rnv-avatar">
                      {vietTat(tk.tenDangNhap)}
                    </div>

                    <div>
                      <h3>{tk.tenDangNhap}</h3>
                      <p>{tenVaiTro(tk.vaiTro)}</p>
                    </div>

                  </div>

                  <div className="rnv-contact">
                    <span>
                      Nhân viên: {nv?.hoTen || "—"}
                    </span>

                    <span>
                      {nv?.tenChiNhanh || "Toàn hệ thống"}
                    </span>
                  </div>

                  {tk.vaiTro !== "ChuQuan" && (
                    <div className="rnv-card-actions">

                      <button
                        className="rnv-btn outline"
                        disabled={dangLuu}
                        onClick={() => moDatLaiMatKhau(tk)}
                      >
                        <Icon name="lock" />
                        Đặt lại mật khẩu
                      </button>

                      <button
                        className="rnv-btn danger"
                        disabled={dangLuu}
                        onClick={() =>
                          void doiTrangThaiTaiKhoan(tk)
                        }
                      >
                        {tk.trangThai
                          ? "Khóa tài khoản"
                          : "Mở khóa tài khoản"}
                      </button>

                    </div>
                  )}

                </article>
              );
            })}

            {!taiKhoanHienThi.length && (
              <div className="rnv-empty">
                Không tìm thấy tài khoản.
              </div>
            )}

          </section>

        )}

      </main>

      {/* FORM NHÂN VIÊN */}

      {hienForm && (
        <div className="rnv-modal-overlay">

          <div
            className="rnv-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Thông tin nhân viên"
          >

            <div className="rnv-modal-header">
              <div>
                <small>HỒ SƠ NHÂN SỰ</small>
                <h2>
                  {nhanVienDangSua
                    ? "Chỉnh sửa nhân viên"
                    : "Thêm nhân viên mới"}
                </h2>
              </div>

              <button
                className="rnv-btn outline"
                disabled={dangLuu}
                onClick={dongForm}
              >
                ✕
              </button>
            </div>

            {loiForm && (
              <div className="rnv-alert error">
                {loiForm}
              </div>
            )}

            <form onSubmit={luuNhanVien}>

              <div className="rnv-form-grid">

                <label>
                  Họ và tên *
                  <input
                    value={form.hoTen}
                    required
                    maxLength={100}
                    disabled={dangLuu}
                    onChange={e =>
                      capNhatForm("hoTen", e.target.value)
                    }
                  />
                </label>

                <label>
                  Chức vụ
                  <input
                    value={form.chucVu}
                    maxLength={100}
                    disabled={dangLuu}
                    onChange={e =>
                      capNhatForm("chucVu", e.target.value)
                    }
                  />
                </label>

                <label>
                  Số điện thoại
                  <input
                    type="tel"
                    maxLength={20}
                    value={form.soDienThoai}
                    disabled={dangLuu}
                    onChange={e =>
                      capNhatForm("soDienThoai", e.target.value)
                    }
                  />
                </label>

                <label>
                  Email
                  <input
                    type="email"
                    value={form.email}
                    maxLength={100}
                    disabled={dangLuu}
                    onChange={e =>
                      capNhatForm("email", e.target.value)
                    }
                  />
                </label>

                <label>
                  Ngày vào làm
                  <input
                    type="date"
                    value={form.ngayVaoLam}
                    disabled={dangLuu}
                    onChange={e =>
                      capNhatForm("ngayVaoLam", e.target.value)
                    }
                  />
                </label>

                {laChuQuan && (

                  <label>
                    Chi nhánh *

                    <select
                      value={form.maChiNhanh}
                      required
                      disabled={dangLuu}
                      onChange={e =>
                        capNhatForm(
                          "maChiNhanh",
                          e.target.value
                        )
                      }
                    >
                      <option value="">
                        -- Chọn chi nhánh --
                      </option>

                      {chiNhanhs.filter(c =>
                        c.trangThai ||
                        c.maChiNhanh ===
                          nhanVienDangSua?.maChiNhanh
                      ).map(c => (
                        <option
                          key={c.maChiNhanh}
                          value={c.maChiNhanh}
                        >
                          {c.tenChiNhanh}
                        </option>
                      ))}

                    </select>

                  </label>

                )}

              </div>

              {!nhanVienDangSua && (

                <>

                  <h3>Thông tin đăng nhập</h3>

                  <div className="rnv-form-grid">

                    <label>
                      Tên đăng nhập *

                      <input
                        required
                        value={form.tenDangNhap}
                        disabled={dangLuu}
                        autoComplete="off"
                        onChange={e =>
                          capNhatForm(
                            "tenDangNhap",
                            e.target.value
                          )
                        }
                      />
                    </label>

                    <label>
                      Mật khẩu *

                      <input
                        type="password"
                        required
                        minLength={6}
                        maxLength={72}
                        value={form.matKhau}
                        disabled={dangLuu}
                        autoComplete="new-password"
                        onChange={e =>
                          capNhatForm(
                            "matKhau",
                            e.target.value
                          )
                        }
                      />
                    </label>

                    {laChuQuan && (
                      <label>
                        Vai trò

                        <select
                          value={form.vaiTro}
                          disabled={dangLuu}
                          onChange={e =>
                            capNhatForm(
                              "vaiTro",
                              e.target.value
                            )
                          }
                        >
                          <option value="NhanVien">
                            Nhân viên
                          </option>

                          <option value="QuanLyChiNhanh">
                            Quản lý chi nhánh
                          </option>
                        </select>
                      </label>
                    )}

                  </div>

                </>
              )}

              <div className="rnv-form-actions">

                <button
                  type="button"
                  className="rnv-btn outline"
                  disabled={dangLuu}
                  onClick={dongForm}
                >
                  Hủy
                </button>

                <button
                  type="submit"
                  className="rnv-btn primary"
                  disabled={dangLuu}
                >
                  {dangLuu ? "Đang lưu..." : "✓ Lưu nhân viên"}
                </button>

              </div>

            </form>

          </div>

        </div>
      )}

      {/* ĐẶT LẠI MẬT KHẨU */}

      {taiKhoanDatLai && (

        <div className="rnv-modal-overlay">

          <div
            className="rnv-modal small"
            role="dialog"
            aria-modal="true"
            aria-label="Đặt lại mật khẩu"
          >

            <h2>Đặt lại mật khẩu</h2>

            <p>{taiKhoanDatLai.tenDangNhap}</p>

            {loiForm && (
              <div className="rnv-alert error">
                {loiForm}
              </div>
            )}

            <form onSubmit={datLaiMatKhau}>

              <label>
                Mật khẩu mới

                <input
                  type="password"
                  required
                  minLength={6}
                  maxLength={72}
                  value={matKhauMoi}
                  disabled={dangLuu}
                  autoComplete="new-password"
                  onChange={e =>
                    setMatKhauMoi(e.target.value)
                  }
                />
              </label>

              <label>
                Xác nhận mật khẩu

                <input
                  type="password"
                  required
                  minLength={6}
                  maxLength={72}
                  value={xacNhanMatKhau}
                  disabled={dangLuu}
                  autoComplete="new-password"
                  onChange={e =>
                    setXacNhanMatKhau(e.target.value)
                  }
                />
              </label>

              <div className="rnv-form-actions">

                <button
                  type="button"
                  className="rnv-btn outline"
                  disabled={dangLuu}
                  onClick={() => {
                    setTaiKhoanDatLai(null);
                    setMatKhauMoi("");
                    setXacNhanMatKhau("");
                  }}
                >
                  Hủy
                </button>

                <button
                  type="submit"
                  className="rnv-btn primary"
                  disabled={dangLuu}
                >
                  {dangLuu ? "Đang lưu..." : "Xác nhận"}
                </button>

              </div>

            </form>

          </div>

        </div>

      )}

      {nhanVienDangXem && (
        <HoSoNhanVien
          key={nhanVienDangXem.maNhanVien}
          nhanVien={nhanVienDangXem}
          laChuQuan={laChuQuan}
          maTaiKhoanHienTai={user?.maTaiKhoan}
          onClose={() => {
            setNhanVienDangXem(null);
            void lamMoi();
          }}
        />
      )}

      <footer className="rnv-footer">
        <strong>RestoRevenue AI</strong>
        <span>Hệ thống quản trị nhà hàng thông minh</span>
      </footer>

    </div>
  );
}
