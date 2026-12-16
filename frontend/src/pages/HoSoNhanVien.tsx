import { useEffect, useRef, useState } from "react";
import axios from "axios";
import api from "../services/api";
import "./HoSoNhanVien.css";

// =============================================
// TYPES
// =============================================

type NhanVien = {
  maNhanVien: number;
  hoTen: string;
  maChiNhanh: number;
  tenChiNhanh: string;
  maTaiKhoan: number;
  chucVu: string | null;
  vaiTro: string;
};

type CheDo = "ngay" | "tuan" | "thang" | "nam";

type Tab =
  | "cham-cong"
  | "dieu-chinh"
  | "ghi-nhan";

type CaGioCong = {
  maChamCongVao: number | null;
  maChamCongRa: number | null;
  gioVao: string | null;
  gioRa: string | null;
  maChiNhanh: number;
  soGiay: number;
  trangThai: string;
  ghiChu: string | null;
  coAnhVao: boolean;
  coAnhRa: boolean;
  khoangCachVao: number | null;
  khoangCachRa: number | null;
};

type GioCong = {
  tuNgay: string;
  denNgay: string;
  tongSoGiay: number;
  tongGio: number;
  soNgayLam: number;
  soCaDayDu: number;
  soCaCanXacMinh: number;
  soCaDangLam: number;
  danhSachCa: CaGioCong[];

  tongHopNgay: {
    ngay: string;
    soGiay: number;
  }[];

  tongHopThang: {
    nam: number;
    thang: number;
    soNgayLam: number;
    soGiay: number;
  }[];
};

type XacNhanGioCong = {
  maXacNhan: number;
  maNhanVien: number;
  maChiNhanh: number;
  maChamCongVao: number | null;
  maChamCongRa: number | null;
  gioVaoThucTe: string | null;
  gioRaThucTe: string | null;
  gioVaoDeXuat: string;
  gioRaDeXuat: string;
  gioVaoDuocDuyet: string | null;
  gioRaDuocDuyet: string | null;
  lyDo: string;
  trangThai: string;
  ngayTao: string;
  ngayDuyet: string | null;
  phanHoi: string | null;
};

type GhiNhan = {
  maGhiNhan: number;
  maNhanVien: number;
  hoTen: string;
  tenChiNhanh: string;
  nguoiTao: string;
  loaiGhiNhan: string;
  ngaySuViec: string;
  noiDung: string;
  huongXuLy: string | null;
  tienThuongDeXuat: number;
  tienThuongDuocDuyet: number | null;
  trangThai: string;
  ngayTao: string;
  ngayDuyet: string | null;
  nguoiDuyet: string | null;
  phanHoiChuQuan: string | null;
};

type Props = {
  nhanVien: NhanVien;
  laChuQuan: boolean;
  maTaiKhoanHienTai?: number;
  onClose: () => void;
};

type FormDieuChinh = {
  maChiNhanh: number;
  maChamCongVao: number | null;
  maChamCongRa: number | null;
  gioVaoDeXuat: string;
  gioRaDeXuat: string;
  lyDo: string;
};

// =============================================
// UTILITIES
// =============================================

function homNay() {
  return new Date(Date.now() + 7 * 3600000)
    .toISOString()
    .slice(0, 10);
}

// =============================================
// NHẬN ĐIỀU HƯỚNG TỪ BẢNG LƯƠNG
// =============================================

function layDieuHuongHoSo(maNhanVien: number) {
  const params = new URLSearchParams(
    window.location.search
  );

  const dungNhanVien =
    Number(params.get("maNhanVien")) === maNhanVien;

  const month = Number(params.get("thang"));
  const year = Number(params.get("nam"));

  const kyHopLe =
    Number.isInteger(month) &&
    month >= 1 &&
    month <= 12 &&
    Number.isInteger(year) &&
    year >= 2000 &&
    year <= 2100;

  const ky =
    dungNhanVien && kyHopLe
      ? `${year}-${String(month).padStart(2, "0")}`
      : homNay().slice(0, 7);

  return {
    ky,

    moThuong:
      dungNhanVien &&
      params.get("tab") === "ghi-nhan",

    moGioCong:
      dungNhanVien &&
      params.get("tab") === "dieu-chinh",

    tuBangLuong:
      dungNhanVien &&
      params.get("from") === "bang-luong",
  };
}

function gioHienTai() {
  return new Date(Date.now() + 7 * 3600000)
    .toISOString()
    .slice(0, 19);
}

function ngayVN(value?: string | null) {
  if (!value) return "—";

  const [y, m, d] = value
    .slice(0, 10)
    .split("-");

  return `${d}/${m}/${y}`;
}

function gioVN(value?: string | null) {
  if (!value) return "Chưa ghi nhận";

  return `${ngayVN(value)} ${value.slice(11, 19)}`;
}

function gioInput(value?: string | null) {
  return value ? value.slice(0, 19) : "";
}

function thoiLuong(seconds: number) {
  const giay = Math.floor(
    Math.max(0, seconds)
  );

  const hours = Math.floor(giay / 3600);

  const minutes = Math.floor(
    (giay % 3600) / 60
  );

  return `${hours}h ${minutes}p`;
}

function tien(value: number) {
  return value.toLocaleString("vi-VN") + " đ";
}

function layLoi(error: unknown) {
  if (axios.isAxiosError(error)) {
    if (error.response?.status === 401)
      return "Phiên đăng nhập đã hết hạn.";

    if (error.response?.status === 403)
      return "Bạn không có quyền thực hiện.";

    if (error.response?.data?.message)
      return String(error.response.data.message);

    if (error.response?.data?.errors)
      return Object.values(
        error.response.data.errors
      )
        .flat()
        .join(" ");

    if (!error.response)
      return "Không thể kết nối Backend.";

    return `Lỗi API: ${error.response.status}`;
  }

  return "Không thể thực hiện thao tác.";
}

function tenTrangThai(value: string) {
  const map: Record<string, string> = {
    ChoDuyet: "Chờ chủ quán duyệt",
    DaDuyet: "Đã duyệt",
    TuChoi: "Từ chối",
    CanBoSung: "Cần bổ sung",
    DayDuDuLieu: "Đầy đủ dữ liệu",
    CanXacMinh: "Cần xác minh",
    DangLam: "Đang làm việc",
  };

  return map[value] || value;
}

function laTuDong(item: XacNhanGioCong) {
  return (
    item.trangThai === "DaDuyet" &&
    item.lyDo ===
      "Hệ thống tự động tính từ giờ chấm công vào và ra." &&
    item.phanHoi ===
      "Xác nhận tự động từ dữ liệu chấm công."
  );
}

function thoiGianMs(value: string) {
  return Date.parse(
    value.slice(0, 19) + "Z"
  );
}

function caDuGio(ca: CaGioCong) {
  if (!ca.gioVao || !ca.gioRa)
    return false;

  if (
    ca.maChamCongVao == null ||
    ca.maChamCongRa == null
  ) {
    return false;
  }

  const start = thoiGianMs(ca.gioVao);
  const end = thoiGianMs(ca.gioRa);

  return (
    Number.isFinite(start) &&
    Number.isFinite(end) &&
    end > start &&
    end - start <= 24 * 3600000 &&
    end <= thoiGianMs(gioHienTai())
  );
}

// =============================================
// TÍNH THỜI LƯỢNG TRONG KỲ
// =============================================

function tinhThoiLuongTrongKy(
  ca: CaGioCong,
  tuNgay: string,
  denNgay: string
) {
  if (!caDuGio(ca)) return 0;

  const dauKy = Date.parse(
    tuNgay.slice(0, 10) + "T00:00:00Z"
  );

  const cuoiKy =
    Date.parse(
      denNgay.slice(0, 10) + "T00:00:00Z"
    ) + 86400000;

  const start = Math.max(
    thoiGianMs(ca.gioVao!),
    dauKy
  );

  const end = Math.min(
    thoiGianMs(ca.gioRa!),
    cuoiKy
  );

  if (
    !Number.isFinite(start) ||
    !Number.isFinite(end)
  ) {
    return 0;
  }

  return Math.max(
    0,
    Math.floor((end - start) / 1000)
  );
}

// =============================================
// ẢNH CHẤM CÔNG VÀ XÁC THỰC GPS
// =============================================

