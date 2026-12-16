
import {
  useEffect,
  useState,
  useMemo,
  useRef,
  type ReactNode,
} from "react";

import { useNavigate } from "react-router-dom";
import axios from "axios";
import api from "../services/api";

import "./ThanhToanPage.css";

// =============================================
// KHAI BÁO KIỂU DỮ LIỆU
// =============================================

type ChiTietDonHang = {
  maChiTiet: number;
  maMon: number;
  tenMon: string;
  soLuong: number;
  donGia: number;
  thanhTien: number;
  ghiChu?: string | null;
};

type DonHang = {
  maDonHang: number;
  maBan: number;
  tenBan: string;
  maNhanVien: number;
  hoTenNhanVien: string;
  maChiNhanh: number;
  tenChiNhanh: string;
  maCa: number;
  thoiGianTao: string;
  trangThai: string;
  ghiChu?: string | null;
  tongTien: number;
  chiTiet: ChiTietDonHang[];
};

type Ban = {
  maBan: number;
  tenBan: string;
  maChiNhanh: number;
  tenChiNhanh: string;
  trangThai: string;
};

type PhuongThuc =
  | "TienMat"
  | "ChuyenKhoan"
  | "VnPay";

// =============================================
// HÀM ĐỊNH DẠNG
// =============================================

function tien(value: number) {
  return new Intl.NumberFormat("vi-VN")
    .format(value) + " đ";
}

function thoiGian(value: string) {
  return new Date(value)
    .toLocaleString("vi-VN");
}

function chuanHoa(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .trim();
}

