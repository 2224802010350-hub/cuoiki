import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import api from "../services/api";
import "./DinhMucNguyenLieuPage.css";

// ==================== TYPES ====================

type MonAn = {
  maMon: number;
  tenMon: string;
  giaBan: number;
  maDanhMuc: number;
  soNguyenLieu: number;
  coDinhMucGiaDinh: boolean;
};

type NguyenLieu = {
  maNguyenLieu: number;
  tenNguyenLieu: string;
  donViTinh: string;
  tenDanhMucNguyenLieu: string | null;
  trangThai: boolean;
};

type ChiNhanh = {
  maChiNhanh: number;
  tenChiNhanh: string;
  trangThai: boolean;
};

type DinhMuc = {
  maDinhMuc: number;
  maMon: number;
  maNguyenLieu: number;
  tenNguyenLieu: string;
  donViTinh: string;
  nguyenLieuHoatDong: boolean;
  soLuong: number;
  ghiChu: string | null;
  laGiaDinh: boolean;
  donGiaNhap: number | null;
  thanhTien: number | null;
};

type ChiTietMon = {
  maMon: number;
  tenMon: string;
  giaBan: number;
  maChiNhanh: number;
  soNguyenLieu: number;
  coDinhMucGiaDinh: boolean;
  coNguyenLieuNgungHoatDong: boolean;
  soNguyenLieuThieuGia: number;
  tongChiPhiDaBiet: number;
  giaVonNguyenLieu: number | null;
  loiNhuanLyThuyet: number | null;
  tyLeGiaVon: number | null;
  chiTiet: DinhMuc[];
  ghiChu: string;
};

type FormDinhMuc = {
  maNguyenLieu: string;
  soLuong: string;
  ghiChu: string;
  laGiaDinh: boolean;
};

type IconName =
  | "food"
  | "package"
  | "check"
  | "warning"
  | "search"
  | "arrow"
  | "plus"
  | "edit"
  | "trash"
  | "close"
  | "refresh"
  | "money"
  | "chart"
  | "store"
  | "recipe"
  | "layers";

const formMacDinh: FormDinhMuc = {
  maNguyenLieu: "",
  soLuong: "",
  ghiChu: "",
  laGiaDinh: true,
};

const mauBieuDo = [
  "#23744e",
  "#d8ad58",
  "#7396a7",
  "#b58b68",
  "#829d72",
  "#a28eb3",
  "#c98b76",
  "#a5b9ac",
];

// ==================== UTILITIES ====================

function tien(value?: number | null) {
  if (value == null || !Number.isFinite(value)) {
    return "Chưa xác định";
  }

  return Math.round(value).toLocaleString("vi-VN") + " đ";
}

function so(value: number) {
  return value.toLocaleString("vi-VN", {
    maximumFractionDigits: 4,
  });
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

    if (typeof data?.message === "string") {
      return data.message;
    }

    if (data?.errors) {
      return Object.values(data.errors).flat().join(" ");
    }

    if (error.response?.status === 401) {
      return "Phiên đăng nhập đã hết hạn.";
    }

    if (error.response?.status === 403) {
      return "Bạn không có quyền thực hiện thao tác.";
    }

    return error.response
      ? `Lỗi API: ${error.response.status}`
      : "Không thể kết nối Backend.";
  }

  return error instanceof Error
    ? error.message
    : "Đã xảy ra lỗi.";
}

// ==================== SVG ICONS ====================

function Icon({
  name,
  size = 22,
}: {
  name: IconName;
  size?: number;
}) {
  const paths: Record<IconName, string> = {
    food: "M3 15h18M5 15a7 7 0 0 1 14 0M12 6V4M3 19h18",
    package: "m12 3 9 5v9l-9 5-9-5V8ZM3 8l9 5 9-5M12 13v9",
    check: "M9 12l2 2 4-5M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z",
    warning: "m12 3 10 18H2ZM12 9v5M12 17h.01",
    search: "M16 10a6 6 0 1 1-12 0 6 6 0 0 1 12 0ZM15 15l6 6",
    arrow: "M20 12H4m6-6-6 6 6 6",
    plus: "M12 5v14M5 12h14",
    edit: "m15 5 4 4M4 20l5-1L21 7l-4-4L5 15Z",
    trash: "M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7",
    close: "m6 6 12 12M18 6 6 18",
    refresh: "M20 10a8 8 0 1 0-2 8M20 4v6h-6",
    money: "M2 5h20v14H2ZM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM6 9h.01M18 15h.01",
    chart: "M3 3v18h18M7 16l5-6 4 3 5-8M16 5h5v5",
    store: "M3 9l2-6h14l2 6M3 9v3h18V9M5 12v9h14v-9M9 21v-5h6v5",
    recipe: "M5 4h14v17H5ZM9 4V2h6v2M8 10h8M8 14h8M8 18h5",
    layers: "m12 3 10 5-10 5L2 8ZM2 12l10 5 10-5M2 16l10 5 10-5",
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
      <path d={paths[name]} />
    </svg>
  );
}

// ==================== COMPONENTS ====================

function FoodImage({
  id,
  name,
}: {
  id: number;
  name: string;
}) {
  const [failed, setFailed] = useState(false);

  return (
    <div className="obom-food-image">
      {failed ? (
        <Icon name="food" size={28} />
      ) : (
        <img
          src={`/images/menu/mon-${id}.webp`}
          alt={name}
          loading="lazy"
          onError={() => setFailed(true)}
        />
      )}
    </div>
  );
}

function Stat({
  label,
  value,
  note,
  icon,
  color = "green",
}: {
  label: string;
  value: string | number;
  note?: string;
  icon: IconName;
  color?: "green" | "gold" | "red" | "blue";
}) {
  return (
    <article className={`obom-stat ${color}`}>
      <div className="obom-stat-icon">
        <Icon name={icon} size={24} />
      </div>

      <div className="obom-stat-content">
        <span>{label}</span>
        <strong>{value}</strong>
        {note && <small>{note}</small>}
      </div>
    </article>
  );
}

