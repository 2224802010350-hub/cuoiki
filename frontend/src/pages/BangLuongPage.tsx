import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent
} from "react";

import { useNavigate } from "react-router-dom";
import axios from "axios";
import api from "../services/api";
import bangLuongApi from "../services/bangLuongApi";
import "./BangLuongPage.css";

// =====================================================
// TYPES
// =====================================================

type NhanVien = {
  maNhanVien: number;
  hoTen: string;
  maChiNhanh: number;
  tenChiNhanh: string;
  chucVu: string | null;
  trangThai: boolean;
  ngayVaoLam: string | null;
  vaiTro: string;
};

type MucLuong = {
  maMucLuong: number;
  maNhanVien: number;
  luongTheoGio: number;
  ngayApDung: string;
  ghiChu: string | null;
};

type ChiTietLuong = {
  maXacNhan: number;
  maMucLuong: number;
  maChiNhanh: number;
  ngayLam: string;
  gioBatDau: string;
  gioKetThuc: string;
  soGiayLam: number;
  luongTheoGio: number;
  thanhTien: number;
};

type Thuong = {
  maGhiNhan: number;
  noiDung: string;
  ngaySuViec: string;
  soTienThuong: number;
};

type LoaiKhoan = "Thuong" | "Phat" | "HoTro";

type LoaiCanhBao =
  | "cham-cong"
  | "gio-cong"
  | "thuong"
  | "khac";

type DieuChinh = {
  maDieuChinh: number;
  maNhanVien: number;
  thang: number;
  nam: number;
  loaiKhoan: string;
  soTien: number;
  noiDung: string;
  ngayTao: string;
};

type TamTinh = {
  maNhanVien: number;
  maChiNhanh: number;
  hoTenNhanVien: string;
  tenChiNhanh: string;
  thang: number;
  nam: number;
  tongSoGiayLam: number;
  tongGioLam: number;
  tongTienLuong: number;
  tongTienThuong: number;
  tongTienPhat: number;
  tongTienHoTro: number;
  tongThanhToan: number;
  soCaChoDuyet: number;
  soChamCongChuaXacNhan: number;
  soThuongChoXuLy: number;
  canhBao: string[];
  chiTiet: ChiTietLuong[];
  tienThuong: Thuong[];
  dieuChinh: DieuChinh[];
  duDieuKienLuu: boolean;
  duDieuKienChot: boolean;
};

type BangLuong = {
  maBangLuong: number;
  maNhanVien: number;
  maChiNhanh: number;
  thang: number;
  nam: number;
  hoTenNhanVien: string;
  tenChiNhanh: string;
  tongSoGiayLam: number;
  tongTienLuong: number;
  tongTienThuong: number;
  tongThanhToan: number;
  trangThai: string;
  ghiChu: string | null;
  ngayTao: string;
  ngayChot: string | null;
};

type ChiTietDaLuu = {
  bangLuong: BangLuong;
  tongGioLam: number;
  chiTiet: ChiTietLuong[];
  tienThuong: Thuong[];
  dieuChinh: DieuChinh[];
  tongTienPhat: number;
  tongTienHoTro: number;
};

type DuLieuKy = {
  key: string;
  rates: MucLuong[];
  adjustments: DieuChinh[];
  saved: BangLuong | null;
  preview: TamTinh | null;
  detail: ChiTietDaLuu | null;
  previewError: string;
};

// =====================================================
// CONSTANTS
// =====================================================

const LOAI_KHOAN: {
  value: LoaiKhoan;
  label: string;
  sign: string;
  hint: string;
}[] = [
  {
    value: "Thuong",
    label: "Thưởng",
    sign: "+",
    hint: "Thưởng chuyên cần, hiệu quả công việc..."
  },
  {
    value: "HoTro",
    label: "Phụ cấp",
    sign: "+",
    hint: "Tiền ăn, đi lại, hỗ trợ..."
  },
  {
    value: "Phat",
    label: "Khấu trừ hợp lệ",
    sign: "−",
    hint: "Nội dung, căn cứ khoản khấu trừ..."
  }
];

// =====================================================
// HELPERS
// =====================================================

function tien(value: number) {
  return Number(value).toLocaleString("vi-VN", {
    maximumFractionDigits: 2
  }) + " đ";
}

function gio(seconds: number) {
  const n = Math.max(0, Math.floor(seconds));

  const h = Math.floor(n / 3600);
  const m = Math.floor((n % 3600) / 60);
  const s = n % 60;

  return (
    h + "h " +
    String(m).padStart(2, "0") + "p" +
    (s ? " " + s + "s" : "")
  );
}

function ngay(value?: string | null) {
  if (!value) return "—";

  return value
    .slice(0, 10)
    .split("-")
    .reverse()
    .join("/");
}

function gioPhut(value?: string | null) {
  return value ? value.slice(11, 16) : "—";
}

function thoiDiem(value: string, ngayLam: string) {
  return gioPhut(value) +
    (
      value.slice(0, 10) !== ngayLam.slice(0, 10)
        ? " (" + ngay(value) + ")"
        : ""
    );
}

function ngayVietNam() {
  return new Date(
    Date.now() + 7 * 3600000
  ).toISOString().slice(0, 10);
}

function rutGon(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase();
}

function loiApi(error: unknown) {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data;

    if (data?.message) {
      return String(data.message) +
        (
          Array.isArray(data.canhBao)
            ? "\n" + data.canhBao.join("\n")
            : ""
        );
    }

    if (error.response?.status === 401) {
      return "Phiên đăng nhập đã hết hạn.";
    }

    if (error.response?.status === 403) {
      return "Bạn không có quyền thực hiện thao tác.";
    }

    return error.response
      ? "Lỗi máy chủ: " + error.response.status
      : "Không thể kết nối Backend.";
  }

  return error instanceof Error
    ? error.message
    : "Đã xảy ra lỗi.";
}

function tenKhoan(value: string) {
  return LOAI_KHOAN.find(
    x => x.value === value
  )?.label || value;
}

function nhanTrangThai(value?: string) {
  if (value === "DaChot") return "Đã chốt";
  if (value === "BanNhap") return "Bản nháp";

  return value || "Chưa lưu";
}

function dungSoTien(
  value: string,
  min: number,
  max: number
) {
  const n = Number(value);

  return (
    value.trim() !== "" &&
    Number.isFinite(n) &&
    n >= min &&
    n <= max &&
    Math.abs(n * 100 - Math.round(n * 100)) < 0.0001
  );
}

// =====================================================
// PHÂN LOẠI CẢNH BÁO
// =====================================================

