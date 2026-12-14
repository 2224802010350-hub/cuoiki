
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import api from "../services/api";
import "./VanDePage.css";

type Tab = "van-de" | "phan-anh" | "lich-su";
type LoaiBaoCao = "van-de" | "phan-anh";

type User = {
  maTaiKhoan: number;
  tenDangNhap: string;
  vaiTro: string;
};

type Ban = {
  maBan: number;
  tenBan: string;
  trangThai: string;
};

type ThongTin = {
  maNhanVien: number;
  hoTenNhanVien: string;
  maChiNhanh: number;
  tenChiNhanh: string;
  thoiGianHienTai: string;
  danhSachBan: Ban[];
};

type BaoCaoGoc = {
  maChiNhanh: number;
  maNhanVien?: number | null;
  hoTenNhanVien?: string;
  tenChiNhanh?: string;
  maBan?: number | null;
  tenBan?: string | null;
  thoiGian: string;
  thoiGianBatDau?: string | null;
  thoiGianKetThuc?: string | null;
  huongXuLy: string | null;
  trangThai: string;
};

type VanDe = BaoCaoGoc & {
  maVanDe: number;
  loaiVanDe: string;
  moTa: string;
};

type PhanAnh = BaoCaoGoc & {
  maPhanAnh: number;
  loaiPhanAnh: string;
  noiDung: string;
  mucDanhGia: number | null;
};

type BaoCao = BaoCaoGoc & {
  id: number;
  key: string;
  nhom: LoaiBaoCao;
  loai: string;
  noiDung: string;
  mucDanhGia?: number | null;
};

const loaiVanDeList = [
  { ten: "Thiết bị", icon: "⚙️" },
  { ten: "Nguyên liệu", icon: "🥬" },
  { ten: "Nhân sự", icon: "👥" },
  { ten: "Phục vụ", icon: "🍽️" },
  { ten: "Vệ sinh", icon: "🧹" },
  { ten: "Thanh toán", icon: "💳" },
  { ten: "An toàn thực phẩm", icon: "🛡️" },
  { ten: "Khác", icon: "▤" },
];

const loaiPhanAnhList = [
  { ten: "Chất lượng món ăn", icon: "🍱" },
  { ten: "Thái độ phục vụ", icon: "👤" },
  { ten: "Thời gian chờ", icon: "⏱️" },
  { ten: "Giá cả", icon: "💰" },
  { ten: "Vệ sinh", icon: "🧹" },
  { ten: "Không gian nhà hàng", icon: "🏠" },
  { ten: "Khen ngợi", icon: "⭐" },
  { ten: "Khác", icon: "▤" },
];

const trangThaiList = [
  { id: "Moi", ten: "Chờ tiếp nhận" },
  { id: "DangXuLy", ten: "Đang xử lý" },
  { id: "DaXuLy", ten: "Đã xử lý" },
];

function tenTrangThai(value: string) {
  return trangThaiList.find(
    x => x.id === value
  )?.ten || value;
}

function mauTrangThai(value: string) {
  if (value === "DaXuLy") return "success";
  if (value === "DangXuLy") return "processing";
  return "warning";
}

function gioVietNam(timestamp = Date.now()) {
  return new Date(timestamp + 7 * 3600000)
    .toISOString()
    .slice(0, 16);
}

function docThoiGian(value: string) {
  const coMuiGio =
    /(?:Z|[+-]\d{2}:\d{2})$/i.test(value);

  return new Date(
    coMuiGio ? value : `${value}+07:00`
  );
}

function dinhDangNgay(value?: string | null) {
  if (!value) return "Chưa xác định";

  const date = docThoiGian(value);

  if (!Number.isFinite(date.getTime()))
    return "Chưa xác định";

  return date.toLocaleString("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
  });
}

function hienThiBan(item: BaoCaoGoc) {
  if (item.tenBan) return item.tenBan;

  if (item.maBan != null)
    return `Bàn #${item.maBan}`;

  return item.thoiGianBatDau
    ? "Không thuộc bàn"
    : "Chưa xác định";
}

function chuanHoa(value: string) {
  return value.toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .trim();
}

function layLoi(error: unknown) {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data;

    if (typeof data?.message === "string")
      return data.message;

    if (data?.errors)
      return Object.values(data.errors)
        .flat().join(" ");

    if (error.response?.status === 403)
      return "Bạn không có quyền thực hiện thao tác.";

    if (error.response?.status === 401)
      return "Phiên đăng nhập đã hết hạn.";
  }

  return "Có lỗi xảy ra. Vui lòng thử lại.";
}

function TableIcon({ serving = false }: {
  serving?: boolean;
}) {
  return (
    <svg viewBox="0 0 100 80" aria-hidden="true">
      <g fill="#c4a16b">
        <rect x="36" y="1" width="28" height="18" rx="5" />
        <rect x="36" y="61" width="28" height="18" rx="5" />
        <rect x="1" y="29" width="18" height="25" rx="5" />
        <rect x="81" y="29" width="18" height="25" rx="5" />
      </g>
      <rect
        x="17" y="16"
        width="66" height="49" rx="9"
        fill={serving ? "#bd9342" : "#397c52"}
      />
      <circle cx="50" cy="40" r="16" fill="#fff8e8" />
      <circle cx="50" cy="40" r="11"
        fill="none" stroke="#d3c29c" />
    </svg>
  );
}