// =============================================
// ICON SVG
// =============================================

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

    receipt: (
      <>
        <path d="M5 3h14v18l-3-2-4 2-4-2-3 2V3Z" />
        <path d="M8 8h8M8 12h8M8 16h4" />
      </>
    ),

    cash: (
      <>
        <rect
          x="2" y="5"
          width="20" height="14"
          rx="2"
        />
        <circle cx="12" cy="12" r="3" />
        <path d="M5 9h1M18 15h1" />
      </>
    ),

    bank: (
      <>
        <path d="m3 8 9-5 9 5H3ZM3 21h18M6 11v7M12 11v7M18 11v7M3 18h18" />
      </>
    ),

    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),

    user: (
      <>
        <circle cx="12" cy="7" r="4" />
        <path d="M4 21v-2a8 8 0 0 1 16 0v2" />
      </>
    ),

    check: (
      <path d="m5 12 4 4L19 6" />
    ),

    checkCircle: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="m8 12 3 3 5-6" />
      </>
    ),

    search: (
      <>
        <circle cx="10.5" cy="10.5" r="6.5" />
        <path d="m16 16 5 5" />
      </>
    ),

    refresh: (
      <>
        <path d="M20 7v5h-5M4 17v-5h5" />
        <path d="M5 8a8 8 0 0 1 14-1l1 5M4 12l1 5a8 8 0 0 0 14-1" />
      </>
    ),

    close: (
      <path d="m6 6 12 12M18 6 6 18" />
    ),

    arrow: (
      <path d="M4 12h16m-6-6 6 6-6 6" />
    ),

    food: (
      <>
        <circle cx="12" cy="12" r="6" />
        <path d="M3 3v7M1 3v4a2 2 0 0 0 4 0V3M3 10v11M21 3v18M18 3v8h3" />
      </>
    ),

    alert: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v6M12 17h.01" />
      </>
    ),

    shield: (
      <>
        <path d="M12 2 3 6v6c0 5 4 8 9 10 5-2 9-5 9-10V6l-9-4Z" />
        <path d="m8 12 3 3 5-6" />
      </>
    ),

    table: (
      <>
        <rect
          x="4" y="7"
          width="16" height="10"
          rx="2"
        />
        <path d="M6 17v4M18 17v4M8 3h8M8 21h8" />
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

// =============================================
// HÌNH MINH HỌA BÀN ĂN
// =============================================

function TableImage() {
  return (
    <svg
      viewBox="0 0 140 105"
      className="rrp-table-svg"
      aria-hidden="true"
    >
      <ellipse
        cx="70"
        cy="94"
        rx="52"
        ry="7"
        fill="#253b25"
        opacity=".08"
      />

      <g fill="#bd9562">
        <rect
          x="53" y="2"
          width="34" height="22"
          rx="6"
        />

        <rect
          x="53" y="80"
          width="34" height="22"
          rx="6"
        />

        <rect
          x="5" y="35"
          width="24" height="34"
          rx="6"
        />

        <rect
          x="111" y="35"
          width="24" height="34"
          rx="6"
        />
      </g>

      <g fill="#e2bd86">
        <rect
          x="58" y="6"
          width="24" height="13"
          rx="4"
        />

        <rect
          x="58" y="85"
          width="24" height="12"
          rx="4"
        />

        <rect
          x="9" y="40"
          width="14" height="24"
          rx="4"
        />

        <rect
          x="117" y="40"
          width="14" height="24"
          rx="4"
        />
      </g>

      <rect
        x="29" y="23"
        width="82" height="60"
        rx="13"
        fill="#ad812b"
      />

      <rect
        x="29" y="18"
        width="82" height="60"
        rx="13"
        fill="#c69a43"
      />

      <circle
        cx="70" cy="48" r="18"
        fill="#fffaf0"
      />

      <circle
        cx="70" cy="48" r="13"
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

// =============================================
// HÌNH ẢNH MÓN ĂN
// =============================================

function FoodImage({
  mon,
}: {
  mon: ChiTietDonHang;
}) {
  const [loiAnh, setLoiAnh] =
    useState(false);

  return (
    <div className="rrp-food-image">

      {!loiAnh ? (
        <img
          src={`/images/menu/mon-${mon.maMon}.webp`}
          alt={mon.tenMon}
          loading="lazy"
          onError={() =>
            setLoiAnh(true)
          }
        />
      ) : (
        <Icon name="food" />
      )}

    </div>
  );
}

// =============================================
// TRANG THANH TOÁN
// =============================================

export default function ThanhToanPage() {
  const navigate = useNavigate();

  const hoaDonRef =
    useRef<HTMLElement | null>(null);

  const paymentLock = useRef(false);
  const [vnRef, setVnRef] = useState(() =>
    new URLSearchParams(window.location.search).get("txnRef") ||
    sessionStorage.getItem("rrp-vnpay-ref") || ""
  );
  const [vnStatus, setVnStatus] = useState("");

  const [danhSachDon, setDanhSachDon] =
    useState<DonHang[]>([]);

  const [donDaChon, setDonDaChon] =
    useState<DonHang | null>(null);

  const [phuongThuc, setPhuongThuc] =
    useState<PhuongThuc>("TienMat");

  const [tienKhachDua, setTienKhachDua] =
    useState("");

  const [tuKhoa, setTuKhoa] =
    useState("");

  const [dangTai, setDangTai] =
    useState(true);

  const [dangThanhToan, setDangThanhToan] =
    useState(false);

  const [hienXacNhan, setHienXacNhan] =
    useState(false);

  const [loi, setLoi] =
    useState("");

  const [thongBao, setThongBao] =
    useState("");

  const [canLamMoi, setCanLamMoi] =
    useState(false);

  // ===========================================
  // XỬ LÝ LỖI
  // ===========================================

  const xuLyLoi = (
    error: unknown,
    message: string
  ) => {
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
  };

  // ===========================================
  // TẢI DANH SÁCH ĐƠN ĐANG PHỤC VỤ
  // ===========================================

  const taiDanhSachDon = async () => {
    try {
      setDangTai(true);
      setLoi("");

      // Giữ nguyên API chi nhánh
      // của phiên bản cũ.

      const banResponse =
        await api.get<Ban[]>(
          "/Ban/chi-nhanh/1"
        );

      const banDangPhucVu =
        banResponse.data.filter(
          ban =>
            ban.trangThai === "DangPhucVu"
        );

      const cacDon = await Promise.all(
        banDangPhucVu.map(async ban => {
          try {

            const response =
              await api.get<DonHang>(
                `/DonHang/ban/${ban.maBan}/dang-phuc-vu`
              );

            return response.data;

          } catch (error) {

            if (
              axios.isAxiosError(error) &&
              error.response?.status === 404
            ) {
              return null;
            }

            throw error;
          }
        })
      );

      const donHopLe = cacDon
        .filter(
          (don): don is DonHang =>
            don !== null &&
            don.trangThai === "DangPhucVu"
        )
        .sort(
          (a, b) =>
            a.maBan - b.maBan
        );

      setDanhSachDon(donHopLe);

      setDonDaChon(cu => {

        if (!cu) return null;

        return (
          donHopLe.find(
            don =>
              don.maDonHang ===
              cu.maDonHang
          ) || null
        );

      });

      setCanLamMoi(false);

    } catch (error) {

      setCanLamMoi(true);

      xuLyLoi(
        error,
        "Không thể tải danh sách đơn hàng."
      );

    } finally {
      setDangTai(false);
    }
  };

  useEffect(() => {
    void taiDanhSachDon();
  }, []);

  useEffect(() => {
    if (!vnRef) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      try {
        const { data } = await api.get(`/VnPay/trang-thai/${encodeURIComponent(vnRef)}`);
        if (stopped) return;
        setVnStatus(data.trangThai);
        if (data.trangThai === "ThanhCong" && data.maHoaDon) {
          setThongBao(`Thanh toán VNPAY thành công — ${tien(data.soTien)}`);
          setDonDaChon(null);
          await taiDanhSachDon();
        } else if (!["ThatBai", "DaHuy", "HetHan"].includes(data.trangThai)) {
          timer = setTimeout(poll, 4000);
          return;
        }
        sessionStorage.removeItem("rrp-vnpay-ref");
        setVnRef("");
        const url = new URL(window.location.href);
        url.searchParams.delete("txnRef");
        url.searchParams.delete("vnpay");
        window.history.replaceState(window.history.state, "", url.toString());
      } catch {
        if (!stopped) {
          setVnStatus("ChuaXacMinh");
          timer = setTimeout(poll, 8000);
        }
      }
    };
    void poll();
    return () => { stopped = true; clearTimeout(timer); };
  }, [vnRef]);

  // ===========================================
  // CHỌN ĐƠN HÀNG
  // ===========================================

  function chonDon(don: DonHang) {

    if (
      dangTai ||
      dangThanhToan ||
      canLamMoi
    ) return;

    setDonDaChon(don);

    setPhuongThuc("TienMat");

    // Mặc định khách trả vừa đủ
    // để thao tác nhanh.

    setTienKhachDua(
      String(don.tongTien)
    );

    setLoi("");
    setThongBao("");

    if (window.innerWidth <= 950) {
      requestAnimationFrame(() => {
        hoaDonRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      });
    }
  }

  // ===========================================
  // THỐNG KÊ
  // ===========================================

  const tongTienChoThanhToan = useMemo(
    () =>
      danhSachDon.reduce(
        (tong, don) =>
          tong + don.tongTien,
        0
      ),
    [danhSachDon]
  );

  const tongSoPhan = useMemo(
    () =>
      donDaChon?.chiTiet.reduce(
        (tong, mon) =>
          tong + mon.soLuong,
        0
      ) || 0,
    [donDaChon]
  );

  // ===========================================
  // TÌM KIẾM ĐƠN
  // ===========================================

  const donLoc = useMemo(() => {

    const keyword =
      chuanHoa(tuKhoa);

    return danhSachDon.filter(don => {

      return chuanHoa(
        `${don.tenBan} ${don.maDonHang} ${don.hoTenNhanVien}`
      ).includes(keyword);

    });

  }, [danhSachDon, tuKhoa]);

  // ===========================================
  // TÍNH TIỀN THỪA
  // ===========================================

  const tongThanhToan =
    donDaChon?.tongTien || 0;

  const soTienKhachDua =
    Number(tienKhachDua) || 0;

  const tienThua =
    Math.max(
      0,
      soTienKhachDua - tongThanhToan
    );

  const tienConThieu =
    Math.max(
      0,
      tongThanhToan - soTienKhachDua
    );

  const tienMatHopLe =
    tienKhachDua.trim() !== "" &&
    Number.isFinite(
      Number(tienKhachDua)
    ) &&
    Number.isSafeInteger(
      Number(tienKhachDua)
    ) &&
    soTienKhachDua >= tongThanhToan;

  const coTheThanhToan =
    Boolean(donDaChon) &&
    !dangTai &&
    !dangThanhToan &&
    !canLamMoi &&
    (
      phuongThuc !== "TienMat" ||
      tienMatHopLe
    );

  // ===========================================
  // GỢI Ý MỆNH GIÁ TIỀN
  // ===========================================

  const goiYTien = useMemo(() => {

    const values = [
      Math.ceil(
        tongThanhToan / 10000
      ) * 10000,

      Math.ceil(
        tongThanhToan / 50000
      ) * 50000,

      Math.ceil(
        tongThanhToan / 100000
      ) * 100000,

      Math.ceil(
        tongThanhToan / 200000
      ) * 200000,
    ];

    return Array.from(
      new Set(values)
    ).filter(
      value => value > tongThanhToan
    ).slice(0, 3);

  }, [tongThanhToan]);

  // ===========================================
  // MỞ HỘP THOẠI XÁC NHẬN
  // ===========================================

  function moXacNhan() {

    if (!donDaChon) {

      setLoi(
        "Vui lòng chọn đơn hàng cần thanh toán."
      );

      return;
    }

    if (!coTheThanhToan) {

      setLoi(
        "Vui lòng kiểm tra thông tin thanh toán."
      );

      return;
    }

    setLoi("");
    setHienXacNhan(true);
  }

  // ===========================================
  // THỰC HIỆN THANH TOÁN
  // ===========================================

  const thanhToan = async () => {

    if (
      !donDaChon ||
      !coTheThanhToan ||
      paymentLock.current
    ) return;

    const don = donDaChon;

    paymentLock.current = true;

    try {
      setDangThanhToan(true);
      setHienXacNhan(false);
      setLoi("");
      setThongBao("");

      if (phuongThuc === "VnPay") {
        const { data } = await api.post("/VnPay/tao-thanh-toan", {
          maDonHang: don.maDonHang,
        });
        sessionStorage.setItem("rrp-vnpay-ref", data.maThamChieu);
        setVnRef(data.maThamChieu);
        window.location.assign(data.paymentUrl);
        return;
      }

      // GIỮ NGUYÊN API THANH TOÁN

      const response = await api.post(
        `/HoaDon/thanh-toan/${don.maDonHang}`,
        {
          phuongThucThanhToan:
            phuongThuc,
        }
      );

      const soTien =
        response.data?.tongTien ??
        don.tongTien;

      setThongBao(
        `${response.data?.message ||
          "Thanh toán thành công."} ` +
        `${don.tenBan} — ${tien(soTien)}`
      );

      setDonDaChon(null);
      setTienKhachDua("");

      // Xóa đơn vừa thanh toán khỏi
      // danh sách trên giao diện.

      setDanhSachDon(cu =>
        cu.filter(
          item =>
            item.maDonHang !==
            don.maDonHang
        )
      );

      // Cập nhật lại trạng thái từ server.

      await taiDanhSachDon();

      window.scrollTo({
        top: 0,
        behavior: "smooth",
      });

    } catch (error) {

      // Nếu có lỗi, cần làm mới dữ liệu
      // trước khi thử thanh toán lại.

      if (phuongThuc === "VnPay" && axios.isAxiosError(error) && error.response?.data?.maThamChieu) {
        const ref = String(error.response.data.maThamChieu);
        sessionStorage.setItem("rrp-vnpay-ref", ref);
        setVnRef(ref);
      }
      setCanLamMoi(true);

      xuLyLoi(
        error,
        "Không thể xác nhận kết quả thanh toán. Hãy làm mới danh sách trước khi thử lại."
      );

    } finally {

      paymentLock.current = false;

      setDangThanhToan(false);
    }
  };

  // ===========================================
  // ĐÓNG HỘP THOẠI BẰNG ESC
  // ===========================================

  useEffect(() => {

    if (!hienXacNhan) return;

    function handleKeyDown(
      event: KeyboardEvent
    ) {

      if (event.key === "Escape") {
        setHienXacNhan(false);
      }
    }

    window.addEventListener(
      "keydown",
      handleKeyDown
    );

    return () => {
      window.removeEventListener(
        "keydown",
        handleKeyDown
      );
    };

  }, [hienXacNhan]);

  // ===========================================
  // GIAO DIỆN
  // ===========================================

  return (
    <div className="rrp-page">
      {(vnRef || vnStatus) && <div className="rrp-vnpay-status" role="status">
        <strong>VNPAY</strong> — {vnStatus === "ThanhCong" ? "Đã thanh toán" : vnStatus === "ThatBai" ? "Thanh toán thất bại" : vnStatus === "CanDoiSoat" ? "Cần đối soát, không thanh toán lại" : vnStatus === "ChuaXacMinh" ? "Chưa xác minh được, đang thử lại" : vnRef ? "Đang chờ xác nhận từ máy chủ" : vnStatus}
      </div>}


      {/* =====================================
          HEADER
      ===================================== */}

      <header className="rrp-header">

        <div className="rrp-brand">

          <div className="rrp-brand-icon">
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

        <div className="rrp-header-actions">

          <span className="rrp-header-label">
            Không gian phục vụ
          </span>

          <button
            type="button"
            className="rrp-back"

            disabled={dangThanhToan}

            onClick={() =>
              navigate("/dashboard")
            }
          >

            <Icon name="back" />

            Dashboard

          </button>

        </div>

      </header>

      {/* =====================================
          BANNER
      ===================================== */}

      <section className="rrp-hero">

        <div className="rrp-hero-photo" />

        <div className="rrp-hero-content">

          <small className="rrp-eyebrow">
            BÚN ĐẬU HÀ NỘI PHỐ
          </small>

          <h1>
            Thanh toán hóa đơn
          </h1>

          <p>
            Hoàn tất đơn hàng, ghi nhận
            doanh thu và phục vụ khách hàng
            nhanh chóng.
          </p>

          <span className="rrp-hero-tag">

            <Icon name="shield" />

            Thanh toán và ghi nhận doanh thu

          </span>

        </div>

      </section>

      <main className="rrp-main">

        {/* ===================================
            THỐNG KÊ
        =================================== */}

        <div className="rrp-stats">

          <div className="rrp-stat">

            <div className="rrp-stat-icon">
              <Icon name="receipt" />
            </div>

            <div>
              <span>
                Đơn chờ thanh toán
              </span>

              <strong>
                {danhSachDon.length}
              </strong>
            </div>

          </div>

          <div className="rrp-stat gold">

            <div className="rrp-stat-icon">
              <Icon name="cash" />
            </div>

            <div>
              <span>
                Tổng tiền chưa thu
              </span>

              <strong>
                {tien(tongTienChoThanhToan)}
              </strong>
            </div>

          </div>

          <div className="rrp-stat">

            <div className="rrp-stat-icon">
              <Icon name="table" />
            </div>

            <div>
              <span>
                Bàn đang chọn
              </span>

              <strong>
                {donDaChon?.tenBan || "—"}
              </strong>
            </div>

          </div>

        </div>

        {/* THÔNG BÁO */}

        {loi && (

          <div
            className="rrp-error"
            role="alert"
          >

            <Icon name="alert" />

            <span>{loi}</span>

            <button
              type="button"

              onClick={() =>
                setLoi("")
              }

              aria-label="Đóng thông báo lỗi"
            >
              <Icon name="close" />
            </button>

          </div>

        )}

        {thongBao && (

          <div
            className="rrp-success"
            role="status"
          >

            <Icon name="checkCircle" />

            <div>

              <strong>
                Thanh toán thành công
              </strong>

              <p>{thongBao}</p>

            </div>

            <button
              type="button"

              onClick={() =>
                setThongBao("")
              }

              aria-label="Đóng thông báo"
            >
              <Icon name="close" />
            </button>

          </div>

        )}

        {/* ===================================
            BỐ CỤC THANH TOÁN
        =================================== */}

        <div className="rrp-layout">

          {/* =================================
              DANH SÁCH ĐƠN HÀNG
          ================================= */}

          <section className="rrp-order-panel">

            <div className="rrp-panel-heading">

              <div>

                <h2>
                  Đơn đang phục vụ
                </h2>

                <p>
                  Chọn bàn cần thanh toán.
                </p>

              </div>

              <button
                type="button"
                className="rrp-refresh"

                disabled={
                  dangTai ||
                  dangThanhToan
                }

                onClick={() =>
                  void taiDanhSachDon()
                }
              >

                <Icon name="refresh" />

                Làm mới

              </button>

            </div>

            <div className="rrp-search">

              <Icon name="search" />

              <input
                value={tuKhoa}

                onChange={e =>
                  setTuKhoa(
                    e.target.value
                  )
                }

                placeholder="Tìm bàn hoặc mã đơn..."
                aria-label="Tìm đơn hàng"
              />

            </div>

            <div className="rrp-order-count">

              <span className="rrp-status-dot" />

              {donLoc.length} đơn hàng

            </div>

            {dangTai ? (

              <div className="rrp-empty">

                <span className="rrp-spinner" />

                <p>
                  Đang tải đơn hàng...
                </p>

              </div>

            ) : donLoc.length === 0 ? (

              <div className="rrp-empty">

                <Icon name="receipt" />

                <h3>

                  {tuKhoa
                    ? "Không tìm thấy đơn hàng"
                    : "Chưa có đơn cần thanh toán"}

                </h3>

                <p>
                  Các đơn đang phục vụ
                  sẽ xuất hiện tại đây.
                </p>

              </div>

            ) : (

              <div className="rrp-order-grid">

                {donLoc.map(don => (

                  <button
                    type="button"

                    key={don.maDonHang}

                    className={`rrp-order-card ${
                      donDaChon?.maDonHang ===
                      don.maDonHang
                        ? "selected"
                        : ""
                    }`}

                    disabled={
                      dangThanhToan ||
                      canLamMoi
                    }

                    onClick={() =>
                      chonDon(don)
                    }

                    aria-pressed={
                      donDaChon?.maDonHang ===
                      don.maDonHang
                    }
                  >

                    <div className="rrp-order-top">

                      <span>
                        #{don.maDonHang}
                      </span>

                      <span className="rrp-serving">

                        <i />

                        Đang phục vụ

                      </span>

                    </div>

                    <TableImage />

                    <h3>{don.tenBan}</h3>

                    <div className="rrp-order-time">

                      <Icon name="clock" />

                      <span>
                        {thoiGian(
                          don.thoiGianTao
                        )}
                      </span>

                    </div>

                    <div className="rrp-order-staff">

                      <Icon name="user" />

                      <span>
                        {don.hoTenNhanVien}
                      </span>

                    </div>

                    <div className="rrp-order-amount">

                      <small>
                        Tổng tiền
                      </small>

                      <strong>
                        {tien(don.tongTien)}
                      </strong>

                    </div>

                    <div className="rrp-order-action">

                      {donDaChon?.maDonHang ===
                        don.maDonHang ? (

                        <>
                          <Icon name="check" />

                          Đang chọn
                        </>

                      ) : (

                        <>
                          Thanh toán

                          <Icon name="arrow" />
                        </>

                      )}

                    </div>

                  </button>

                ))}

              </div>

            )}

          </section>

          {/* =================================
              CHI TIẾT HÓA ĐƠN
          ================================= */}

          <aside
            className="rrp-invoice"
            ref={hoaDonRef}
          >

            <div className="rrp-invoice-header">

              <div className="rrp-invoice-icon">
                <Icon name="receipt" />
              </div>

              <div>

                <h2>
                  Chi tiết hóa đơn
                </h2>

                <p>
                  Thông tin thanh toán
                </p>

              </div>

            </div>

            {!donDaChon ? (

              <div className="rrp-invoice-empty">

                <Icon name="receipt" />

                <h3>
                  Chưa chọn đơn hàng
                </h3>

                <p>
                  Chọn một bàn đang phục vụ
                  để xem chi tiết hóa đơn
                  và thực hiện thanh toán.
                </p>

              </div>

            ) : (

              <div className="rrp-invoice-body">

                {/* THƯƠNG HIỆU HÓA ĐƠN */}

                <div className="rrp-invoice-brand">

                  <small>
                    BÚN ĐẬU MẮM TÔM
                  </small>

                  <h3>
                    Hà Nội Phố
                  </h3>

                  <span>
                    {donDaChon.tenChiNhanh}
                  </span>

                </div>

                {/* THÔNG TIN ĐƠN */}

                <div className="rrp-invoice-info">

                  <div className="rrp-info-row">

                    <span>Bàn ăn</span>

                    <strong className="rrp-table-name">
                      {donDaChon.tenBan}
                    </strong>

                  </div>

                  <div className="rrp-info-row">

                    <span>Mã đơn hàng</span>

                    <strong>
                      #{donDaChon.maDonHang}
                    </strong>

                  </div>

                  <div className="rrp-info-row">

                    <span>Nhân viên</span>

                    <strong>
                      {donDaChon.hoTenNhanVien}
                    </strong>

                  </div>

                  <div className="rrp-info-row">

                    <span>Thời gian tạo</span>

                    <strong>
                      {thoiGian(
                        donDaChon.thoiGianTao
                      )}
                    </strong>

                  </div>

                </div>

                {/* DANH SÁCH MÓN */}

                <div className="rrp-food-heading">

                  <h3>
                    Món đã gọi
                  </h3>

                  <span>
                    {tongSoPhan} phần
                  </span>

                </div>

                <div className="rrp-food-list">

                  {donDaChon.chiTiet.map(mon => (

                    <div
                      className="rrp-food-item"
                      key={mon.maChiTiet}
                    >

                      <FoodImage
                        key={mon.maMon}
                        mon={mon}
                      />

                      <div className="rrp-food-info">

                        <strong>
                          {mon.tenMon}
                        </strong>

                        <span>

                          {mon.soLuong}

                          {" × "}

                          {tien(mon.donGia)}

                        </span>

                        {mon.ghiChu && (

                          <small>
                            {mon.ghiChu}
                          </small>

                        )}

                      </div>

                      <strong className="rrp-food-amount">

                        {tien(mon.thanhTien)}

                      </strong>

                    </div>

                  ))}

                </div>

                {donDaChon.ghiChu && (

                  <div className="rrp-order-note">

                    <strong>
                      Ghi chú đơn hàng
                    </strong>

                    <p>
                      {donDaChon.ghiChu}
                    </p>

                  </div>

                )}

                {/* =================================
                    TỔNG TIỀN HÓA ĐƠN
                ================================= */}

                <div className="rrp-total">

                  <div>

                    <span>
                      Tổng thanh toán
                    </span>

                    <small>
                      {tongSoPhan} phần ăn
                    </small>

                  </div>

                  <strong>

                    {tien(tongThanhToan)}

                  </strong>

                </div>

                {/* =================================
                    PHƯƠNG THỨC THANH TOÁN
                ================================= */}

                <div className="rrp-method">

                  <h3>
                    Phương thức thanh toán
                  </h3>

                  <div className="rrp-method-options">

                    <button
                      type="button"

                      disabled={dangThanhToan}

                      className={
                        phuongThuc === "TienMat"
                          ? "active"
                          : ""
                      }

                      aria-pressed={
                        phuongThuc === "TienMat"
                      }

                      onClick={() =>
                        setPhuongThuc("TienMat")
                      }
                    >

                      <Icon name="cash" />

                      <span>
                        Tiền mặt
                      </span>

                      {phuongThuc === "TienMat" && (
                        <i>
                          <Icon name="check" />
                        </i>
                      )}

                    </button>

                    <button
                      type="button"

                      disabled={dangThanhToan}

                      className={
                        phuongThuc === "ChuyenKhoan"
                          ? "active"
                          : ""
                      }

                      aria-pressed={
                        phuongThuc === "ChuyenKhoan"
                      }

                      onClick={() =>
                        setPhuongThuc(
                          "ChuyenKhoan"
                        )
                      }
                    >

                      <Icon name="bank" />

                      <span>
                        Chuyển khoản
                      </span>

                      {phuongThuc === "ChuyenKhoan" && (
                        <i>
                          <Icon name="check" />
                        </i>
                      )}

                    </button>

                    <button type="button" disabled={dangThanhToan}
                      className={phuongThuc === "VnPay" ? "active" : ""}
                      aria-pressed={phuongThuc === "VnPay"}
                      onClick={() => setPhuongThuc("VnPay")}>
                      <Icon name="bank" />
                      <span>VNPAY</span>
                      {phuongThuc === "VnPay" && <i><Icon name="check" /></i>}
                    </button>
                  </div>

                </div>

                {/* =================================
                    THANH TOÁN TIỀN MẶT
                ================================= */}

                {phuongThuc === "TienMat" ? (

                  <div className="rrp-cash-panel">

                    <label htmlFor="rrp-cash-input">
                      Tiền khách đưa
                    </label>

                    <div className="rrp-cash-input">

                      <Icon name="cash" />

                      <input
                        id="rrp-cash-input"

                        type="text"
                        inputMode="numeric"

                        value={
                          tienKhachDua
                            ? Number(tienKhachDua)
                              .toLocaleString("vi-VN")
                            : ""
                        }

                        disabled={dangThanhToan}

                        onChange={e => {

                          const value =
                            e.target.value
                              .replace(/\D/g, "")
                              .slice(0, 12);

                          setTienKhachDua(value);

                        }}

                        placeholder="Nhập số tiền"
                      />

                      <span>VNĐ</span>

                    </div>

                    {/* MỆNH GIÁ GỢI Ý */}

                    <div className="rrp-quick-cash">

                      <button
                        type="button"

                        disabled={dangThanhToan}

                        onClick={() =>
                          setTienKhachDua(
                            String(tongThanhToan)
                          )
                        }
                      >
                        Vừa đủ
                      </button>

                      {goiYTien.map(value => (

                        <button
                          type="button"
                          key={value}

                          disabled={dangThanhToan}

                          onClick={() =>
                            setTienKhachDua(
                              String(value)
                            )
                          }
                        >

                          {tien(value)}

                        </button>

                      ))}

                    </div>

                    <div
                      className={`rrp-change ${
                        tienConThieu > 0
                          ? "insufficient"
                          : ""
                      }`}
                    >

                      <span>

                        {tienConThieu > 0
                          ? "Số tiền còn thiếu"
                          : "Tiền thừa trả khách"}

                      </span>

                      <strong>

                        {tien(
                          tienConThieu > 0
                            ? tienConThieu
                            : tienThua
                        )}

                      </strong>

                    </div>

                  </div>

                ) : phuongThuc === "VnPay" ? (
                  <div className="rrp-transfer-panel rrp-vnpay-panel">
                    <Icon name="shield" />
                    <div><strong>Thanh toán trực tuyến VNPAY</strong>
                      <p>Chuyển đến cổng VNPAY để thanh toán {tien(tongThanhToan)}. Hóa đơn chỉ được tạo khi máy chủ xác nhận.</p>
                    </div>
                  </div>
                ) : (

                  <div className="rrp-transfer-panel">

                    <Icon name="bank" />

                    <div>

                      <strong>
                        Thanh toán chuyển khoản
                      </strong>

                      <p>
                        Chỉ xác nhận sau khi đã
                        kiểm tra tài khoản ngân hàng
                        nhận đủ {tien(tongThanhToan)}.
                      </p>

                    </div>

                  </div>

                )}

                {/* =================================
                    NÚT THANH TOÁN
                ================================= */}

                {canLamMoi && (

                  <p className="rrp-refresh-warning">

                    Cần làm mới danh sách đơn hàng
                    trước khi thanh toán lại.

                  </p>

                )}

                <button
                  type="button"

                  className="rrp-pay-button"

                  disabled={!coTheThanhToan}

                  onClick={moXacNhan}
                >

                  {dangThanhToan ? (

                    <>

                      <span className="rrp-button-spinner" />

                      Đang thanh toán...

                    </>

                  ) : (

                    <>

                      <Icon name="checkCircle" />

                      {phuongThuc === "VnPay" ? "Thanh toán qua VNPAY" : "Xác nhận thanh toán"}

                      <Icon name="arrow" />

                    </>

                  )}

                </button>

                <div className="rrp-security">

                  <Icon name="shield" />

                  Doanh thu được ghi nhận
                  khi thanh toán thành công.

                </div>

              </div>

            )}

          </aside>

        </div>

      </main>

      <footer className="rrp-footer">

        RestoRevenue AI — Bún đậu Hà Nội Phố

      </footer>

      {/* =====================================
          MODAL XÁC NHẬN THANH TOÁN
      ===================================== */}

      {hienXacNhan && donDaChon && (

        <div
          className="rrp-modal-overlay"

          onClick={() =>
            setHienXacNhan(false)
          }
        >

          <div
            className="rrp-modal"

            role="dialog"
            aria-modal="true"
            aria-labelledby="rrp-modal-title"

            onClick={e =>
              e.stopPropagation()
            }
          >

            <button
              type="button"

              className="rrp-modal-close"

              onClick={() =>
                setHienXacNhan(false)
              }

              aria-label="Đóng xác nhận"
            >

              <Icon name="close" />

            </button>

            <div className="rrp-modal-icon">

              <Icon name="receipt" />

            </div>

            <h2 id="rrp-modal-title">

              Xác nhận thanh toán

            </h2>

            <p>

              {phuongThuc === "VnPay" ? "Chuyển sang cổng VNPAY để thanh toán?" : "Bạn đã nhận đủ tiền của khách hàng chưa?"}

            </p>

            <div className="rrp-modal-info">

              <div className="rrp-info-row">

                <span>Bàn ăn</span>

                <strong>
                  {donDaChon.tenBan}
                </strong>

              </div>

              <div className="rrp-info-row">

                <span>Mã đơn hàng</span>

                <strong>
                  #{donDaChon.maDonHang}
                </strong>

              </div>

              <div className="rrp-info-row">

                <span>Phương thức</span>

                <strong>

                  {phuongThuc === "TienMat"
                    ? "Tiền mặt"
                    : phuongThuc === "VnPay" ? "VNPAY" : "Chuyển khoản"}

                </strong>

              </div>

              {phuongThuc === "TienMat" && (

                <>

                  <div className="rrp-info-row">

                    <span>Tiền khách đưa</span>

                    <strong>
                      {tien(soTienKhachDua)}
                    </strong>

                  </div>

                  <div className="rrp-info-row">

                    <span>Tiền trả khách</span>

                    <strong>
                      {tien(tienThua)}
                    </strong>

                  </div>

                </>

              )}

            </div>

            <div className="rrp-modal-total">

              <span>
                Tổng thanh toán
              </span>

              <strong>
                {tien(tongThanhToan)}
              </strong>

            </div>

            <div className="rrp-modal-actions">

              <button
                type="button"

                className="rrp-modal-cancel"

                onClick={() =>
                  setHienXacNhan(false)
                }
              >

                Quay lại

              </button>

              <button
                type="button"

                className="rrp-modal-confirm"

                autoFocus

                disabled={!coTheThanhToan}

                onClick={() =>
                  void thanhToan()
                }
              >

                <Icon name="check" />

                Xác nhận

              </button>

            </div>

          </div>

        </div>

      )}

    </div>
  );
}
