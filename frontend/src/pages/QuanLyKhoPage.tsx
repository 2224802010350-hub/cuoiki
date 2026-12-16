
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import api from "../services/api";
import "./QuanLyKhoPage.css";

// =====================================================
// KIỂU DỮ LIỆU
// =====================================================

type Tab =
  | "ton-kho"
  | "nhap-kho"
  | "xuat-kho"
  | "tieu-dung"
  | "lich-su";

type DanhMuc = {
  maDanhMucNguyenLieu: number;
  tenDanhMuc: string;
  trangThai: boolean;
};

type NguyenLieu = {
  maNguyenLieu: number;
  tenNguyenLieu: string;
  donViTinh: string;
  maDanhMucNguyenLieu: number | null;
  tenDanhMucNguyenLieu: string;
  trangThai: boolean;
};

type TonKho = {
  maTonKho: number;
  maNguyenLieu: number;
  tenNguyenLieu: string;
  donViTinh: string;
  maDanhMucNguyenLieu: number | null;
  tenDanhMucNguyenLieu: string;
  maChiNhanh: number;
  tenChiNhanh: string;
  soLuongTon: number;
  mucTonToiThieu: number;
  sapHet: boolean;
  ngayCapNhat: string;
};

type NhaCungCap = {
  maNhaCungCap: number;
  tenNhaCungCap: string;
  trangThai: boolean;
};

type NhanVien = {
  maTaiKhoan?: number;
  tenDangNhap: string;
  maChiNhanh: number;
  tenChiNhanh: string;
};

type DongNguyenLieu = {
  maNguyenLieu: number;
  soLuong: string;
  donGiaNhap: string;
};

type PhieuNhap = {
  maPhieuNhap: number;
  tenNhaCungCap: string;
  ngayNhap: string;
  tongTien: number;
  ghiChu: string;
  trangThai: string;
};

type PhieuXuat = {
  maPhieuXuat: number;
  ngayXuat: string;
  lyDoXuat: string;
  ghiChu: string;
  trangThai: string;
};

type ChiTietPhieu = {
  tenNguyenLieu: string;
  donViTinh: string;
  soLuong: number;
  donGiaNhap?: number;
  thanhTien?: number;
};

type ChiTietGiaoDich = {
  maPhieuNhap?: number;
  maPhieuXuat?: number;
  tenNhaCungCap?: string;
  tenChiNhanh: string;
  hoTenNhanVien: string;
  ngayNhap?: string;
  ngayXuat?: string;
  tongTien?: number;
  lyDoXuat?: string;
  ghiChu?: string;
  trangThai: string;
  chiTiet: ChiTietPhieu[];
};

// =====================================================
// HÀM TIỆN ÍCH
// =====================================================

const LY_DO_TIEU_DUNG = "Tiêu dùng hằng ngày";

const taoDong = (): DongNguyenLieu => ({
  maNguyenLieu: 0,
  soLuong: "",
  donGiaNhap: "",
});

const dinhDangSo = (value: number) =>
  value.toLocaleString("vi-VN", {
    maximumFractionDigits: 3,
  });

const dinhDangTien = (value: number) =>
  value.toLocaleString("vi-VN") + " đ";

const dinhDangNgay = (value?: string) =>
  value
    ? new Date(value).toLocaleString("vi-VN", {
        timeZone: "Asia/Ho_Chi_Minh",
      })
    : "—";

const sapXepTen = new Intl.Collator("vi", {
  numeric: true,
  sensitivity: "base",
});