function AnhXacThuc({
  id,
  label,
  thoiGian,
  khoangCach,
}: {
  id: number | null;
  label: string;
  thoiGian: string | null;
  khoangCach: number | null;
}) {
  const [src, setSrc] = useState("");
  const [error, setError] = useState(false);

  useEffect(() => {
    setSrc("");
    setError(false);

    if (!id) return;

    const controller = new AbortController();

    let cancelled = false;
    let url = "";

    api
      .get(`/ChamCong/${id}/anh`, {
        responseType: "blob",
        signal: controller.signal,
      })
      .then(response => {
        if (cancelled) return;

        url = URL.createObjectURL(response.data);

        setSrc(url);
      })
      .catch(() => {
        if (!cancelled) {
          setError(true);
        }
      });

    return () => {
      cancelled = true;

      controller.abort();

      if (url) {
        URL.revokeObjectURL(url);
      }
    };
  }, [id]);

  return (
    <div className="hs-photo">
      <strong>{label}</strong>

      {src && !error ? (
        <img
          src={src}
          alt={label}
          onError={() => setError(true)}
        />
      ) : (
        <div className="hs-no-photo">
          {!id || error
            ? "Không có ảnh xác thực"
            : "Đang tải ảnh..."}
        </div>
      )}

      <div className="hs-photo-info">
        <span>{gioVN(thoiGian)}</span>

        <span>
          GPS:{" "}
          {khoangCach != null
            ? `${khoangCach.toFixed(1)} m`
            : "Chưa xác định"}
        </span>
      </div>
    </div>
  );
}
export default function HoSoNhanVien({
  nhanVien,
  laChuQuan,
  maTaiKhoanHienTai,
  onClose,
}: Props) {
  const [dieuHuong] = useState(() =>
    layDieuHuongHoSo(nhanVien.maNhanVien)
  );

  const [tab, setTab] = useState<Tab>(
    dieuHuong.moThuong
      ? "ghi-nhan"
      : dieuHuong.moGioCong
        ? "dieu-chinh"
        : "cham-cong"
  );

  const [cheDo, setCheDo] =
    useState<CheDo>("thang");

  const [ngay, setNgay] = useState(
    dieuHuong.tuBangLuong
      ? dieuHuong.ky + "-01"
      : homNay()
  );

  const [thang, setThang] =
    useState(dieuHuong.ky);

  const [thangDieuChinh, setThangDieuChinh] =
    useState(dieuHuong.ky);

  const [gioCong, setGioCong] =
    useState<GioCong | null>(null);

  const [ghiNhans, setGhiNhans] =
    useState<GhiNhan[]>([]);

  const [xacNhans, setXacNhans] =
    useState<XacNhanGioCong[]>([]);

  const [xacNhanTheoKy, setXacNhanTheoKy] =
    useState<XacNhanGioCong[]>([]);

  const [loiXacNhan, setLoiXacNhan] =
    useState("");

  const [dangTaiXacNhan, setDangTaiXacNhan] =
    useState(false);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [loi, setLoi] = useState("");
  const [thongBao, setThongBao] = useState("");

  const [canTaiLai, setCanTaiLai] =
    useState(false);

  const [reload, setReload] = useState(0);

  const requestLock = useRef(false);

  const [xemCa, setXemCa] =
    useState<CaGioCong | null>(null);

  // ===========================================
  // FORM ĐIỀU CHỈNH GIỜ CÔNG
  // ===========================================

  const [formDieuChinh, setFormDieuChinh] =
    useState<FormDieuChinh | null>(null);

  const [locDieuChinh, setLocDieuChinh] =
    useState(
      dieuHuong.moGioCong ? "ChoDuyet" : "all"
    );

  // ===========================================
  // FORM KHEN THƯỞNG - VI PHẠM
  // ===========================================

  const [hienForm, setHienForm] =
    useState(false);

  const [loai, setLoai] =
    useState("KhenThuong");

  const [ngaySuViec, setNgaySuViec] =
    useState(homNay());

  const [noiDung, setNoiDung] =
    useState("");

  const [huongXuLy, setHuongXuLy] =
    useState("Nhắc nhở");

  const [tienThuong, setTienThuong] =
    useState("");

  const [locLoai, setLocLoai] =
    useState(
      dieuHuong.moThuong ? "KhenThuong" : "all"
    );

  const [locTrangThai, setLocTrangThai] =
    useState(
      dieuHuong.moThuong ? "ChuaXuLy" : "all"
    );

  const [dangDuyet, setDangDuyet] =
    useState<GhiNhan | null>(null);

  const [quyetDinh, setQuyetDinh] =
    useState("DaDuyet");

  const [tienDuyet, setTienDuyet] =
    useState("");

  const [phanHoi, setPhanHoi] =
    useState("");

  const coQuyenGhiNhan =
    nhanVien.vaiTro !== "ChuQuan" &&
    (
      laChuQuan ||
      (
        nhanVien.vaiTro === "NhanVien" &&
        maTaiKhoanHienTai != null &&
        nhanVien.maTaiKhoan !== maTaiKhoanHienTai
      )
    );

  const coQuyenDieuChinh = coQuyenGhiNhan;

  const khoaGhi =
    saving || loading || canTaiLai;

  // ===========================================
  // KHÓA CUỘN TRANG NỀN
  // ===========================================

  useEffect(() => {
    const oldOverflow =
      document.body.style.overflow;

    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = oldOverflow;
    };
  }, []);

  // ===========================================
  // TẢI DỮ LIỆU CHẤM CÔNG
  // ===========================================

  useEffect(() => {
    if (tab !== "cham-cong") return;

    const controller = new AbortController();

    setLoading(true);
    setLoi("");
    setGioCong(null);
    setXemCa(null);
    setXacNhanTheoKy([]);
    setLoiXacNhan("");
    setDangTaiXacNhan(false);

    async function load() {
      try {
        const response = await api.get<GioCong>(
          `/HoSoNhanVien/${nhanVien.maNhanVien}/cham-cong`,
          {
            params: { cheDo, ngay },
            signal: controller.signal,
          }
        );

        if (controller.signal.aborted) return;

        const data = response.data;

        setGioCong(data);
        setLoading(false);
        setDangTaiXacNhan(true);

        const start = new Date(
          data.tuNgay.slice(0, 10) +
          "T00:00:00Z"
        );

        const end = new Date(
          data.denNgay.slice(0, 10) +
          "T00:00:00Z"
        );

        const cursor = new Date(
          Date.UTC(
            start.getUTCFullYear(),
            start.getUTCMonth(),
            1
          )
        );

        const periods: {
          thang: number;
          nam: number;
        }[] = [];

        while (
          cursor <= end &&
          periods.length < 24
        ) {
          periods.push({
            thang: cursor.getUTCMonth() + 1,
            nam: cursor.getUTCFullYear(),
          });

          cursor.setUTCMonth(
            cursor.getUTCMonth() + 1
          );
        }

        const unique = new Map<
          number,
          XacNhanGioCong
        >();

        try {
          for (
            let i = 0;
            i < periods.length;
            i += 3
          ) {
            const results = await Promise.all(
              periods.slice(i, i + 3).map(period =>
                api.get<XacNhanGioCong[]>(
                  "/BangLuong/gio-cong",
                  {
                    params: {
                      maNhanVien:
                        nhanVien.maNhanVien,
                      ...period,
                    },
                    signal: controller.signal,
                  }
                )
              )
            );

            if (controller.signal.aborted)
              return;

            results.forEach(result => {
              result.data.forEach(item => {
                unique.set(
                  item.maXacNhan,
                  item
                );
              });
            });
          }

          if (!controller.signal.aborted) {
            setXacNhanTheoKy(
              Array.from(unique.values())
            );

            setCanTaiLai(false);
          }

        } catch (error) {
          if (!controller.signal.aborted) {
            setLoiXacNhan(layLoi(error));
          }

        } finally {
          if (!controller.signal.aborted) {
            setDangTaiXacNhan(false);
          }
        }

      } catch (error) {
        if (!controller.signal.aborted) {
          setLoi(layLoi(error));
        }

      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void load();

    return () => controller.abort();

  }, [
    nhanVien.maNhanVien,
    cheDo,
    ngay,
    tab,
    reload,
  ]);

  // ===========================================
  // TẢI DANH SÁCH ĐIỀU CHỈNH GIỜ CÔNG
  // ===========================================

  useEffect(() => {
    if (tab !== "dieu-chinh") return;

    const controller = new AbortController();

    const [year, month] =
      thangDieuChinh.split("-");

    setLoading(true);
    setLoi("");
    setXacNhans([]);

    api.get<XacNhanGioCong[]>(
      "/BangLuong/gio-cong",
      {
        params: {
          maNhanVien: nhanVien.maNhanVien,
          thang: Number(month),
          nam: Number(year),
        },
        signal: controller.signal,
      }
    ).then(response => {
      if (!controller.signal.aborted) {
        setXacNhans(response.data);
        setCanTaiLai(false);
      }

    }).catch(error => {
      if (!controller.signal.aborted) {
        setLoi(layLoi(error));
      }

    }).finally(() => {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
    });

    return () => controller.abort();

  }, [
    nhanVien.maNhanVien,
    tab,
    thangDieuChinh,
    reload,
  ]);

  // ===========================================
  // TẢI KHEN THƯỞNG VÀ VI PHẠM
  // ===========================================

  useEffect(() => {
    if (tab !== "ghi-nhan") return;

    const controller = new AbortController();

    const [year, month] = thang.split("-");

    setLoading(true);
    setLoi("");
    setGhiNhans([]);

    api.get<GhiNhan[]>(
      "/HoSoNhanVien/ghi-nhan",
      {
        params: {
          maNhanVien: nhanVien.maNhanVien,
          thang: Number(month),
          nam: Number(year),
        },
        signal: controller.signal,
      }
    ).then(response => {
      if (!controller.signal.aborted) {
        setGhiNhans(response.data);
        setCanTaiLai(false);
      }

    }).catch(error => {
      if (!controller.signal.aborted) {
        setLoi(layLoi(error));
      }

    }).finally(() => {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
    });

    return () => controller.abort();

  }, [
    nhanVien.maNhanVien,
    tab,
    thang,
    reload,
  ]);

  // ===========================================
  // TỰ ĐỘNG LÀM MỚI DỮ LIỆU
  // ===========================================

  useEffect(() => {
    if (
      hienForm ||
      dangDuyet ||
      formDieuChinh ||
      xemCa ||
      saving ||
      canTaiLai
    ) return;

    function capNhat() {
      if (
        document.visibilityState === "visible"
      ) {
        setReload(v => v + 1);
      }
    }

    window.addEventListener(
      "focus",
      capNhat
    );

    const timer = window.setInterval(
      capNhat,
      30000
    );

    return () => {
      window.removeEventListener(
        "focus",
        capNhat
      );

      window.clearInterval(timer);
    };

  }, [
    tab,
    hienForm,
    dangDuyet,
    formDieuChinh,
    xemCa,
    saving,
    canTaiLai,
  ]);

  // ===========================================
  // ĐIỀU HƯỚNG
  // ===========================================

  function doiTab(value: Tab) {
    if (saving || canTaiLai) return;

    setTab(value);
    setLoi("");
    setThongBao("");
    setXemCa(null);
    setHienForm(false);
    setDangDuyet(null);
    setFormDieuChinh(null);
  }

  function lamMoi() {
    if (saving) return;

    setLoi("");
    setThongBao("");
    setReload(v => v + 1);
  }

  function xuLyLoiGhi(error: unknown) {
    if (
      axios.isAxiosError(error) &&
      (
        !error.response ||
        error.response.status >= 500
      )
    ) {
      setCanTaiLai(true);
      setFormDieuChinh(null);
      setHienForm(false);
      setDangDuyet(null);

      setLoi(
        "Chưa xác định thao tác đã được lưu hay chưa. " +
        "Hãy làm mới dữ liệu và kiểm tra trước khi gửi lại."
      );

      return;
    }

    setLoi(layLoi(error));
  }

  // ===========================================
  // TRẠNG THÁI GIỜ CÔNG
  // ===========================================

  function timXacNhan(ca: CaGioCong) {
    const matches = xacNhanTheoKy.filter(x =>
      (
        ca.maChamCongVao != null &&
        x.maChamCongVao === ca.maChamCongVao
      ) ||
      (
        ca.maChamCongRa != null &&
        x.maChamCongRa === ca.maChamCongRa
      )
    );

    return (
      matches.find(
        x => x.trangThai === "DaDuyet"
      ) ||
      matches.find(
        x => x.trangThai === "ChoDuyet"
      ) ||
      matches.find(
        x => x.trangThai === "TuChoi"
      )
    );
  }

  function trangThaiTinhLuong(ca: CaGioCong) {
    if (dangTaiXacNhan)
      return "Đang kiểm tra";

    if (loiXacNhan)
      return "Chưa xác định";

    const item = timXacNhan(ca);

    if (item?.trangThai === "DaDuyet") {
      return laTuDong(item)
        ? "Đã đồng bộ tự động"
        : "Điều chỉnh đã duyệt";
    }

    if (item?.trangThai === "ChoDuyet")
      return "Chờ duyệt điều chỉnh";

    if (item?.trangThai === "TuChoi")
      return "Đề xuất bị từ chối";

    if (ca.trangThai === "DangLam")
      return "Đang làm việc";

    if (caDuGio(ca))
      return "Đủ giờ vào - ra";

    return "Cần xử lý";
  }

  function coTheDieuChinh(ca: CaGioCong) {
    if (
      !coQuyenDieuChinh ||
      khoaGhi ||
      dangTaiXacNhan ||
      loiXacNhan ||
      ca.trangThai === "DangLam"
    ) return false;

    const confirmed = timXacNhan(ca);

    if (
      confirmed?.trangThai === "DaDuyet" ||
      confirmed?.trangThai === "ChoDuyet"
    ) return false;

    return (
      !caDuGio(ca) ||
      confirmed?.trangThai === "TuChoi"
    );
  }

  // ===========================================
  // MỞ FORM ĐIỀU CHỈNH
  // ===========================================

  function moDieuChinh(ca?: CaGioCong) {
    if (!coQuyenDieuChinh || khoaGhi)
      return;

    if (ca && !coTheDieuChinh(ca))
      return;

    setLoi("");
    setThongBao("");
    setXemCa(null);

    setFormDieuChinh({
      maChiNhanh:
        ca?.maChiNhanh ??
        nhanVien.maChiNhanh,

      maChamCongVao:
        ca?.maChamCongVao ?? null,

      maChamCongRa:
        ca?.maChamCongRa ?? null,

      gioVaoDeXuat: gioInput(ca?.gioVao),
      gioRaDeXuat: gioInput(ca?.gioRa),

      lyDo: "",
    });
  }

  async function guiDieuChinh() {
    if (
      !coQuyenDieuChinh ||
      !formDieuChinh ||
      requestLock.current ||
      khoaGhi
    ) return;

    setLoi("");
    setThongBao("");

    const form = formDieuChinh;

    if (
      !form.gioVaoDeXuat ||
      !form.gioRaDeXuat ||
      !form.lyDo.trim()
    ) {
      setLoi(
        "Vui lòng nhập giờ vào, giờ ra và lý do điều chỉnh."
      );

      return;
    }

    const start =
      thoiGianMs(form.gioVaoDeXuat);

    const end =
      thoiGianMs(form.gioRaDeXuat);

    if (
      !Number.isFinite(start) ||
      !Number.isFinite(end) ||
      end <= start
    ) {
      setLoi("Giờ ra phải sau giờ vào.");
      return;
    }

    if (end > thoiGianMs(gioHienTai())) {
      setLoi(
        "Không thể đề xuất giờ công trong tương lai."
      );
      return;
    }

    if (end - start > 24 * 3600000) {
      setLoi(
        "Thời gian một ca không được vượt quá 24 giờ."
      );
      return;
    }

    requestLock.current = true;

    try {
      setSaving(true);

      await api.post(
        "/BangLuong/gio-cong",
        {
          maNhanVien: nhanVien.maNhanVien,
          ...form,
          lyDo: form.lyDo.trim(),
        }
      );

      setFormDieuChinh(null);

      setThangDieuChinh(
        form.gioVaoDeXuat.slice(0, 7)
      );

      setTab("dieu-chinh");
      setLocDieuChinh("all");

      setThongBao(
        "Đã gửi đề xuất điều chỉnh giờ công cho chủ quán."
      );

      setReload(v => v + 1);

    } catch (error) {
      xuLyLoiGhi(error);

    } finally {
      requestLock.current = false;
      setSaving(false);
    }
  }

  // ===========================================
  // GỬI ĐỀ XUẤT KHEN THƯỞNG / VI PHẠM
  // ===========================================

  async function guiBaoCao() {
    if (
      !coQuyenGhiNhan ||
      requestLock.current ||
      khoaGhi
    ) return;

    setLoi("");
    setThongBao("");

    if (!noiDung.trim()) {
      setLoi("Vui lòng nhập nội dung báo cáo.");
      return;
    }

    if (
      !ngaySuViec ||
      ngaySuViec > homNay()
    ) {
      setLoi("Ngày sự việc không hợp lệ.");
      return;
    }

    const soTien =
      loai === "KhenThuong"
        ? Number(tienThuong || 0)
        : 0;

    if (
      !Number.isFinite(soTien) ||
      soTien < 0 ||
      soTien > 100000000
    ) {
      setLoi("Số tiền thưởng không hợp lệ.");
      return;
    }

    if (
      loai === "ViPham" &&
      !huongXuLy.trim()
    ) {
      setLoi("Vui lòng nhập hướng xử lý.");
      return;
    }

    requestLock.current = true;

    try {
      setSaving(true);

      await api.post(
        "/HoSoNhanVien/ghi-nhan",
        {
          maNhanVien: nhanVien.maNhanVien,
          loaiGhiNhan: loai,
          ngaySuViec,
          noiDung: noiDung.trim(),

          huongXuLy:
            loai === "ViPham"
              ? huongXuLy.trim()
              : null,

          tienThuongDeXuat: soTien,
        }
      );

      setThongBao(
        "Đã gửi báo cáo cho chủ quán."
      );

      setThang(ngaySuViec.slice(0, 7));
      setHienForm(false);
      setNoiDung("");
      setTienThuong("");
      setLocLoai("all");
      setLocTrangThai("all");

      setReload(v => v + 1);

    } catch (error) {
      xuLyLoiGhi(error);

    } finally {
      requestLock.current = false;
      setSaving(false);
    }
  }

  // ===========================================
  // CHỦ QUÁN XÉT DUYỆT KHEN THƯỞNG
  // ===========================================

  function moDuyet(item: GhiNhan) {
    if (!laChuQuan || khoaGhi) return;

    if (
      item.trangThai !== "ChoDuyet" &&
      item.trangThai !== "CanBoSung"
    ) return;

    setDangDuyet(item);
    setQuyetDinh("DaDuyet");

    setTienDuyet(
      String(item.tienThuongDeXuat)
    );

    setPhanHoi("");
    setLoi("");
    setThongBao("");
  }

  async function luuDuyet() {
    if (
      !laChuQuan ||
      !dangDuyet ||
      requestLock.current ||
      khoaGhi
    ) return;

    setLoi("");

    if (
      quyetDinh !== "DaDuyet" &&
      !phanHoi.trim()
    ) {
      setLoi("Vui lòng nhập lý do.");
      return;
    }

    const soTien =
      quyetDinh === "DaDuyet" &&
      dangDuyet.loaiGhiNhan === "KhenThuong"
        ? Number(tienDuyet || 0)
        : null;

    if (
      soTien !== null &&
      (
        !Number.isFinite(soTien) ||
        soTien < 0 ||
        soTien > 100000000
      )
    ) {
      setLoi("Số tiền không hợp lệ.");
      return;
    }

    if (!window.confirm(
      "Xác nhận quyết định xét duyệt báo cáo?"
    )) return;

    requestLock.current = true;

    try {
      setSaving(true);

      await api.patch(
        `/HoSoNhanVien/ghi-nhan/${dangDuyet.maGhiNhan}/duyet`,
        {
          trangThai: quyetDinh,
          tienThuongDuocDuyet: soTien,
          phanHoiChuQuan:
            phanHoi.trim() || null,
        }
      );

      setDangDuyet(null);

      setThongBao(
        "Đã lưu kết quả xét duyệt."
      );

      setReload(v => v + 1);

    } catch (error) {
      xuLyLoiGhi(error);

    } finally {
      requestLock.current = false;
      setSaving(false);
    }
  }

  // ===========================================
  // THỐNG KÊ KHEN THƯỞNG
  // ===========================================

  const soKhen = ghiNhans.filter(g =>
    g.loaiGhiNhan === "KhenThuong"
  ).length;

  const soViPham = ghiNhans.filter(g =>
    g.loaiGhiNhan === "ViPham"
  ).length;

  const soChoDuyet = ghiNhans.filter(g =>
    g.trangThai === "ChoDuyet" ||
    g.trangThai === "CanBoSung"
  ).length;

  const tongThuong = ghiNhans
    .filter(g =>
      g.loaiGhiNhan === "KhenThuong" &&
      g.trangThai === "DaDuyet"
    )
    .reduce(
      (sum, g) =>
        sum + (g.tienThuongDuocDuyet || 0),
      0
    );

  const ghiNhanHienThi = ghiNhans.filter(g =>
    (
      locLoai === "all" ||
      g.loaiGhiNhan === locLoai
    ) &&
    (
      locTrangThai === "all" ||
      (
        locTrangThai === "ChuaXuLy"
          ? (
              g.trangThai === "ChoDuyet" ||
              g.trangThai === "CanBoSung"
            )
          : g.trangThai === locTrangThai
      )
    )
  );

  const dieuChinhHienThi = xacNhans.filter(x =>
    locDieuChinh === "all" ||
    (
      locDieuChinh === "TuDong"
        ? laTuDong(x)
        : locDieuChinh === "ThuCong"
          ? !laTuDong(x)
          : x.trangThai === locDieuChinh
    )
  );

  const soTuDong = xacNhans.filter(
    laTuDong
  ).length;

  const soCongChoDuyet = xacNhans.filter(
    x => x.trangThai === "ChoDuyet"
  ).length;

  const soDieuChinhDaDuyet = xacNhans.filter(
    x =>
      x.trangThai === "DaDuyet" &&
      !laTuDong(x)
  ).length;

  const soCongTuChoi = xacNhans.filter(
    x => x.trangThai === "TuChoi"
  ).length;

  // ===========================================
  // TỔNG HỢP GIỜ CHẤM CÔNG GỐC
  // ===========================================

  const tongHopGoc = (() => {
    const result: {
      ngay: string;
      soGiay: number;
    }[] = [];

    if (!gioCong) {
      return {
        tongGiay: 0,
        soNgay: 0,
        soCa: 0,
        ngay: result,
        thang: [] as {
          thang: number;
          soGiay: number;
          soNgayLam: number;
        }[],
      };
    }

    const dauKy = Date.parse(
      gioCong.tuNgay.slice(0, 10) +
      "T00:00:00Z"
    );

    const cuoiKy =
      Date.parse(
        gioCong.denNgay.slice(0, 10) +
        "T00:00:00Z"
      ) + 86400000;

    const seen = new Set<string>();

    const intervals: {
      start: number;
      end: number;
    }[] = [];

    let soCa = 0;

    for (const ca of gioCong.danhSachCa) {
      if (!caDuGio(ca)) continue;

      const key =
        `${ca.maChamCongVao}-${ca.maChamCongRa}`;

      if (seen.has(key)) continue;

      seen.add(key);

      const start = Math.max(
        thoiGianMs(ca.gioVao!),
        dauKy
      );

      const end = Math.min(
        thoiGianMs(ca.gioRa!),
        cuoiKy
      );

      if (end <= start) continue;

      intervals.push({ start, end });

      soCa++;
    }

    intervals.sort(
      (a, b) => a.start - b.start
    );

    const merged: {
      start: number;
      end: number;
    }[] = [];

    for (const interval of intervals) {
      const last = merged[merged.length - 1];

      if (
        last &&
        interval.start < last.end
      ) {
        last.end = Math.max(
          last.end,
          interval.end
        );

      } else {
        merged.push({ ...interval });
      }
    }

    const days = new Map<string, number>();

    for (const item of merged) {
      let cursor = item.start;

      while (cursor < item.end) {
        const day = new Date(cursor)
          .toISOString()
          .slice(0, 10);

        const midnight =
          Date.parse(day + "T00:00:00Z") +
          86400000;

        const stop = Math.min(
          item.end,
          midnight
        );

        const seconds = Math.floor(
          (stop - cursor) / 1000
        );

        days.set(
          day,
          (days.get(day) || 0) + seconds
        );

        cursor = stop;
      }
    }

    for (
      const [date, seconds] of days.entries()
    ) {
      if (seconds > 0) {
        result.push({
          ngay: date,
          soGiay: seconds,
        });
      }
    }

    result.sort(
      (a, b) => a.ngay.localeCompare(b.ngay)
    );

    const months = Array.from(
      { length: 12 },
      (_, i) => {
        const month = i + 1;

        const rows = result.filter(d =>
          Number(d.ngay.slice(5, 7)) === month
        );

        return {
          thang: month,

          soGiay: rows.reduce(
            (sum, d) => sum + d.soGiay,
            0
          ),

          soNgayLam: rows.length,
        };
      }
    );

    return {
      tongGiay: result.reduce(
        (sum, d) => sum + d.soGiay,
        0
      ),

      soNgay: result.length,
      soCa,
      ngay: result,
      thang: months,
    };
  })();

  const soCaThieuGio =
    gioCong?.danhSachCa.filter(ca =>
      ca.trangThai !== "DangLam" &&
      !caDuGio(ca)
    ).length || 0;
      return (
    <div className="hs-overlay">
      <div
        className="hs-container"
        role="dialog"
        aria-modal="true"
        aria-label="Hồ sơ nhân viên"
      >
        <header className="hs-header">
          <div className="hs-brand">
            RestoRevenue <span>AI</span>
          </div>

          {dieuHuong.tuBangLuong && (
            <button
              type="button"
              className="hs-btn light"
              disabled={saving || canTaiLai}
              onClick={() => {
                const [year, month] =
                  dieuHuong.ky.split("-");

                const params = new URLSearchParams({
                  maNhanVien: String(nhanVien.maNhanVien),
                  thang: String(Number(month)),
                  nam: year,
                });

                window.location.assign(
                  `/bang-luong?${params.toString()}`
                );
              }}
            >
              ← Quay lại bảng lương
            </button>
          )}

          <button
            className="hs-btn light"
            disabled={saving}
            onClick={onClose}
          >
            ← Danh sách nhân viên
          </button>
        </header>

        <section className="hs-hero">
          <div className="hs-avatar">
            {nhanVien.hoTen.charAt(0).toUpperCase()}
          </div>

          <div>
            <small>HỒ SƠ NHÂN SỰ</small>

            <h1>{nhanVien.hoTen}</h1>

            <p>
              NV-{nhanVien.maNhanVien}
              {" · "}
              {nhanVien.chucVu || "Nhân viên"}
            </p>

            <span>{nhanVien.tenChiNhanh}</span>
          </div>
        </section>

        <main className="hs-main">
          <div className="hs-tabs">
            <button
              className={
                tab === "cham-cong" ? "active" : ""
              }
              disabled={saving || canTaiLai}
              onClick={() => doiTab("cham-cong")}
            >
              ◷ Chấm công & giờ làm
            </button>

            <button
              className={
                tab === "dieu-chinh" ? "active" : ""
              }
              disabled={saving || canTaiLai}
              onClick={() => doiTab("dieu-chinh")}
            >
              ◷ Điều chỉnh giờ công
            </button>

            <button
              className={
                tab === "ghi-nhan" ? "active" : ""
              }
              disabled={saving || canTaiLai}
              onClick={() => doiTab("ghi-nhan")}
            >
              ☆ Khen thưởng & vi phạm
            </button>
          </div>

          {loi && (
            <div className="hs-alert error">
              {loi}
            </div>
          )}

          {thongBao && (
            <div className="hs-alert success">
              {thongBao}
            </div>
          )}

          {canTaiLai && (
            <section className="hs-panel">
              <div className="hs-info">
                Tạm khóa thao tác ghi dữ liệu.
                Làm mới và kiểm tra kết quả trước khi gửi lại.
              </div>

              <button
                className="hs-btn outline"
                disabled={loading || saving}
                onClick={lamMoi}
              >
                ↻ Làm mới dữ liệu
              </button>
            </section>
          )}

          {/* TAB 1: CHẤM CÔNG */}

          {tab === "cham-cong" && (
            <>
              <section className="hs-panel">
                <div className="hs-heading">
                  <div>
                    <small>THỜI GIAN LÀM VIỆC</small>
                    <h2>Bảng chấm công cá nhân</h2>

                    <p>
                      Tự động tổng hợp thời gian
                      từ giờ vào và giờ ra ca.
                    </p>
                  </div>

                  <button
                    className="hs-btn outline"
                    disabled={saving || loading}
                    onClick={lamMoi}
                  >
                    ↻ Làm mới
                  </button>
                </div>

                <div className="hs-periods">
                  {([
                    ["ngay", "Ngày"],
                    ["tuan", "Tuần"],
                    ["thang", "Tháng"],
                    ["nam", "Năm"],
                  ] as [CheDo, string][]).map(
                    ([value, title]) => (
                      <button
                        key={value}
                        className={
                          cheDo === value ? "active" : ""
                        }
                        disabled={saving || canTaiLai}
                        onClick={() => setCheDo(value)}
                      >
                        {title}
                      </button>
                    )
                  )}
                </div>

                <div className="hs-period-picker">
                  {cheDo === "thang" ? (
                    <label>
                      Chọn tháng

                      <input
                        type="month"
                        value={ngay.slice(0, 7)}
                        disabled={saving || canTaiLai}
                        onChange={e => {
                          if (e.target.value) {
                            setNgay(e.target.value + "-01");
                          }
                        }}
                      />
                    </label>

                  ) : cheDo === "nam" ? (
                    <label>
                      Chọn năm

                      <select
                        value={ngay.slice(0, 4)}
                        disabled={saving || canTaiLai}
                        onChange={e =>
                          setNgay(e.target.value + "-01-01")
                        }
                      >
                        {Array.from(
                          { length: 21 },
                          (_, i) =>
                            Number(homNay().slice(0, 4)) - i
                        ).map(y => (
                          <option key={y} value={y}>
                            {y}
                          </option>
                        ))}
                      </select>
                    </label>

                  ) : (
                    <label>
                      {cheDo === "tuan"
                        ? "Chọn ngày trong tuần"
                        : "Chọn ngày"}

                      <input
                        type="date"
                        value={ngay}
                        disabled={saving || canTaiLai}
                        onChange={e => {
                          if (e.target.value) {
                            setNgay(e.target.value);
                          }
                        }}
                      />
                    </label>
                  )}

                  <button
                    className="hs-btn outline"
                    disabled={saving || canTaiLai}
                    onClick={() => setNgay(homNay())}
                  >
                    Kỳ hiện tại
                  </button>
                </div>

                {gioCong && (
                  <div className="hs-range">
                    {ngayVN(gioCong.tuNgay)}
                    {" — "}
                    {ngayVN(gioCong.denNgay)}
                  </div>
                )}
              </section>

              {loading ? (
                <div className="hs-panel hs-empty">
                  Đang tải dữ liệu chấm công...
                </div>

              ) : gioCong && (
                <>
                  <div className="hs-stats">
                    {[
                      [
                        "Tổng giờ chấm công gốc",
                        thoiLuong(tongHopGoc.tongGiay),
                      ],
                      [
                        "Ngày có giờ làm",
                        tongHopGoc.soNgay,
                      ],
                      [
                        "Ca đủ giờ vào - ra",
                        tongHopGoc.soCa,
                      ],
                      [
                        "Ca thiếu giờ hoặc bất thường",
                        soCaThieuGio,
                      ],
                      [
                        "Ca đang làm",
                        gioCong.soCaDangLam,
                      ],
                    ].map(([label, value], i) => (
                      <div
                        key={label}
                        className={`hs-stat ${
                          i === 3 ? "warning" : ""
                        }`}
                      >
                        <small>{label}</small>
                        <strong>{value}</strong>
                      </div>
                    ))}
                  </div>

                  {cheDo === "nam" && (
                    <section className="hs-panel">
                      <h2>Giờ chấm công từng tháng</h2>

                      <div className="hs-month-grid">
                        {tongHopGoc.thang.map(data => (
                          <button
                            className="hs-month"
                            key={data.thang}
                            disabled={canTaiLai}
                            onClick={() => {
                              setNgay(
                                ngay.slice(0, 4) +
                                "-" +
                                String(data.thang)
                                  .padStart(2, "0") +
                                "-01"
                              );

                              setCheDo("thang");
                            }}
                          >
                            <small>
                              Tháng {data.thang}
                            </small>

                            <strong>
                              {thoiLuong(data.soGiay)}
                            </strong>

                            <span>
                              {data.soNgayLam} ngày làm
                            </span>
                          </button>
                        ))}
                      </div>
                    </section>
                  )}

                  {(cheDo === "tuan" ||
                    cheDo === "thang") && (
                    <section className="hs-panel">
                      <h2>Giờ chấm công theo ngày</h2>

                      <div className="hs-day-grid">
                        {tongHopGoc.ngay.map(day => (
                          <button
                            className="hs-day"
                            key={day.ngay}
                            disabled={canTaiLai}
                            onClick={() => {
                              setNgay(day.ngay);
                              setCheDo("ngay");
                            }}
                          >
                            <small>
                              {ngayVN(day.ngay)}
                            </small>

                            <strong>
                              {thoiLuong(day.soGiay)}
                            </strong>
                          </button>
                        ))}

                        {!tongHopGoc.ngay.length && (
                          <p>
                            Chưa có ca đủ giờ vào và ra.
                          </p>
                        )}
                      </div>
                    </section>
                  )}

                  <section className="hs-panel">
                    <div className="hs-heading">
                      <div>
                        <h2>Chi tiết chấm công</h2>

                        <p>
                          Kiểm tra giờ làm, minh chứng
                          và trạng thái đồng bộ.
                        </p>
                      </div>
                    </div>

                    {loiXacNhan && (
                      <div className="hs-alert error">
                        Chưa tải được trạng thái tính lương:
                        {" "}{loiXacNhan}
                      </div>
                    )}

                    <div className="hs-table-wrap">
                      <table className="hs-table">
                        <thead>
                          <tr>
                            <th>Giờ vào</th>
                            <th>Giờ ra</th>
                            <th>Thời gian trong kỳ</th>
                            <th>Minh chứng</th>
                            <th>Giờ công tính lương</th>
                            <th>Thao tác</th>
                          </tr>
                        </thead>

                        <tbody>
                          {gioCong.danhSachCa.map(
                            (ca, i) => {
                              const duration =
                                tinhThoiLuongTrongKy(
                                  ca,
                                  gioCong.tuNgay,
                                  gioCong.denNgay
                                );

                              const confirmed =
                                timXacNhan(ca);

                              return (
                                <tr key={i}>
                                  <td>
                                    {gioVN(ca.gioVao)}
                                  </td>

                                  <td>
                                    {gioVN(ca.gioRa)}
                                  </td>

                                  <td>
                                    {caDuGio(ca)
                                      ? thoiLuong(duration)
                                      : "Chưa tính"}
                                  </td>

                                  <td>
                                    <span
                                      className={
                                        `hs-tag ${ca.trangThai}`
                                      }
                                    >
                                      {tenTrangThai(
                                        ca.trangThai
                                      )}
                                    </span>

                                    {ca.ghiChu && (
                                      <small className="hs-table-note">
                                        {ca.ghiChu}
                                      </small>
                                    )}
                                  </td>

                                  <td>
                                    <span
                                      className={`hs-tag ${
                                        confirmed?.trangThai ||
                                        (
                                          caDuGio(ca)
                                            ? "DayDuDuLieu"
                                            : "CanXacMinh"
                                        )
                                      }`}
                                    >
                                      {trangThaiTinhLuong(ca)}
                                    </span>

                                    {confirmed?.trangThai ===
                                      "DaDuyet" &&
                                      !laTuDong(confirmed) && (
                                      <small className="hs-table-note">
                                        Giờ duyệt:
                                        {" "}
                                        {gioVN(
                                          confirmed.gioVaoDuocDuyet
                                        )}
                                        {" — "}
                                        {gioVN(
                                          confirmed.gioRaDuocDuyet
                                        )}
                                      </small>
                                    )}
                                  </td>

                                  <td>
                                    <div className="hs-actions">
                                      <button
                                        className="hs-btn outline"
                                        disabled={saving}
                                        onClick={() =>
                                          setXemCa(ca)
                                        }
                                      >
                                        Xem ảnh
                                      </button>

                                      {coTheDieuChinh(ca) && (
                                        <button
                                          className="hs-btn primary"
                                          onClick={() =>
                                            moDieuChinh(ca)
                                          }
                                        >
                                          Bổ sung
                                        </button>
                                      )}
                                    </div>
                                  </td>
                                </tr>
                              );
                            }
                          )}
                        </tbody>
                      </table>
                    </div>

                    {!gioCong.danhSachCa.length && (
                      <div className="hs-empty">
                        Không có bản ghi trong kỳ này.
                      </div>
                    )}

                    <div className="hs-info">
                      Giờ chấm công được tổng hợp tự động
                      từ giờ vào và giờ ra.
                      Chủ quán không phải xác nhận từng ca đầy đủ.
                      Giờ công dùng để trả lương được xác định
                      tại chức năng Quản lý bảng lương,
                      bao gồm các điều chỉnh đã được duyệt.
                    </div>
                  </section>
                </>
              )}
            </>
          )}

          {/* TAB 2: ĐIỀU CHỈNH GIỜ CÔNG */}

          {tab === "dieu-chinh" && (
            <>
              <section className="hs-panel">
                <div className="hs-heading">
                  <div>
                    <small>ATTENDANCE MANAGEMENT</small>
                    <h2>Điều chỉnh giờ công</h2>

                    <p>
                      Theo dõi giờ công tự động và
                      các đề xuất bổ sung chấm công.
                    </p>
                  </div>

                  {coQuyenDieuChinh && (
                    <button
                      className="hs-btn primary"
                      disabled={khoaGhi}
                      onClick={() => moDieuChinh()}
                    >
                      + Bổ sung ca thiếu
                    </button>
                  )}
                </div>

                <div className="hs-period-picker">
                  <label>
                    Tháng theo dõi

                    <input
                      type="month"
                      value={thangDieuChinh}
                      disabled={saving || canTaiLai}
                      onChange={e => {
                        if (e.target.value) {
                          setThangDieuChinh(e.target.value);
                        }
                      }}
                    />
                  </label>

                  <button
                    className="hs-btn outline"
                    disabled={saving || loading}
                    onClick={lamMoi}
                  >
                    ↻ Đồng bộ
                  </button>
                </div>

                <div className="hs-info">
                  Chỉ bổ sung ca khi nhân viên thực sự
                  đã làm việc nhưng thiếu dữ liệu chấm công.
                  Các ca đầy đủ sẽ được hệ thống tính tự động
                  khi chủ quán sử dụng chức năng bảng lương.
                </div>
              </section>

              <div className="hs-stats">
                {[
                  ["Đồng bộ tự động", soTuDong],
                  ["Chờ duyệt", soCongChoDuyet],
                  ["Điều chỉnh đã duyệt", soDieuChinhDaDuyet],
                  ["Đã từ chối", soCongTuChoi],
                ].map(([label, value]) => (
                  <div className="hs-stat" key={label}>
                    <small>{label}</small>
                    <strong>{value}</strong>
                  </div>
                ))}
              </div>

              <section className="hs-panel">
                <div className="hs-heading">
                  <h2>Danh sách xác nhận giờ công</h2>

                  <select
                    value={locDieuChinh}
                    disabled={saving || canTaiLai}
                    onChange={e =>
                      setLocDieuChinh(e.target.value)
                    }
                  >
                    <option value="all">Tất cả</option>
                    <option value="TuDong">Tự động</option>
                    <option value="ThuCong">Thủ công</option>
                    <option value="ChoDuyet">Chờ duyệt</option>
                    <option value="DaDuyet">Đã duyệt</option>
                    <option value="TuChoi">Từ chối</option>
                  </select>
                </div>

                {loading ? (
                  <div className="hs-empty">
                    Đang tải dữ liệu...
                  </div>
                ) : (
                  <div className="hs-table-wrap">
                    <table className="hs-table">
                      <thead>
                        <tr>
                          <th>Giờ vào đề xuất</th>
                          <th>Giờ ra đề xuất</th>
                          <th>Giờ công được duyệt</th>
                          <th>Lý do</th>
                          <th>Trạng thái</th>
                        </tr>
                      </thead>

                      <tbody>
                        {dieuChinhHienThi.map(item => (
                          <tr key={item.maXacNhan}>
                            <td>
                              {gioVN(item.gioVaoDeXuat)}
                            </td>

                            <td>
                              {gioVN(item.gioRaDeXuat)}
                            </td>

                            <td>
                              {item.gioVaoDuocDuyet &&
                              item.gioRaDuocDuyet
                                ? thoiLuong(
                                    (
                                      thoiGianMs(item.gioRaDuocDuyet) -
                                      thoiGianMs(item.gioVaoDuocDuyet)
                                    ) / 1000
                                  )
                                : "Chưa duyệt"}
                            </td>

                            <td>
                              {item.lyDo}

                              {item.phanHoi && (
                                <small className="hs-table-note">
                                  {item.phanHoi}
                                </small>
                              )}
                            </td>

                            <td>
                              <span
                                className={`hs-tag ${item.trangThai}`}
                              >
                                {laTuDong(item)
                                  ? "Đồng bộ tự động"
                                  : tenTrangThai(item.trangThai)}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>

                    {!dieuChinhHienThi.length && (
                      <div className="hs-empty">
                        Không có đề xuất phù hợp.
                      </div>
                    )}
                  </div>
                )}
              </section>
            </>
          )}

          {/* TAB 3: KHEN THƯỞNG & VI PHẠM */}

          {tab === "ghi-nhan" && (
            <>
              <section className="hs-panel">
                <div className="hs-heading">
                  <div>
                    <small>QUẢN LÝ NHÂN SỰ</small>
                    <h2>Khen thưởng & vi phạm</h2>

                    <p>
                      Theo dõi thành tích, báo cáo
                      và kết quả xét duyệt của nhân viên.
                    </p>
                  </div>

                  {coQuyenGhiNhan && (
                    <button
                      className="hs-btn primary"
                      disabled={khoaGhi}
                      onClick={() => {
                        setLoi("");
                        setThongBao("");
                        setHienForm(true);
                      }}
                    >
                      + Tạo ghi nhận
                    </button>
                  )}
                </div>

                {dieuHuong.moThuong && (
                  <div className="hs-info">
                    Bạn đang xử lý đề xuất thưởng
                    từ bảng lương kỳ {dieuHuong.ky}.
                    Sau khi xét duyệt, hãy quay lại
                    bảng lương để cập nhật bản nháp.
                  </div>
                )}

                <div className="hs-period-picker">
                  <label>
                    Tháng theo dõi

                    <input
                      type="month"
                      value={thang}
                      disabled={saving || canTaiLai}
                      onChange={e => {
                        if (e.target.value) {
                          setThang(e.target.value);
                        }
                      }}
                    />
                  </label>

                  <button
                    className="hs-btn outline"
                    disabled={saving || loading}
                    onClick={lamMoi}
                  >
                    ↻ Làm mới
                  </button>
                </div>
              </section>

              <div className="hs-stats">
                {[
                  ["Khen thưởng", soKhen],
                  ["Vi phạm", soViPham],
                  ["Chưa xử lý", soChoDuyet],
                  ["Tổng thưởng đã duyệt", tien(tongThuong)],
                ].map(([label, value], i) => (
                  <div
                    key={label}
                    className={`hs-stat ${
                      i === 2 ? "warning" : ""
                    }`}
                  >
                    <small>{label}</small>
                    <strong>{value}</strong>
                  </div>
                ))}
              </div>

              <section className="hs-panel">
                <div className="hs-heading">
                  <h2>Danh sách ghi nhận</h2>
                </div>

                <div className="hs-period-picker">
                  <label>
                    Loại ghi nhận

                    <select
                      value={locLoai}
                      disabled={saving}
                      onChange={e =>
                        setLocLoai(e.target.value)
                      }
                    >
                      <option value="all">
                        Tất cả loại
                      </option>

                      <option value="KhenThuong">
                        Khen thưởng
                      </option>

                      <option value="ViPham">
                        Vi phạm
                      </option>
                    </select>
                  </label>

                  <label>
                    Trạng thái

                    <select
                      value={locTrangThai}
                      disabled={saving}
                      onChange={e =>
                        setLocTrangThai(e.target.value)
                      }
                    >
                      <option value="all">
                        Tất cả trạng thái
                      </option>

                      <option value="ChuaXuLy">
                        Chưa xử lý
                      </option>

                      <option value="ChoDuyet">
                        Chờ duyệt
                      </option>

                      <option value="CanBoSung">
                        Cần bổ sung
                      </option>

                      <option value="DaDuyet">
                        Đã duyệt
                      </option>

                      <option value="TuChoi">
                        Từ chối
                      </option>
                    </select>
                  </label>
                </div>

                {loading ? (
                  <div className="hs-empty">
                    Đang tải danh sách ghi nhận...
                  </div>
                ) : (
                  <div className="hs-table-wrap">
                    <table className="hs-table">
                      <thead>
                        <tr>
                          <th>Ngày sự việc</th>
                          <th>Loại ghi nhận</th>
                          <th>Nội dung</th>
                          <th>Người tạo</th>
                          <th>Tiền thưởng</th>
                          <th>Trạng thái</th>
                          <th>Thao tác</th>
                        </tr>
                      </thead>

                      <tbody>
                        {ghiNhanHienThi.map(g => (
                          <tr key={g.maGhiNhan}>
                            <td>
                              {ngayVN(g.ngaySuViec)}
                            </td>

                            <td>
                              {g.loaiGhiNhan === "KhenThuong"
                                ? "Khen thưởng"
                                : "Vi phạm"}
                            </td>

                            <td>
                              <strong>{g.noiDung}</strong>

                              {g.huongXuLy && (
                                <small className="hs-table-note">
                                  Hướng xử lý: {g.huongXuLy}
                                </small>
                              )}

                              {g.phanHoiChuQuan && (
                                <small className="hs-table-note">
                                  Phản hồi: {g.phanHoiChuQuan}
                                </small>
                              )}
                            </td>

                            <td>{g.nguoiTao}</td>

                            <td>
                              {g.loaiGhiNhan === "KhenThuong"
                                ? (
                                  <>
                                    <strong>
                                      {tien(
                                        g.tienThuongDuocDuyet ??
                                        g.tienThuongDeXuat
                                      )}
                                    </strong>

                                    <small className="hs-table-note">
                                      {g.trangThai === "DaDuyet"
                                        ? "Đã duyệt"
                                        : "Đề xuất"}
                                    </small>
                                  </>
                                )
                                : "—"}
                            </td>

                            <td>
                              <span
                                className={`hs-tag ${g.trangThai}`}
                              >
                                {tenTrangThai(g.trangThai)}
                              </span>

                              {g.nguoiDuyet && (
                                <small className="hs-table-note">
                                  Duyệt bởi: {g.nguoiDuyet}
                                </small>
                              )}
                            </td>

                            <td>
                              {laChuQuan &&
                                (
                                  g.trangThai === "ChoDuyet" ||
                                  g.trangThai === "CanBoSung"
                                ) && (
                                  <button
                                    className="hs-btn primary"
                                    disabled={khoaGhi}
                                    onClick={() => moDuyet(g)}
                                  >
                                    {g.trangThai === "CanBoSung"
                                      ? "Tiếp tục xét duyệt"
                                      : "Xét duyệt báo cáo"}
                                  </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>

                    {!ghiNhanHienThi.length && (
                      <div className="hs-empty">
                        {locTrangThai === "ChuaXuLy"
                          ? "Không còn đề xuất phù hợp cần xử lý."
                          : "Không có ghi nhận trong kỳ này."}
                      </div>
                    )}
                  </div>
                )}
              </section>
            </>
          )}
        </main>

        {/* HỘP THOẠI XEM ẢNH CHẤM CÔNG */}

        {xemCa && (
          <div className="hs-overlay">
            <div
              className="hs-panel"
              role="dialog"
              aria-modal="true"
              aria-label="Minh chứng chấm công"
            >
              <div className="hs-heading">
                <h2>Minh chứng chấm công</h2>

                <button
                  className="hs-btn outline"
                  onClick={() => setXemCa(null)}
                >
                  Đóng
                </button>
              </div>

              <div className="hs-photo-grid">
                <AnhXacThuc
                  id={xemCa.maChamCongVao}
                  label="Ảnh vào ca"
                  thoiGian={xemCa.gioVao}
                  khoangCach={xemCa.khoangCachVao}
                />

                <AnhXacThuc
                  id={xemCa.maChamCongRa}
                  label="Ảnh ra ca"
                  thoiGian={xemCa.gioRa}
                  khoangCach={xemCa.khoangCachRa}
                />
              </div>

              {xemCa.ghiChu && (
                <div className="hs-info">
                  {xemCa.ghiChu}
                </div>
              )}

              {coTheDieuChinh(xemCa) && (
                <button
                  className="hs-btn primary"
                  onClick={() => moDieuChinh(xemCa)}
                >
                  Bổ sung giờ công
                </button>
              )}
            </div>
          </div>
        )}

        {/* FORM BỔ SUNG GIỜ CÔNG */}

        {formDieuChinh && (
          <div className="hs-overlay">
            <section
              className="hs-panel"
              role="dialog"
              aria-modal="true"
              aria-label="Bổ sung giờ công"
            >
              <div className="hs-heading">
                <h2>Bổ sung giờ công</h2>

                <button
                  className="hs-btn outline"
                  disabled={saving}
                  onClick={() => setFormDieuChinh(null)}
                >
                  Đóng
                </button>
              </div>

              {loi && (
                <div className="hs-alert error">
                  {loi}
                </div>
              )}

              <form
                className="hs-form"
                onSubmit={e => {
                  e.preventDefault();
                  void guiDieuChinh();
                }}
              >
                <label>
                  Giờ vào đề xuất

                  <input
                    type="datetime-local"
                    step="1"
                    required
                    disabled={saving}
                    value={formDieuChinh.gioVaoDeXuat}
                    onChange={e =>
                      setFormDieuChinh({
                        ...formDieuChinh,
                        gioVaoDeXuat: e.target.value,
                      })
                    }
                  />
                </label>

                <label>
                  Giờ ra đề xuất

                  <input
                    type="datetime-local"
                    step="1"
                    required
                    disabled={saving}
                    value={formDieuChinh.gioRaDeXuat}
                    onChange={e =>
                      setFormDieuChinh({
                        ...formDieuChinh,
                        gioRaDeXuat: e.target.value,
                      })
                    }
                  />
                </label>

                <label>
                  Lý do điều chỉnh

                  <textarea
                    required
                    disabled={saving}
                    value={formDieuChinh.lyDo}
                    onChange={e =>
                      setFormDieuChinh({
                        ...formDieuChinh,
                        lyDo: e.target.value,
                      })
                    }
                    placeholder="Nhập lý do bổ sung giờ công..."
                  />
                </label>

                <div className="hs-actions">
                  <button
                    type="button"
                    className="hs-btn outline"
                    disabled={saving}
                    onClick={() => setFormDieuChinh(null)}
                  >
                    Hủy
                  </button>

                  <button
                    type="submit"
                    className="hs-btn primary"
                    disabled={khoaGhi}
                  >
                    {saving
                      ? "Đang gửi..."
                      : "Gửi đề xuất"}
                  </button>
                </div>
              </form>
            </section>
          </div>
        )}

        {/* FORM TẠO KHEN THƯỞNG / VI PHẠM */}

        {hienForm && (
          <div className="hs-overlay">
            <section
              className="hs-panel"
              role="dialog"
              aria-modal="true"
              aria-label="Tạo ghi nhận nhân viên"
            >
              <div className="hs-heading">
                <h2>Tạo ghi nhận nhân viên</h2>

                <button
                  className="hs-btn outline"
                  disabled={saving}
                  onClick={() => setHienForm(false)}
                >
                  Đóng
                </button>
              </div>

              {loi && (
                <div className="hs-alert error">
                  {loi}
                </div>
              )}

              <form
                className="hs-form"
                onSubmit={e => {
                  e.preventDefault();
                  void guiBaoCao();
                }}
              >
                <label>
                  Loại ghi nhận

                  <select
                    value={loai}
                    disabled={saving}
                    onChange={e =>
                      setLoai(e.target.value)
                    }
                  >
                    <option value="KhenThuong">
                      Khen thưởng
                    </option>

                    <option value="ViPham">
                      Vi phạm
                    </option>
                  </select>
                </label>

                <label>
                  Ngày sự việc

                  <input
                    type="date"
                    required
                    max={homNay()}
                    value={ngaySuViec}
                    disabled={saving}
                    onChange={e =>
                      setNgaySuViec(e.target.value)
                    }
                  />
                </label>

                <label>
                  Nội dung ghi nhận

                  <textarea
                    required
                    disabled={saving}
                    value={noiDung}
                    onChange={e =>
                      setNoiDung(e.target.value)
                    }
                    placeholder="Nhập nội dung ghi nhận..."
                  />
                </label>

                {loai === "KhenThuong" ? (
                  <label>
                    Tiền thưởng đề xuất (VNĐ)

                    <input
                      type="number"
                      min="0"
                      max="100000000"
                      value={tienThuong}
                      disabled={saving}
                      onChange={e =>
                        setTienThuong(e.target.value)
                      }
                      placeholder="0"
                    />
                  </label>
                ) : (
                  <label>
                    Hướng xử lý

                    <textarea
                      required
                      value={huongXuLy}
                      disabled={saving}
                      onChange={e =>
                        setHuongXuLy(e.target.value)
                      }
                    />
                  </label>
                )}

                <div className="hs-actions">
                  <button
                    type="button"
                    className="hs-btn outline"
                    disabled={saving}
                    onClick={() => setHienForm(false)}
                  >
                    Hủy
                  </button>

                  <button
                    type="submit"
                    className="hs-btn primary"
                    disabled={khoaGhi}
                  >
                    {saving
                      ? "Đang gửi..."
                      : "Gửi báo cáo"}
                  </button>
                </div>
              </form>
            </section>
          </div>
        )}

        {/* FORM XÉT DUYỆT KHEN THƯỞNG */}

        {dangDuyet && laChuQuan && (
          <div className="hs-overlay">
            <section
              className="hs-panel"
              role="dialog"
              aria-modal="true"
              aria-label="Xét duyệt báo cáo"
            >
              <div className="hs-heading">
                <div>
                  <small>XÉT DUYỆT NHÂN SỰ</small>

                  <h2>
                    {dangDuyet.loaiGhiNhan === "KhenThuong"
                      ? "Xét duyệt khen thưởng"
                      : "Xét duyệt vi phạm"}
                  </h2>
                </div>

                <button
                  className="hs-btn outline"
                  disabled={saving}
                  onClick={() => setDangDuyet(null)}
                >
                  Đóng
                </button>
              </div>

              <div className="hs-info">
                <p>
                  <strong>Nhân viên:</strong>
                  {" "}{nhanVien.hoTen}
                </p>

                <p>
                  <strong>Ngày sự việc:</strong>
                  {" "}{ngayVN(dangDuyet.ngaySuViec)}
                </p>

                <p>
                  <strong>Nội dung:</strong>
                  {" "}{dangDuyet.noiDung}
                </p>

                {dangDuyet.loaiGhiNhan === "KhenThuong" && (
                  <p>
                    <strong>Tiền thưởng đề xuất:</strong>
                    {" "}{tien(dangDuyet.tienThuongDeXuat)}
                  </p>
                )}

                {dangDuyet.huongXuLy && (
                  <p>
                    <strong>Hướng xử lý:</strong>
                    {" "}{dangDuyet.huongXuLy}
                  </p>
                )}

                {dangDuyet.phanHoiChuQuan && (
                  <p>
                    <strong>Phản hồi trước đó:</strong>
                    {" "}{dangDuyet.phanHoiChuQuan}
                  </p>
                )}
              </div>

              {loi && (
                <div className="hs-alert error">
                  {loi}
                </div>
              )}

              <form
                className="hs-form"
                onSubmit={e => {
                  e.preventDefault();
                  void luuDuyet();
                }}
              >
                <label>
                  Quyết định xét duyệt

                  <select
                    value={quyetDinh}
                    disabled={saving}
                    onChange={e =>
                      setQuyetDinh(e.target.value)
                    }
                  >
                    <option value="DaDuyet">
                      Phê duyệt
                    </option>

                    <option value="TuChoi">
                      Từ chối
                    </option>

                    <option value="CanBoSung">
                      Yêu cầu bổ sung
                    </option>
                  </select>
                </label>

                {quyetDinh === "DaDuyet" &&
                  dangDuyet.loaiGhiNhan === "KhenThuong" && (
                    <label>
                      Tiền thưởng được duyệt (VNĐ)

                      <input
                        type="number"
                        min="0"
                        max="100000000"
                        required
                        value={tienDuyet}
                        disabled={saving}
                        onChange={e =>
                          setTienDuyet(e.target.value)
                        }
                      />
                    </label>
                  )}

                <label>
                  Phản hồi của chủ quán

                  <textarea
                    required={quyetDinh !== "DaDuyet"}
                    value={phanHoi}
                    disabled={saving}
                    onChange={e =>
                      setPhanHoi(e.target.value)
                    }
                    placeholder={
                      quyetDinh === "DaDuyet"
                        ? "Nhập ghi chú nếu cần..."
                        : "Nhập lý do xét duyệt..."
                    }
                  />
                </label>

                <div className="hs-actions">
                  <button
                    type="button"
                    className="hs-btn outline"
                    disabled={saving}
                    onClick={() => setDangDuyet(null)}
                  >
                    Hủy
                  </button>

                  <button
                    type="submit"
                    className="hs-btn primary"
                    disabled={khoaGhi}
                  >
                    {saving
                      ? "Đang lưu..."
                      : "Xác nhận quyết định"}
                  </button>
                </div>
              </form>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}