function layLoaiCanhBao(value: string): LoaiCanhBao {
  const text = rutGon(value);

  if (
    text.includes("cham cong") &&
    text.includes("chua xac nhan")
  ) {
    return "cham-cong";
  }

  if (
    text.includes("gio cong") &&
    (
      text.includes("chua duyet") ||
      text.includes("cho duyet")
    )
  ) {
    return "gio-cong";
  }

  if (
    text.includes("thuong") &&
    (
      text.includes("chua xu ly") ||
      text.includes("cho xu ly")
    )
  ) {
    return "thuong";
  }

  return "khac";
}

function tieuDeCanhBao(loai: LoaiCanhBao) {
  switch (loai) {
    case "cham-cong":
      return "Chấm công chưa xác nhận";

    case "gio-cong":
      return "Giờ công chờ duyệt";

    case "thuong":
      return "Thưởng chưa xử lý";

    default:
      return "Thông tin cần kiểm tra";
  }
}

function iconCanhBao(loai: LoaiCanhBao) {
  switch (loai) {
    case "cham-cong":
      return "◷";

    case "gio-cong":
      return "▤";

    case "thuong":
      return "☆";

    default:
      return "!";
  }
}

function soLuongCanhBao(
  loai: LoaiCanhBao,
  preview: TamTinh
): number | null {
  switch (loai) {
    case "cham-cong":
      return preview.soChamCongChuaXacNhan;

    case "gio-cong":
      return preview.soCaChoDuyet;

    case "thuong":
      return preview.soThuongChoXuLy;

    default:
      return null;
  }
}

// =====================================================
// MAIN PAGE
// =====================================================