export default function VanDePage() {
  const navigate = useNavigate();

  const requestLock = useRef(false);
  const historyLock = useRef(false);
  const serverOffset = useRef(0);

  const [user] = useState<User | null>(() => {
    try {
      return JSON.parse(
        localStorage.getItem("user") || "null"
      );
    } catch {
      return null;
    }
  });

  const laQuanLy =
    user?.vaiTro === "QuanLyChiNhanh";

  const [tab, setTab] = useState<Tab>(
    laQuanLy ? "lich-su" : "van-de"
  );

  const [thongTin, setThongTin] =
    useState<ThongTin | null>(null);

  const [baoCaos, setBaoCaos] =
    useState<BaoCao[]>([]);

  const [loading, setLoading] = useState(true);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [daTaiLichSu, setDaTaiLichSu] = useState(false);
  const [saving, setSaving] = useState(false);

  const [loi, setLoi] = useState("");
  const [loiLichSu, setLoiLichSu] = useState("");
  const [thongBao, setThongBao] = useState("");

  const [loaiVanDe, setLoaiVanDe] = useState("Thiết bị");
  const [loaiPhanAnh, setLoaiPhanAnh] =
    useState("Chất lượng món ăn");

  const [moTa, setMoTa] = useState("");
  const [noiDung, setNoiDung] = useState("");
  const [mucDanhGia, setMucDanhGia] = useState(0);

  const [maBan, setMaBan] = useState("");
  const [batDau, setBatDau] =
    useState(gioVietNam(Date.now() - 15 * 60000));
  const [ketThuc, setKetThuc] =
    useState(gioVietNam());

  const [locLoai, setLocLoai] = useState("all");
  const [locTrangThai, setLocTrangThai] = useState("all");
  const [locBan, setLocBan] = useState("all");
  const [locNgay, setLocNgay] = useState("");
  const [tuKhoa, setTuKhoa] = useState("");

  const [xemChiTiet, setXemChiTiet] =
    useState<string | null>(null);

  const [dangXuLy, setDangXuLy] =
    useState<BaoCao | null>(null);

  const [huongXuLy, setHuongXuLy] = useState("");
  const [trangThaiXuLy, setTrangThaiXuLy] =
    useState("DangXuLy");

  const [loiXuLy, setLoiXuLy] = useState("");

  const [capNhatLuc, setCapNhatLuc] =
    useState<number | null>(null);

  const isVanDe = tab === "van-de";
  const maChiNhanh = thongTin?.maChiNhanh || 0;
  const danhSachBan = thongTin?.danhSachBan || [];

  const biKhoa = loading || saving || !thongTin;

  const loaiDangChon =
    isVanDe ? loaiVanDe : loaiPhanAnh;

  const noiDungDangNhap =
    isVanDe ? moTa : noiDung;

  const banDangChon = danhSachBan.find(
    b => String(b.maBan) === maBan
  );

  // ==========================================
  // THỜI GIAN
  // ==========================================

  function gioHienTai() {
    return Date.now() + serverOffset.current;
  }

  function chonKhungGio(phut: number) {
    const now = gioHienTai();

    setBatDau(gioVietNam(now - phut * 60000));
    setKetThuc(gioVietNam(now));
  }

  function xuLyHetPhien(error: unknown) {
    if (axios.isAxiosError(error) &&
        error.response?.status === 401) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      navigate("/login", { replace: true });
      return true;
    }

    return false;
  }

  // ==========================================
  // TẢI LỊCH SỬ
  // ==========================================

  async function taiLichSu(
    chiNhanh: number,
    imLang = false
  ) {
    if (historyLock.current) return;

    historyLock.current = true;

    try {
      if (!imLang) setLoadingHistory(true);

      setLoiLichSu("");

      const duongDan = laQuanLy
        ? `chi-nhanh/${chiNhanh}`
        : "cua-toi";

      const [vd, pa] = await Promise.all([
        api.get<VanDe[]>(`/VanDe/${duongDan}`),

        api.get<PhanAnh[]>(
          `/PhanAnhKhachHang/${duongDan}`
        ),
      ]);

      if (!Array.isArray(vd.data) ||
          !Array.isArray(pa.data))
        throw new Error("Dữ liệu không hợp lệ.");

      const vanDes: BaoCao[] = vd.data.map(v => ({
        ...v,
        id: v.maVanDe,
        key: `VD-${v.maVanDe}`,
        nhom: "van-de",
        loai: v.loaiVanDe,
        noiDung: v.moTa,
      }));

      const phanAnhs: BaoCao[] = pa.data.map(p => ({
        ...p,
        id: p.maPhanAnh,
        key: `PA-${p.maPhanAnh}`,
        nhom: "phan-anh",
        loai: p.loaiPhanAnh,
      }));

      setBaoCaos(
        [...vanDes, ...phanAnhs].sort(
          (a, b) =>
            docThoiGian(b.thoiGian).getTime() -
            docThoiGian(a.thoiGian).getTime()
        )
      );

      setDaTaiLichSu(true);
      setCapNhatLuc(Date.now());

    } catch (error) {
      if (!xuLyHetPhien(error)) {
        setLoiLichSu(
          "Không thể cập nhật lịch sử. " + layLoi(error)
        );
      }
    } finally {
      historyLock.current = false;
      setLoadingHistory(false);
    }
  }

  // ==========================================
  // KHỞI TẠO TRANG
  // ==========================================

  async function khoiTao() {
    try {
      setLoading(true);
      setLoi("");

      if (!user) {
        navigate("/login", { replace: true });
        return;
      }

      const response = await api.get<ThongTin>(
        "/VanDe/thong-tin-ghi-nhan"
      );

      const data = response.data;

      if (!data.maChiNhanh ||
          !Array.isArray(data.danhSachBan))
        throw new Error("Thông tin chi nhánh không hợp lệ.");

      setThongTin(data);

      const serverTime = docThoiGian(
        data.thoiGianHienTai
      ).getTime();

      serverOffset.current =
        Number.isFinite(serverTime)
          ? serverTime - Date.now()
          : 0;

      chonKhungGio(15);

      await taiLichSu(data.maChiNhanh);

    } catch (error) {
      if (!xuLyHetPhien(error))
        setLoi(layLoi(error));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void khoiTao();
  }, []);

  // Tự cập nhật phản hồi khi đang xem lịch sử.
  // Không làm mới khi quản lý đang sửa báo cáo.

  useEffect(() => {
    if (
      tab !== "lich-su" ||
      !maChiNhanh ||
      loading ||
      saving ||
      dangXuLy
    ) return;

    const capNhat = () => {
      if (document.visibilityState === "visible" &&
          !requestLock.current) {
        void taiLichSu(maChiNhanh, true);
      }
    };

    const timer = window.setInterval(
      capNhat, 30000
    );

    window.addEventListener("focus", capNhat);

    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", capNhat);
    };
  }, [tab, maChiNhanh, loading, saving, dangXuLy]);

  // ==========================================
  // CHUYỂN TAB
  // ==========================================

  function doiTab(value: Tab) {
    if (saving || dangXuLy || tab === value)
      return;

    setTab(value);
    setLoi("");
    setThongBao("");

    // Giữ nội dung đang nhập khi chuyển tab.

    if (value === "lich-su" && maChiNhanh) {
      void taiLichSu(maChiNhanh);
    }
  }

  // ==========================================
  // GỬI BÁO CÁO
  // ==========================================

  async function ghiNhan() {
    if (biKhoa ||
        requestLock.current ||
        tab === "lich-su")
      return;

    setLoi("");
    setThongBao("");

    if (!noiDungDangNhap.trim()) {
      setLoi("Vui lòng nhập nội dung báo cáo.");
      return;
    }

    if (noiDungDangNhap.trim().length > 1000) {
      setLoi("Nội dung không được quá 1000 ký tự.");
      return;
    }

    if (maBan && !banDangChon) {
      setLoi("Bàn đã chọn không hợp lệ.");
      return;
    }

    if (!batDau || !ketThuc) {
      setLoi("Vui lòng chọn đầy đủ khung giờ.");
      return;
    }

    if (ketThuc < batDau) {
      setLoi("Giờ kết thúc không được trước giờ bắt đầu.");
      return;
    }

    if (ketThuc > gioVietNam(gioHienTai())) {
      setLoi("Không được chọn thời gian trong tương lai.");
      return;
    }

    requestLock.current = true;

    try {
      setSaving(true);

      const payload = {
        maBan: maBan ? Number(maBan) : null,
        thoiGianBatDau: `${batDau}:00`,
        thoiGianKetThuc: `${ketThuc}:00`,
      };

      const response = isVanDe
        ? await api.post("/VanDe", {
            ...payload,
            loaiVanDe,
            moTa: moTa.trim(),
          })

        : await api.post(
            `/PhanAnhKhachHang/chi-nhanh/${maChiNhanh}`,
            {
              ...payload,
              loaiPhanAnh,
              noiDung: noiDung.trim(),
              mucDanhGia: mucDanhGia || null,
            }
          );

      setThongBao(
        response.data.message ||
        "Gửi báo cáo thành công."
      );

      if (isVanDe) {
        setMoTa("");
      } else {
        setNoiDung("");
        setMucDanhGia(0);
      }

      setMaBan("");
      chonKhungGio(15);

      // Tự chuyển sang lịch sử báo cáo

      setLocLoai("all");
      setLocTrangThai("all");
      setLocBan("all");
      setLocNgay("");
      setTuKhoa("");

      setTab("lich-su");
      setXemChiTiet(null);

      await taiLichSu(maChiNhanh);

      window.scrollTo({
        top: 0,
        behavior: "smooth",
      });

    } catch (error) {
      if (!xuLyHetPhien(error))
        setLoi(layLoi(error));
    } finally {
      requestLock.current = false;
      setSaving(false);
    }
  }

  // ==========================================
  // QUẢN LÝ MỞ PHẢN HỒI
  // ==========================================

  function moXuLy(item: BaoCao) {
    if (!laQuanLy || saving) return;

    setDangXuLy(item);
    setHuongXuLy(item.huongXuLy || "");
    setLoiXuLy("");

    setTrangThaiXuLy(
      item.trangThai === "DaXuLy"
        ? "DaXuLy"
        : "DangXuLy"
    );
  }

  async function luuXuLy() {
    if (!laQuanLy ||
        !dangXuLy ||
        saving ||
        requestLock.current)
      return;

    if (!huongXuLy.trim()) {
      setLoiXuLy("Vui lòng nhập nội dung phản hồi.");
      return;
    }

    if (huongXuLy.trim().length > 1000) {
      setLoiXuLy("Phản hồi không được quá 1000 ký tự.");
      return;
    }

    requestLock.current = true;

    try {
      setSaving(true);
      setLoiXuLy("");

      const controller =
        dangXuLy.nhom === "van-de"
          ? "VanDe"
          : "PhanAnhKhachHang";

      await api.patch(
        `/${controller}/${dangXuLy.id}/xu-ly`,
        {
          huongXuLy: huongXuLy.trim(),
          trangThai: trangThaiXuLy,
        }
      );

      // Cập nhật ngay dữ liệu trên giao diện.

      setBaoCaos(cu => cu.map(item =>
        item.key === dangXuLy.key
          ? {
              ...item,
              huongXuLy: huongXuLy.trim(),
              trangThai: trangThaiXuLy,
            }
          : item
      ));

      setDangXuLy(null);
      setThongBao("Đã gửi phản hồi xử lý báo cáo.");

      await taiLichSu(maChiNhanh);

    } catch (error) {
      if (!xuLyHetPhien(error))
        setLoiXuLy(layLoi(error));
    } finally {
      requestLock.current = false;
      setSaving(false);
    }
  }

  // ==========================================
  // THỐNG KÊ
  // ==========================================

  const soMoi = baoCaos.filter(
    x => x.trangThai === "Moi"
  ).length;

  const soDangXuLy = baoCaos.filter(
    x => x.trangThai === "DangXuLy"
  ).length;

  const soDaXuLy = baoCaos.filter(
    x => x.trangThai === "DaXuLy"
  ).length;

  const soCoPhanHoi = baoCaos.filter(
    x => !!x.huongXuLy?.trim()
  ).length;

  const danhSachDanhGia = baoCaos.filter(
    x => x.nhom === "phan-anh" &&
         x.mucDanhGia != null &&
         x.mucDanhGia >= 1 &&
         x.mucDanhGia <= 5
  );

  const danhGiaTrungBinh = danhSachDanhGia.length
    ? danhSachDanhGia.reduce(
        (sum, item) => sum + (item.mucDanhGia || 0),
        0
      ) / danhSachDanhGia.length
    : null;

  // ==========================================
  // BỘ LỌC
  // ==========================================

  const danhSachLoc = baoCaos.filter(item => {
    const dungLoai =
      locLoai === "all" ||
      item.nhom === locLoai;

    const dungTrangThai =
      locTrangThai === "all" ||
      item.trangThai === locTrangThai;

    const dungBan =
      locBan === "all" ||
      (locBan === "none"
        ? item.maBan == null
        : String(item.maBan) === locBan);

    const dungNgay =
      !locNgay ||
      (
        !!item.thoiGianBatDau &&
        !!item.thoiGianKetThuc &&
        item.thoiGianBatDau.slice(0, 10) <= locNgay &&
        item.thoiGianKetThuc.slice(0, 10) >= locNgay
      );

    const dungTuKhoa = chuanHoa([
      item.loai,
      item.noiDung,
      item.huongXuLy || "",
      item.hoTenNhanVien || "",
      hienThiBan(item),
      item.key,
    ].join(" ")).includes(chuanHoa(tuKhoa));

    return dungLoai &&
           dungTrangThai &&
           dungBan &&
           dungNgay &&
           dungTuKhoa;
  });

  const chiTiet = baoCaos.find(
    item => item.key === xemChiTiet
  );

  const soPhut = batDau && ketThuc
    ? Math.round(
        (
          docThoiGian(ketThuc + ":00").getTime() -
          docThoiGian(batDau + ":00").getTime()
        ) / 60000
      )
    : 0;

  // ==========================================
  // GIAO DIỆN
  // ==========================================

  return (
    <div className="vd-page">

      <header className="vd-header">
        <div className="vd-brand">
          <div className="vd-brand-icon">
            <svg viewBox="0 0 24 24" fill="none"
              stroke="currentColor" strokeWidth="1.7">
              <path d="M6 13a4 4 0 0 1-1-8 5 5 0 0 1 9-2 4.5 4.5 0 0 1 4 8.5L17 21H7L6 13Z" />
              <path d="M7 17h10M10 11v3M14 11v3" />
            </svg>
          </div>
          <div>
            <strong>RestoRevenue <span>AI</span></strong>
            <small>Bún đậu Hà Nội Phố</small>
          </div>
        </div>

        <button
          className="vd-back"
          disabled={saving}
          onClick={() => {
            if ((moTa.trim() || noiDung.trim()) &&
                !window.confirm("Còn báo cáo chưa gửi. Bạn muốn rời trang?"))
              return;

            navigate("/dashboard");
          }}
        >
          ← Dashboard
        </button>
      </header>

      <section className="vd-hero">
        <div className="vd-hero-photo" />

        <div className="vd-hero-content">
          <small className="vd-eyebrow">
            CHẤT LƯỢNG VẬN HÀNH
          </small>

          <h1>Vấn đề & phản ánh</h1>

          <p>
            Ghi nhận sự cố, lắng nghe khách hàng
            và theo dõi kết quả xử lý.
          </p>

          <span className="vd-hero-tag">
            ✦ {thongTin?.tenChiNhanh || "Không gian nhà hàng"}
          </span>
        </div>
      </section>

      <main className="vd-main">

        {/* BA TAB */}

        <div className="vd-tabs">
          {([
            {
              id: "van-de",
              icon: "⚠",
              title: "Vấn đề phát sinh",
              sub: "Báo cáo sự cố vận hành",
            },
            {
              id: "phan-anh",
              icon: "☆",
              title: "Phản ánh khách hàng",
              sub: "Ý kiến và đánh giá",
            },
            {
              id: "lich-su",
              icon: "▤",
              title: laQuanLy
                ? "Quản lý báo cáo"
                : "Báo cáo của tôi",
              sub: "Lịch sử và phản hồi",
            },
          ] as {
            id: Tab;
            icon: string;
            title: string;
            sub: string;
          }[]).map(item => (
            <button
              key={item.id}
              className={tab === item.id ? "active" : ""}
              disabled={saving}
              onClick={() => doiTab(item.id)}
            >
              <span className="vd-tab-icon">
                {item.icon}
              </span>
              <div>
                <strong>{item.title}</strong>
                <small>{item.sub}</small>
              </div>
            </button>
          ))}
        </div>

        {loi && (
          <div className="vd-alert-error" role="alert">
            {loi}
          </div>
        )}

        {thongBao && (
          <div className="vd-alert-success" role="status">
            ✓ {thongBao}
          </div>
        )}

        {loading ? (
          <div className="vd-panel vd-empty">
            Đang tải dữ liệu...
          </div>
        ) : !thongTin ? (
          <div className="vd-panel vd-empty">
            <h3>Chưa tải được thông tin nhân viên</h3>
            <button
              className="vd-btn vd-btn-primary"
              onClick={() => void khoiTao()}
            >
              Thử lại
            </button>
          </div>
        ) : tab !== "lich-su" ? (

          /* ====================================
             GIAO DIỆN GỬI BÁO CÁO
          ==================================== */

          <div className="vd-report-layout">

            <section className="vd-panel">

              <div className="vd-section-heading">
                <div>
                  <small className="vd-eyebrow">
                    TẠO BÁO CÁO MỚI
                  </small>
                  <h2>
                    {isVanDe
                      ? "Ghi nhận vấn đề"
                      : "Ghi nhận phản ánh"}
                  </h2>
                  <p>Điền đầy đủ thông tin sự việc.</p>
                </div>

                <span className="vd-new-icon">
                  {isVanDe ? "⚠" : "☆"}
                </span>
              </div>

              {/* BƯỚC 1 */}

              <div className="vd-form-section">
                <div className="vd-step-heading">
                  <span>01</span>
                  <h3>Loại báo cáo</h3>
                </div>

                <div className="vd-type-grid">
                  {(isVanDe
                    ? loaiVanDeList
                    : loaiPhanAnhList
                  ).map(item => (
                    <button
                      key={item.ten}
                      className={`vd-type-card ${
                        loaiDangChon === item.ten
                          ? "active" : ""
                      }`}
                      disabled={biKhoa}
                      aria-pressed={loaiDangChon === item.ten}
                      onClick={() =>
                        isVanDe
                          ? setLoaiVanDe(item.ten)
                          : setLoaiPhanAnh(item.ten)
                      }
                    >
                      <span className="vd-type-icon">
                        {item.icon}
                      </span>
                      <strong>{item.ten}</strong>

                      {loaiDangChon === item.ten && (
                        <i className="vd-selected">✓</i>
                      )}
                    </button>
                  ))}
                </div>
              </div>

              {/* BƯỚC 2 */}

              <div className="vd-form-section">
                <div className="vd-step-heading">
                  <span>02</span>
                  <h3>Vị trí xảy ra sự việc</h3>
                </div>

                <p className="vd-field-hint">
                  Chọn bàn liên quan đến báo cáo.
                </p>

                <div className="vd-table-grid">
                  <button
                    className={`vd-table-choice ${
                      !maBan ? "active" : ""
                    }`}
                    aria-pressed={!maBan}
                    disabled={biKhoa}
                    onClick={() => setMaBan("")}
                  >
                    <div className="vd-table-symbol">⌂</div>
                    <strong>Không thuộc bàn</strong>
                    <small>Vấn đề chung</small>
                  </button>

                  {danhSachBan.map(ban => (
                    <button
                      key={ban.maBan}
                      className={`vd-table-choice ${
                        maBan === String(ban.maBan)
                          ? "active" : ""
                      }`}
                      aria-pressed={
                        maBan === String(ban.maBan)
                      }
                      disabled={biKhoa}
                      onClick={() =>
                        setMaBan(String(ban.maBan))
                      }
                    >
                      <div className="vd-table-symbol">
                        <TableIcon serving={
                          ban.trangThai === "DangPhucVu"
                        } />
                      </div>

                      <strong>{ban.tenBan}</strong>

                      <small>
                        {ban.trangThai === "Trong"
                          ? "Bàn trống"
                          : ban.trangThai === "DangPhucVu"
                            ? "Đang phục vụ"
                            : "Không khả dụng"}
                      </small>
                    </button>
                  ))}
                </div>
              </div>

              {/* BƯỚC 3 */}

              <div className="vd-form-section">

                <div className="vd-step-heading">
                  <span>03</span>
                  <h3>Khung giờ xảy ra</h3>
                </div>

                <div className="vd-quick-times">
                  {[0, 15, 30, 60].map(phut => (
                    <button
                      key={phut}
                      disabled={biKhoa}
                      onClick={() => chonKhungGio(phut)}
                    >
                      {phut === 0
                        ? "Vừa xảy ra"
                        : `${phut} phút gần đây`}
                    </button>
                  ))}
                </div>

                <div className="vd-time-grid">
                  <div className="vd-field">
                    <label htmlFor="vd-start">
                      Từ ngày, giờ *
                    </label>
                    <input
                      id="vd-start"
                      type="datetime-local"
                      value={batDau}
                      disabled={biKhoa}
                      onChange={e => setBatDau(e.target.value)}
                    />
                  </div>

                  <div className="vd-field">
                    <label htmlFor="vd-end">
                      Đến ngày, giờ *
                    </label>
                    <input
                      id="vd-end"
                      type="datetime-local"
                      value={ketThuc}
                      disabled={biKhoa}
                      onChange={e => setKetThuc(e.target.value)}
                    />
                  </div>
                </div>

                {batDau && ketThuc && (
                  soPhut >= 0 && Number.isFinite(soPhut)
                    ? <div className="vd-duration-info">
                        ◷ Khung thời gian:
                        <strong>
                          {soPhut === 0
                            ? "Một thời điểm"
                            : `${soPhut} phút`}
                        </strong>
                      </div>
                    : <div className="vd-alert-error">
                        Khung thời gian không hợp lệ.
                      </div>
                )}
              </div>

              {/* BƯỚC 4 */}

              <div className="vd-form-section">

                <div className="vd-step-heading">
                  <span>04</span>
                  <h3>Nội dung chi tiết</h3>
                </div>

                <div className="vd-field">
                  <label htmlFor="vd-content">
                    Nội dung báo cáo *
                  </label>

                  <textarea
                    id="vd-content"
                    rows={5}
                    value={noiDungDangNhap}
                    maxLength={1000}
                    disabled={biKhoa}
                    placeholder={
                      isVanDe
                        ? "Mô tả chi tiết vấn đề phát sinh..."
                        : "Ghi lại ý kiến của khách hàng..."
                    }
                    onChange={e =>
                      isVanDe
                        ? setMoTa(e.target.value)
                        : setNoiDung(e.target.value)
                    }
                  />

                  <small className="vd-counter">
                    {noiDungDangNhap.length}/1000
                  </small>
                </div>

                {!isVanDe && (
                  <div className="vd-field">
                    <label>Mức đánh giá của khách hàng</label>

                    <div className="vd-stars">
                      {[1, 2, 3, 4, 5].map(star => (
                        <button
                          key={star}
                          className={
                            star <= mucDanhGia ? "selected" : ""
                          }
                          aria-label={`${star} sao`}
                          disabled={biKhoa}
                          onClick={() => setMucDanhGia(star)}
                        >
                          ★
                        </button>
                      ))}

                      <span>
                        {mucDanhGia
                          ? `${mucDanhGia}/5 sao`
                          : "Chưa đánh giá"}
                      </span>

                      {mucDanhGia > 0 && (
                        <button
                          className="vd-clear-rating"
                          disabled={biKhoa}
                          onClick={() => setMucDanhGia(0)}
                        >
                          Bỏ chọn
                        </button>
                      )}
                    </div>
                  </div>
                )}

              </div>

              <div className="vd-actions">
                <button
                  className="vd-btn vd-btn-primary"
                  disabled={biKhoa || !noiDungDangNhap.trim()}
                  onClick={() => void ghiNhan()}
                >
                  {saving
                    ? "Đang gửi báo cáo..."
                    : "✓ Gửi báo cáo cho quản lý"}
                </button>
              </div>

            </section>

            {/* CỘT TÓM TẮT */}

            <aside className="vd-sidebar">

              <div className="vd-summary">
                <small className="vd-summary-eyebrow">
                  THÔNG TIN BÁO CÁO
                </small>

                <h2>Tóm tắt sự việc</h2>
                <div className="vd-summary-divider" />

                {[
                  ["Người ghi nhận", thongTin.hoTenNhanVien],
                  ["Chi nhánh", thongTin.tenChiNhanh],
                  ["Loại báo cáo", loaiDangChon],
                  ["Vị trí", banDangChon?.tenBan || "Không thuộc bàn"],
                  ["Bắt đầu", batDau ? dinhDangNgay(batDau + ":00") : "Chưa chọn"],
                  ["Kết thúc", ketThuc ? dinhDangNgay(ketThuc + ":00") : "Chưa chọn"],
                  ...(!isVanDe
                    ? [["Đánh giá", mucDanhGia
                        ? `${mucDanhGia}/5 ★`
                        : "Chưa đánh giá"]]
                    : []),
                ].map(([label, value]) => (
                  <div className="vd-summary-item" key={label}>
                    <span>{label}</span>
                    <strong>{value}</strong>
                  </div>
                ))}

                <div className="vd-summary-note">
                  Sau khi gửi, bạn có thể theo dõi phản hồi
                  trong mục Báo cáo của tôi.
                </div>
              </div>

              <div className="vd-guide">
                <span className="vd-guide-icon">i</span>
                <h3>Hướng dẫn ghi nhận</h3>
                <ol>
                  <li>Chọn đúng loại báo cáo.</li>
                  <li>Xác định bàn và khung giờ.</li>
                  <li>Mô tả rõ sự việc thực tế.</li>
                  <li>Kiểm tra trước khi gửi.</li>
                </ol>

                <div className="vd-guide-notice">
                  Sự cố ảnh hưởng đến an toàn khách hàng
                  cần báo trực tiếp cho quản lý.
                </div>
              </div>

            </aside>

          </div>

        ) : (

          /* ====================================
             LỊCH SỬ BÁO CÁO
          ==================================== */

          <>

            <div className="vd-stats">

              {[
                {
                  label: laQuanLy
                    ? "Tổng báo cáo"
                    : "Báo cáo đã gửi",
                  value: baoCaos.length,
                  icon: "▤",
                  cls: "",
                },
                {
                  label: "Chờ tiếp nhận",
                  value: soMoi,
                  icon: "!",
                  cls: "warning",
                },
                {
                  label: "Đang xử lý",
                  value: soDangXuLy,
                  icon: "◷",
                  cls: "processing",
                },
                {
                  label: "Đã xử lý",
                  value: soDaXuLy,
                  icon: "✓",
                  cls: "success",
                },
                {
                  label: "Có phản hồi",
                  value: soCoPhanHoi,
                  icon: "✉",
                  cls: "",
                },
              ].map(item => (
                <div
                  key={item.label}
                  className={`vd-stat ${item.cls}`}
                >
                  <div className="vd-stat-icon">
                    {item.icon}
                  </div>

                  <div>
                    <span>{item.label}</span>
                    <strong>
                      {daTaiLichSu ? item.value : "—"}
                    </strong>
                  </div>
                </div>
              ))}

            </div>

            {laQuanLy && daTaiLichSu && (
              <div className="vd-rating-summary">
                <span>★</span>
                <div>
                  <small>Đánh giá khách hàng trung bình</small>
                  <strong>
                    {danhGiaTrungBinh !== null
                      ? `${danhGiaTrungBinh.toFixed(1)}/5`
                      : "Chưa có đánh giá"}
                  </strong>
                </div>
                <small>
                  {danhSachDanhGia.length} lượt đánh giá
                </small>
              </div>
            )}

            <section className="vd-panel vd-history">

              <div className="vd-section-heading">
                <div>
                  <small className="vd-eyebrow">
                    THEO DÕI KẾT QUẢ
                  </small>

                  <h2>
                    {laQuanLy
                      ? "Báo cáo của chi nhánh"
                      : "Báo cáo của tôi"}
                  </h2>

                  <p>
                    {laQuanLy
                      ? "Tiếp nhận và phản hồi báo cáo của nhân viên."
                      : "Xem báo cáo đã gửi và phản hồi của quản lý."}
                  </p>
                </div>

                <button
                  className="vd-btn vd-btn-outline"
                  disabled={saving || loadingHistory}
                  onClick={() => void taiLichSu(maChiNhanh)}
                >
                  {loadingHistory ? "Đang tải..." : "↻ Làm mới"}
                </button>
              </div>

              <div className="vd-update-time">
                <i />
                Tự cập nhật mỗi 30 giây

                {capNhatLuc && (
                  <span>
                    · Lần cuối: {
                      new Date(capNhatLuc).toLocaleTimeString("vi-VN")
                    }
                  </span>
                )}
              </div>

              {loiLichSu && (
                <div className="vd-alert-error">
                  {loiLichSu}
                  {daTaiLichSu && " Đang hiển thị dữ liệu lần tải trước."}
                </div>
              )}

              {/* BỘ LỌC LOẠI BÁO CÁO */}

              <div className="vd-history-tabs">
                {[
                  ["all", "Tất cả"],
                  ["van-de", "Vấn đề phát sinh"],
                  ["phan-anh", "Phản ánh khách hàng"],
                ].map(([id, label]) => (
                  <button
                    key={id}
                    className={locLoai === id ? "active" : ""}
                    onClick={() => setLocLoai(id)}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="vd-filters">

                <input
                  value={tuKhoa}
                  onChange={e => setTuKhoa(e.target.value)}
                  placeholder="Tìm mã, nội dung, phản hồi..."
                />

                <select
                  value={locTrangThai}
                  aria-label="Lọc trạng thái"
                  onChange={e => setLocTrangThai(e.target.value)}
                >
                  <option value="all">Tất cả trạng thái</option>
                  {trangThaiList.map(item => (
                    <option key={item.id} value={item.id}>
                      {item.ten}
                    </option>
                  ))}
                </select>

                <select
                  value={locBan}
                  aria-label="Lọc bàn"
                  onChange={e => setLocBan(e.target.value)}
                >
                  <option value="all">Tất cả bàn</option>
                  <option value="none">Không gắn bàn</option>
                  {danhSachBan.map(b => (
                    <option key={b.maBan} value={b.maBan}>
                      {b.tenBan}
                    </option>
                  ))}
                </select>

                <input
                  type="date"
                  value={locNgay}
                  aria-label="Ngày xảy ra"
                  onChange={e => setLocNgay(e.target.value)}
                />

                <button
                  className="vd-btn vd-btn-outline"
                  onClick={() => {
                    setLocLoai("all");
                    setLocTrangThai("all");
                    setLocBan("all");
                    setLocNgay("");
                    setTuKhoa("");
                  }}
                >
                  Xóa bộ lọc
                </button>

              </div>

              {daTaiLichSu && (
                <div className="vd-result-count">
                  Hiển thị {danhSachLoc.length} báo cáo
                </div>
              )}

              {!daTaiLichSu ? (

                <div className="vd-empty">
                  {loadingHistory
                    ? "Đang tải lịch sử..."
                    : "Chưa tải được lịch sử báo cáo."}
                </div>

              ) : danhSachLoc.length === 0 ? (

                <div className="vd-empty">
                  <span className="vd-empty-icon">▤</span>
                  <h3>Không có báo cáo phù hợp</h3>
                  <p>
                    {baoCaos.length === 0
                      ? "Các báo cáo đã gửi sẽ xuất hiện tại đây."
                      : "Hãy thử thay đổi bộ lọc."}
                  </p>
                </div>

              ) : (

                <div className="vd-history-grid">

                  {danhSachLoc.map(item => (

                    <article
                      className="vd-history-card"
                      key={item.key}
                    >

                      <div className="vd-record-top">
                        <span className="vd-record-code">
                          {item.key}
                        </span>

                        <span className={`vd-status ${
                          mauTrangThai(item.trangThai)
                        }`}>
                          ● {tenTrangThai(item.trangThai)}
                        </span>
                      </div>

                      <small className="vd-record-category">
                        {item.nhom === "van-de"
                          ? "VẤN ĐỀ PHÁT SINH"
                          : "PHẢN ÁNH KHÁCH HÀNG"}
                      </small>

                      <h3>{item.loai}</h3>

                      <div className="vd-record-meta">
                        <span className="vd-ban-label">
                          {hienThiBan(item)}
                        </span>

                        {item.mucDanhGia != null && (
                          <span className="vd-rating-label">
                            ★ {item.mucDanhGia}/5
                          </span>
                        )}
                      </div>

                      <div className="vd-record-info">

                        {laQuanLy && (
                          <p>
                            <span>Người ghi nhận:</span>
                            <strong>
                              {item.hoTenNhanVien || "Chưa xác định"}
                            </strong>
                          </p>
                        )}

                        <p>
                          <span>Chi nhánh:</span>
                          <strong>
                            {item.tenChiNhanh ||
                              `Chi nhánh ${item.maChiNhanh}`}
                          </strong>
                        </p>

                        <p>
                          <span>Bắt đầu:</span>
                          <strong>
                            {dinhDangNgay(item.thoiGianBatDau)}
                          </strong>
                        </p>

                        <p>
                          <span>Kết thúc:</span>
                          <strong>
                            {dinhDangNgay(item.thoiGianKetThuc)}
                          </strong>
                        </p>

                        <p>
                          <span>Đã gửi lúc:</span>
                          <strong>
                            {dinhDangNgay(item.thoiGian)}
                          </strong>
                        </p>

                      </div>

                      <div className="vd-record-content">
                        <small>NỘI DUNG BÁO CÁO</small>
                        <p>{item.noiDung}</p>
                      </div>

                      {/* PHẢN HỒI QUẢN LÝ */}

                      <div className={`vd-reply ${
                        item.huongXuLy?.trim()
                          ? "has-reply"
                          : "pending"
                      }`}>

                        <div className="vd-reply-title">
                          <span>✉</span>
                          <strong>Phản hồi của quản lý</strong>
                        </div>

                        <p>
                          {item.huongXuLy?.trim()
                            || "Quản lý chưa phản hồi báo cáo này."}
                        </p>

                      </div>

                      <div className="vd-record-actions">

                        <button
                          className="vd-btn vd-btn-outline"
                          onClick={() =>
                            setXemChiTiet(item.key)
                          }
                        >
                          Xem chi tiết
                        </button>

                        {laQuanLy && (
                          <button
                            className="vd-btn vd-btn-primary"
                            disabled={saving}
                            onClick={() => moXuLy(item)}
                          >
                            {item.huongXuLy
                              ? "Cập nhật phản hồi"
                              : "Phản hồi báo cáo"}
                          </button>
                        )}

                      </div>

                    </article>

                  ))}

                </div>
              )}

            </section>

          </>

        )}

      </main>

      <footer className="vd-footer">
        RestoRevenue AI — Bún đậu Hà Nội Phố
      </footer>

      {/* =====================================
          MODAL XEM CHI TIẾT
      ===================================== */}

      {chiTiet && !dangXuLy && (
        <div
          className="vd-modal-overlay"
          onClick={() => setXemChiTiet(null)}
        >
          <div
            className="vd-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Chi tiết báo cáo"
            onClick={e => e.stopPropagation()}
            onKeyDown={e => {
              if (e.key === "Escape")
                setXemChiTiet(null);
            }}
          >
            <small className="vd-eyebrow">
              CHI TIẾT {chiTiet.key}
            </small>

            <h2>{chiTiet.loai}</h2>

            <span className={`vd-status ${
              mauTrangThai(chiTiet.trangThai)
            }`}>
              ● {tenTrangThai(chiTiet.trangThai)}
            </span>

            <div className="vd-detail">
              <p>
                <strong>Bàn:</strong>{" "}
                {hienThiBan(chiTiet)}
              </p>

              <p>
                <strong>Người ghi nhận:</strong>{" "}
                {chiTiet.hoTenNhanVien || "Chưa xác định"}
              </p>

              <p>
                <strong>Chi nhánh:</strong>{" "}
                {chiTiet.tenChiNhanh ||
                  `Chi nhánh ${chiTiet.maChiNhanh}`}
              </p>

              <p>
                <strong>Bắt đầu:</strong>{" "}
                {dinhDangNgay(chiTiet.thoiGianBatDau)}
              </p>

              <p>
                <strong>Kết thúc:</strong>{" "}
                {dinhDangNgay(chiTiet.thoiGianKetThuc)}
              </p>

              <p>
                <strong>Thời gian gửi:</strong>{" "}
                {dinhDangNgay(chiTiet.thoiGian)}
              </p>

              {chiTiet.mucDanhGia != null && (
                <p>
                  <strong>Đánh giá:</strong>{" "}
                  {chiTiet.mucDanhGia}/5 ★
                </p>
              )}
            </div>

            <div className="vd-detail-content">
              <h3>Nội dung sự việc</h3>
              <p>{chiTiet.noiDung}</p>
            </div>

            <div className="vd-reply has-reply">
              <div className="vd-reply-title">
                <span>✉</span>
                <strong>Phản hồi của quản lý</strong>
              </div>
              <p>
                {chiTiet.huongXuLy ||
                  "Quản lý chưa phản hồi."}
              </p>
            </div>

            <div className="vd-actions">
              <button
                autoFocus
                className="vd-btn vd-btn-outline"
                onClick={() => setXemChiTiet(null)}
              >
                Đóng
              </button>

              {laQuanLy && (
                <button
                  className="vd-btn vd-btn-primary"
                  onClick={() => moXuLy(chiTiet)}
                >
                  Phản hồi
                </button>
              )}
            </div>

          </div>
        </div>
      )}

      {/* =====================================
          MODAL QUẢN LÝ PHẢN HỒI
      ===================================== */}

      {dangXuLy && laQuanLy && (
        <div className="vd-modal-overlay">
          <div
            className="vd-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Phản hồi báo cáo"
          >
            <small className="vd-eyebrow">
              QUẢN LÝ CHI NHÁNH
            </small>

            <h2>Phản hồi báo cáo</h2>

            {loiXuLy && (
              <div className="vd-alert-error">
                {loiXuLy}
              </div>
            )}

            <div className="vd-detail">
              <p>
                <strong>Mã:</strong> {dangXuLy.key}
              </p>
              <p>
                <strong>Loại:</strong> {dangXuLy.loai}
              </p>
              <p>
                <strong>Bàn:</strong> {hienThiBan(dangXuLy)}
              </p>
              <p>
                <strong>Nội dung:</strong> {dangXuLy.noiDung}
              </p>
            </div>

            <div className="vd-field">
              <label htmlFor="vd-status-update">
                Trạng thái xử lý
              </label>

              <select
                id="vd-status-update"
                value={trangThaiXuLy}
                disabled={saving}
                onChange={e =>
                  setTrangThaiXuLy(e.target.value)
                }
              >
                <option value="DangXuLy">Đang xử lý</option>
                <option value="DaXuLy">Đã xử lý</option>
              </select>
            </div>

            <div className="vd-field">
              <label htmlFor="vd-solution">
                Nội dung phản hồi *
              </label>

              <textarea
                autoFocus
                id="vd-solution"
                value={huongXuLy}
                rows={5}
                maxLength={1000}
                disabled={saving}
                onChange={e => setHuongXuLy(e.target.value)}
                placeholder="Nhập biện pháp xử lý và phản hồi cho nhân viên..."
              />

              <small className="vd-counter">
                {huongXuLy.length}/1000
              </small>
            </div>

            <div className="vd-guide-notice">
              Nhân viên sẽ xem được nội dung phản hồi
              và trạng thái xử lý trong lịch sử báo cáo.
            </div>

            <div className="vd-actions">
              <button
                className="vd-btn vd-btn-outline"
                disabled={saving}
                onClick={() => {
                  setDangXuLy(null);
                  setLoiXuLy("");
                }}
              >
                Hủy
              </button>

              <button
                className="vd-btn vd-btn-primary"
                disabled={saving || !huongXuLy.trim()}
                onClick={() => void luuXuLy()}
              >
                {saving
                  ? "Đang gửi..."
                  : "✓ Gửi phản hồi"}
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