function ngayHomNay() {
  return new Date(Date.now() + 7 * 3600000)
    .toISOString()
    .slice(0, 10);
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

    if (error.response?.status === 401) {
      return "Phiên đăng nhập đã hết hạn.";
    }

    if (error.response?.status === 403) {
      return "Bạn không có quyền thực hiện thao tác.";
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

function trangThaiTon(t: TonKho) {
  if (t.soLuongTon <= 0) {
    return {
      label: "Hết hàng",
      color: "danger",
    };
  }

  if (t.soLuongTon <= t.mucTonToiThieu) {
    return {
      label: "Sắp hết",
      color: "warning",
    };
  }

  return {
    label: "Đủ tồn kho",
    color: "success",
  };
}

// =====================================================
// THANH HIỂN THỊ MỨC TỒN
// =====================================================

function StockLevel({ item }: { item: TonKho }) {
  const state = trangThaiTon(item);

  const percent = Math.max(
    0,
    Math.min(
      100,
      item.soLuongTon /
        Math.max(
          item.soLuongTon,
          item.mucTonToiThieu * 2,
          0.01
        ) * 100
    )
  );

  return (
    <div className="kho-stock-cell">

      <strong>
        {dinhDangSo(item.soLuongTon)}
      </strong>

      <div
        className="kho-stock-track"
        title={
          `Tồn hiện tại: ${item.soLuongTon} ${item.donViTinh}` +
          ` | Tối thiểu: ${item.mucTonToiThieu}`
        }
      >
        <span
          className={state.color}
          style={{ width: `${percent}%` }}
        />
      </div>

    </div>
  );
}

// =====================================================
// COMPONENT CHÍNH
// =====================================================
type ChiNhanh = {
  maChiNhanh: number;
  tenChiNhanh: string;
  trangThai: boolean;
};
export default function QuanLyKhoPage() {
  const navigate = useNavigate();
  const [laChuQuan] = useState(() => {
  try {
    const user = JSON.parse(
      localStorage.getItem("user") || "{}"
    );

    return (
      (user.vaiTro || user.VaiTro) === "ChuQuan"
    );
  } catch {
    return false;
  }
});

const [chiNhanhs, setChiNhanhs] =
  useState<ChiNhanh[]>([]);

const [duLieuSanSang, setDuLieuSanSang] =
  useState(false);

  const [tab, setTab] =
    useState<Tab>("ton-kho");

  const [maChiNhanh, setMaChiNhanh] =
    useState(0);

  const [tenChiNhanh, setTenChiNhanh] =
    useState("");

  const [tonKho, setTonKho] =
    useState<TonKho[]>([]);

  const [nguyenLieu, setNguyenLieu] =
    useState<NguyenLieu[]>([]);

  const [danhMuc, setDanhMuc] =
    useState<DanhMuc[]>([]);

  const [nhaCungCap, setNhaCungCap] =
    useState<NhaCungCap[]>([]);

  const [phieuNhap, setPhieuNhap] =
    useState<PhieuNhap[]>([]);

  const [phieuXuat, setPhieuXuat] =
    useState<PhieuXuat[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [saving, setSaving] =
    useState(false);

  const [loi, setLoi] = useState("");

  const [thongBao, setThongBao] =
    useState("");

  const [tuKhoa, setTuKhoa] =
    useState("");

  const [boLoc, setBoLoc] =
    useState("all");

  const [locDanhMuc, setLocDanhMuc] =
    useState("all");

  const requestLock = useRef(false);

  // =====================================================
  // NHẬP KHO
  // =====================================================

  const [maNhaCungCap, setMaNhaCungCap] =
    useState(0);

  const [ghiChuNhap, setGhiChuNhap] =
    useState("");

  const [dongNhap, setDongNhap] =
    useState<DongNguyenLieu[]>([
      taoDong(),
    ]);

  // =====================================================
  // XUẤT KHO
  // =====================================================

  const [lyDoXuat, setLyDoXuat] =
    useState("Hao hụt");

  const [ghiChuXuat, setGhiChuXuat] =
    useState("");

  const [dongXuat, setDongXuat] =
    useState<DongNguyenLieu[]>([
      taoDong(),
    ]);

  // =====================================================
  // TIÊU DÙNG HẰNG NGÀY
  // =====================================================

  const [ghiChuTieuDung, setGhiChuTieuDung] =
    useState("");

  const [tieuDung, setTieuDung] =
    useState<Record<number, string>>({});

  // =====================================================
  // LỊCH SỬ
  // =====================================================

  const [loaiLichSu, setLoaiLichSu] =
    useState("nhap");

  const [ngayLichSu, setNgayLichSu] =
    useState("");

  const [chiTietPhieu, setChiTietPhieu] =
    useState<ChiTietGiaoDich | null>(null);

  const [dangTaiChiTiet, setDangTaiChiTiet] =
    useState(false);

  // =====================================================
  // MỨC TỒN TỐI THIỂU
  // =====================================================

  const [tonKhoDangSua, setTonKhoDangSua] =
    useState<TonKho | null>(null);

  const [mucToiThieu, setMucToiThieu] =
    useState("");

  // Khóa giao dịch nếu cần xác minh lại
  // sau khi kết nối mạng bị gián đoạn.

  const [canXacMinhGiaoDich, setCanXacMinhGiaoDich] =
    useState(false);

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

  function xuLyLoiGiaoDich(error: unknown) {
    if (
      axios.isAxiosError(error) &&
      (
        !error.response ||
        error.response.status >= 500
      )
    ) {
      setCanXacMinhGiaoDich(true);

      setLoi(
        "Chưa xác định được giao dịch đã lưu hay chưa. " +
        "Hãy kiểm tra lịch sử giao dịch trước khi gửi lại."
      );

      return;
    }

    setLoi(xuLyLoi(error));
  }

  // =====================================================
  // TẢI DỮ LIỆU
  // =====================================================

  async function taiDuLieu(chiNhanh: number) {
    setDuLieuSanSang(false);
    const ketQua = await Promise.allSettled([
      api.get<TonKho[]>(
        `/TonKho/chi-nhanh/${chiNhanh}`
      ),

      api.get<NguyenLieu[]>(
        "/NguyenLieu"
      ),

      api.get<DanhMuc[]>(
        "/DanhMucNguyenLieu"
      ),

      api.get<NhaCungCap[]>(
        "/NhaCungCap"
      ),

      api.get<PhieuNhap[]>(
        `/PhieuNhap/chi-nhanh/${chiNhanh}`
      ),

      api.get<PhieuXuat[]>(
        `/PhieuXuat/chi-nhanh/${chiNhanh}`
      ),
    ] as const);

    const cacLoi: string[] = [];

    if (ketQua[0].status === "fulfilled") {
      setTonKho(ketQua[0].value.data);
    } else {
      cacLoi.push(
        "Tồn kho: " +
        xuLyLoi(ketQua[0].reason)
      );
    }

    if (ketQua[1].status === "fulfilled") {
      setNguyenLieu(ketQua[1].value.data);
    } else {
      cacLoi.push(
        "Nguyên liệu: " +
        xuLyLoi(ketQua[1].reason)
      );
    }

    if (ketQua[2].status === "fulfilled") {
      setDanhMuc(ketQua[2].value.data);
    } else {
      cacLoi.push(
        "Danh mục: " +
        xuLyLoi(ketQua[2].reason)
      );
    }

    if (ketQua[3].status === "fulfilled") {
      setNhaCungCap(ketQua[3].value.data);
    } else {
      cacLoi.push(
        "Nhà cung cấp: " +
        xuLyLoi(ketQua[3].reason)
      );
    }

    if (ketQua[4].status === "fulfilled") {
      setPhieuNhap(ketQua[4].value.data);
    } else {
      cacLoi.push(
        "Phiếu nhập: " +
        xuLyLoi(ketQua[4].reason)
      );
    }

    if (ketQua[5].status === "fulfilled") {
      setPhieuXuat(ketQua[5].value.data);
    } else {
      cacLoi.push(
        "Phiếu xuất: " +
        xuLyLoi(ketQua[5].reason)
      );
    }

    if (cacLoi.length) {
      throw new Error(cacLoi.join(" | "));
    }
    setDuLieuSanSang(true);
  }

  useEffect(() => {
  async function khoiTao() {
    try {
      setLoading(true);
      setLoi("");
      setDuLieuSanSang(false);

      const user = JSON.parse(
        localStorage.getItem("user") || "{}"
      );

      // ========================================
      // CHỦ QUÁN
      // ========================================

      if (
        (user.vaiTro || user.VaiTro) === "ChuQuan"
      ) {
        const response =
          await api.get<ChiNhanh[]>(
            "/ChiNhanh"
          );

        const danhSach =
          response.data.filter(
            cn => cn.trangThai
          );

        setChiNhanhs(danhSach);

        if (!danhSach.length) {
          throw new Error(
            "Không có chi nhánh đang hoạt động."
          );
        }

        const chiNhanh = danhSach[0];

        setMaChiNhanh(
          chiNhanh.maChiNhanh
        );

        setTenChiNhanh(
          chiNhanh.tenChiNhanh
        );

        await taiDuLieu(
          chiNhanh.maChiNhanh
        );

        return;
      }

      // ========================================
      // QUẢN LÝ CHI NHÁNH
      // ========================================

      const response =
        await api.get<NhanVien[]>(
          "/NhanVien"
        );

      const maTaiKhoan =
        user.maTaiKhoan ??
        user.MaTaiKhoan;

      const nhanVien = response.data.find(
        n =>
          maTaiKhoan != null &&
          n.maTaiKhoan != null
            ? String(n.maTaiKhoan) ===
              String(maTaiKhoan)
            : n.tenDangNhap ===
              (
                user.tenDangNhap ||
                user.TenDangNhap
              )
      );

      if (!nhanVien?.maChiNhanh) {
        throw new Error(
          "Không xác định được chi nhánh quản lý."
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

      setMaChiNhanh(
        nhanVien.maChiNhanh
      );

      setTenChiNhanh(
        nhanVien.tenChiNhanh ||
        `Chi nhánh ${nhanVien.maChiNhanh}`
      );

      await taiDuLieu(
        nhanVien.maChiNhanh
      );
    } catch (error) {
      setLoi(xuLyLoi(error));
    } finally {
      setLoading(false);
    }
  }

  void khoiTao();
}, []);
async function doiChiNhanh(value: string) {
  if (
    !laChuQuan ||
    saving ||
    loading ||
    dangTaiChiTiet ||
    canXacMinhGiaoDich ||
    requestLock.current
  ) {
    return;
  }

  const id = Number(value);

  if (id === maChiNhanh)
    return;

  const chiNhanh = chiNhanhs.find(
    cn => cn.maChiNhanh === id
  );

  if (!chiNhanh)
    return;

  const coDuLieuDangNhap =
    maNhaCungCap !== 0 ||
    dongNhap.some(
      d =>
        d.maNguyenLieu > 0 ||
        !!d.soLuong ||
        !!d.donGiaNhap
    ) ||
    dongXuat.some(
      d =>
        d.maNguyenLieu > 0 ||
        !!d.soLuong
    ) ||
    Object.values(tieuDung).some(
      value => !!value
    ) ||
    !!ghiChuNhap ||
    !!ghiChuXuat ||
    !!ghiChuTieuDung;

  if (
    coDuLieuDangNhap &&
    !window.confirm(
      "Dữ liệu chưa lưu sẽ bị xóa khi chuyển chi nhánh. Bạn có muốn tiếp tục?"
    )
  ) {
    return;
  }

  try {
    requestLock.current = true;

    setLoading(true);
    setDuLieuSanSang(false);

    setLoi("");
    setThongBao("");

    setMaChiNhanh(id);

    setTenChiNhanh(
      chiNhanh.tenChiNhanh
    );

    // Xóa dữ liệu của chi nhánh cũ.

    setTonKho([]);
    setPhieuNhap([]);
    setPhieuXuat([]);

    setNguyenLieu([]);
    setDanhMuc([]);
    setNhaCungCap([]);

    // Xóa các phiếu đang nhập dở.

    setDongNhap([taoDong()]);
    setDongXuat([taoDong()]);

    setMaNhaCungCap(0);

    setGhiChuNhap("");
    setGhiChuXuat("");
    setGhiChuTieuDung("");

    setLyDoXuat("Hao hụt");

    setTieuDung({});

    setTuKhoa("");
    setBoLoc("all");
    setLocDanhMuc("all");

    setChiTietPhieu(null);
    setTonKhoDangSua(null);

    setTab("ton-kho");

    await taiDuLieu(id);
  } catch (error) {
    setLoi(xuLyLoi(error));
  } finally {
    requestLock.current = false;
    setLoading(false);
  }
}

  // =====================================================
  // LÀM MỚI
  // =====================================================

  async function lamMoi() {
    if (
      !maChiNhanh ||
      saving ||
      loading
    ) return;

    try {
      setLoading(true);
      setLoi("");

      await taiDuLieu(maChiNhanh);

    } catch (error) {
      setLoi(xuLyLoi(error));

    } finally {
      setLoading(false);
    }
  }

  async function lamMoiSauKhiLuu(
    message: string
  ) {
    setThongBao(message);

    try {
      await taiDuLieu(maChiNhanh);

    } catch (error) {

      setLoi(
        "Đã lưu giao dịch nhưng chưa tải lại được dữ liệu. " +
        "Hãy nhấn Làm mới, không lập lại phiếu. " +
        xuLyLoi(error)
      );
    }
  }

  // =====================================================
  // LỌC VÀ THỐNG KÊ TỒN KHO
  // =====================================================

  function layNguyenLieu(ma: number) {
    return nguyenLieu.find(
      n => n.maNguyenLieu === ma
    );
  }

  function khopDanhMuc(
    id: number | null
  ) {
    return (
      locDanhMuc === "all" ||
      (
        locDanhMuc === "none" &&
        id === null
      ) ||
      String(id) === locDanhMuc
    );
  }

  function khopTuKhoa(ten: string) {
    return boDau(ten).includes(
      boDau(tuKhoa.trim())
    );
  }

  const tonKhoTheoDanhMuc =
    tonKho.filter(
      t => khopDanhMuc(
        t.maDanhMucNguyenLieu
      )
    );

  const duTon =
    tonKhoTheoDanhMuc.filter(
      t => t.soLuongTon > t.mucTonToiThieu
    ).length;

  const sapHet =
    tonKhoTheoDanhMuc.filter(
      t =>
        t.soLuongTon > 0 &&
        t.soLuongTon <= t.mucTonToiThieu
    ).length;

  const hetHang =
    tonKhoTheoDanhMuc.filter(
      t => t.soLuongTon <= 0
    ).length;

  const danhSachLoc =
    tonKhoTheoDanhMuc
      .filter(t => {

        const dungTrangThai =
          boLoc === "all" ||

          (
            boLoc === "du" &&
            t.soLuongTon > t.mucTonToiThieu
          ) ||

          (
            boLoc === "sap-het" &&
            t.soLuongTon > 0 &&
            t.soLuongTon <= t.mucTonToiThieu
          ) ||

          (
            boLoc === "het" &&
            t.soLuongTon <= 0
          );

        return (
          khopTuKhoa(t.tenNguyenLieu) &&
          dungTrangThai
        );

      })
      .sort((a, b) =>
        sapXepTen.compare(
          a.tenDanhMucNguyenLieu || "",
          b.tenDanhMucNguyenLieu || ""
        ) ||
        sapXepTen.compare(
          a.tenNguyenLieu,
          b.tenNguyenLieu
        )
      );

  // Nguyên liệu chưa nhập được hiển thị riêng.

  const chuaNhapKho =
    nguyenLieu.filter(n =>
      n.trangThai &&
      khopDanhMuc(n.maDanhMucNguyenLieu) &&
      khopTuKhoa(n.tenNguyenLieu) &&
      !tonKho.some(
        t => t.maNguyenLieu === n.maNguyenLieu
      )
    );

  // =====================================================
  // CHUYỂN TAB
  // =====================================================

  function doiTab(value: Tab) {
    if (saving) return;

    setTab(value);
    setTuKhoa("");
    setLocDanhMuc("all");
    setBoLoc("all");
    setLoi("");
    setThongBao("");
  }

  // =====================================================
  // DÒNG NHẬP XUẤT KHO
  // =====================================================

  function capNhatDong(
    loai: "nhap" | "xuat",
    index: number,
    data: Partial<DongNguyenLieu>
  ) {
    const setter =
      loai === "nhap"
        ? setDongNhap
        : setDongXuat;

    setter(prev =>
      prev.map((dong, i) =>
        i === index
          ? { ...dong, ...data }
          : dong
      )
    );
  }

  function themDong(
    loai: "nhap" | "xuat"
  ) {
    const setter =
      loai === "nhap"
        ? setDongNhap
        : setDongXuat;

    setter(prev => [
      ...prev,
      taoDong(),
    ]);
  }

  function xoaDong(
    loai: "nhap" | "xuat",
    index: number
  ) {
    const setter =
      loai === "nhap"
        ? setDongNhap
        : setDongXuat;

    setter(prev =>
      prev.length > 1
        ? prev.filter((_, i) => i !== index)
        : [taoDong()]
    );
  }

  function kiemTraDong(
    danhSach: DongNguyenLieu[]
  ) {
    if (!danhSach.length) {
      throw new Error(
        "Phiếu phải có ít nhất một nguyên liệu."
      );
    }

    if (
      danhSach.some(
        d => d.maNguyenLieu <= 0
      )
    ) {
      throw new Error(
        "Vui lòng chọn đầy đủ nguyên liệu."
      );
    }

    if (
      danhSach.some(d =>
        !Number.isFinite(
          Number(d.soLuong)
        ) ||
        Number(d.soLuong) < 0.01
      )
    ) {
      throw new Error(
        "Số lượng phải từ 0,01 trở lên."
      );
    }

    const ids =
      danhSach.map(d => d.maNguyenLieu);

    if (
      new Set(ids).size !== ids.length
    ) {
      throw new Error(
        "Không được chọn trùng nguyên liệu."
      );
    }
  }

  function kiemTraTon(
    danhSach: DongNguyenLieu[]
  ) {
    for (const d of danhSach) {

      const kho = tonKho.find(
        t => t.maNguyenLieu === d.maNguyenLieu
      );

      if (
        !kho ||
        Number(d.soLuong) > kho.soLuongTon
      ) {
        throw new Error(
          `Nguyên liệu ${
            kho?.tenNguyenLieu ||
            layNguyenLieu(
              d.maNguyenLieu
            )?.tenNguyenLieu ||
            ""
          } không đủ tồn kho.`
        );
      }
    }
  }

  const tongTienNhap =
    dongNhap.reduce(
      (tong, d) =>
        tong +
        (Number(d.soLuong) || 0) *
        (Number(d.donGiaNhap) || 0),
      0
    );

 const khoaLuu =
  saving ||
  loading ||
  !maChiNhanh ||
  !duLieuSanSang ||
  canXacMinhGiaoDich;

  // =====================================================
  // LẬP PHIẾU NHẬP
  // =====================================================

  async function xuLyNhapKho() {
    if (
      khoaLuu ||
      requestLock.current
    ) return;

    setLoi("");
    setThongBao("");

    try {

      if (!maNhaCungCap) {
        throw new Error(
          "Vui lòng chọn nhà cung cấp."
        );
      }

      kiemTraDong(dongNhap);

      for (const d of dongNhap) {

        const nl = layNguyenLieu(
          d.maNguyenLieu
        );

        if (
          !nl?.trangThai ||
          nl.donViTinh === "Chưa xác định"
        ) {
          throw new Error(
            "Có nguyên liệu chưa đủ điều kiện nhập kho."
          );
        }

        if (
          !d.donGiaNhap.trim() ||
          !Number.isFinite(
            Number(d.donGiaNhap)
          ) ||
          Number(d.donGiaNhap) < 0
        ) {
          throw new Error(
            "Đơn giá nhập không hợp lệ."
          );
        }
      }

      if (!window.confirm(
        `Xác nhận nhập ${dongNhap.length} nguyên liệu, ` +
        `tổng tiền ${dinhDangTien(tongTienNhap)}?`
      )) return;

      requestLock.current = true;
      setSaving(true);

      const response =
  await api.post(
    "/PhieuNhap",
    {
      maNhaCungCap,

      ghiChu: ghiChuNhap,

      chiTiet: dongNhap.map(d => ({
        maNguyenLieu: d.maNguyenLieu,

        soLuong: Number(d.soLuong),

        donGiaNhap: Number(d.donGiaNhap),
      })),
    },
    {
      params: {
        maChiNhanh,
      },
    }
  );

      setDongNhap([taoDong()]);
      setMaNhaCungCap(0);
      setGhiChuNhap("");
      setTab("ton-kho");
      setLocDanhMuc("all");
      setBoLoc("all");
      setTuKhoa("");

      await lamMoiSauKhiLuu(
        response.data.message ||
        "Nhập kho thành công."
      );

    } catch (error) {

      xuLyLoiGiaoDich(error);

    } finally {

      requestLock.current = false;
      setSaving(false);
    }
  }

  // =====================================================
  // LẬP PHIẾU XUẤT
  // =====================================================

  async function xuLyXuatKho() {
    if (
      khoaLuu ||
      requestLock.current
    ) return;

    setLoi("");
    setThongBao("");

    try {

      if (!lyDoXuat.trim()) {
        throw new Error(
          "Vui lòng nhập lý do xuất kho."
        );
      }

      if (
        lyDoXuat.trim().toLowerCase() ===
        LY_DO_TIEU_DUNG.toLowerCase()
      ) {
        throw new Error(
          "Hãy sử dụng tab Tiêu dùng hằng ngày."
        );
      }

      kiemTraDong(dongXuat);
      kiemTraTon(dongXuat);

      if (!window.confirm(
        `Xác nhận xuất ${dongXuat.length} nguyên liệu? ` +
        "Số lượng sẽ được trừ trực tiếp khỏi tồn kho."
      )) return;

      requestLock.current = true;
      setSaving(true);

      const response =
  await api.post(
    "/PhieuXuat",
    {
      lyDoXuat: lyDoXuat.trim(),

      ghiChu: ghiChuXuat,

      chiTiet: dongXuat.map(d => ({
        maNguyenLieu: d.maNguyenLieu,

        soLuong: Number(d.soLuong),
      })),
    },
    {
      params: {
        maChiNhanh,
      },
    }
  );

      setDongXuat([taoDong()]);
      setGhiChuXuat("");
      setLyDoXuat("Hao hụt");
      setTab("ton-kho");
      setLocDanhMuc("all");
      setBoLoc("all");
      setTuKhoa("");

      await lamMoiSauKhiLuu(
        response.data.message ||
        "Xuất kho thành công."
      );

    } catch (error) {

      xuLyLoiGiaoDich(error);

    } finally {

      requestLock.current = false;
      setSaving(false);
    }
  }

  // =====================================================
  // TIÊU DÙNG HẰNG NGÀY
  // =====================================================

  const danhSachTieuDung =
    tonKho
      .filter(t =>
        t.soLuongTon > 0 &&
        khopDanhMuc(t.maDanhMucNguyenLieu) &&
        khopTuKhoa(t.tenNguyenLieu)
      )
      .sort((a, b) =>
        sapXepTen.compare(
          a.tenNguyenLieu,
          b.tenNguyenLieu
        )
      );

  const cacDongTieuDung =
    Object.entries(tieuDung)
      .filter(
        ([, value]) => value.trim() !== ""
      );

  const soDongTieuDung =
    cacDongTieuDung.filter(
      ([, value]) => Number(value) > 0
    ).length;

  const soPhieuTieuDungHomNay =
    phieuXuat.filter(p =>
      p.lyDoXuat === LY_DO_TIEU_DUNG &&
      p.trangThai === "DaXuat" &&
      p.ngayXuat.substring(0, 10) === ngayHomNay()
    ).length;

  async function luuTieuDung() {
    if (
      khoaLuu ||
      requestLock.current
    ) return;

    setLoi("");
    setThongBao("");

    try {

      if (
        cacDongTieuDung.some(([, value]) =>
          !Number.isFinite(Number(value)) ||
          Number(value) < 0 ||
          (
            Number(value) > 0 &&
            Number(value) < 0.01
          )
        )
      ) {
        throw new Error(
          "Số lượng tiêu dùng phải bằng 0 hoặc từ 0,01 trở lên."
        );
      }

      const chiTiet =
        cacDongTieuDung
          .filter(
            ([, value]) => Number(value) > 0
          )
          .map(([id, value]) => ({
            maNguyenLieu: Number(id),
            soLuong: value,
            donGiaNhap: "",
          }));

      kiemTraDong(chiTiet);
      kiemTraTon(chiTiet);

      const xacNhan = window.confirm(
        `Ghi nhận tiêu dùng ${chiTiet.length} mặt hàng? ` +
        "Số lượng này sẽ được trừ trực tiếp khỏi tồn kho. " +
        "Chỉ nhập lượng chưa được ghi nhận trước đó."
      );

      if (!xacNhan) return;

      requestLock.current = true;
      setSaving(true);

      const response =
  await api.post(
    "/PhieuXuat",
    {
      lyDoXuat: LY_DO_TIEU_DUNG,

      ghiChu: ghiChuTieuDung,

      chiTiet: chiTiet.map(d => ({
        maNguyenLieu: d.maNguyenLieu,

        soLuong: Number(d.soLuong),
      })),
    },
    {
      params: {
        maChiNhanh,
      },
    }
  );

      setTieuDung({});
      setGhiChuTieuDung("");

      await lamMoiSauKhiLuu(
        response.data.message ||
        "Đã ghi nhận tiêu dùng hằng ngày."
      );

    } catch (error) {

      xuLyLoiGiaoDich(error);

    } finally {

      requestLock.current = false;
      setSaving(false);
    }
  }

  // =====================================================
  // CẬP NHẬT MỨC TỒN TỐI THIỂU
  // =====================================================

  async function luuMucToiThieu() {
    if (
      !tonKhoDangSua ||
      khoaLuu ||
      requestLock.current
    ) return;

    const value =
      Number(mucToiThieu);

    if (
      !mucToiThieu.trim() ||
      !Number.isFinite(value) ||
      value < 0
    ) {
      setLoi(
        "Mức tồn tối thiểu không hợp lệ."
      );
      return;
    }

    requestLock.current = true;

    try {

      setSaving(true);
      setLoi("");
      setThongBao("");

      await api.patch(
        `/TonKho/${tonKhoDangSua.maTonKho}/muc-toi-thieu`,
        {
          mucTonToiThieu: value,
        }
      );

      setTonKhoDangSua(null);

      await lamMoiSauKhiLuu(
        "Cập nhật mức tồn tối thiểu thành công."
      );

    } catch (error) {

      setLoi(xuLyLoi(error));

    } finally {

      requestLock.current = false;
      setSaving(false);
    }
  }

  // =====================================================
  // LỊCH SỬ GIAO DỊCH
  // =====================================================

  async function xemChiTiet(
    loai: "nhap" | "xuat",
    id: number
  ) {
    if (dangTaiChiTiet) return;

    try {

      setDangTaiChiTiet(true);
      setLoi("");

      const controller =
        loai === "nhap"
          ? "PhieuNhap"
          : "PhieuXuat";

      const response =
        await api.get<ChiTietGiaoDich>(
          `/${controller}/${id}`
        );

      setChiTietPhieu(response.data);

    } catch (error) {

      setLoi(xuLyLoi(error));

    } finally {

      setDangTaiChiTiet(false);
    }
  }

  const phieuNhapHienThi =
    phieuNhap
      .filter(p =>
        !ngayLichSu ||
        p.ngayNhap.substring(0, 10) === ngayLichSu
      )
      .sort((a, b) =>
        new Date(b.ngayNhap).getTime() -
        new Date(a.ngayNhap).getTime()
      );

  const phieuXuatHienThi =
    phieuXuat
      .filter(p => {

        const dungLoai =
          loaiLichSu === "tieu-dung"
            ? p.lyDoXuat === LY_DO_TIEU_DUNG
            : p.lyDoXuat !== LY_DO_TIEU_DUNG;

        const dungNgay =
          !ngayLichSu ||
          p.ngayXuat.substring(0, 10) === ngayLichSu;

        return dungLoai && dungNgay;

      })
      .sort((a, b) =>
        new Date(b.ngayXuat).getTime() -
        new Date(a.ngayXuat).getTime()
      );

  // =====================================================
  // THANH DANH MỤC
  // =====================================================

  function hienDanhMuc() {
    return (

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "10px",
          marginBottom: "20px",
        }}
      >

        <button
          className={`kho-btn ${
            locDanhMuc === "all"
              ? "kho-btn-primary"
              : "kho-btn-outline"
          }`}
          onClick={() => setLocDanhMuc("all")}
          disabled={saving}
        >
          Tất cả
        </button>

        {danhMuc.map(d => (

          <button
            key={d.maDanhMucNguyenLieu}
            className={`kho-btn ${
              locDanhMuc ===
              String(d.maDanhMucNguyenLieu)
                ? "kho-btn-primary"
                : "kho-btn-outline"
            }`}
            onClick={() =>
              setLocDanhMuc(
                String(d.maDanhMucNguyenLieu)
              )
            }
            disabled={saving}
          >

            {d.tenDanhMuc}

          </button>

        ))}

        {nguyenLieu.some(
          n => n.maDanhMucNguyenLieu === null
        ) && (

          <button
            className={`kho-btn ${
              locDanhMuc === "none"
                ? "kho-btn-primary"
                : "kho-btn-outline"
            }`}
            onClick={() =>
              setLocDanhMuc("none")
            }
            disabled={saving}
          >
            Chưa phân loại
          </button>

        )}

      </div>
    );
  }

  // =====================================================
  // BẢNG NHẬP XUẤT KHO
  // =====================================================

  function hienThiDong(
    loai: "nhap" | "xuat"
  ) {
    const danhSach =
      loai === "nhap"
        ? dongNhap
        : dongXuat;

    return (
      <>

        <div className="kho-section-heading">

          <h3>Chi tiết nguyên liệu</h3>

          <button
            className="kho-btn kho-btn-outline"
            onClick={() => themDong(loai)}
            disabled={saving}
          >
            + Thêm nguyên liệu
          </button>

        </div>

        <div className="kho-table-scroll">

          <table className="kho-table">

            <thead>

              <tr>

                <th>Nguyên liệu</th>
                <th>ĐVT</th>

                {loai === "xuat" && (
                  <th>Tồn hiện tại</th>
                )}

                <th>Số lượng</th>

                {loai === "nhap" && (
                  <>
                    <th>Đơn giá</th>
                    <th>Thành tiền</th>
                  </>
                )}

                <th>Thao tác</th>

              </tr>

            </thead>

            <tbody>

              {danhSach.map((dong, index) => {

                const nl = layNguyenLieu(
                  dong.maNguyenLieu
                );

                const kho = tonKho.find(
                  t => t.maNguyenLieu === dong.maNguyenLieu
                );

                const danhSachChon =
                  nguyenLieu.filter(n => {

                    if (
                      n.maNguyenLieu === dong.maNguyenLieu
                    ) return true;

                    if (loai === "nhap") {
                      return (
                        n.trangThai &&
                        n.donViTinh !== "Chưa xác định" &&
                        khopDanhMuc(
                          n.maDanhMucNguyenLieu
                        )
                      );
                    }

                    return (
                      khopDanhMuc(
                        n.maDanhMucNguyenLieu
                      ) &&
                      tonKho.some(t =>
                        t.maNguyenLieu === n.maNguyenLieu &&
                        t.soLuongTon > 0
                      )
                    );
                  })
                  .sort((a, b) =>
                    sapXepTen.compare(
                      a.tenNguyenLieu,
                      b.tenNguyenLieu
                    )
                  );

                const nhom =
                  Array.from(
                    new Set(
                      danhSachChon.map(n =>
                        n.tenDanhMucNguyenLieu ||
                        "Chưa phân loại"
                      )
                    )
                  );

                const vuotTon =
                  loai === "xuat" &&
                  Number(dong.soLuong) >
                    (kho?.soLuongTon || 0);

                return (

                  <tr key={index}>

                    <td>

                      <select
                        value={dong.maNguyenLieu}
                        disabled={saving}
                        aria-label={`Nguyên liệu dòng ${index + 1}`}
                        onChange={e =>
                          capNhatDong(loai, index, {
                            maNguyenLieu:
                              Number(e.target.value),
                          })
                        }
                      >

                        <option value={0}>
                          Chọn nguyên liệu
                        </option>

                        {nhom.map(tenNhom => (

                          <optgroup
                            key={tenNhom}
                            label={tenNhom}
                          >

                            {danhSachChon
                              .filter(n =>
                                (
                                  n.tenDanhMucNguyenLieu ||
                                  "Chưa phân loại"
                                ) === tenNhom
                              )
                              .map(n => (

                                <option
                                  key={n.maNguyenLieu}
                                  value={n.maNguyenLieu}
                                  disabled={danhSach.some(
                                    (d, i) =>
                                      i !== index &&
                                      d.maNguyenLieu === n.maNguyenLieu
                                  )}
                                >

                                  {n.tenNguyenLieu}

                                  {!n.trangThai
                                    ? " (Ngừng sử dụng)"
                                    : ""}

                                </option>

                              ))}

                          </optgroup>

                        ))}

                      </select>

                    </td>

                    <td>
                      {nl?.donViTinh || "—"}
                    </td>

                    {loai === "xuat" && (

                      <td>
                        {dinhDangSo(
                          kho?.soLuongTon || 0
                        )}
                      </td>

                    )}

                    <td>

                      <input
                        className={
                          vuotTon
                            ? "kho-input-error"
                            : ""
                        }
                        type="number"
                        min="0.01"
                        step="0.01"
                        value={dong.soLuong}
                        disabled={saving}
                        placeholder="0"
                        aria-label={`Số lượng dòng ${index + 1}`}
                        onChange={e =>
                          capNhatDong(loai, index, {
                            soLuong: e.target.value,
                          })
                        }
                      />

                      {vuotTon && (
                        <small className="kho-text-danger">
                          Vượt tồn kho
                        </small>
                      )}

                    </td>

                    {loai === "nhap" && (

                      <>

                        <td>

                          <input
                            type="number"
                            min="0"
                            step="1"
                            value={dong.donGiaNhap}
                            disabled={saving}
                            placeholder="0"
                            aria-label={`Đơn giá dòng ${index + 1}`}
                            onChange={e =>
                              capNhatDong(loai, index, {
                                donGiaNhap: e.target.value,
                              })
                            }
                          />

                        </td>

                        <td className="kho-nowrap">

                          <strong>

                            {dinhDangTien(
                              (Number(dong.soLuong) || 0) *
                              (Number(dong.donGiaNhap) || 0)
                            )}

                          </strong>

                        </td>

                      </>

                    )}

                    <td>

                      <button
                        className="kho-btn kho-btn-danger"
                        disabled={saving}
                        onClick={() =>
                          xoaDong(loai, index)
                        }
                      >
                        × Xóa
                      </button>

                    </td>

                  </tr>

                );

              })}

            </tbody>

          </table>

        </div>

      </>
    );
  }

  // =====================================================
  // GIAO DIỆN CHÍNH
  // =====================================================

  return (

    <div className="kho-page">

      

      {/* BANNER */}

      <section className="kho-hero">

        <div className="kho-hero-content">

          <small>
            INVENTORY MANAGEMENT
          </small>

          <h1>Quản lý kho nguyên liệu</h1>

          <p>
            Kiểm soát tồn kho, nhập xuất hàng
            và nhu cầu sử dụng nguyên liệu.
          </p>

          <span className="kho-branch">

            ◉ {tenChiNhanh ||
              "Quản lý chi nhánh"}

          </span>

        </div>

        <div
          className="kho-hero-art"
          aria-hidden="true"
        />

      </section>
            

      {/* CHỌN CHI NHÁNH - CHỦ QUÁN */}

      {laChuQuan && (
        <section className="kho-branch-selector">
          <div>
            <strong>Chi nhánh quản lý</strong>

            <p>
              Chọn chi nhánh để xem và thực hiện
              các giao dịch kho.
            </p>
          </div>

          <select
            value={maChiNhanh || ""}
            disabled={
              loading ||
              saving ||
              dangTaiChiTiet ||
              canXacMinhGiaoDich
            }
            onChange={e =>
              void doiChiNhanh(e.target.value)
            }
          >
            <option value="">
              Chọn chi nhánh
            </option>

            {chiNhanhs.map(cn => (
              <option
                key={cn.maChiNhanh}
                value={cn.maChiNhanh}
              >
                {cn.tenChiNhanh}
              </option>
            ))}
          </select>
        </section>
      )}

     

      {/* TAB NGHIỆP VỤ */}

      <nav className="kho-tabs">

        {(
          [
            ["ton-kho", "▦ Tồn kho"],
            ["nhap-kho", "↓ Nhập kho"],
            ["xuat-kho", "↑ Xuất kho"],
            ["tieu-dung", "◷ Tiêu dùng hằng ngày"],
            ["lich-su", "☷ Lịch sử giao dịch"],
          ] as [Tab, string][]
        ).map(([value, label]) => (

          <button
            key={value}
            className={`kho-tab ${
              tab === value
                ? "active"
                : ""
            }`}
            onClick={() => doiTab(value)}
            disabled={saving}
            aria-pressed={tab === value}
          >

            {label}

          </button>

        ))}

      </nav>

      {/* THÔNG BÁO */}

      {loi && (

        <div
          className="kho-alert-error"
          role="alert"
        >
          {loi}
        </div>

      )}

      {thongBao && (

        <div
          className="kho-alert-success"
          role="status"
        >
          ✓ {thongBao}
        </div>

      )}

      {canXacMinhGiaoDich && (

        <div className="kho-alert-warning">

          <strong>
            Cần xác minh giao dịch
          </strong>

          <p>
            Hệ thống chưa xác định được phiếu vừa gửi
            đã lưu hay chưa. Kiểm tra lịch sử nhập,
            xuất hoặc tiêu dùng trước khi gửi lại
            để tránh trừ hoặc cộng kho hai lần.
          </p>

          <div className="kho-actions">

            <button
              className="kho-btn kho-btn-outline"
              onClick={() => {
                doiTab("lich-su");
                void lamMoi();
              }}
              disabled={loading || saving}
            >
              Xem lịch sử
            </button>

            <button
              className="kho-btn kho-btn-outline"
              disabled={loading || saving}
              onClick={async () => {

                if (!window.confirm(
                  "Bạn đã kiểm tra lịch sử và xác định " +
                  "giao dịch trước đó chưa được ghi nhận?"
                )) return;

                try {

                  setLoading(true);

                  await taiDuLieu(maChiNhanh);

                  setCanXacMinhGiaoDich(false);
                  setLoi("");

                } catch (error) {

                  setLoi(xuLyLoi(error));

                } finally {

                  setLoading(false);
                }
              }}
            >
              Xác nhận đã kiểm tra
            </button>

            <button
              className="kho-btn kho-btn-primary"
              disabled={loading || saving}
              onClick={() => {

                if (!window.confirm(
                  "Xóa toàn bộ bản nháp nhập, xuất và tiêu dùng? " +
                  "Các giao dịch đã lưu trong SQL không bị xóa."
                )) return;

                setDongNhap([taoDong()]);
                setDongXuat([taoDong()]);
                setTieuDung({});
                setGhiChuNhap("");
                setGhiChuXuat("");
                setGhiChuTieuDung("");
                setMaNhaCungCap(0);
                setCanXacMinhGiaoDich(false);
                setLoi("");
                setTab("ton-kho");
                void lamMoi();

              }}
            >
              Bỏ bản nháp
            </button>

          </div>

        </div>

      )}

      {loading ? (

        <div className="kho-panel">
          Đang tải dữ liệu kho...
        </div>

      ) : (

        <>

          {/* ===========================================
              TAB TỒN KHO
          =========================================== */}

          {tab === "ton-kho" && (

            <>

              {hienDanhMuc()}

              <div className="kho-stats">

                <div className="kho-stat">

                  <span>Mặt hàng trong kho</span>

                  <strong>
                    {tonKhoTheoDanhMuc.length}
                  </strong>

                </div>

                <div className="kho-stat">

                  <span>Đủ tồn kho</span>

                  <strong>
                    {duTon}
                  </strong>

                </div>

                <div className="kho-stat warning">

                  <span>Sắp hết</span>

                  <strong>
                    {sapHet}
                  </strong>

                </div>

                <div className="kho-stat danger">

                  <span>Hết hàng</span>

                  <strong>
                    {hetHang}
                  </strong>

                </div>

              </div>

              <section className="kho-panel">

                <div className="kho-section-heading">

                  <div>

                    <h2>Danh sách tồn kho</h2>

                    <p
                      style={{
                        fontSize: "12px",
                        color: "#849185",
                        margin: "10px 0 0",
                      }}
                    >

                      {danhSachLoc.length}
                      {" / "}
                      {tonKhoTheoDanhMuc.length}
                      {" "}nguyên liệu

                    </p>

                  </div>

                  <div
                    style={{
                      display: "flex",
                      gap: "10px",
                      flexWrap: "wrap",
                    }}
                  >

                    <button
                      className="kho-btn kho-btn-outline"
                      onClick={() => void lamMoi()}
                      disabled={saving || !maChiNhanh}
                    >
                      ↻ Làm mới
                    </button>

                    <button
                      className="kho-btn kho-btn-primary"
                      onClick={() => doiTab("nhap-kho")}
                      disabled={saving || !maChiNhanh}
                    >
                      + Nhập kho
                    </button>

                  </div>

                </div>

                <div className="kho-filters">

                  <input
                    placeholder="Tìm kiếm nguyên liệu..."
                    value={tuKhoa}
                    onChange={e =>
                      setTuKhoa(e.target.value)
                    }
                    aria-label="Tìm nguyên liệu"
                  />

                  <select
                    value={boLoc}
                    onChange={e =>
                      setBoLoc(e.target.value)
                    }
                    aria-label="Trạng thái tồn kho"
                  >

                    <option value="all">
                      Tất cả trạng thái
                    </option>

                    <option value="du">
                      Đủ tồn kho
                    </option>

                    <option value="sap-het">
                      Sắp hết
                    </option>

                    <option value="het">
                      Hết hàng
                    </option>

                  </select>

                </div>

                <div className="kho-table-scroll">

                  <table className="kho-table">

                    <thead>

                      <tr>

                        <th>STT</th>
                        <th>Nguyên liệu</th>
                        <th>Danh mục</th>
                        <th>ĐVT</th>
                        <th>Số lượng tồn</th>
                        <th>Tồn tối thiểu</th>
                        <th>Trạng thái</th>
                        <th>Thao tác</th>

                      </tr>

                    </thead>

                    <tbody>

                      {danhSachLoc.map((t, i) => {

                        const state =
                          trangThaiTon(t);

                        return (

                          <tr key={t.maTonKho}>

                            <td>{i + 1}</td>

                            <td className="kho-name">

                              {t.tenNguyenLieu}

                            </td>

                            <td>

                              {t.tenDanhMucNguyenLieu ||
                                "Chưa phân loại"}

                            </td>

                            <td>{t.donViTinh}</td>

                            <td>

                              <StockLevel item={t} />

                            </td>

                            <td>

                              {dinhDangSo(
                                t.mucTonToiThieu
                              )}

                            </td>

                            <td>

                              <span
                                className={
                                  `kho-status ${state.color}`
                                }
                              >

                                {state.label}

                              </span>

                            </td>

                            <td>

                              <button
                                className="kho-btn kho-btn-outline"
                                disabled={saving}
                                onClick={() => {

                                  setTonKhoDangSua(t);

                                  setMucToiThieu(
                                    String(
                                      t.mucTonToiThieu
                                    )
                                  );

                                  setLoi("");

                                }}
                              >
                                ✎ Chỉnh mức tồn
                              </button>

                            </td>

                          </tr>

                        );

                      })}

                      {!danhSachLoc.length && (

                        <tr>

                          <td
                            colSpan={8}
                            className="kho-empty"
                          >

                            Không có dữ liệu tồn kho phù hợp.

                          </td>

                        </tr>

                      )}

                    </tbody>

                  </table>

                </div>

                <p
                  style={{
                    fontSize: "11px",
                    color: "#849185",
                    margin: "14px 0 0",
                  }}
                >

                  Thanh mức tồn thể hiện tương quan giữa
                  tồn hiện tại và hai lần mức tồn tối thiểu.

                </p>

              </section>

              {/* NGUYÊN LIỆU CHƯA NHẬP */}

              {boLoc === "all" &&
                chuaNhapKho.length > 0 && (

                  <section
                    className="kho-panel"
                    style={{ marginTop: "20px" }}
                  >

                    <div className="kho-section-heading">

                      <h2>
                        Nguyên liệu chưa nhập kho
                        ({chuaNhapKho.length})
                      </h2>

                    </div>

                    <p>

                      Các mặt hàng đã được khai báo nhưng
                      chưa có dòng tồn kho tại chi nhánh.

                    </p>

                    <div className="kho-table-scroll">

                      <table className="kho-table">

                        <thead>

                          <tr>

                            <th>Nguyên liệu</th>
                            <th>Danh mục</th>
                            <th>ĐVT</th>
                            <th>Trạng thái</th>

                          </tr>

                        </thead>

                        <tbody>

                          {chuaNhapKho.map(n => (

                            <tr key={n.maNguyenLieu}>

                              <td className="kho-name">

                                {n.tenNguyenLieu}

                              </td>

                              <td>

                                {n.tenDanhMucNguyenLieu ||
                                  "Chưa phân loại"}

                              </td>

                              <td>

                                {n.donViTinh}

                              </td>

                              <td>

                                <span className="kho-status warning">

                                  Chưa nhập kho

                                </span>

                              </td>

                            </tr>

                          ))}

                        </tbody>

                      </table>

                    </div>

                  </section>

                )}

            </>

          )}

          {/* ===========================================
              TAB NHẬP KHO
          =========================================== */}

          {tab === "nhap-kho" && (

            <>

              <div className="kho-stats">

                <div className="kho-stat">

                  <span>Số dòng nguyên liệu</span>

                  <strong>

                    {dongNhap.filter(
                      d => d.maNguyenLieu > 0
                    ).length}

                  </strong>

                </div>

                <div className="kho-stat">

                  <span>Nhà cung cấp hoạt động</span>

                  <strong>

                    {nhaCungCap.filter(
                      n => n.trangThai
                    ).length}

                  </strong>

                </div>

                <div className="kho-stat">

                  <span>Phiếu nhập hôm nay</span>

                  <strong>

                    {phieuNhap.filter(p =>
                      p.trangThai === "DaNhap" &&
                      p.ngayNhap.slice(0, 10) === ngayHomNay()
                    ).length}

                  </strong>

                </div>

              </div>

              <section className="kho-panel">

                <div className="kho-section-heading">

                  <h2>Lập phiếu nhập kho</h2>

                  <span className="kho-status success">
                    Nhập hàng
                  </span>

                </div>

                <p>

                  Ghi nhận nguyên liệu nhập từ nhà cung cấp.
                  Hệ thống sẽ tự động cập nhật tồn kho
                  sau khi xác nhận.

                </p>

                <div className="kho-form-grid">

                  <div className="kho-field">

                    <label>
                      Nhà cung cấp *
                    </label>

                    <select
                      value={maNhaCungCap}
                      onChange={e =>
                        setMaNhaCungCap(
                          Number(e.target.value)
                        )
                      }
                      disabled={saving}
                    >

                      <option value={0}>
                        Chọn nhà cung cấp
                      </option>

                      {nhaCungCap
                        .filter(n => n.trangThai)
                        .map(n => (

                          <option
                            key={n.maNhaCungCap}
                            value={n.maNhaCungCap}
                          >

                            {n.tenNhaCungCap}

                          </option>

                        ))}

                    </select>

                  </div>

                  <div className="kho-field">

                    <label>
                      Ghi chú nhập hàng
                    </label>

                    <textarea
                      value={ghiChuNhap}
                      onChange={e =>
                        setGhiChuNhap(e.target.value)
                      }
                      maxLength={500}
                      placeholder="Thông tin đơn hàng, giao nhận..."
                      disabled={saving}
                    />

                  </div>

                </div>

                <h3>Chọn nhóm nguyên liệu</h3>

                {hienDanhMuc()}

                {hienThiDong("nhap")}

                <div className="kho-total">

                  <span>

                    Tổng tiền nhập kho

                  </span>

                  <strong>

                    {dinhDangTien(tongTienNhap)}

                  </strong>

                </div>

                <div className="kho-actions">

                  <button
                    className="kho-btn kho-btn-outline"
                    disabled={saving}
                    onClick={() => {

                      if (window.confirm(
                        "Xóa bản nháp phiếu nhập hiện tại?"
                      )) {

                        setDongNhap([taoDong()]);
                        setGhiChuNhap("");
                        setMaNhaCungCap(0);

                      }

                    }}
                  >
                    Xóa bản nháp
                  </button>

                  <button
                    className="kho-btn kho-btn-primary"
                    onClick={() => void xuLyNhapKho()}
                    disabled={khoaLuu}
                  >

                    {saving
                      ? "Đang lưu..."
                      : "✓ Xác nhận nhập kho"}

                  </button>

                </div>

              </section>

            </>

          )}

          {/* ===========================================
              TAB XUẤT KHO
          =========================================== */}

          {tab === "xuat-kho" && (

            <section className="kho-panel">

              <div className="kho-section-heading">

                <h2>Lập phiếu xuất kho</h2>

                <span className="kho-status warning">

                  Xuất nguyên liệu

                </span>

              </div>

              <p>

                Dùng cho hao hụt, hư hỏng, trả hàng
                hoặc xuất kho vì lý do khác.

              </p>

              <div className="kho-form-grid">

                <div className="kho-field">

                  <label>Lý do xuất kho *</label>

                  <input
                    list="kho-ly-do-xuat"
                    value={lyDoXuat}
                    onChange={e =>
                      setLyDoXuat(e.target.value)
                    }
                    maxLength={150}
                    disabled={saving}
                  />

                  <datalist id="kho-ly-do-xuat">

                    <option value="Hao hụt" />
                    <option value="Hư hỏng" />
                    <option value="Hết hạn sử dụng" />
                    <option value="Trả nhà cung cấp" />
                    <option value="Xuất khác" />

                  </datalist>

                </div>

                <div className="kho-field">

                  <label>Ghi chú</label>

                  <textarea
                    value={ghiChuXuat}
                    onChange={e =>
                      setGhiChuXuat(e.target.value)
                    }
                    maxLength={500}
                    placeholder="Mô tả lý do xuất kho..."
                    disabled={saving}
                  />

                </div>

              </div>

              <h3>Chọn nhóm nguyên liệu</h3>

              {hienDanhMuc()}

              {hienThiDong("xuat")}

              <div className="kho-total">

                <span>

                  Số mặt hàng đã chọn

                </span>

                <strong>

                  {dongXuat.filter(
                    d => d.maNguyenLieu > 0
                  ).length}

                </strong>

              </div>

              <div className="kho-actions">

                <button
                  className="kho-btn kho-btn-outline"
                  disabled={saving}
                  onClick={() => {

                    if (window.confirm(
                      "Xóa bản nháp phiếu xuất?"
                    )) {

                      setDongXuat([taoDong()]);
                      setGhiChuXuat("");
                      setLyDoXuat("Hao hụt");

                    }

                  }}
                >
                  Xóa bản nháp
                </button>

                <button
                  className="kho-btn kho-btn-primary"
                  onClick={() => void xuLyXuatKho()}
                  disabled={khoaLuu}
                >

                  {saving
                    ? "Đang lưu..."
                    : "✓ Xác nhận xuất kho"}

                </button>

              </div>

            </section>

          )}

          {/* ===========================================
              TAB TIÊU DÙNG HẰNG NGÀY
          =========================================== */}

          {tab === "tieu-dung" && (

            <>

              <div className="kho-stats">

                <div className="kho-stat">

                  <span>Ngày ghi nhận</span>

                  <strong style={{ fontSize: "22px" }}>

                    {new Date().toLocaleDateString(
                      "vi-VN",
                      {
                        timeZone: "Asia/Ho_Chi_Minh",
                      }
                    )}

                  </strong>

                </div>

                <div className="kho-stat">

                  <span>Phiếu tiêu dùng hôm nay</span>

                  <strong>

                    {soPhieuTieuDungHomNay}

                  </strong>

                </div>

                <div className="kho-stat">

                  <span>Mặt hàng đang nhập liệu</span>

                  <strong>

                    {soDongTieuDung}

                  </strong>

                </div>

              </div>

              <section className="kho-panel">

                <div className="kho-section-heading">

                  <h2>
                    Ghi nhận tiêu dùng hằng ngày
                  </h2>

                  <button
                    className="kho-btn kho-btn-outline"
                    disabled={saving}
                    onClick={() => void lamMoi()}
                  >
                    ↻ Làm mới
                  </button>

                </div>

                <div className="kho-alert-warning">

                  Nhập lượng nguyên liệu thực tế đã sử dụng
                  nhưng chưa được ghi nhận. Khi xác nhận,
                  hệ thống sẽ tự động trừ tồn kho.

                  Không lập lại phiếu cho lượng đã xuất.

                </div>

                {hienDanhMuc()}

                <div className="kho-filters">

                  <input
                    value={tuKhoa}
                    onChange={e =>
                      setTuKhoa(e.target.value)
                    }
                    placeholder="Tìm kiếm nguyên liệu..."
                    aria-label="Tìm nguyên liệu tiêu dùng"
                  />

                </div>

                <div className="kho-table-scroll">

                  <table className="kho-table">

                    <thead>

                      <tr>

                        <th>STT</th>
                        <th>Nguyên liệu</th>
                        <th>Danh mục</th>
                        <th>ĐVT</th>
                        <th>Tồn hiện tại</th>
                        <th>Tiêu dùng</th>
                        <th>Tồn dự kiến</th>

                      </tr>

                    </thead>

                    <tbody>

                      {danhSachTieuDung.map((t, i) => {

                        const value =
                          tieuDung[t.maNguyenLieu] || "";

                        const soLuong =
                          Number(value) || 0;

                        const vuotTon =
                          soLuong > t.soLuongTon;

                        const khongHopLe =
                          vuotTon ||
                          soLuong < 0 ||
                          (
                            soLuong > 0 &&
                            soLuong < 0.01
                          );

                        return (

                          <tr key={t.maTonKho}>

                            <td>

                              {i + 1}

                            </td>

                            <td className="kho-name">

                              {t.tenNguyenLieu}

                            </td>

                            <td>

                              {t.tenDanhMucNguyenLieu ||
                                "Chưa phân loại"}

                            </td>

                            <td>

                              {t.donViTinh}

                            </td>

                            <td>

                              <StockLevel item={t} />

                            </td>

                            <td>

                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                max={t.soLuongTon}
                                value={value}
                                className={
                                  khongHopLe
                                    ? "kho-input-error"
                                    : ""
                                }
                                onChange={e =>
                                  setTieuDung(prev => ({
                                    ...prev,

                                    [t.maNguyenLieu]:
                                      e.target.value,

                                  }))
                                }
                                placeholder="0"
                                disabled={saving}
                                aria-label={
                                  `Tiêu dùng ${t.tenNguyenLieu}`
                                }
                                style={{
                                  width: "110px",
                                }}
                              />

                              {khongHopLe && (

                                <small className="kho-text-danger">

                                  {vuotTon
                                    ? "Vượt tồn kho"
                                    : "Số lượng không hợp lệ"}

                                </small>

                              )}

                            </td>

                            <td
                              style={{
                                color: khongHopLe
                                  ? "#bd392c"
                                  : "#155738",

                                fontWeight: 700,
                              }}
                            >

                              {dinhDangSo(
                                t.soLuongTon - soLuong
                              )}

                            </td>

                          </tr>

                        );

                      })}

                      {!danhSachTieuDung.length && (

                        <tr>

                          <td
                            colSpan={7}
                            className="kho-empty"
                          >

                            Không có nguyên liệu còn tồn
                            trong nhóm này.

                          </td>

                        </tr>

                      )}

                    </tbody>

                  </table>

                </div>

                <div
                  className="kho-field"
                  style={{ marginTop: "20px" }}
                >

                  <label>
                    Ghi chú tiêu dùng
                  </label>

                  <textarea
                    value={ghiChuTieuDung}
                    onChange={e =>
                      setGhiChuTieuDung(e.target.value)
                    }
                    maxLength={500}
                    placeholder="Ghi chú ca làm hoặc tình hình sử dụng..."
                    disabled={saving}
                  />

                </div>

                <div className="kho-total">

                  <span>

                    Số mặt hàng ghi nhận
                    (tất cả danh mục)

                  </span>

                  <strong>

                    {soDongTieuDung}

                  </strong>

                </div>

                <div className="kho-actions">

                  <button
                    className="kho-btn kho-btn-outline"
                    disabled={saving}
                    onClick={() => {

                      if (window.confirm(
                        "Xóa toàn bộ số liệu đang nhập?"
                      )) {

                        setTieuDung({});

                      }

                    }}
                  >

                    Xóa dữ liệu nhập

                  </button>

                  <button
                    className="kho-btn kho-btn-primary"
                    onClick={() => void luuTieuDung()}
                    disabled={
                      khoaLuu ||
                      soDongTieuDung === 0
                    }
                  >

                    {saving
                      ? "Đang lưu..."
                      : "✓ Xác nhận tiêu dùng"}

                  </button>

                </div>

              </section>

            </>

          )}

          {/* ===========================================
              TAB LỊCH SỬ GIAO DỊCH
          =========================================== */}

          {tab === "lich-su" && (

            <>

              <div className="kho-stats">

                <div className="kho-stat">

                  <span>Phiếu nhập đã ghi nhận</span>

                  <strong>

                    {phieuNhap.filter(
                      p => p.trangThai === "DaNhap"
                    ).length}

                  </strong>

                </div>

                <div className="kho-stat">

                  <span>Phiếu xuất đã ghi nhận</span>

                  <strong>

                    {phieuXuat.filter(p =>
                      p.trangThai === "DaXuat" &&
                      p.lyDoXuat !== LY_DO_TIEU_DUNG
                    ).length}

                  </strong>

                </div>

                <div className="kho-stat">

                  <span>Phiếu tiêu dùng</span>

                  <strong>

                    {phieuXuat.filter(p =>
                      p.trangThai === "DaXuat" &&
                      p.lyDoXuat === LY_DO_TIEU_DUNG
                    ).length}

                  </strong>

                </div>

              </div>

              <section className="kho-panel">

                <div className="kho-section-heading">

                  <div>

                    <h2>Lịch sử giao dịch</h2>

                    <p
                      style={{
                        fontSize: "12px",
                        color: "#849185",
                        margin: "10px 0 0",
                      }}
                    >

                      {loaiLichSu === "nhap"
                        ? phieuNhapHienThi.length
                        : phieuXuatHienThi.length}

                      {" "}giao dịch phù hợp

                    </p>

                  </div>

                  <button
                    className="kho-btn kho-btn-outline"
                    onClick={() => void lamMoi()}
                    disabled={saving}
                  >

                    ↻ Làm mới

                  </button>

                </div>

                <div className="kho-filters">

                  <select
                    value={loaiLichSu}
                    onChange={e =>
                      setLoaiLichSu(e.target.value)
                    }
                    aria-label="Loại giao dịch"
                  >

                    <option value="nhap">
                      Phiếu nhập kho
                    </option>

                    <option value="xuat">
                      Phiếu xuất kho
                    </option>

                    <option value="tieu-dung">
                      Tiêu dùng hằng ngày
                    </option>

                  </select>

                  <input
                    type="date"
                    value={ngayLichSu}
                    onChange={e =>
                      setNgayLichSu(e.target.value)
                    }
                    aria-label="Ngày giao dịch"
                  />

                  <button
                    className="kho-btn kho-btn-outline"
                    onClick={() =>
                      setNgayLichSu(ngayHomNay())
                    }
                  >

                    Hôm nay

                  </button>

                  <button
                    className="kho-btn kho-btn-outline"
                    onClick={() =>
                      setNgayLichSu("")
                    }
                  >

                    Tất cả ngày

                  </button>

                </div>

                <div className="kho-table-scroll">

                  {loaiLichSu === "nhap" ? (

                    <table className="kho-table">

                      <thead>

                        <tr>

                          <th>Mã phiếu</th>
                          <th>Nhà cung cấp</th>
                          <th>Ngày nhập</th>
                          <th>Tổng tiền</th>
                          <th>Trạng thái</th>
                          <th>Thao tác</th>

                        </tr>

                      </thead>

                      <tbody>

                        {phieuNhapHienThi.map(p => (

                          <tr key={p.maPhieuNhap}>

                            <td className="kho-name">

                              PN{p.maPhieuNhap}

                            </td>

                            <td>

                              {p.tenNhaCungCap}

                            </td>

                            <td>

                              {dinhDangNgay(p.ngayNhap)}

                            </td>

                            <td className="kho-nowrap">

                              <strong>

                                {dinhDangTien(p.tongTien)}

                              </strong>

                            </td>

                            <td>

                              <span
                                className={`kho-status ${
                                  p.trangThai === "DaNhap"
                                    ? "success"
                                    : "warning"
                                }`}
                              >

                                {p.trangThai === "DaNhap"
                                  ? "Đã nhập"
                                  : p.trangThai}

                              </span>

                            </td>

                            <td>

                              <button
                                className="kho-btn kho-btn-outline"
                                disabled={dangTaiChiTiet}
                                onClick={() =>
                                  void xemChiTiet(
                                    "nhap",
                                    p.maPhieuNhap
                                  )
                                }
                              >

                                Chi tiết →

                              </button>

                            </td>

                          </tr>

                        ))}

                        {!phieuNhapHienThi.length && (

                          <tr>

                            <td
                              colSpan={6}
                              className="kho-empty"
                            >

                              Chưa có phiếu nhập phù hợp.

                            </td>

                          </tr>

                        )}

                      </tbody>

                    </table>

                  ) : (

                    <table className="kho-table">

                      <thead>

                        <tr>

                          <th>Mã phiếu</th>
                          <th>Thời gian</th>
                          <th>Lý do xuất</th>
                          <th>Ghi chú</th>
                          <th>Trạng thái</th>
                          <th>Thao tác</th>

                        </tr>

                      </thead>

                      <tbody>

                        {phieuXuatHienThi.map(p => (

                          <tr key={p.maPhieuXuat}>

                            <td className="kho-name">

                              PX{p.maPhieuXuat}

                            </td>

                            <td>

                              {dinhDangNgay(p.ngayXuat)}

                            </td>

                            <td>

                              {p.lyDoXuat}

                            </td>

                            <td>

                              {p.ghiChu || "—"}

                            </td>

                            <td>

                              <span
                                className={`kho-status ${
                                  p.trangThai === "DaXuat"
                                    ? "success"
                                    : "warning"
                                }`}
                              >

                                {p.trangThai === "DaXuat"
                                  ? "Đã ghi nhận"
                                  : p.trangThai}

                              </span>

                            </td>

                            <td>

                              <button
                                className="kho-btn kho-btn-outline"
                                disabled={dangTaiChiTiet}
                                onClick={() =>
                                  void xemChiTiet(
                                    "xuat",
                                    p.maPhieuXuat
                                  )
                                }
                              >

                                Chi tiết →

                              </button>

                            </td>

                          </tr>

                        ))}

                        {!phieuXuatHienThi.length && (

                          <tr>

                            <td
                              colSpan={6}
                              className="kho-empty"
                            >

                              Chưa có giao dịch phù hợp.

                            </td>

                          </tr>

                        )}

                      </tbody>

                    </table>

                  )}

                </div>

                {dangTaiChiTiet && (

                  <p
                    style={{
                      marginTop: "15px",
                      color: "#748176",
                    }}
                  >

                    Đang tải chi tiết giao dịch...

                  </p>

                )}

                {loaiLichSu === "nhap" && (

                  <div className="kho-total">

                    <span>

                      Tổng tiền các phiếu nhập đã ghi nhận
                      trong bộ lọc

                    </span>

                    <strong>

                      {dinhDangTien(
                        phieuNhapHienThi
                          .filter(p =>
                            p.trangThai === "DaNhap"
                          )
                          .reduce(
                            (tong, p) => tong + p.tongTien,
                            0
                          )
                      )}

                    </strong>

                  </div>

                )}

              </section>

            </>

          )}

        </>

      )}

      {/* ===============================================
          MODAL MỨC TỒN TỐI THIỂU
      =============================================== */}

      {tonKhoDangSua && (

        <div
          className="kho-modal-overlay"
          onMouseDown={e => {

            if (
              e.target === e.currentTarget &&
              !saving
            ) {
              setTonKhoDangSua(null);
            }

          }}
        >

          <div
            className="kho-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="muc-ton-title"
          >

            <h2 id="muc-ton-title">

              Cập nhật mức tồn tối thiểu

            </h2>

            {loi && (

              <div className="kho-alert-error">

                {loi}

              </div>

            )}

            <div className="kho-detail-info">

              <p>

                Nguyên liệu:{" "}

                <strong>

                  {tonKhoDangSua.tenNguyenLieu}

                </strong>

              </p>

              <p>

                Đơn vị:{" "}

                {tonKhoDangSua.donViTinh}

              </p>

              <p>

                Tồn hiện tại:{" "}

                <strong>

                  {dinhDangSo(
                    tonKhoDangSua.soLuongTon
                  )}

                </strong>

              </p>

              <p>

                Mức tối thiểu cũ:{" "}

                {dinhDangSo(
                  tonKhoDangSua.mucTonToiThieu
                )}

              </p>

            </div>

            <div className="kho-field">

              <label>

                Mức tồn tối thiểu mới
                ({tonKhoDangSua.donViTinh})

              </label>

              <input
                autoFocus
                type="number"
                min="0"
                step="0.01"
                value={mucToiThieu}
                onChange={e =>
                  setMucToiThieu(e.target.value)
                }
                disabled={saving}
              />

            </div>

            <div
              className="kho-alert-warning"
              style={{
                marginTop: "18px",
                marginBottom: "0",
              }}
            >

              Hệ thống sẽ cảnh báo khi tồn kho
              nhỏ hơn hoặc bằng mức tồn tối thiểu.
              Thao tác này không thay đổi số lượng
              nguyên liệu hiện tại.

            </div>

            <div className="kho-actions">

              <button
                className="kho-btn kho-btn-outline"
                onClick={() =>
                  setTonKhoDangSua(null)
                }
                disabled={saving}
              >

                Hủy

              </button>

              <button
                className="kho-btn kho-btn-primary"
                onClick={() => void luuMucToiThieu()}
                disabled={khoaLuu}
              >

                {saving
                  ? "Đang lưu..."
                  : "✓ Lưu thay đổi"}

              </button>

            </div>

          </div>

        </div>

      )}

      {/* ===============================================
          MODAL CHI TIẾT GIAO DỊCH
      =============================================== */}

      {chiTietPhieu && (

        <div
          className="kho-modal-overlay"
          onMouseDown={e => {

            if (e.target === e.currentTarget) {
              setChiTietPhieu(null);
            }

          }}
        >

          <div
            className="kho-modal kho-modal-large"
            role="dialog"
            aria-modal="true"
            aria-labelledby="chi-tiet-title"
          >

            <h2 id="chi-tiet-title">

              Chi tiết phiếu{" "}

              {chiTietPhieu.maPhieuNhap !== undefined

                ? `nhập PN${chiTietPhieu.maPhieuNhap}`

                : `xuất PX${chiTietPhieu.maPhieuXuat}`}

            </h2>

            <div className="kho-detail-info">

              <p>

                Chi nhánh:{" "}

                <strong>

                  {chiTietPhieu.tenChiNhanh}

                </strong>

              </p>

              <p>

                Người lập:{" "}

                <strong>

                  {chiTietPhieu.hoTenNhanVien}

                </strong>

              </p>

              <p>

                Thời gian:{" "}

                {dinhDangNgay(
                  chiTietPhieu.ngayNhap ||
                  chiTietPhieu.ngayXuat
                )}

              </p>

              {chiTietPhieu.tenNhaCungCap && (

                <p>

                  Nhà cung cấp:{" "}

                  {chiTietPhieu.tenNhaCungCap}

                </p>

              )}

              {chiTietPhieu.lyDoXuat && (

                <p>

                  Lý do xuất:{" "}

                  {chiTietPhieu.lyDoXuat}

                </p>

              )}

              <p>

                Ghi chú:{" "}

                {chiTietPhieu.ghiChu ||
                  "Không có"}

              </p>

              <p>

                Trạng thái:{" "}

                <span
                  className={`kho-status ${
                    ["DaNhap", "DaXuat"].includes(
                      chiTietPhieu.trangThai
                    )
                      ? "success"
                      : "warning"
                  }`}
                >

                  {chiTietPhieu.trangThai === "DaNhap"
                    ? "Đã nhập"
                    : chiTietPhieu.trangThai === "DaXuat"
                      ? "Đã xuất"
                      : chiTietPhieu.trangThai}

                </span>

              </p>

            </div>

            <div className="kho-table-scroll">

              <table className="kho-table">

                <thead>

                  <tr>

                    <th>STT</th>
                    <th>Nguyên liệu</th>
                    <th>ĐVT</th>
                    <th>Số lượng</th>

                    {chiTietPhieu.maPhieuNhap !==
                      undefined && (

                      <>

                        <th>Đơn giá</th>
                        <th>Thành tiền</th>

                      </>

                    )}

                  </tr>

                </thead>

                <tbody>

                  {chiTietPhieu.chiTiet.map((c, i) => (

                    <tr key={i}>

                      <td>{i + 1}</td>

                      <td className="kho-name">

                        {c.tenNguyenLieu}

                      </td>

                      <td>

                        {c.donViTinh}

                      </td>

                      <td>

                        {dinhDangSo(c.soLuong)}

                      </td>

                      {chiTietPhieu.maPhieuNhap !==
                        undefined && (

                        <>

                          <td className="kho-nowrap">

                            {c.donGiaNhap != null
                              ? dinhDangTien(c.donGiaNhap)
                              : "—"}

                          </td>

                          <td className="kho-nowrap">

                            {c.thanhTien != null
                              ? dinhDangTien(c.thanhTien)
                              : "—"}

                          </td>

                        </>

                      )}

                    </tr>

                  ))}

                </tbody>

              </table>

            </div>

            {chiTietPhieu.tongTien != null && (

              <div className="kho-total">

                <span>

                  Tổng tiền

                </span>

                <strong>

                  {dinhDangTien(
                    chiTietPhieu.tongTien
                  )}

                </strong>

              </div>

            )}

            <div className="kho-actions">

              <button
                className="kho-btn kho-btn-primary"
                onClick={() =>
                  setChiTietPhieu(null)
                }
              >

                Đóng

              </button>

            </div>

          </div>

        </div>

      )}

      {/* FOOTER */}

      <footer
        style={{
          borderTop: "1px solid #e1e7db",
          marginTop: "30px",
          paddingTop: "20px",
          textAlign: "center",
          color: "#849185",
          fontSize: "12px",
        }}
      >

        <strong style={{ color: "#155738" }}>

          RestoRevenue AI

        </strong>

        {" — "}

        Hệ thống quản lý kho nguyên liệu

      </footer>

    </div>

  );
}