export default function BangLuongPage() {

  const navigate = useNavigate();

  const today = ngayVietNam();
  const currentYear = Number(today.slice(0, 4));

  // =====================================================
  // KHÔI PHỤC NHÂN VIÊN VÀ KỲ LƯƠNG TỪ URL
  // =====================================================

  const [initialParams] = useState(
    () => new URLSearchParams(window.location.search)
  );

  const [nhanViens, setNhanViens] =
    useState<NhanVien[]>([]);

  const [nhanVienId, setNhanVienId] = useState(() => {
    const id = Number(initialParams.get("maNhanVien"));

    return Number.isSafeInteger(id) && id > 0
      ? String(id)
      : "";
  });

  const [thang, setThang] = useState(() => {
    const value = Number(initialParams.get("thang"));

    return (
      Number.isInteger(value) &&
      value >= 1 &&
      value <= 12
    )
      ? value
      : Number(today.slice(5, 7));
  });

  const [nam, setNam] = useState(() => {
    const value = Number(initialParams.get("nam"));

    return (
      Number.isInteger(value) &&
      value >= 2000 &&
      value <= 2100
    )
      ? value
      : currentYear;
  });

  const [tuKhoa, setTuKhoa] = useState("");

  const [loadingEmployees, setLoadingEmployees] =
    useState(true);

  const [employeeRevision, setEmployeeRevision] =
    useState(0);

  const [employeeError, setEmployeeError] =
    useState("");

  const [revision, setRevision] = useState(0);

  const [data, setData] =
    useState<DuLieuKy | null>(null);

  const [loadError, setLoadError] = useState<{
    key: string;
    message: string;
  } | null>(null);

  const [saving, setSaving] = useState(false);

  const mutationLock = useRef(false);

  const [message, setMessage] = useState<{
    scope: string;
    text: string;
    error: boolean;
  } | null>(null);

  // =====================================================
  // MỨC LƯƠNG
  // =====================================================

  const [showRateForm, setShowRateForm] =
    useState(false);

  const [luongMoi, setLuongMoi] = useState("");

  const [ngayApDung, setNgayApDung] =
    useState(today);

  const [ghiChuLuong, setGhiChuLuong] =
    useState("");

  // =====================================================
  // THƯỞNG / PHỤ CẤP / KHẤU TRỪ
  // =====================================================

  const [loaiKhoan, setLoaiKhoan] =
    useState<LoaiKhoan | null>(null);

  const [soTien, setSoTien] = useState("");

  const [noiDung, setNoiDung] = useState("");

  const [xacNhanKhauTru, setXacNhanKhauTru] =
    useState(false);

  const [note, setNote] = useState({
    scope: "",
    value: ""
  });

  const [dirtyScopes, setDirtyScopes] =
    useState<Record<string, boolean>>({});

  // =====================================================
  // DỮ LIỆU ĐANG XEM
  // =====================================================

  const scope =
    nhanVienId + "/" + nam + "/" + thang;

  const loadKey = scope + "/" + revision;

  const current = data?.key === loadKey
    ? data
    : null;

  const currentError = loadError?.key === loadKey
    ? loadError.message
    : "";

  const loadingPeriod =
    !!nhanVienId &&
    !current &&
    !currentError;

  const employee = nhanViens.find(
    x => String(x.maNhanVien) === nhanVienId
  );

  const saved = current?.saved;

  const daChot = saved?.trangThai === "DaChot";

  const preview = current?.preview;

  const detail = current?.detail;

  const editLocked =
    saving ||
    loadingEmployees ||
    !current ||
    !!daChot;

  const totals = daChot && detail
    ? {
      seconds: detail.bangLuong.tongSoGiayLam,
      base: detail.bangLuong.tongTienLuong,
      bonus: detail.bangLuong.tongTienThuong,
      allowance: detail.tongTienHoTro,
      deduction: detail.tongTienPhat,
      total: detail.bangLuong.tongThanhToan
    }
    : preview
      ? {
        seconds: preview.tongSoGiayLam,
        base: preview.tongTienLuong,
        bonus: preview.tongTienThuong,
        allowance: preview.tongTienHoTro,
        deduction: preview.tongTienPhat,
        total: preview.tongThanhToan
      }
      : null;

  const rows = (
    daChot
      ? detail?.chiTiet
      : preview?.chiTiet
  ) || [];

  const bonuses = (
    daChot
      ? detail?.tienThuong
      : preview?.tienThuong
  ) || [];

  const adjustments = (
    daChot
      ? detail?.dieuChinh
      : preview?.dieuChinh ?? current?.adjustments
  ) || [];

  const rate = useMemo(() => {
    return [...(current?.rates || [])]
      .filter(
        x => x.ngayApDung.slice(0, 10) <= today
      )
      .sort(
        (a, b) =>
          b.ngayApDung.localeCompare(a.ngayApDung)
      )[0];
  }, [current, today]);

  const employees = useMemo(() => {
    const key = rutGon(tuKhoa.trim());

    return nhanViens.filter(x =>
      rutGon(
        x.hoTen + " " +
        x.tenChiNhanh + " " +
        (x.chucVu || "")
      ).includes(key)
    );
  }, [nhanViens, tuKhoa]);

  const workDays = new Set(
    rows.map(x => x.ngayLam.slice(0, 10))
  ).size;

  const needsSave =
    !!saved &&
    !daChot &&
    (
      !!dirtyScopes[scope] ||
      !preview ||
      saved.tongSoGiayLam !== preview.tongSoGiayLam ||
      saved.tongTienLuong !== preview.tongTienLuong ||
      saved.tongTienThuong !== preview.tongTienThuong ||
      saved.tongThanhToan !== preview.tongThanhToan ||
      (
        note.scope === scope &&
        note.value.trim() !==
          (saved.ghiChu || "").trim()
      )
    );

  const formOpen =
    showRateForm || loaiKhoan !== null;

  const canSave =
    !editLocked &&
    !formOpen &&
    !!preview?.duDieuKienLuu &&
    !!totals &&
    totals.total >= 0;

  const canClose =
    canSave &&
    !!preview?.duDieuKienChot &&
    saved?.trangThai === "BanNhap" &&
    !needsSave;

  const activeKind = LOAI_KHOAN.find(
    x => x.value === loaiKhoan
  );

  const visibleMessage =
    message?.scope === scope ? message : null;

  // =====================================================
  // TẢI DANH SÁCH NHÂN VIÊN
  // =====================================================

  useEffect(() => {

    let active = true;

    setLoadingEmployees(true);
    setEmployeeError("");

    bangLuongApi
      .get<NhanVien[]>("/BangLuong/nhan-vien")
      .then(response => {

        if (!active) return;

        setNhanViens(response.data);

        setNhanVienId(previous =>
          response.data.some(
            x => String(x.maNhanVien) === previous
          )
            ? previous
            : String(
              response.data.find(
                x => x.trangThai
              )?.maNhanVien ||
              response.data[0]?.maNhanVien ||
              ""
            )
        );

      })
      .catch(e => {
        if (active) setEmployeeError(loiApi(e));
      })
      .finally(() => {
        if (active) setLoadingEmployees(false);
      });

    return () => {
      active = false;
    };

  }, [employeeRevision]);

  // =====================================================
  // TỰ ĐỘNG TẢI VÀ TÍNH LƯƠNG KHI ĐỔI KỲ
  // =====================================================

  useEffect(() => {

    if (!nhanVienId || loadingEmployees) return;

    let active = true;

    const params = {
      maNhanVien: Number(nhanVienId),
      thang,
      nam
    };

    async function load() {
      try {

        const [
          rates,
          adjustmentsResponse,
          payrolls
        ] = await Promise.all([

          bangLuongApi.get<MucLuong[]>(
            "/BangLuong/muc-luong/" + nhanVienId
          ),

          bangLuongApi.get<DieuChinh[]>(
            "/DieuChinhLuong",
            { params }
          ),

          bangLuongApi.get<BangLuong[]>(
            "/BangLuong",
            { params }
          )

        ]);

        if (!active) return;

        const row = payrolls.data.find(x =>
          x.maNhanVien === Number(nhanVienId) &&
          x.thang === thang &&
          x.nam === nam
        ) || null;

        let estimate: TamTinh | null = null;

        let savedDetail: ChiTietDaLuu | null = null;

        let previewError = "";

        try {

          if (row?.trangThai === "DaChot") {

            const response =
              await bangLuongApi.get<ChiTietDaLuu>(
                "/BangLuong/" + row.maBangLuong
              );

            savedDetail = response.data;

          } else {

            const response =
              await bangLuongApi.get<TamTinh>(
                "/BangLuong/tam-tinh",
                { params }
              );

            estimate = response.data;

          }

        } catch (e) {
          previewError = loiApi(e);
        }

        if (!active) return;

        setNote(previous =>
          previous.scope === scope
            ? previous
            : {
              scope,
              value: row?.ghiChu || ""
            }
        );

        setData({
          key: loadKey,
          rates: rates.data,
          adjustments: adjustmentsResponse.data,
          saved: row,
          preview: estimate,
          detail: savedDetail,
          previewError
        });

        setLoadError(null);

      } catch (e) {

        if (active) {
          setLoadError({
            key: loadKey,
            message: loiApi(e)
          });
        }

      }
    }

    void load();

    return () => {
      active = false;
    };

  }, [
    nhanVienId,
    thang,
    nam,
    scope,
    loadKey,
    loadingEmployees
  ]);

  // =====================================================
  // HELPERS XỬ LÝ TRẠNG THÁI
  // =====================================================

  function closeForms() {
    setShowRateForm(false);
    setLuongMoi("");
    setNgayApDung(today);
    setGhiChuLuong("");

    setLoaiKhoan(null);
    setSoTien("");
    setNoiDung("");
    setXacNhanKhauTru(false);
  }

  function coNoiDungChuaLuu() {
    return !!(
      luongMoi ||
      ghiChuLuong ||
      soTien ||
      noiDung ||
      (
        note.scope === scope &&
        note.value.trim() !==
          (saved?.ghiChu || "").trim()
      )
    );
  }

  function changeScope(action: () => void) {

    if (
      coNoiDungChuaLuu() &&
      !window.confirm(
        "Bạn có thay đổi chưa lưu. " +
        "Chuyển kỳ hoặc nhân viên và bỏ nội dung đang nhập?"
      )
    ) return;

    closeForms();

    setMessage(null);
    setData(null);
    setLoadError(null);

    setNote({
      scope: "",
      value: ""
    });

    setRevision(v => v + 1);

    action();
  }

  function refresh() {
    setMessage(null);
    setRevision(v => v + 1);
  }

  function report(text: string, error = false) {
    setMessage({
      scope,
      text,
      error
    });
  }

  async function mutate(
    action: () => Promise<unknown>,
    successText: string,
    after?: () => void
  ) {

    if (mutationLock.current || editLocked) {
      return;
    }

    mutationLock.current = true;

    setSaving(true);
    setMessage(null);

    try {

      await action();

      after?.();

      report(successText);

      setRevision(v => v + 1);

    } catch (e) {

      report(loiApi(e), true);

      setRevision(v => v + 1);

    } finally {

      mutationLock.current = false;
      setSaving(false);

    }
  }

  function markDirty() {
    setDirtyScopes(previous => ({
      ...previous,
      [scope]: true
    }));
  }

  function clearDirty() {
    setDirtyScopes(previous => ({
      ...previous,
      [scope]: false
    }));
  }

  function openAdjustment(kind: LoaiKhoan) {

    setLoaiKhoan(kind);
    setSoTien("");
    setNoiDung("");
    setXacNhanKhauTru(false);

    setShowRateForm(false);
    setMessage(null);
  }

  // =====================================================
  // ĐIỀU HƯỚNG XỬ LÝ CHẤM CÔNG
  // =====================================================

  function moChamCongCanXuLy() {

    if (
      !nhanVienId ||
      saving ||
      mutationLock.current ||
      daChot
    ) {
      return;
    }

    if (
      coNoiDungChuaLuu() &&
      !window.confirm(
        "Bạn có nội dung chưa lưu. " +
        "Rời trang sẽ bỏ nội dung đang nhập. " +
        "Bạn có muốn tiếp tục không?"
      )
    ) {
      return;
    }

    const params = new URLSearchParams({
      tab: "can-xu-ly",
      maNhanVien: nhanVienId,
      thang: String(thang),
      nam: String(nam)
    });

    navigate(
      "/cham-cong?" + params.toString()
    );
  }

  function moCanhBao(value: string) {

    const loai = layLoaiCanhBao(value);

    if (loai === "cham-cong") {
      moChamCongCanXuLy();
    }
  }

  // =====================================================
  // LƯU MỨC LƯƠNG
  // =====================================================

  async function luuMucLuong(
    e: FormEvent<HTMLFormElement>
  ) {

    e.preventDefault();

    if (editLocked) return;

    if (
      !dungSoTien(luongMoi, 1, 100000000) ||
      !ngayApDung
    ) {

      report(
        "Vui lòng nhập mức lương và ngày áp dụng hợp lệ.",
        true
      );

      return;
    }

    await mutate(

      () => bangLuongApi.post(
        "/BangLuong/muc-luong",
        {
          maNhanVien: Number(nhanVienId),
          luongTheoGio: Number(luongMoi),
          ngayApDung,
          ghiChu: ghiChuLuong.trim() || null
        }
      ),

      "Đã lưu mức lương. Hệ thống đang cập nhật bảng lương.",

      () => {
        setShowRateForm(false);
        setLuongMoi("");
        setGhiChuLuong("");
        markDirty();
      }

    );
  }

  // =====================================================
  // THÊM KHOẢN ĐIỀU CHỈNH
  // =====================================================

  async function themDieuChinh(
    e: FormEvent<HTMLFormElement>
  ) {

    e.preventDefault();

    if (editLocked || !loaiKhoan) return;

    if (
      !dungSoTien(soTien, 0.01, 1000000000) ||
      !noiDung.trim()
    ) {

      report(
        "Vui lòng nhập số tiền hợp lệ và nội dung.",
        true
      );

      return;
    }

    if (
      loaiKhoan === "Phat" &&
      !xacNhanKhauTru
    ) {

      report(
        "Cần xác nhận căn cứ khấu trừ hợp lệ.",
        true
      );

      return;
    }

    await mutate(

      () => bangLuongApi.post(
        "/DieuChinhLuong",
        {
          maNhanVien: Number(nhanVienId),
          thang,
          nam,
          loaiKhoan,
          soTien: Number(soTien),
          noiDung: noiDung.trim()
        }
      ),

      "Đã thêm khoản " +
      tenKhoan(loaiKhoan).toLowerCase() + ".",

      () => {
        setLoaiKhoan(null);
        setSoTien("");
        setNoiDung("");
        setXacNhanKhauTru(false);
        markDirty();
      }

    );
  }

  // =====================================================
  // XÓA KHOẢN ĐIỀU CHỈNH
  // =====================================================

  function xoaDieuChinh(item: DieuChinh) {

    if (
      editLocked ||
      !window.confirm(
        "Xóa khoản " +
        tenKhoan(item.loaiKhoan).toLowerCase() +
        " " + tien(item.soTien) + "?"
      )
    ) return;

    void mutate(

      () => api.delete(
        "/DieuChinhLuong/" + item.maDieuChinh
      ),

      "Đã xóa khoản điều chỉnh.",

      markDirty

    );
  }

  // =====================================================
  // LƯU BẢNG LƯƠNG NHÁP
  // =====================================================

  function luuBangLuong() {

    if (!canSave) return;

    void mutate(

      () => bangLuongApi.post(
        "/BangLuong/tao-bang-luong",
        {
          maNhanVien: Number(nhanVienId),
          thang,
          nam,
          ghiChu: (
            note.scope === scope
              ? note.value
              : ""
          ).trim() || null
        }
      ),

      "Đã lưu bảng lương nháp.",

      clearDirty

    );
  }

  // =====================================================
  // CHỐT BẢNG LƯƠNG
  // =====================================================

  function chotBangLuong() {

    if (!canClose || !saved || !totals) {
      return;
    }

    if (
      !window.confirm(
        "Chốt lương " +
        employee?.hoTen +
        " tháng " +
        thang + "/" + nam +
        "?\nTổng thanh toán: " +
        tien(totals.total) +
        "\nSau khi chốt không thể sửa kỳ lương."
      )
    ) return;

    void mutate(

      () => api.patch(
        "/BangLuong/" +
        saved.maBangLuong +
        "/chot"
      ),

      "Đã chốt bảng lương. Kỳ này đã được khóa.",

      closeForms

    );
  }

  // =====================================================
  // GIAO DIỆN
  // =====================================================

  return (

    <main className="payroll-page">

      {/* =================================================
          HEADER
      ================================================= */}

      <header className="payroll-heading">

        <div>

          <h1>Bảng lương</h1>

          <p>
            Quản lý giờ công và thu nhập nhân viên
          </p>

        </div>

        <button
          type="button"
          className="payroll-outline"
          disabled={
            saving ||
            loadingEmployees ||
            loadingPeriod
          }
          onClick={() => {
            setEmployeeRevision(v => v + 1);
            refresh();
          }}
        >
          Làm mới
        </button>

      </header>

      {/* =================================================
          THÔNG BÁO
      ================================================= */}

      {employeeError && (

        <div
          className="payroll-alert error"
          role="alert"
        >
          {employeeError}
        </div>

      )}

      {visibleMessage && (

        <div
          className={
            "payroll-alert " +
            (
              visibleMessage.error
                ? "error"
                : "success"
            )
          }
          role={
            visibleMessage.error
              ? "alert"
              : "status"
          }
        >
          {visibleMessage.text}
        </div>

      )}

      {/* =================================================
          CHỌN NHÂN VIÊN VÀ KỲ LƯƠNG
      ================================================= */}

      <section
        className="payroll-card payroll-filters"
        aria-label="Chọn nhân viên và kỳ lương"
      >

        <div className="payroll-filters-grid">

          <label>

            Tìm nhân viên

            <input
              value={tuKhoa}
              disabled={saving || loadingEmployees}
              onChange={e =>
                setTuKhoa(e.target.value)
              }
              placeholder="Tên, chức vụ, chi nhánh..."
            />

          </label>

          <label>

            Nhân viên

            <select
              value={nhanVienId}
              disabled={saving || loadingEmployees}
              onChange={e => {
                const value = e.target.value;

                changeScope(() =>
                  setNhanVienId(value)
                );
              }}
            >

              <option value="">
                Chọn nhân viên
              </option>

              {employee &&
                !employees.some(
                  x => x.maNhanVien === employee.maNhanVien
                ) && (

                  <option value={employee.maNhanVien}>

                    {employee.hoTen}
                    {" — "}
                    {employee.tenChiNhanh}

                  </option>

                )}

              {employees.map(x => (

                <option
                  key={x.maNhanVien}
                  value={x.maNhanVien}
                >

                  {x.hoTen}
                  {" — "}
                  {x.tenChiNhanh}

                  {x.trangThai ? "" : " (Nghỉ việc)"}

                </option>

              ))}

            </select>

          </label>

          <label>

            Tháng

            <select
              value={thang}
              disabled={saving}
              onChange={e => {
                const value = Number(e.target.value);

                changeScope(() =>
                  setThang(value)
                );
              }}
            >

              {Array.from(
                { length: 12 },
                (_, i) => i + 1
              ).map(x => (

                <option key={x} value={x}>
                  Tháng {x}
                </option>

              ))}

            </select>

          </label>

          <label>

            Năm

            <select
              value={nam}
              disabled={saving}
              onChange={e => {
                const value = Number(e.target.value);

                changeScope(() =>
                  setNam(value)
                );
              }}
            >

              {Array.from(
                { length: 101 },
                (_, i) => 2100 - i
              ).map(x => (

                <option key={x} value={x}>
                  {x}
                </option>

              ))}

            </select>

          </label>

          <button
            className="payroll-primary payroll-calculate"
            type="button"
            disabled={
              !nhanVienId ||
              loadingPeriod ||
              saving ||
              loadingEmployees
            }
            onClick={refresh}
          >

            {loadingPeriod
              ? "Đang tải..."
              : daChot
                ? "Tải lại"
                : "Tính lại lương"}

          </button>

        </div>

        {employee && (

          <div className="payroll-employee-line">

            <div className="payroll-avatar">

              {employee.hoTen
                .trim()
                .split(/\s+/)
                .slice(-2)
                .map(x => x[0])
                .join("")
                .toUpperCase()}

            </div>

            <div className="payroll-employee-name">

              <strong>{employee.hoTen}</strong>

              <span>

                {employee.chucVu || employee.vaiTro}

                {" · "}

                {employee.tenChiNhanh}

              </span>

            </div>

            <span className={
              "payroll-badge " +
              (
                employee.trangThai
                  ? "positive"
                  : "neutral"
              )
            }>

              {employee.trangThai
                ? "Đang làm việc"
                : "Ngừng hoạt động"}

            </span>

            {current && (

              <span className={
                "payroll-badge " +
                (
                  daChot
                    ? "positive"
                    : saved
                      ? "warning"
                      : "neutral"
                )
              }>

                {nhanTrangThai(saved?.trangThai)}

              </span>

            )}

          </div>

        )}

        {tuKhoa.trim() && employees.length === 0 && (

          <p className="payroll-help">

            Không tìm thấy nhân viên phù hợp.

          </p>

        )}

      </section>

      {/* =================================================
          LOADING
      ================================================= */}

      {loadingEmployees && (

        <div
          className="payroll-card payroll-empty"
          role="status"
        >

          Đang tải danh sách nhân viên...

        </div>

      )}

      {!loadingEmployees && !nhanVienId && (

        <div className="payroll-card payroll-empty">

          Chọn nhân viên để xem bảng lương.

        </div>

      )}

      {loadingPeriod && !loadingEmployees && (

        <div
          className="payroll-card payroll-empty"
          role="status"
        >

          Đang tổng hợp giờ công và tiền lương...

        </div>

      )}

      {currentError && (

        <div
          className="payroll-alert error"
          role="alert"
        >

          {currentError}

          <button
            type="button"
            className="payroll-outline"
            onClick={refresh}
          >

            Thử lại

          </button>

        </div>

      )}

      {/* =================================================
          NỘI DUNG BẢNG LƯƠNG
      ================================================= */}

      {current && !loadingEmployees && (

        <>

          {daChot && (

            <div className="payroll-alert success">

              Bảng lương đã chốt

              {saved?.ngayChot
                ? " ngày " + ngay(saved.ngayChot)
                : ""}

              . Chỉ được xem.

            </div>

          )}

          {current.previewError && (

            <div
              className="payroll-alert error"
              role="alert"
            >

              Không tải được{" "}

              {daChot
                ? "chi tiết bảng lương"
                : "kết quả tạm tính"}

              : {current.previewError}

              <button
                className="payroll-outline"
                type="button"
                onClick={refresh}
                disabled={saving}
              >

                Thử lại

              </button>

            </div>

          )}

          {/* =============================================
              THẺ THỐNG KÊ
          ============================================= */}

          <section
            className="payroll-metrics"
            aria-label="Tổng hợp kỳ lương"
          >

            <div className="payroll-metric">

              <span>Ngày có giờ công</span>

              <strong>
                {totals ? workDays : "—"}
              </strong>

              <small>
                Ngày được tính lương
              </small>

            </div>

            <div className="payroll-metric">

              <span>Giờ công được tính</span>

              <strong>

                {totals
                  ? gio(totals.seconds)
                  : daChot && saved
                    ? gio(saved.tongSoGiayLam)
                    : "—"}

              </strong>

              <small>

                {daChot
                  ? "Đã lưu"
                  : "Theo ca đã duyệt"}

              </small>

            </div>

            <div className="payroll-metric">

              <span>Mức lương hiện tại</span>

              <strong>

                {rate
                  ? tien(rate.luongTheoGio)
                  : "Chưa đặt"}

              </strong>

              <small>

                {rate
                  ? "/ giờ · Từ " + ngay(rate.ngayApDung)
                  : "Thiết lập ở phần mức lương"}

              </small>

            </div>

            <div className="payroll-metric payroll-metric-total">

              <span>Lương theo giờ công</span>

              <strong>

                {totals
                  ? tien(totals.base)
                  : daChot && saved
                    ? tien(saved.tongTienLuong)
                    : "—"}

              </strong>

              <small>
                Chưa cộng/trừ điều chỉnh
              </small>

            </div>

          </section>

          <div className="payroll-layout">

            {/* ===========================================
                CỘT TRÁI
            =========================================== */}

            <div className="payroll-main">

              {/* =========================================
                  ĐIỀU CHỈNH LƯƠNG
              ========================================= */}

              <section className="payroll-card">

                <div className="payroll-section-title">

                  <div>

                    <h2>Điều chỉnh lương</h2>

                    <p>

                      Thêm từng khoản cho nhân viên
                      trong kỳ {thang}/{nam}.

                    </p>

                  </div>

                </div>

                <div className="payroll-adjustment-actions">

                  {LOAI_KHOAN.map(kind => (

                    <button
                      key={kind.value}
                      type="button"
                      disabled={editLocked}
                      className={
                        "payroll-kind " +
                        kind.value +
                        (
                          loaiKhoan === kind.value
                            ? " selected"
                            : ""
                        )
                      }
                      onClick={() =>
                        openAdjustment(kind.value)
                      }
                      aria-pressed={
                        loaiKhoan === kind.value
                      }
                    >

                      <span className="payroll-kind-sign">

                        {kind.sign}

                      </span>

                      <span>{kind.label}</span>

                    </button>

                  ))}

                </div>

                {/* FORM THÊM KHOẢN */}

                {activeKind && !daChot && (

                  <form
                    className="payroll-form"
                    onSubmit={themDieuChinh}
                  >

                    <h3>

                      Thêm {activeKind.label.toLowerCase()}

                    </h3>

                    <label>

                      Số tiền (VNĐ)

                      <input
                        type="number"
                        min="0.01"
                        max="1000000000"
                        step="0.01"
                        required
                        value={soTien}
                        onChange={e =>
                          setSoTien(e.target.value)
                        }
                        disabled={saving}
                        placeholder="0"
                      />

                      {dungSoTien(
                        soTien,
                        0.01,
                        1000000000
                      ) && (

                        <span className="payroll-help">

                          {tien(Number(soTien))}

                        </span>

                      )}

                    </label>

                    <label>

                      Nội dung

                      <input
                        required
                        maxLength={500}
                        value={noiDung}
                        onChange={e =>
                          setNoiDung(e.target.value)
                        }
                        disabled={saving}
                        placeholder={activeKind.hint}
                      />

                    </label>

                    {loaiKhoan === "Phat" && (

                      <div className="payroll-full payroll-deduction-note">

                        <p>

                          Chỉ nhập khoản khấu trừ có căn cứ
                          hợp pháp, không dùng để phạt tiền
                          do vi phạm nội quy.

                        </p>

                        <label className="payroll-checkbox">

                          <input
                            type="checkbox"
                            required
                            checked={xacNhanKhauTru}
                            disabled={saving}
                            onChange={e =>
                              setXacNhanKhauTru(
                                e.target.checked
                              )
                            }
                          />

                          Tôi đã kiểm tra căn cứ
                          và giới hạn khấu trừ.

                        </label>

                      </div>

                    )}

                    <div className="payroll-full payroll-actions">

                      <button
                        className="payroll-outline"
                        type="button"
                        disabled={saving}
                        onClick={() =>
                          setLoaiKhoan(null)
                        }
                      >

                        Hủy

                      </button>

                      <button
                        className="payroll-primary"
                        type="submit"
                        disabled={
                          editLocked ||
                          (
                            loaiKhoan === "Phat" &&
                            !xacNhanKhauTru
                          )
                        }
                      >

                        Lưu khoản

                      </button>

                    </div>

                  </form>

                )}

                {adjustments.length === 0 &&
                  bonuses.length === 0 && (

                    <div className="payroll-empty payroll-empty-small">

                      {daChot && !detail
                        ? "Chưa tải được chi tiết điều chỉnh."
                        : "Chưa có khoản điều chỉnh trong kỳ."}

                    </div>

                  )}

                <div className="payroll-adjustment-list">

                  {adjustments.map(item => (

                    <div
                      className="payroll-adjustment"
                      key={item.maDieuChinh}
                    >

                      <div>

                        <strong>

                          {tenKhoan(item.loaiKhoan)}

                        </strong>

                        <span>{item.noiDung}</span>

                        <small>

                          {ngay(item.ngayTao)}
                          {" · Nhập thủ công"}

                        </small>

                      </div>

                      <strong className={
                        item.loaiKhoan === "Phat"
                          ? "payroll-negative-text"
                          : "payroll-positive-text"
                      }>

                        {item.loaiKhoan === "Phat"
                          ? "− "
                          : "+ "}

                        {tien(item.soTien)}

                      </strong>

                      {!daChot && (

                        <button
                          type="button"
                          className="payroll-delete"
                          disabled={editLocked}
                          onClick={() =>
                            xoaDieuChinh(item)
                          }
                          aria-label={
                            "Xóa khoản " + item.noiDung
                          }
                        >

                          Xóa

                        </button>

                      )}

                    </div>

                  ))}

                  {bonuses.map(item => (

                    <div
                      className="payroll-adjustment automatic"
                      key={"reward-" + item.maGhiNhan}
                    >

                      <div>

                        <strong>Thưởng đã duyệt</strong>

                        <span>{item.noiDung}</span>

                        <small>

                          {ngay(item.ngaySuViec)}
                          {" · Khen thưởng"}

                        </small>

                      </div>

                      <strong className="payroll-positive-text">

                        + {tien(item.soTienThuong)}

                      </strong>

                    </div>

                  ))}

                </div>

              </section>

              {/* =========================================
                  MỨC LƯƠNG THEO GIỜ
              ========================================= */}

              <section className="payroll-card">

                <div className="payroll-section-title">

                  <div>

                    <h2>Mức lương theo giờ</h2>

                    <p>

                      Áp dụng theo ngày làm việc của từng ca.

                    </p>

                  </div>

                  <button
                    className="payroll-outline"
                    type="button"
                    disabled={editLocked}
                    onClick={() => {
                      setShowRateForm(v => !v);
                      setLoaiKhoan(null);
                    }}
                  >

                    {showRateForm
                      ? "Đóng"
                      : rate
                        ? "Đổi mức lương"
                        : "Thiết lập"}

                  </button>

                </div>

                <div className="payroll-rate-row">

                  <div>

                    <span>Hiện tại</span>

                    <strong>

                      {rate
                        ? tien(rate.luongTheoGio) + "/giờ"
                        : "Chưa thiết lập"}

                    </strong>

                  </div>

                  {rate && (

                    <small>

                      Áp dụng từ {ngay(rate.ngayApDung)}

                    </small>

                  )}

                </div>

                {showRateForm && !daChot && (

                  <form
                    className="payroll-form"
                    onSubmit={luuMucLuong}
                  >

                    <label>

                      Lương mới (VNĐ/giờ)

                      <input
                        type="number"
                        min="1"
                        max="100000000"
                        step="0.01"
                        required
                        disabled={saving}
                        value={luongMoi}
                        onChange={e =>
                          setLuongMoi(e.target.value)
                        }
                        placeholder="25000"
                      />

                    </label>

                    <label>

                      Ngày áp dụng

                      <input
                        type="date"
                        required
                        disabled={saving}
                        min={
                          employee?.ngayVaoLam?.slice(0, 10)
                        }
                        max="2100-12-31"
                        value={ngayApDung}
                        onChange={e =>
                          setNgayApDung(e.target.value)
                        }
                      />

                    </label>

                    <label className="payroll-full">

                      Ghi chú

                      <input
                        maxLength={500}
                        value={ghiChuLuong}
                        disabled={saving}
                        onChange={e =>
                          setGhiChuLuong(e.target.value)
                        }
                        placeholder="Lý do cập nhật..."
                      />

                    </label>

                    <div className="payroll-full payroll-actions">

                      <button
                        type="button"
                        className="payroll-outline"
                        disabled={saving}
                        onClick={() =>
                          setShowRateForm(false)
                        }
                      >

                        Hủy

                      </button>

                      <button
                        type="submit"
                        className="payroll-primary"
                        disabled={editLocked}
                      >

                        Lưu mức lương

                      </button>

                    </div>

                  </form>

                )}

                {current.rates.length > 0 && (

                  <details className="payroll-history">

                    <summary>

                      Lịch sử mức lương ({current.rates.length})

                    </summary>

                    {[...current.rates]
                      .sort((a, b) =>
                        b.ngayApDung.localeCompare(a.ngayApDung)
                      )
                      .map(x => (

                        <div key={x.maMucLuong}>

                          <span>{ngay(x.ngayApDung)}</span>

                          <strong>

                            {tien(x.luongTheoGio)}/giờ

                          </strong>

                          <small>{x.ghiChu || "—"}</small>

                        </div>

                      ))}

                  </details>

                )}

              </section>

              {/* =========================================
                  CHI TIẾT GIỜ CÔNG
              ========================================= */}

              <section className="payroll-card payroll-attendance">

                <div className="payroll-section-title">

                  <div>

                    <h2>Chi tiết giờ công</h2>

                    <p>

                      {daChot
                        ? "Giờ công đã lưu khi chốt lương."
                        : "Giờ công đủ điều kiện tính lương từ các ca đã duyệt."}

                    </p>

                  </div>

                  <span className="payroll-badge positive">

                    {rows.length} dòng

                  </span>

                </div>

                {preview && (

                  <div className="payroll-attendance-summary">

                    <div>

                      <span>Ca chờ duyệt</span>

                      <strong className={
                        preview.soCaChoDuyet
                          ? "payroll-warning-text"
                          : ""
                      }>

                        {preview.soCaChoDuyet}

                      </strong>

                    </div>

                    {/* CHẤM CÔNG CHƯA XÁC NHẬN */}

                    <div className={
                      preview.soChamCongChuaXacNhan > 0
                        ? "payroll-attendance-pending"
                        : ""
                    }>

                      <span>Lượt chưa xác nhận</span>

                      <strong className={
                        preview.soChamCongChuaXacNhan
                          ? "payroll-warning-text"
                          : ""
                      }>

                        {preview.soChamCongChuaXacNhan}

                      </strong>

                      {preview.soChamCongChuaXacNhan > 0 && (

                        <button
                          type="button"
                          className="payroll-attendance-link"
                          disabled={
                            saving ||
                            loadingPeriod ||
                            !nhanVienId
                          }
                          onClick={moChamCongCanXuLy}
                        >

                          Xử lý ngay →

                        </button>

                      )}

                    </div>

                    <div>

                      <span>Thưởng chờ xử lý</span>

                      <strong className={
                        preview.soThuongChoXuLy
                          ? "payroll-warning-text"
                          : ""
                      }>

                        {preview.soThuongChoXuLy}

                      </strong>

                    </div>

                  </div>

                )}

                {rows.length > 0 ? (

                  <div
                    className="payroll-table-wrap"
                    tabIndex={0}
                    aria-label="Chi tiết giờ công, có thể cuộn ngang"
                  >

                    <table className="payroll-table">

                      <thead>

                        <tr>

                          <th>Ngày</th>
                          <th>Bắt đầu</th>
                          <th>Kết thúc</th>
                          <th>Giờ công</th>
                          <th>Lương/giờ</th>
                          <th>Thành tiền</th>

                        </tr>

                      </thead>

                      <tbody>

                        {rows.map((x, i) => (

                          <tr key={
                            x.maXacNhan +
                            "-" +
                            x.gioBatDau +
                            "-" +
                            i
                          }>

                            <td>{ngay(x.ngayLam)}</td>

                            <td>

                              {thoiDiem(
                                x.gioBatDau,
                                x.ngayLam
                              )}

                            </td>

                            <td>

                              {thoiDiem(
                                x.gioKetThuc,
                                x.ngayLam
                              )}

                            </td>

                            <td>{gio(x.soGiayLam)}</td>

                            <td>{tien(x.luongTheoGio)}</td>

                            <td className="payroll-money">

                              {tien(x.thanhTien)}

                            </td>

                          </tr>

                        ))}

                      </tbody>

                    </table>

                  </div>

                ) : (

                  <div className="payroll-empty">

                    {totals
                      ? "Chưa có dòng giờ công đủ điều kiện tính lương."
                      : "Chưa tải được chi tiết giờ công."}

                  </div>

                )}

                <p className="payroll-help">

                  Lương mỗi dòng = số giây làm việc ×
                  mức lương theo giờ ÷ 3.600.
                  Không nhập giờ công trực tiếp tại bảng lương.

                </p>

              </section>

            </div>

            {/* ===========================================
                CỘT PHẢI - TỔNG THANH TOÁN
            =========================================== */}

            <aside className="payroll-summary-column">

              <section className="payroll-card payroll-summary">

                <div className="payroll-section-title">

                  <h2>Tổng thanh toán</h2>

                  <span className={
                    "payroll-badge " +
                    (daChot ? "positive" : "neutral")
                  }>

                    {daChot ? "Đã chốt" : "Dự kiến"}

                  </span>

                </div>

                <div className="payroll-total">

                  <span>

                    {daChot
                      ? "Tổng lương đã chốt"
                      : "Tổng lương dự kiến"}

                  </span>

                  <strong>

                    {totals
                      ? tien(totals.total)
                      : daChot && saved
                        ? tien(saved.tongThanhToan)
                        : "—"}

                  </strong>

                  <small>

                    Kỳ tháng {thang}/{nam}

                  </small>

                </div>

                {totals && (

                  <div className="payroll-calculation">

                    <div>

                      <span>Lương giờ công</span>

                      <strong>

                        {tien(totals.base)}

                      </strong>

                    </div>

                    <div>

                      <span>Thưởng</span>

                      <strong className="payroll-positive-text">

                        + {tien(totals.bonus)}

                      </strong>

                    </div>

                    <div>

                      <span>Phụ cấp</span>

                      <strong className="payroll-positive-text">

                        + {tien(totals.allowance)}

                      </strong>

                    </div>

                    <div>

                      <span>Khấu trừ</span>

                      <strong className="payroll-negative-text">

                        − {tien(totals.deduction)}

                      </strong>

                    </div>

                  </div>

                )}

                {saved && !daChot && (

                  <div className="payroll-saved-note">

                    <span>Nháp đã lưu</span>

                    <strong>

                      {tien(saved.tongThanhToan)}

                    </strong>

                  </div>

                )}

                {needsSave && (

                  <div className="payroll-alert warning">

                    Dữ liệu hoặc ghi chú đã thay đổi.
                    Hãy cập nhật bản nháp trước khi chốt.

                  </div>

                )}

                {totals && totals.total < 0 && !daChot && (

                  <div className="payroll-alert error">

                    Tổng thanh toán âm.
                    Kiểm tra lại các khoản điều chỉnh.

                  </div>

                )}

                <label>

                  Ghi chú kỳ lương

                  <textarea
                    maxLength={1000}
                    rows={3}
                    disabled={
                      saving ||
                      daChot ||
                      !current
                    }
                    value={
                      note.scope === scope
                        ? note.value
                        : ""
                    }
                    onChange={e =>
                      setNote({
                        scope,
                        value: e.target.value
                      })
                    }
                    placeholder="Ghi chú cho kỳ lương..."
                  />

                </label>

                {!daChot && (

                  <>

                    <div className="payroll-summary-actions">

                      <button
                        className="payroll-outline"
                        type="button"
                        disabled={!canSave}
                        onClick={luuBangLuong}
                      >

                        {saving
                          ? "Đang xử lý..."
                          : saved
                            ? "Cập nhật bản nháp"
                            : "Lưu bản nháp"}

                      </button>

                      <button
                        className="payroll-primary"
                        type="button"
                        disabled={!canClose}
                        onClick={chotBangLuong}
                      >

                        Chốt bảng lương

                      </button>

                    </div>

                    <p className="payroll-help">

                      {formOpen
                        ? "Hoàn tất hoặc hủy biểu mẫu đang mở trước khi lưu bảng lương."
                        : !saved
                          ? "Lưu bản nháp trước khi chốt lương."
                          : !preview?.duDieuKienChot
                            ? "Chỉ chốt khi kỳ đã kết thúc và các cảnh báo đã được xử lý."
                            : needsSave
                              ? "Cập nhật bản nháp theo dữ liệu mới trước khi chốt."
                              : "Sau khi chốt, kỳ lương sẽ bị khóa."}

                    </p>

                  </>

                )}

              </section>

              {/* =========================================
                  CẢNH BÁO CẦN KIỂM TRA
              ========================================= */}

              {preview && preview.canhBao.length > 0 && (

                <section className="payroll-card payroll-warning-card">

                  <div className="payroll-section-title">

                    <div>

                      <h2>Cần kiểm tra</h2>

                      <p className="payroll-warning-description">

                        Xử lý các vấn đề còn tồn tại
                        trước khi chốt bảng lương.

                      </p>

                    </div>

                    <span className="payroll-badge warning">

                      {preview.canhBao.length}

                    </span>

                  </div>

                  <div className="payroll-warning-list">

                    {preview.canhBao.map((item, i) => {

                      const loai = layLoaiCanhBao(item);

                      const coTheMo =
                        loai === "cham-cong";

                      const title =
                        tieuDeCanhBao(loai);

                      const icon =
                        iconCanhBao(loai);

                      const count =
                        soLuongCanhBao(loai, preview);

                      const content = (

                        <>

                          <span
                            className="payroll-warning-icon"
                            aria-hidden="true"
                          >

                            {icon}

                          </span>

                          <div className="payroll-warning-content">

                            <strong>

                              {title}

                            </strong>

                            <span>

                              {item}

                            </span>

                            {coTheMo && (

                              <small>

                                Nhấn để kiểm tra và xử lý

                              </small>

                            )}

                          </div>

                          <div className="payroll-warning-end">

                            {count !== null && count > 0 && (

                              <span className="payroll-warning-count">

                                {count}

                              </span>

                            )}

                            {coTheMo && (

                              <span
                                className="payroll-warning-arrow"
                                aria-hidden="true"
                              >

                                →

                              </span>

                            )}

                          </div>

                        </>

                      );

                      return coTheMo ? (

                        <button
                          key={i}
                          type="button"
                          className={
                            "payroll-warning-item " +
                            "payroll-warning-clickable"
                          }
                          disabled={
                            saving ||
                            loadingPeriod ||
                            !nhanVienId
                          }
                          onClick={() => moCanhBao(item)}
                          aria-label={
                            title +
                            ". " +
                            item +
                            " Nhấn để xử lý."
                          }
                          title="Mở trang xử lý chấm công"
                        >

                          {content}

                        </button>

                      ) : (

                        <div
                          key={i}
                          className="payroll-warning-item"
                        >

                          {content}

                        </div>

                      );

                    })}

                  </div>

                  <div className="payroll-warning-footer">

                    <span aria-hidden="true">

                      ⓘ

                    </span>

                    <p>

                      Sau khi xử lý các vấn đề, hãy quay lại
                      bảng lương, kiểm tra kết quả tạm tính
                      và cập nhật bản nháp trước khi chốt.

                    </p>

                  </div>

                </section>

              )}

            </aside>

          </div>

        </>

      )}

    </main>

  );
}