function SourceBadge({ demo }: { demo: boolean }) {
  return (
    <span className={`obom-source ${demo ? "demo" : "real"}`}>
      {demo ? "Giả định" : "Đã xác nhận"}
    </span>
  );
}

function Empty({ message }: { message: string }) {
  return (
    <div className="obom-empty">
      <div>
        <Icon name="recipe" size={38} />
      </div>
      <p>{message}</p>
    </div>
  );
}

// ==================== COST CHART ====================

function CostChart({ data }: { data: DinhMuc[] }) {
  const known = data
    .filter(d => d.thanhTien != null && d.thanhTien > 0)
    .sort((a, b) => (b.thanhTien || 0) - (a.thanhTien || 0));

  const total = known.reduce(
    (sum, d) => sum + (d.thanhTien || 0),
    0
  );

  if (!total) {
    return (
      <Empty message="Chưa có chi phí nguyên liệu để phân tích." />
    );
  }

  const top = known.slice(0, 7).map(d => ({
    key: String(d.maDinhMuc),
    name: d.tenNguyenLieu,
    cost: d.thanhTien || 0,
  }));

  const other = known.slice(7).reduce(
    (sum, d) => sum + (d.thanhTien || 0),
    0
  );

  if (other > 0) {
    top.push({
      key: "other",
      name: "Nguyên liệu khác",
      cost: other,
    });
  }

  let offset = 0;

  const segments = top.map((d, i) => {
    const start = offset;
    const percent = d.cost / total * 100;

    offset += percent;

    return {
      ...d,
      percent,
      start,
      end: offset,
      color: mauBieuDo[i % mauBieuDo.length],
    };
  });

  const gradient = `conic-gradient(${segments
    .map(s => `${s.color} ${s.start}% ${s.end}%`)
    .join(",")})`;

  return (
    <div className="obom-cost-chart">
      <div
        className="obom-donut"
        style={{ background: gradient }}
      >
        <div>
          <small>Chi phí đã biết</small>
          <strong>{tien(total)}</strong>
          <span>Cho một suất</span>
        </div>
      </div>

      <div className="obom-cost-legend">
        {segments.map(d => (
          <div className="obom-cost-item" key={d.key}>
            <div className="obom-cost-item-heading">
              <i style={{ background: d.color }} />
              <span>{d.name}</span>
              <strong>{d.percent.toFixed(1)}%</strong>
            </div>

            <div className="obom-cost-item-bottom">
              <div className="obom-progress">
                <span
                  style={{
                    width: `${d.percent}%`,
                    background: d.color,
                  }}
                />
              </div>

              <b>{tien(d.cost)}</b>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ==================== MAIN PAGE ====================

export default function DinhMucNguyenLieuPage() {
  const navigate = useNavigate();

  const [monAns, setMonAns] = useState<MonAn[]>([]);
  const [nguyenLieus, setNguyenLieus] = useState<NguyenLieu[]>([]);
  const [chiNhanhs, setChiNhanhs] = useState<ChiNhanh[]>([]);

  const [maChiNhanh, setMaChiNhanh] = useState("");
  const [maMon, setMaMon] = useState<number | null>(null);
  const [chiTiet, setChiTiet] = useState<ChiTietMon | null>(null);

  const [form, setForm] = useState<FormDinhMuc>({
    ...formMacDinh,
  });

  const [tuKhoa, setTuKhoa] = useState("");
  const [locTrangThai, setLocTrangThai] = useState("all");
  const [locDanhMuc, setLocDanhMuc] = useState("all");

  const [loading, setLoading] = useState(true);
  const [loadingChiTiet, setLoadingChiTiet] = useState(false);
  const [saving, setSaving] = useState(false);

  const [loi, setLoi] = useState("");
  const [loiForm, setLoiForm] = useState("");
  const [thongBao, setThongBao] = useState("");

  const [hienForm, setHienForm] = useState(false);
  const [dangSua, setDangSua] = useState(false);
  const [canTaiLai, setCanTaiLai] = useState(false);
  const [duLieuSanSang, setDuLieuSanSang] = useState(false);

  const [revision, setRevision] = useState(0);

  const requestLock = useRef(false);
  const contentRef = useRef<HTMLDivElement>(null);

  // ==================== INITIAL DATA ====================

  useEffect(() => {
    let active = true;

    async function khoiTao() {
      try {
        setLoading(true);
        setDuLieuSanSang(false);
        setLoi("");

        const [mon, nl, cn] = await Promise.all([
          api.get<MonAn[]>("/DinhMucNguyenLieu/mon-an"),
          api.get<NguyenLieu[]>("/NguyenLieu"),
          api.get<ChiNhanh[]>("/ChiNhanh"),
        ]);

        if (!active) return;

        setMonAns(mon.data);

        setNguyenLieus(
          nl.data.filter(n =>
            n.trangThai &&
            n.donViTinh.trim() &&
            boDau(n.donViTinh.trim()) !== "chua xac dinh"
          )
        );

        const branches = cn.data.filter(c => c.trangThai);

        setChiNhanhs(branches);

        setMaChiNhanh(previous =>
          branches.some(
            c => String(c.maChiNhanh) === previous
          )
            ? previous
            : branches.length
              ? String(branches[0].maChiNhanh)
              : ""
        );

        setMaMon(previous =>
          mon.data.some(m => m.maMon === previous)
            ? previous
            : mon.data[0]?.maMon ?? null
        );

        setDuLieuSanSang(true);
        setCanTaiLai(false);

      } catch (error) {
        if (active) {
          setLoi(layLoi(error));
          setDuLieuSanSang(false);
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void khoiTao();

    return () => {
      active = false;
    };
  }, [revision]);

  // ==================== LOAD RECIPE ====================

  useEffect(() => {
    if (!duLieuSanSang || maMon == null || !maChiNhanh) {
      setChiTiet(null);
      setLoadingChiTiet(false);
      return;
    }

    let active = true;

    const controller = new AbortController();

    async function taiChiTiet() {
      try {
        setLoadingChiTiet(true);
        setChiTiet(null);
        setLoi("");
        setForm({ ...formMacDinh });
        setDangSua(false);
        setHienForm(false);

        const response = await api.get<ChiTietMon>(
          `/DinhMucNguyenLieu/mon-an/${maMon}`,
          {
            params: {
              maChiNhanh: Number(maChiNhanh),
            },
            signal: controller.signal,
          }
        );

        if (active) setChiTiet(response.data);

      } catch (error) {
        if (active) setLoi(layLoi(error));
      } finally {
        if (active) setLoadingChiTiet(false);
      }
    }

    void taiChiTiet();

    return () => {
      active = false;
      controller.abort();
    };
  }, [maMon, maChiNhanh, duLieuSanSang, revision]);

  const chiTietHopLe =
    chiTiet !== null &&
    chiTiet.maMon === maMon &&
    chiTiet.maChiNhanh === Number(maChiNhanh);

  const khoaThaoTac =
    loading ||
    loadingChiTiet ||
    saving ||
    canTaiLai ||
    !duLieuSanSang ||
    !chiTietHopLe;

  // ==================== REFRESH ====================

  async function taiLai() {
    if (maMon == null || !maChiNhanh) return;

    const [mon, ct] = await Promise.all([
      api.get<MonAn[]>("/DinhMucNguyenLieu/mon-an"),
      api.get<ChiTietMon>(
        `/DinhMucNguyenLieu/mon-an/${maMon}`,
        {
          params: {
            maChiNhanh: Number(maChiNhanh),
          },
        }
      ),
    ]);

    setMonAns(mon.data);
    setChiTiet(ct.data);
  }

  function lamMoi() {
    if (saving || requestLock.current || hienForm) return;

    setThongBao("");
    setChiTiet(null);
    setDuLieuSanSang(false);
    setLoading(true);
    setRevision(v => v + 1);
  }

  async function taiLaiSauKhiLuu(message: string) {
    setThongBao(message);

    try {
      await taiLai();
    } catch {
      setCanTaiLai(true);
      setChiTiet(null);

      setLoi(
        "Đã lưu thành công nhưng chưa tải lại được dữ liệu. " +
        "Hãy nhấn Làm mới trước khi tiếp tục."
      );
    }
  }

  function xuLyLoiLuu(
    error: unknown,
    trongForm: boolean
  ) {
    if (
      axios.isAxiosError(error) &&
      (!error.response || error.response.status >= 500)
    ) {
      setCanTaiLai(true);
      setHienForm(false);
      setLoi(
        "Chưa xác định thao tác đã được lưu hay chưa. " +
        "Hãy làm mới và kiểm tra công thức trước khi thực hiện lại."
      );
      return;
    }

    if (trongForm) {
      setLoiForm(layLoi(error));
    } else {
      setLoi(layLoi(error));
    }
  }

  // ==================== FORM ====================

  function moThem() {
    if (khoaThaoTac) return;

    setForm({ ...formMacDinh });
    setDangSua(false);
    setLoiForm("");
    setThongBao("");
    setHienForm(true);
  }

  function suaDinhMuc(d: DinhMuc) {
    if (khoaThaoTac) return;

    setForm({
      maNguyenLieu: String(d.maNguyenLieu),
      soLuong: String(d.soLuong),
      ghiChu: d.ghiChu || "",
      laGiaDinh: d.laGiaDinh,
    });

    setDangSua(true);
    setLoiForm("");
    setThongBao("");
    setHienForm(true);
  }

  function dongForm() {
    if (requestLock.current) return;

    setHienForm(false);
    setDangSua(false);
    setForm({ ...formMacDinh });
    setLoiForm("");
  }

  // ==================== SAVE RECIPE ====================

  async function luuDinhMuc(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (
      maMon == null ||
      khoaThaoTac ||
      requestLock.current
    ) return;

    setLoiForm("");

    const quantity = Number(form.soLuong);
    const ingredientId = Number(form.maNguyenLieu);

    if (!form.maNguyenLieu) {
      setLoiForm("Vui lòng chọn nguyên liệu.");
      return;
    }

    if (
      !nguyenLieus.some(
        n => n.maNguyenLieu === ingredientId
      )
    ) {
      setLoiForm(
        "Nguyên liệu phải đang hoạt động và có đơn vị tính xác định."
      );
      return;
    }

    if (
      !Number.isFinite(quantity) ||
      quantity < 0.0001 ||
      quantity > 999999
    ) {
      setLoiForm("Số lượng không hợp lệ.");
      return;
    }

    if (
      Math.abs(
        quantity * 10000 -
        Math.round(quantity * 10000)
      ) > 0.000001
    ) {
      setLoiForm("Chỉ nhập tối đa 4 chữ số thập phân.");
      return;
    }

    if (
      !dangSua &&
      chiTiet?.chiTiet.some(
        d => d.maNguyenLieu === ingredientId
      )
    ) {
      setLoiForm(
        "Nguyên liệu đã có trong công thức. Hãy sử dụng nút Sửa."
      );
      return;
    }

    requestLock.current = true;

    try {
      setSaving(true);
      setLoi("");
      setThongBao("");

      await api.post(
        `/DinhMucNguyenLieu/mon-an/${maMon}`,
        {
          maNguyenLieu: ingredientId,
          soLuong: quantity,
          ghiChu: form.ghiChu.trim() || null,
          laGiaDinh: form.laGiaDinh,
        }
      );

      setHienForm(false);
      setForm({ ...formMacDinh });
      setDangSua(false);

      await taiLaiSauKhiLuu("Lưu định mức thành công.");

    } catch (error) {
      xuLyLoiLuu(error, true);
    } finally {
      setSaving(false);
      requestLock.current = false;
    }
  }

  // ==================== REMOVE RECIPE ====================

  async function xoaDinhMuc(d: DinhMuc) {
    if (khoaThaoTac || requestLock.current) return;

    if (!window.confirm(
      `Ngừng sử dụng "${d.tenNguyenLieu}" trong công thức món này? ` +
      "Thay đổi sẽ áp dụng cho định mức dùng chung toàn hệ thống."
    )) return;

    requestLock.current = true;

    try {
      setSaving(true);
      setLoi("");
      setThongBao("");

      await api.delete(
        `/DinhMucNguyenLieu/${d.maDinhMuc}`
      );

      await taiLaiSauKhiLuu(
        "Đã ngừng sử dụng định mức."
      );

    } catch (error) {
      xuLyLoiLuu(error, false);
    } finally {
      setSaving(false);
      requestLock.current = false;
    }
  }

  // ==================== MODAL SCROLL ====================

  useEffect(() => {
    if (!hienForm) return;

    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    function handleEscape(event: KeyboardEvent) {
      if (
        event.key === "Escape" &&
        !requestLock.current
      ) {
        setHienForm(false);
        setDangSua(false);
        setLoiForm("");
      }
    }

    window.addEventListener("keydown", handleEscape);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleEscape);
    };
  }, [hienForm]);

  // ==================== STATISTICS ====================

  const soMonCoDinhMuc = monAns.filter(
    m => m.soNguyenLieu > 0
  ).length;

  const soMonChuaCoDinhMuc =
    monAns.length - soMonCoDinhMuc;

  const soMonGiaDinh = monAns.filter(
    m => m.coDinhMucGiaDinh
  ).length;

  const coverage = monAns.length
    ? soMonCoDinhMuc / monAns.length * 100
    : 0;

  const hienSo = (value: number) =>
    loading || !duLieuSanSang ? "—" : value;

  const categoryNames: Record<number, string> = {
    1: "Bún đậu",
    2: "Đồ uống",
    3: "Món ăn thêm",
    4: "Combo",
    5: "Ăn vặt",
  };

  const danhMucMons = Array.from(
    new Set(monAns.map(m => m.maDanhMuc))
  );

  const keyword = boDau(tuKhoa.trim());

  const danhSach = monAns
    .filter(m => {
      const dungTuKhoa = boDau(
        `${m.tenMon} ${m.maMon}`
      ).includes(keyword);

      const dungDanhMuc =
        locDanhMuc === "all" ||
        String(m.maDanhMuc) === locDanhMuc;

      const dungTrangThai =
        locTrangThai === "all" ||
        (
          locTrangThai === "co" &&
          m.soNguyenLieu > 0
        ) ||
        (
          locTrangThai === "chua" &&
          m.soNguyenLieu === 0
        ) ||
        (
          locTrangThai === "gia-dinh" &&
          m.coDinhMucGiaDinh
        );

      return dungTuKhoa && dungDanhMuc && dungTrangThai;
    })
    .sort((a, b) => a.maMon - b.maMon);

  const nguyenLieuDangChon = nguyenLieus.find(
    n => String(n.maNguyenLieu) === form.maNguyenLieu
  );

  const nguyenLieuCoTheChon = nguyenLieus.filter(n =>
    dangSua
      ? String(n.maNguyenLieu) === form.maNguyenLieu
      : !chiTiet?.chiTiet.some(
          d => d.maNguyenLieu === n.maNguyenLieu
        )
  );

  const nhomNguyenLieu = Array.from(
    new Set(
      nguyenLieuCoTheChon.map(
        n => n.tenDanhMucNguyenLieu || "Chưa phân loại"
      )
    )
  ).sort((a, b) => a.localeCompare(b, "vi"));

  const selectedBranch = chiNhanhs.find(
    c => String(c.maChiNhanh) === maChiNhanh
  );

  function chonMon(id: number) {
    if (saving || hienForm || requestLock.current) return;

    setMaMon(id);
    setThongBao("");

    if (
      window.innerWidth <= 850 &&
      contentRef.current
    ) {
      contentRef.current.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }
  }

  function locNhanh(value: string) {
    setLocTrangThai(value);
    setLocDanhMuc("all");
    setTuKhoa("");
  }

  // ==================== UI ====================

  return (
    <div className="obom-page">
      

      <main className="obom-main">

        {/* BANNER */}

        <section className="obom-hero">
          <div className="obom-hero-content">
            <small>RECIPE & FOOD COST MANAGEMENT</small>

            <h1>Định mức nguyên liệu</h1>

            <p>
              Quản lý công thức chế biến từng món,
              liên kết nguyên liệu trong kho và
              phân tích giá vốn lý thuyết.
            </p>

            <span className="obom-hero-tag">
              <Icon name="recipe" size={16} />
              Bill of Materials — BOM
            </span>
          </div>

          <div className="obom-hero-art" />
        </section>

        {/* THỐNG KÊ TOÀN HỆ THỐNG */}

        <div className="obom-stats">
          <Stat
            label="Món ăn hoạt động"
            value={hienSo(monAns.length)}
            note="Thực đơn toàn hệ thống"
            icon="food"
          />

          <Stat
            label="Đã có định mức"
            value={hienSo(soMonCoDinhMuc)}
            note="Đã thiết lập nguyên liệu"
            icon="check"
          />

          <Stat
            label="Chưa có định mức"
            value={hienSo(soMonChuaCoDinhMuc)}
            note="Cần bổ sung công thức"
            icon="warning"
            color="red"
          />

          <Stat
            label="Có định mức giả định"
            value={hienSo(soMonGiaDinh)}
            note="Cần xác nhận thực tế"
            icon="recipe"
            color="gold"
          />
        </div>

        {/* CHI NHÁNH VÀ TIẾN ĐỘ */}

        <section className="obom-panel obom-config">
          <div className="obom-branch-config">
            <div className="obom-config-icon">
              <Icon name="store" size={25} />
            </div>

            <div className="obom-config-field">
              <label htmlFor="obom-branch">
                Chi nhánh tính giá vốn
              </label>

              <select
                id="obom-branch"
                value={maChiNhanh}
                disabled={saving || loading || hienForm}
                onChange={e => {
                  setMaChiNhanh(e.target.value);
                  setChiTiet(null);
                  setThongBao("");
                }}
              >
                <option value="">
                  Chọn chi nhánh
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

              <small>
                Công thức dùng chung. Đơn giá nhập theo chi nhánh.
              </small>
            </div>
          </div>

          <div className="obom-coverage">
            <div>
              <span>Tiến độ thiết lập định mức</span>
              <strong>
                {duLieuSanSang && !loading && monAns.length
                  ? `${coverage.toFixed(1)}%`
                  : "—"}
              </strong>
            </div>

            <div className="obom-progress">
              <span style={{ width: `${coverage}%` }} />
            </div>

            <small>
              {hienSo(soMonCoDinhMuc)}/{hienSo(monAns.length)}
              {" "}món đã có công thức
            </small>
          </div>

          <button
            className="obom-btn outline"
            onClick={lamMoi}
            disabled={loading || saving || hienForm}
          >
            <Icon name="refresh" size={17} />
            Làm mới
          </button>
        </section>

        {/* THÔNG BÁO */}

        {loi && (
          <div className="obom-alert error" role="alert">
            <Icon name="warning" size={21} />
            <span>{loi}</span>
          </div>
        )}

        {thongBao && (
          <div className="obom-alert success" role="status">
            <Icon name="check" size={21} />
            <span>{thongBao}</span>
          </div>
        )}

        {canTaiLai && (
          <div className="obom-alert warning">
            <Icon name="warning" />
            <span>
              Tạm khóa cập nhật. Hãy làm mới và kiểm tra dữ liệu.
            </span>
          </div>
        )}

        {!loading && duLieuSanSang && !chiNhanhs.length && (
          <div className="obom-alert warning">
            <Icon name="warning" />
            <span>
              Chưa có chi nhánh hoạt động để tính giá vốn.
            </span>
          </div>
        )}

        {/* MAIN LAYOUT */}

        {loading ? (
          <section className="obom-panel obom-loading">
            <i />
            Đang tải danh sách món ăn và nguyên liệu...
          </section>
        ) : (
          <div className="obom-layout">

            {/* SIDEBAR */}

            <aside className="obom-panel obom-sidebar">
              <div className="obom-sidebar-heading">
                <div className="obom-section-title">
                  <small>MENU DIRECTORY</small>
                  <h2>Danh sách món ăn</h2>
                </div>

                <span className="obom-list-count">
                  {danhSach.length}
                </span>
              </div>

              <div className="obom-search">
                <Icon name="search" size={18} />

                <input
                  placeholder="Tìm món ăn..."
                  value={tuKhoa}
                  onChange={e => setTuKhoa(e.target.value)}
                  aria-label="Tìm món ăn"
                />
              </div>

              <div className="obom-side-filters">
                <select
                  value={locTrangThai}
                  onChange={e => setLocTrangThai(e.target.value)}
                  aria-label="Lọc định mức"
                >
                  <option value="all">
                    Tất cả trạng thái
                  </option>

                  <option value="co">
                    Đã có định mức
                  </option>

                  <option value="chua">
                    Chưa có định mức
                  </option>

                  <option value="gia-dinh">
                    Có định mức giả định
                  </option>
                </select>

                <select
                  value={locDanhMuc}
                  onChange={e => setLocDanhMuc(e.target.value)}
                  aria-label="Lọc danh mục món ăn"
                >
                  <option value="all">
                    Tất cả danh mục
                  </option>

                  {danhMucMons.map(id => (
                    <option key={id} value={id}>
                      {categoryNames[id] || `Danh mục ${id}`}
                    </option>
                  ))}
                </select>
              </div>

              <div className="obom-quick-filters">
                <button
                  className={locTrangThai === "all" ? "active" : ""}
                  onClick={() => locNhanh("all")}
                >
                  Tất cả ({monAns.length})
                </button>

                <button
                  className={locTrangThai === "chua" ? "active" : ""}
                  onClick={() => locNhanh("chua")}
                >
                  Thiếu BOM ({soMonChuaCoDinhMuc})
                </button>
              </div>

              <div className="obom-food-list">
                {danhSach.map(m => (
                  <button
                    key={m.maMon}
                    className={`obom-food-item ${
                      maMon === m.maMon ? "active" : ""
                    }`}
                    disabled={saving || hienForm}
                    onClick={() => chonMon(m.maMon)}
                  >
                    <FoodImage id={m.maMon} name={m.tenMon} />

                    <div className="obom-food-info">
                      <strong>{m.tenMon}</strong>

                      <small>
                        {tien(m.giaBan)}
                      </small>

                      <div className="obom-food-status">
                        <span className={
                          m.soNguyenLieu > 0
                            ? "complete"
                            : "missing"
                        }>
                          {m.soNguyenLieu > 0
                            ? `${m.soNguyenLieu} nguyên liệu`
                            : "Chưa có BOM"}
                        </span>

                        {m.coDinhMucGiaDinh && (
                          <span className="demo">
                            Giả định
                          </span>
                        )}
                      </div>
                    </div>

                    <span className="obom-item-arrow">›</span>
                  </button>
                ))}

                {!danhSach.length && (
                  <Empty message="Không tìm thấy món ăn phù hợp." />
                )}
              </div>

              <div className="obom-sidebar-footer">
                Hiển thị {danhSach.length}/{monAns.length} món ăn
              </div>
            </aside>

            {/* CONTENT */}

            <div className="obom-content" ref={contentRef}>
              {loadingChiTiet && (
                <section className="obom-panel obom-loading">
                  <i />
                  Đang tải công thức nguyên liệu...
                </section>
              )}

              {!loadingChiTiet && !chiTietHopLe && (
                <section className="obom-panel">
                  <Empty message={
                    canTaiLai
                      ? "Hãy làm mới để tiếp tục."
                      : "Chọn món ăn và chi nhánh để xem công thức."
                  } />
                </section>
              )}

              {!loadingChiTiet && chiTiet && chiTietHopLe && (
                <>
                  {/* THÔNG TIN MÓN ĂN */}

                  <section className="obom-panel obom-selected-food">
                    <div className="obom-selected-photo">
                      <FoodImage
                        key={chiTiet.maMon}
                        id={chiTiet.maMon}
                        name={chiTiet.tenMon}
                      />
                    </div>

                    <div className="obom-selected-info">
                      <small>
                        RECIPE #{String(chiTiet.maMon).padStart(3, "0")}
                      </small>

                      <h2>{chiTiet.tenMon}</h2>

                      <p>
                        {chiTiet.soNguyenLieu} nguyên liệu trong công thức
                      </p>

                      <div className="obom-selected-tags">
                        <span className={`obom-source ${
                          chiTiet.soNguyenLieu > 0
                            ? "real"
                            : "demo"
                        }`}>
                          {chiTiet.soNguyenLieu > 0
                            ? "Đã có định mức"
                            : "Chưa có định mức"}
                        </span>

                        {chiTiet.coDinhMucGiaDinh && (
                          <SourceBadge demo={true} />
                        )}
                      </div>
                    </div>

                    <div className="obom-selected-price">
                      <small>Giá bán</small>
                      <strong>{tien(chiTiet.giaBan)}</strong>

                      <button
                        className="obom-btn primary"
                        onClick={moThem}
                        disabled={khoaThaoTac}
                      >
                        <Icon name="plus" size={17} />
                        Thêm nguyên liệu
                      </button>
                    </div>
                  </section>

                  {/* DATA WARNINGS */}

                  {chiTiet.coDinhMucGiaDinh && (
                    <div className="obom-alert warning">
                      <Icon name="warning" size={19} />
                      <span>
                        Công thức có định mức giả định phục vụ kiểm thử.
                        Cần xác nhận số lượng chế biến thực tế.
                      </span>
                    </div>
                  )}

                  {chiTiet.soNguyenLieuThieuGia > 0 && (
                    <div className="obom-alert warning">
                      <Icon name="money" size={19} />
                      <span>
                        Có {chiTiet.soNguyenLieuThieuGia} nguyên liệu
                        chưa có giá nhập tại chi nhánh đang chọn.
                        Giá vốn đầy đủ chưa thể xác định.
                      </span>
                    </div>
                  )}

                  {chiTiet.coNguyenLieuNgungHoatDong && (
                    <div className="obom-alert error">
                      <Icon name="warning" size={19} />
                      <span>
                        Công thức chứa nguyên liệu đã ngừng hoạt động.
                        Cần kiểm tra và cập nhật lại.
                      </span>
                    </div>
                  )}

                  {/* GIÁ VỐN */}

                  <div className="obom-metrics">
                    <Stat
                      label="Giá bán"
                      value={tien(chiTiet.giaBan)}
                      icon="money"
                    />

                    <Stat
                      label="Giá vốn nguyên liệu"
                      value={tien(chiTiet.giaVonNguyenLieu)}
                      icon="package"
                      color="gold"
                      note="Chi phí cho một suất"
                    />

                    <Stat
                      label="Chênh lệch lý thuyết"
                      value={tien(chiTiet.loiNhuanLyThuyet)}
                      icon="chart"
                      color={
                        chiTiet.loiNhuanLyThuyet != null &&
                        chiTiet.loiNhuanLyThuyet < 0
                          ? "red"
                          : "green"
                      }
                      note="Chưa trừ chi phí vận hành"
                    />
                  </div>

                  {/* COST RATIO */}

                  <section className="obom-cost-summary">
                    <div className="obom-cost-summary-top">
                      <div>
                        <small>FOOD COST ANALYSIS</small>
                        <h3>Tỷ lệ giá vốn nguyên liệu</h3>
                        <p>
                          {selectedBranch?.tenChiNhanh || "—"}
                        </p>
                      </div>

                      <div className="obom-cost-percent">
                        {chiTiet.tyLeGiaVon == null
                          ? "—"
                          : `${so(chiTiet.tyLeGiaVon)}%`}
                      </div>
                    </div>

                    {chiTiet.tyLeGiaVon != null ? (
                      <>
                        <div className="obom-cost-track">
                          <span
                            style={{
                              width: `${
                                Math.max(
                                  0,
                                  Math.min(100, chiTiet.tyLeGiaVon)
                                )
                              }%`,
                            }}
                          />
                        </div>

                        <div className="obom-cost-track-label">
                          <span>
                            <i />
                            Chi phí nguyên liệu
                          </span>

                          <span>
                            {chiTiet.tyLeGiaVon > 100
                              ? "Giá vốn vượt giá bán"
                              : "Phần giá bán còn lại"}
                          </span>
                        </div>
                      </>
                    ) : (
                      <p className="obom-cost-note">
                        Chưa đủ dữ liệu để tính tỷ lệ giá vốn.
                      </p>
                    )}

                    <div className="obom-cost-note">
                      Chưa bao gồm nhân công, mặt bằng,
                      điện nước, hao hụt và các chi phí khác.
                      Không phải tỷ suất lợi nhuận thực tế.
                    </div>
                  </section>

                  {/* RECIPE TABLE */}

                  <section className="obom-panel">
                    <div className="obom-panel-heading">
                      <div className="obom-section-title">
                        <small>INGREDIENT RECIPE</small>
                        <h2>Công thức nguyên liệu</h2>

                        <p>
                          Định mức cho một suất món ăn
                        </p>
                      </div>

                      <button
                        className="obom-btn primary"
                        onClick={moThem}
                        disabled={khoaThaoTac}
                      >
                        <Icon name="plus" size={17} />
                        Thêm
                      </button>
                    </div>

                    <div className="obom-table-scroll">
                      <table className="obom-table">
                        <thead>
                          <tr>
                            <th>Nguyên liệu</th>
                            <th>Định mức</th>
                            <th>ĐVT</th>
                            <th>Đơn giá nhập</th>
                            <th>Thành tiền</th>
                            <th>Nguồn định mức</th>
                            <th>Thao tác</th>
                          </tr>
                        </thead>

                        <tbody>
                          {chiTiet.chiTiet.map(d => (
                            <tr key={d.maDinhMuc}>
                              <td>
                                <div className="obom-ingredient">
                                  <div className="obom-ingredient-icon">
                                    <Icon name="package" size={19} />
                                  </div>

                                  <div>
                                    <strong>{d.tenNguyenLieu}</strong>

                                    {!d.nguyenLieuHoatDong && (
                                      <small className="obom-text-danger">
                                        Ngừng hoạt động
                                      </small>
                                    )}

                                    {d.ghiChu && (
                                      <small>{d.ghiChu}</small>
                                    )}
                                  </div>
                                </div>
                              </td>

                              <td className="obom-quantity">
                                {so(d.soLuong)}
                              </td>

                              <td>
                                <span className="obom-unit">
                                  {d.donViTinh}
                                </span>
                              </td>

                              <td className={
                                d.donGiaNhap == null
                                  ? "obom-text-warning"
                                  : ""
                              }>
                                {tien(d.donGiaNhap)}
                              </td>

                              <td className="obom-money">
                                {tien(d.thanhTien)}
                              </td>

                              <td>
                                <SourceBadge demo={d.laGiaDinh} />
                              </td>

                              <td>
                                <div className="obom-row-actions">
                                  <button
                                    className="obom-icon-btn edit"
                                    title="Chỉnh sửa"
                                    aria-label={`Sửa ${d.tenNguyenLieu}`}
                                    onClick={() => suaDinhMuc(d)}
                                    disabled={khoaThaoTac}
                                  >
                                    <Icon name="edit" size={16} />
                                  </button>

                                  <button
                                    className="obom-icon-btn delete"
                                    title="Ngừng sử dụng định mức"
                                    aria-label={`Xóa ${d.tenNguyenLieu}`}
                                    onClick={() => void xoaDinhMuc(d)}
                                    disabled={khoaThaoTac}
                                  >
                                    <Icon name="trash" size={16} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}

                          {!chiTiet.chiTiet.length && (
                            <tr>
                              <td colSpan={7}>
                                <Empty message="Món ăn chưa có công thức nguyên liệu." />
                              </td>
                            </tr>
                          )}
                        </tbody>

                        <tfoot>
                          <tr>
                            <td colSpan={4}>
                              Tổng chi phí nguyên liệu đã biết
                            </td>

                            <td colSpan={3}>
                              {tien(chiTiet.tongChiPhiDaBiet)}
                            </td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>

                    {chiTiet.ghiChu && (
                      <p className="obom-note">
                        {chiTiet.ghiChu}
                      </p>
                    )}
                  </section>

                  {/* CHART */}

                  <section className="obom-panel">
                    <div className="obom-panel-heading">
                      <div className="obom-section-title">
                        <small>COST BREAKDOWN</small>
                        <h2>Cơ cấu chi phí nguyên liệu</h2>

                        <p>
                          Tỷ trọng từng nguyên liệu trong tổng chi phí đã biết
                        </p>
                      </div>
                    </div>

                    <CostChart data={chiTiet.chiTiet} />

                    {chiTiet.soNguyenLieuThieuGia > 0 && (
                      <p className="obom-note">
                        Biểu đồ chưa bao gồm nguyên liệu thiếu giá nhập.
                      </p>
                    )}
                  </section>

                  {/* RELATED LINKS */}

                  <section className="obom-related">
                    <div className="obom-related-icon">
                      <Icon name="layers" size={28} />
                    </div>

                    <div>
                      <h3>Quản trị thực đơn và nguyên liệu</h3>
                      <p>
                        Công thức BOM là dữ liệu đầu vào
                        phục vụ dự báo nhu cầu nguyên liệu.
                      </p>
                    </div>

                    <div className="obom-related-actions">
                      <button
                        className="obom-btn outline"
                        disabled={saving}
                        onClick={() => navigate("/quan-ly-mon-an")}
                      >
                        Quản lý món ăn
                      </button>

                      <button
                        className="obom-btn primary"
                        disabled={saving}
                        onClick={() => navigate("/du-bao-nguyen-lieu")}
                      >
                        Dự báo nguyên liệu →
                      </button>
                    </div>
                  </section>
                </>
              )}
            </div>
          </div>
        )}

        <footer className="obom-footer">
          <strong>RestoRevenue AI</strong>
          {" — Recipe & Food Cost Management"}
        </footer>
      </main>

      {/* MODAL */}

      {hienForm && chiTiet && (
        <div
          className="obom-overlay"
          onMouseDown={e => {
            if (e.target === e.currentTarget) dongForm();
          }}
        >
          <section
            className="obom-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="obom-modal-title"
          >
            <header className="obom-modal-header">
              <div className="obom-modal-title">
                <div className="obom-modal-icon">
                  <Icon name="recipe" size={27} />
                </div>

                <div>
                  <small>RECIPE INFORMATION</small>

                  <h2 id="obom-modal-title">
                    {dangSua
                      ? "Chỉnh sửa định mức"
                      : "Thêm nguyên liệu"}
                  </h2>
                </div>
              </div>

              <button
                className="obom-close"
                onClick={dongForm}
                disabled={saving}
                aria-label="Đóng"
              >
                <Icon name="close" />
              </button>
            </header>

            <form onSubmit={luuDinhMuc}>
              <div className="obom-modal-body">
                <div className="obom-modal-food">
                  <FoodImage
                    id={chiTiet.maMon}
                    name={chiTiet.tenMon}
                  />

                  <div>
                    <small>Món đang thiết lập</small>
                    <strong>{chiTiet.tenMon}</strong>
                  </div>

                  <b>{tien(chiTiet.giaBan)}</b>
                </div>

                {loiForm && (
                  <div className="obom-alert error" role="alert">
                    {loiForm}
                  </div>
                )}

                <div className="obom-field">
                  <label htmlFor="obom-ingredient">
                    Nguyên liệu *
                  </label>

                  <select
                    id="obom-ingredient"
                    value={form.maNguyenLieu}
                    disabled={saving || dangSua}
                    onChange={e => setForm(previous => ({
                      ...previous,
                      maNguyenLieu: e.target.value,
                    }))}
                    required
                  >
                    <option value="">
                      Chọn nguyên liệu
                    </option>

                    {dangSua && !nguyenLieuDangChon && (
                      <option value={form.maNguyenLieu}>
                        {chiTiet.chiTiet.find(
                          d => String(d.maNguyenLieu) ===
                            form.maNguyenLieu
                        )?.tenNguyenLieu || "Nguyên liệu"}
                        {" (Không còn khả dụng)"}
                      </option>
                    )}

                    {nhomNguyenLieu.map(nhom => (
                      <optgroup key={nhom} label={nhom}>
                        {nguyenLieuCoTheChon
                          .filter(n =>
                            (n.tenDanhMucNguyenLieu ||
                              "Chưa phân loại") === nhom
                          )
                          .map(n => (
                            <option
                              key={n.maNguyenLieu}
                              value={n.maNguyenLieu}
                            >
                              {n.tenNguyenLieu} ({n.donViTinh})
                            </option>
                          ))}
                      </optgroup>
                    ))}
                  </select>
                </div>

                <div className="obom-field">
                  <label htmlFor="obom-quantity">
                    Số lượng nguyên liệu cho một suất *
                  </label>

                  <div className="obom-quantity-input">
                    <input
                      id="obom-quantity"
                      type="number"
                      min="0.0001"
                      max="999999"
                      step="0.0001"
                      value={form.soLuong}
                      disabled={saving}
                      onChange={e => setForm(previous => ({
                        ...previous,
                        soLuong: e.target.value,
                      }))}
                      placeholder="Nhập số lượng"
                      required
                    />

                    <span>
                      {nguyenLieuDangChon?.donViTinh || "ĐVT"}
                    </span>
                  </div>

                  <small>
                    Nhập đúng đơn vị tính của nguyên liệu,
                    tối đa 4 chữ số thập phân.
                  </small>
                </div>

                <div className="obom-field">
                  <label htmlFor="obom-notes">
                    Ghi chú công thức
                  </label>

                  <textarea
                    id="obom-notes"
                    value={form.ghiChu}
                    maxLength={255}
                    rows={3}
                    disabled={saving}
                    onChange={e => setForm(previous => ({
                      ...previous,
                      ghiChu: e.target.value,
                    }))}
                    placeholder="Quy cách chế biến, đóng gói, số suất..."
                  />
                </div>

                <div className="obom-field">
                  <label>Nguồn định mức</label>

                  <div className="obom-source-options">
                    <label className={
                      form.laGiaDinh ? "active demo" : "demo"
                    }>
                      <input
                        type="radio"
                        name="obom-source"
                        checked={form.laGiaDinh}
                        disabled={saving}
                        onChange={() => setForm(previous => ({
                          ...previous,
                          laGiaDinh: true,
                        }))}
                      />

                      <Icon name="warning" size={21} />

                      <strong>Giả định</strong>

                      <small>
                        Số liệu ước tính hoặc phục vụ kiểm thử.
                      </small>
                    </label>

                    <label className={
                      !form.laGiaDinh ? "active real" : "real"
                    }>
                      <input
                        type="radio"
                        name="obom-source"
                        checked={!form.laGiaDinh}
                        disabled={saving}
                        onChange={() => setForm(previous => ({
                          ...previous,
                          laGiaDinh: false,
                        }))}
                      />

                      <Icon name="check" size={21} />

                      <strong>Đã xác nhận</strong>

                      <small>
                        Công thức đã được kiểm tra thực tế.
                      </small>
                    </label>
                  </div>
                </div>

                <div className="obom-alert warning">
                  <Icon name="warning" size={19} />

                  <span>
                    Thay đổi công thức sẽ áp dụng cho toàn hệ thống,
                    không chỉ chi nhánh đang chọn.
                  </span>
                </div>
              </div>

              <footer className="obom-modal-actions">
                <button
                  type="button"
                  className="obom-btn outline"
                  onClick={dongForm}
                  disabled={saving}
                >
                  Hủy
                </button>

                <button
                  type="submit"
                  className="obom-btn primary"
                  disabled={khoaThaoTac}
                >
                  <Icon name="check" size={17} />

                  {saving ? "Đang lưu..." : "Lưu định mức"}
                </button>
              </footer>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}