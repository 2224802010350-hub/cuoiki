import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type FormEvent,
} from "react";

import {
  useNavigate,
  useSearchParams,
} from "react-router-dom";

import {
  HubConnectionBuilder,
  LogLevel,
} from "@microsoft/signalr";

import axios from "axios";
import api from "../services/api";

import LichLamViecRieng from "./LichLamViecRieng";

import DieuChinhGioCongMoi, {
  type ChamCong,
  type YeuCauGioCong,
} from "./DieuChinhGioCongMoi";

import "./VanDePage.css";
import SoTayNhanVienPage from "./SoTayNhanVienPage";
import "./KhongGianNhanVienMoi.css";

const ROOT = "/KhongGianNhanVien";

type Role =
  | "NhanVien"
  | "QuanLyChiNhanh"
  | "ChuQuan";

type Tab =
  | "ho-so"
  | "thong-bao"
  | "lich"
  | "gio-cong"
  | "ban-giao"
  | "so-tay";

type Props = {
  renderSchedule: (
    onPublished: () => void
  ) => ReactNode;
};

type HoSo = {
  maNhanVien: number;
  hoTen: string;
  chucVu: string | null;
  maChiNhanh: number;
  tenChiNhanh: string;
  ngayVaoLam: string | null;
  vaiTro: Role;
};

type DongNghiep = {
  maNhanVien: number;
  hoTen: string;
};

type Gio = {
  maXacNhan: number;
  hoTen?: string;
  tenChiNhanh?: string;
  gioVaoThucTe: string | null;
  gioRaThucTe: string | null;
  gioVaoDeXuat: string;
  gioRaDeXuat: string;
  gioVaoDuocDuyet: string | null;
  gioRaDuocDuyet: string | null;
  trangThai: string;
  lyDo: string;
  phanHoi: string | null;
};

type BanGiao = {
  maBanGiao: number;
  maNhanVienGui: number;
  maNhanVienNhan: number;
  tenNguoiGui: string;
  tenNguoiNhan: string;
  noiDung: string;
  congViecConLai: string | null;
  daNhan: boolean;
  ngayTao: string;
  ngayNhan: string | null;
};

type ThongBao = {
  maThongBao: number;
  loaiThongBao: string;
  tieuDe: string;
  noiDung: string;
  mucDo: string;
  ngayTao: string;
  daDoc: boolean;
  maThamChieu: number | null;
};

type ThongBaoResponse = {
  soChuaDoc: number;
  tongSo: number;
  danhSach: ThongBao[];
};

type Lich = {
  maLich: number;
  hoTen: string;
  batDau: string;
  ketThuc: string;
  trangThai: string;
  ghiChu: string | null;
};

const TABS: {
  key: Tab;
  title: string;
  icon: string;
}[] = [
  { key: "ho-so", title: "Hồ sơ", icon: "user" },
  { key: "thong-bao", title: "Thông báo", icon: "bell" },
  { key: "lich", title: "Lịch làm việc", icon: "calendar" },
  { key: "gio-cong", title: "Điều chỉnh công", icon: "clock" },
  { key: "ban-giao", title: "Bàn giao ca", icon: "transfer" },
  { key: "so-tay", title: "Sổ tay", icon: "book" },
];

const ROLE_LABEL: Record<Role, string> = {
  NhanVien: "Nhân viên",
  QuanLyChiNhanh: "Quản lý chi nhánh",
  ChuQuan: "Chủ quán",
};

const PATHS: Record<string, ReactNode> = {
  user: <>
    <circle cx="12" cy="8" r="4" />
    <path d="M4 21v-2a8 8 0 0 1 16 0v2" />
  </>,

  bell: <>
    <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
    <path d="M10 21h4" />
  </>,

  calendar: <>
    <rect x="3" y="5" width="18" height="16" rx="3" />
    <path d="M7 3v5M17 3v5M3 11h18M8 15h3M14 15h3" />
  </>,

  clock: <>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l4 2" />
  </>,

  transfer: <>
    <path d="M4 8h16m-4-4 4 4-4 4M20 16H4m4-4-4 4 4 4" />
  </>,

  book: <>
    <path d="M5 3h14v18H7a3 3 0 0 1-3-3V5a2 2 0 0 1 1-2Z" />
    <path d="M8 8h8M8 12h8M8 16h5" />
  </>,

  refresh: <>
    <path d="M20 10a8 8 0 1 0 0 5M20 3v7h-7" />
  </>,

  back: <>
    <path d="M20 12H4m6-6-6 6 6 6" />
  </>,

  plus: <>
    <path d="M12 5v14M5 12h14" />
  </>,

  search: <>
    <circle cx="10" cy="10" r="6" />
    <path d="m15 15 6 6" />
  </>,
};

function Icon({
  name,
  size = 20,
}: {
  name: string;
  size?: number;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {PATHS[name] || PATHS.user}
    </svg>
  );
}

function readUser(): {
  tenDangNhap: string;
  vaiTro: Role;
} {
  try {
    const user = JSON.parse(
      localStorage.getItem("user") || "{}"
    );

    return {
      tenDangNhap: user.tenDangNhap || "",
      vaiTro: ["ChuQuan", "QuanLyChiNhanh"].includes(
        user.vaiTro
      ) ? user.vaiTro : "NhanVien",
    };
  } catch {
    return {
      tenDangNhap: "",
      vaiTro: "NhanVien",
    };
  }
}

function fold(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d");
}

function wall(
  value?: string | null,
  showTime = true
) {
  if (!value) return "—";

  const date = value.slice(0, 10)
    .split("-")
    .reverse()
    .join("/");

  return showTime && value.length >= 16
    ? `${date} · ${value.slice(11, 16)}`
    : date;
}

function utc(value?: string | null) {
  if (!value) return "—";

  const date = new Date(
    /Z$|[+-]\d{2}:\d{2}$/.test(value)
      ? value
      : value + "Z"
  );

  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString("vi-VN", {
        timeZone: "Asia/Ho_Chi_Minh",
        dateStyle: "short",
        timeStyle: "short",
      });
}

function errorText(error: unknown) {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.message;

    if (typeof message === "string") {
      return message;
    }

    const errors = error.response?.data?.errors;

    if (errors && typeof errors === "object") {
      return Object.values(errors)
        .flat()
        .join(" ");
    }

    if (error.response?.status === 403) {
      return "Tài khoản không có quyền thực hiện.";
    }

    if (error.response?.status === 401) {
      return "Phiên đăng nhập đã hết hạn.";
    }

    if (error.response) {
      return `Lỗi API: ${error.response.status}`;
    }
  }

  return "Không thể kết nối máy chủ. Vui lòng thử lại.";
}

function Status({ value }: { value: string }) {
  const map: Record<string, [string, string]> = {
    ChoDuyet: ["Chờ duyệt", "pending"],
    DaDuyet: ["Đã duyệt", "success"],
    TuChoi: ["Từ chối", "danger"],
    DaPhanCong: ["Đã phân công", "success"],
    DaHuy: ["Đã hủy", "danger"],
    DaNhan: ["Đã tiếp nhận", "success"],
    ChoNhan: ["Chờ tiếp nhận", "pending"],
  };

  const [text, color] = map[value] || [value, "neutral"];

  return (
    <span className={`kgm-badge ${color}`}>
      {text}
    </span>
  );
}

function Empty({
  text,
  icon = "search",
}: {
  text: string;
  icon?: string;
}) {
  return (
    <div className="kgm-empty">
      <Icon name={icon} size={29} />
      <p>{text}</p>
    </div>
  );
}

function Search({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}) {
  return (
    <label className="kgm-search">
      <Icon name="search" size={19} />

      <input
        aria-label={placeholder}
        value={value}
        placeholder={placeholder}
        onChange={e => onChange(e.target.value)}
      />
    </label>
  );
}

function notificationRoute(
  item: ThongBao,
  role: Role
) {
  const query = new URLSearchParams();

  switch (item.loaiThongBao) {

    case "LichLamViec":
      if (role === "ChuQuan") return "";

      query.set("tab", "lich");

      query.set(
        "cheDo",
        role === "NhanVien" &&
        item.tieuDe === "Nhắc đăng ký ca làm việc"
          ? "thao-tac"
          : "chinh-thuc"
      );

      if (
        item.tieuDe === "Nhắc đăng ký ca làm việc"
      ) {
        return `/khong-gian-nhan-vien?${query}`;
      }

      break;

    case "BanGiaoCa":
      if (role === "ChuQuan") return "";
      query.set("tab", "ban-giao");
      break;

    case "SoTayNhanVien":
      if (role === "ChuQuan") return "";
      query.set("tab", "so-tay");
      break;

    case "YeuCauGioCong":
    case "KetQuaGioCong":
      query.set("tab", "gio-cong");
      break;

    case "ChamCong":
      return "/cham-cong";

    default:
      return "";
  }

  if (
    item.maThamChieu &&
    item.maThamChieu > 0
  ) {
    query.set("ref", String(item.maThamChieu));
  }

  return `/khong-gian-nhan-vien?${query}`;
}

export default function KhongGianNhanVienMoi({
  renderSchedule,
}: Props) {
  const user = readUser();

  const role = user.vaiTro;

  const owner = role === "ChuQuan";

  const manager = role === "QuanLyChiNhanh";

  const employee = role === "NhanVien";

  const navigate = useNavigate();

  const [params, setParams] = useSearchParams();

  const visibleTabs = owner
    ? TABS.filter(
        t => t.key === "thong-bao" || t.key === "gio-cong"
      )
    : TABS;

  const requested = params.get("tab");

  const tab: Tab = visibleTabs.some(
    t => t.key === requested
  )
    ? requested as Tab
    : owner ? "gio-cong" : "ho-so";

  const rawRef = Number(params.get("ref"));

  const ref = rawRef > 0 &&
    Number.isInteger(rawRef)
    ? rawRef
    : undefined;

  const [profile, setProfile] =
    useState<HoSo | null>(null);

  const [profileLoading, setProfileLoading] =
    useState(!owner);

  const [profileError, setProfileError] = useState("");

  const [people, setPeople] =
    useState<DongNghiep[]>([]);

  const [gio, setGio] = useState<Gio[]>([]);

  const [chamCongs, setChamCongs] =
    useState<ChamCong[]>([]);

  const [ban, setBan] = useState<BanGiao[]>([]);

  const [lich, setLich] = useState<Lich[]>([]);

  const [loading, setLoading] = useState(false);

  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");

  const [success, setSuccess] = useState("");

  const [revision, setRevision] = useState(0);

  const [search, setSearch] = useState("");

  const [filter, setFilter] = useState("all");

  const [showForm, setShowForm] = useState(false);

  const [feedback, setFeedback] =
    useState<Record<number, string>>({});

  const [draftBan, setDraftBan] = useState({
    maNhanVienNhan: "",
    noiDung: "",
    congViecConLai: "",
  });

  const [notice, setNotice] =
    useState<ThongBaoResponse>({
      soChuaDoc: 0,
      tongSo: 0,
      danhSach: [],
    });

  const [noticePage, setNoticePage] = useState(1);

  const [unreadOnly, setUnreadOnly] = useState(false);

  const [noticeError, setNoticeError] = useState("");

  const [noticeLoading, setNoticeLoading] =
    useState(true);

  const noticeSequence = useRef(0);

  // ===================================================
  // LOAD HỒ SƠ
  // ===================================================

  useEffect(() => {
    if (owner) return;

    const controller = new AbortController();

    setProfileLoading(true);
    setProfileError("");

    api
      .get<HoSo>(ROOT + "/ho-so", {
        signal: controller.signal,
      })
      .then(response => {
        if (!controller.signal.aborted) {
          setProfile(response.data);
        }
      })
      .catch(err => {
        if (!controller.signal.aborted) {
          setProfileError(errorText(err));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setProfileLoading(false);
        }
      });

    return () => controller.abort();
  }, [owner, revision]);

  // ===================================================
  // LOAD CHỨC NĂNG
  // ===================================================

  useEffect(() => {
    setSearch("");
    setFilter("all");
    setShowForm(false);
    setError("");
    setSuccess("");
  }, [tab, ref]);

  useEffect(() => {
    if (
      tab === "ho-so" ||
      tab === "thong-bao" ||
      tab === "so-tay" ||
      (tab === "lich" && !ref)
    ) {
      setLoading(false);
      return;
    }

    const controller = new AbortController();

    const config = {
      params: { id: ref },
      signal: controller.signal,
    };

    async function load() {
      setLoading(true);
      setError("");

      try {
        if (tab === "gio-cong") {

          if (manager || owner) {
            const response = await api.get<Gio[]>(
              ROOT + "/gio-cong-quan-ly",
              config
            );

            if (!controller.signal.aborted) {
              setGio(response.data);
            }
          } else {
            const response = await api.get<{
              yeuCaus: Gio[];
              chamCongs: ChamCong[];
            }>(
              ROOT + "/gio-cong",
              config
            );

            if (!controller.signal.aborted) {
              setGio(response.data.yeuCaus);
              setChamCongs(response.data.chamCongs);
            }
          }
        }

        if (tab === "ban-giao") {
          const [rows, colleagues] = await Promise.all([
            api.get<BanGiao[]>(ROOT + "/ban-giao", config),
            api.get<DongNghiep[]>(
              ROOT + "/dong-nghiep",
              { signal: controller.signal }
            ),
          ]);

          if (!controller.signal.aborted) {
            setBan(rows.data);
            setPeople(colleagues.data);
          }
        }

        if (tab === "lich" && ref) {
          const response = await api.get<Lich[]>(
            ROOT + "/lich",
            config
          );

          if (!controller.signal.aborted) {
            setLich(response.data);
          }
        }

      } catch (err) {
        if (!controller.signal.aborted) {
          setError(errorText(err));
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void load();

    return () => controller.abort();

  }, [tab, ref, manager, owner, revision]);

  // ===================================================
  // THÔNG BÁO REALTIME
  // ===================================================

  const reloadNotices = useCallback(async () => {
    const request = ++noticeSequence.current;

    try {
      const response = await api.get<ThongBaoResponse>(
        "/ThongBao",
        {
          params: {
            trang: noticePage,
            soLuong: 20,
            chuaDoc: unreadOnly,
          },
        }
      );

      if (request === noticeSequence.current) {
        setNotice(response.data);
        setNoticeError("");
      }
    } catch (err) {
      if (request === noticeSequence.current) {
        setNoticeError(errorText(err));
      }
    } finally {
      if (request === noticeSequence.current) {
        setNoticeLoading(false);
      }
    }
  }, [noticePage, unreadOnly]);

  useEffect(() => {
    void reloadNotices();
  }, [reloadNotices, revision]);

  const latestReload = useRef(reloadNotices);

  useEffect(() => {
    latestReload.current = reloadNotices;
  }, [reloadNotices]);

  useEffect(() => {
    let stopped = false;

    const connection = new HubConnectionBuilder()
      .withUrl("/hubs/thong-bao", {
        accessTokenFactory: () =>
          localStorage.getItem("token") || "",
      })
      .withAutomaticReconnect()
      .configureLogging(LogLevel.Warning)
      .build();

    connection.on("ThongBaoMoi", () => {
      if (!stopped) {
        void latestReload.current();
      }
    });

    function connect() {
      if (
        stopped ||
        connection.state !== "Disconnected"
      ) {
        return;
      }

      void connection.start()
        .catch(() => undefined);
    }

    const initial = window.setTimeout(connect, 100);

    const interval = window.setInterval(() => {
      connect();
      void latestReload.current();
    }, 30000);

    return () => {
      stopped = true;

      window.clearTimeout(initial);
      window.clearInterval(interval);

      void connection.stop().catch(() => undefined);
    };
  }, []);

  // ===================================================
  // THAO TÁC CHUNG
  // ===================================================

  function go(next: Tab) {
    setParams({ tab: next });
  }

  function refresh() {
    if (
      tab === "lich" &&
      params.get("cheDo") === "thao-tac" &&
      !window.confirm(
        "Làm mới sẽ bỏ các thay đổi chưa lưu. Tiếp tục?"
      )
    ) {
      return;
    }

    setRevision(n => n + 1);
  }

  async function action(
    work: () => Promise<unknown>,
    message: string
  ) {
    if (saving) return false;

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      await work();

      setSuccess(message);
      setRevision(n => n + 1);

      return true;

    } catch (err) {
      setError(errorText(err));

      return false;

    } finally {
      setSaving(false);
    }
  }

  async function openNotification(item: ThongBao) {
    if (saving) return;

    setSaving(true);

    try {
      if (!item.daDoc) {
        await api.patch(
          `/ThongBao/${item.maThongBao}/da-doc`
        );
      }

      await reloadNotices();

      const route = notificationRoute(item, role);

      if (route) {
        navigate(route);
      }

    } catch (err) {
      setNoticeError(errorText(err));
    } finally {
      setSaving(false);
    }
  }

  function guiGioCong(data: YeuCauGioCong) {
    void action(
      () => api.post(ROOT + "/gio-cong", data),
      "Đã gửi yêu cầu. Vui lòng chờ duyệt."
    ).then(ok => {
      if (ok) setShowForm(false);
    });
  }

  function review(
    item: Gio,
    status: "DaDuyet" | "TuChoi"
  ) {
    if (!owner) return;

    const reason =
      (feedback[item.maXacNhan] || "").trim();

    if (status === "TuChoi" && !reason) {
      setError("Vui lòng nhập lý do từ chối.");
      return;
    }

    if (
      !window.confirm(
        status === "DaDuyet"
          ? "Xác nhận duyệt giờ công này?"
          : "Xác nhận từ chối yêu cầu?"
      )
    ) {
      return;
    }

    void action(
      () => api.patch(
        `/BangLuong/gio-cong/${item.maXacNhan}/duyet`,
        {
          trangThai: status,
          phanHoi: reason || null,
        }
      ),
      status === "DaDuyet"
        ? "Đã duyệt giờ công."
        : "Đã từ chối yêu cầu."
    );
  }

  function guiBanGiao(e: FormEvent) {
    e.preventDefault();

    void action(
      () => api.post(ROOT + "/ban-giao", {
        ...draftBan,
        maNhanVienNhan: Number(
          draftBan.maNhanVienNhan
        ),
      }),
      "Đã gửi bàn giao ca."
    ).then(ok => {
      if (ok) {
        setDraftBan({
          maNhanVienNhan: "",
          noiDung: "",
          congViecConLai: "",
        });

        setShowForm(false);
      }
    });
  }

  const query = fold(search.trim());

  const gioHienThi = gio.filter(item =>
    fold(
      `${item.hoTen || ""} ${item.lyDo}
       ${item.phanHoi || ""} ${item.gioVaoDeXuat}`
    ).includes(query) &&
    (
      filter === "all" ||
      item.trangThai === filter
    )
  );

  const banHienThi = ban.filter(item => {
    if (
      !fold(
        `${item.tenNguoiGui} ${item.tenNguoiNhan}
         ${item.noiDung} ${item.congViecConLai || ""}`
      ).includes(query)
    ) {
      return false;
    }

    switch (filter) {
      case "sent":
        return item.maNhanVienGui === profile?.maNhanVien;

      case "received":
        return item.maNhanVienNhan === profile?.maNhanVien;

      case "pending":
        return !item.daNhan;

      case "done":
        return item.daNhan;

      default:
        return true;
    }
  });

  const canCreate =
    !ref &&
    (
      (tab === "gio-cong" && employee) ||
      tab === "ban-giao"
    );

  const sectionTitle =
    tab === "ho-so" ? "Hồ sơ cá nhân" :
    tab === "thong-bao" ? "Thông báo của bạn" :
    tab === "gio-cong" ? "Yêu cầu điều chỉnh giờ công" :
    tab === "ban-giao" ? "Bàn giao ca" :
    tab === "so-tay" ? "Sổ tay nhân viên" :
    "Lịch làm việc";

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
          onClick={() => navigate("/dashboard")}
        >
          ← Dashboard
        </button>
      </header>

      <section className="vd-hero">
        <div className="vd-hero-photo" />

        <div className="vd-hero-content">
          <small className="vd-eyebrow">
            KHÔNG GIAN LÀM VIỆC
          </small>

          <h1>{owner ? "Yêu cầu nhân viên" : manager ? "Không gian nhân viên" : "Không gian của tôi"}</h1>

          <p>
            {owner ? "Theo dõi và xét duyệt yêu cầu của nhân viên." : "Quản lý công việc, lịch làm và thông tin cá nhân."}
          </p>

          <span className="vd-hero-tag">
            ✦ {profile?.hoTen || user.tenDangNhap}{" · "}{profile?.tenChiNhanh || ROLE_LABEL[role]}
          </span>
        </div>
      </section>

      <main className="vd-main kgm kgm-workspace-body">
        <div className="kgm-refresh-row">
          <button type="button" className="kgm-button outline" disabled={saving} onClick={refresh}>
            <Icon name="refresh" size={17} /> Làm mới
          </button>
        </div>
      {/* MENU 6 CHỨC NĂNG */}

      <nav
        className="kgm-tabs"
        aria-label="Không gian nhân viên"
      >
        {visibleTabs.map(item => (
          <button
            key={item.key}
            type="button"
            className={
              tab === item.key ? "active" : ""
            }
            aria-current={
              tab === item.key ? "page" : undefined
            }
            onClick={() => go(item.key)}
          >
            <Icon name={item.icon} size={21} />

            <span>{item.title}</span>

            {item.key === "thong-bao" &&
              notice.soChuaDoc > 0 && (
                <b>{notice.soChuaDoc}</b>
              )}
          </button>
        ))}
      </nav>

      {error && (
        <div className="kgm-alert error" role="alert">
          {error}
        </div>
      )}

      {success && (
        <div className="kgm-alert success" role="status">
          {success}
        </div>
      )}

      <section className="kgm-panel">

        {tab !== "lich" && (
          <div className="kgm-section-head">
            <h2>{sectionTitle}</h2>

            {canCreate && (
              <button
                type="button"
                className="kgm-button primary"
                onClick={() => setShowForm(v => !v)}
              >
                {!showForm && <Icon name="plus" size={17} />}

                {showForm
                  ? "Đóng"
                  : tab === "gio-cong"
                    ? "Tạo yêu cầu"
                    : tab === "ban-giao"
                      ? "Tạo bàn giao"
                      : "Đăng hướng dẫn"}
              </button>
            )}

            {ref && (
              <button
                type="button"
                className="kgm-button outline"
                onClick={() => go(tab)}
              >
                Xem tất cả
              </button>
            )}
          </div>
        )}

        {/* ==========================================
            HỒ SƠ CÁ NHÂN
        ========================================== */}

        {tab === "ho-so" && (
          profileLoading ? (
            <Empty text="Đang tải hồ sơ..." />
          ) : profileError ? (
            <div className="kgm-alert error">
              {profileError}
            </div>
          ) : profile ? (
            <>
              <div className="kgm-profile">

                <div className="kgm-avatar">
                  {profile.hoTen.trim()
                    .split(/\s+/)
                    .pop()?.[0] || "N"}
                </div>

                <div className="kgm-profile-name">
                  <h3>{profile.hoTen}</h3>

                  <p>
                    {profile.chucVu || ROLE_LABEL[role]}
                  </p>

                  <span className="kgm-badge success">
                    Đang hoạt động
                  </span>
                </div>

              </div>

              <dl className="kgm-details">

                <div>
                  <dt>Mã nhân viên</dt>
                  <dd>NV-{profile.maNhanVien}</dd>
                </div>

                <div>
                  <dt>Tên đăng nhập</dt>
                  <dd>{user.tenDangNhap}</dd>
                </div>

                <div>
                  <dt>Chi nhánh</dt>
                  <dd>{profile.tenChiNhanh}</dd>
                </div>

                <div>
                  <dt>Ngày vào làm</dt>

                  <dd>
                    {wall(profile.ngayVaoLam, false)}
                  </dd>
                </div>

                <div>
                  <dt>Chức vụ</dt>

                  <dd>{profile.chucVu || "—"}</dd>
                </div>

                <div>
                  <dt>Vai trò hệ thống</dt>

                  <dd>{ROLE_LABEL[role]}</dd>
                </div>

              </dl>

              <p className="kgm-muted">
                Liên hệ quản lý nếu thông tin cần được cập nhật.
              </p>

            </>
          ) : (
            <Empty text="Chưa tải được hồ sơ." />
          )
        )}

        {/* ==========================================
            THÔNG BÁO
        ========================================== */}

        {tab === "thong-bao" && (
          <>
            <div className="kgm-toolbar">

              <div className="kgm-segments">

                <button
                  type="button"
                  className={!unreadOnly ? "active" : ""}
                  onClick={() => {
                    setUnreadOnly(false);
                    setNoticePage(1);
                  }}
                >
                  Tất cả
                </button>

                <button
                  type="button"
                  className={unreadOnly ? "active" : ""}
                  onClick={() => {
                    setUnreadOnly(true);
                    setNoticePage(1);
                  }}
                >
                  Chưa đọc ({notice.soChuaDoc})
                </button>

              </div>

              <button
                type="button"
                className="kgm-button outline"
                disabled={saving || !notice.soChuaDoc}
                onClick={() => void action(
                  () => api.patch("/ThongBao/doc-tat-ca"),
                  "Đã đọc toàn bộ thông báo."
                ).then(ok => {
                  if (ok) setNoticePage(1);
                })}
              >
                Đọc tất cả
              </button>

            </div>

            {noticeError && (
              <div className="kgm-alert error">
                {noticeError}
              </div>
            )}

            {noticeLoading ? (
              <Empty text="Đang tải thông báo..." />
            ) : notice.danhSach.length === 0 ? (
              <Empty
                icon="bell"
                text="Không có thông báo."
              />
            ) : (
              <div className="kgm-list">

                {notice.danhSach.map(item => (
                  <button
                    type="button"
                    key={item.maThongBao}
                    className={
                      `kgm-notice ${
                        item.daDoc ? "" : "unread"
                      }`
                    }
                    disabled={saving}
                    onClick={() => void openNotification(item)}
                  >
                    <div className="kgm-notice-icon">
                      <Icon
                        name={
                          item.loaiThongBao === "LichLamViec"
                            ? "calendar"
                            : item.loaiThongBao === "BanGiaoCa"
                              ? "transfer"
                              : "bell"
                        }
                      />
                    </div>

                    <div className="kgm-notice-body">
                      <strong>{item.tieuDe}</strong>

                      <p>{item.noiDung}</p>

                      <small>{utc(item.ngayTao)}</small>
                    </div>

                    {!item.daDoc && (
                      <i className="kgm-unread-dot" />
                    )}
                  </button>
                ))}

              </div>
            )}

            <div className="kgm-pagination">
              <button
                type="button"
                className="kgm-button outline"
                disabled={noticePage <= 1}
                onClick={() => setNoticePage(p => p - 1)}
              >
                Trước
              </button>

              <span>
                Trang {noticePage} /{" "}
                {Math.max(
                  1,
                  Math.ceil(notice.tongSo / 20)
                )}
              </span>

              <button
                type="button"
                className="kgm-button outline"
                disabled={noticePage * 20 >= notice.tongSo}
                onClick={() => setNoticePage(p => p + 1)}
              >
                Sau
              </button>
            </div>
          </>
        )}

        {/* ==========================================
            LỊCH LÀM VIỆC
        ========================================== */}

        {tab === "lich" && (
          <>
            <LichLamViecRieng
              key={revision}
              editor={renderSchedule(
                () => setRevision(n => n + 1)
              )}
            />

            {ref && lich.length > 0 && !loading && (
              <div className="kgm-list kgm-schedule-detail">
                {lich.map(item => (
                  <article
                    key={item.maLich}
                    className="kgm-item"
                  >
                    <div className="kgm-item-head">
                      <h3>{item.hoTen || "Chi tiết ca làm"}</h3>
                      <Status value={item.trangThai} />
                    </div>

                    <p>
                      {wall(item.batDau)} –{" "}
                      {wall(item.ketThuc)}
                    </p>

                    {item.ghiChu && <p>{item.ghiChu}</p>}
                  </article>
                ))}
              </div>
            )}
          </>
        )}

        {/* ==========================================
            ĐIỀU CHỈNH GIỜ CÔNG
        ========================================== */}

        {tab === "gio-cong" && (
          <>
            {showForm && employee && !ref && (
              <DieuChinhGioCongMoi
                chamCongs={chamCongs}
                saving={saving}
                onSubmit={guiGioCong}
              />
            )}

            <div className="kgm-summary-grid">

              <article>
                <small>Chờ duyệt</small>

                <strong className="kgm-gold-text">
                  {gio.filter(
                    x => x.trangThai === "ChoDuyet"
                  ).length}
                </strong>
              </article>

              <article>
                <small>Đã duyệt</small>

                <strong>
                  {gio.filter(
                    x => x.trangThai === "DaDuyet"
                  ).length}
                </strong>
              </article>

              <article>
                <small>Từ chối</small>

                <strong className="kgm-red-text">
                  {gio.filter(
                    x => x.trangThai === "TuChoi"
                  ).length}
                </strong>
              </article>

            </div>

            <div className="kgm-toolbar">

              <Search
                value={search}
                onChange={setSearch}
                placeholder="Tìm yêu cầu..."
              />

              <select
                aria-label="Lọc trạng thái giờ công"
                value={filter}
                onChange={e => setFilter(e.target.value)}
              >
                <option value="all">Tất cả</option>
                <option value="ChoDuyet">Chờ duyệt</option>
                <option value="DaDuyet">Đã duyệt</option>
                <option value="TuChoi">Từ chối</option>
              </select>

            </div>

            {manager && (
              <p className="kgm-muted">
                Chủ quán là người xét duyệt giờ công.
              </p>
            )}

            {loading ? (
              <Empty text="Đang tải giờ công..." />
            ) : gioHienThi.length === 0 ? (
              <Empty text="Không có yêu cầu phù hợp." />
            ) : (
              <div className="kgm-list">

                {gioHienThi.map(item => (
                  <article
                    className="kgm-item"
                    key={item.maXacNhan}
                  >
                    <div className="kgm-item-head">

                      <div>
                        <h3>
                          {item.hoTen || "Yêu cầu giờ công"}
                        </h3>

                        <small>#{item.maXacNhan}</small>
                      </div>

                      <Status value={item.trangThai} />
                    </div>

                    <div className="kgm-comparison">
                      <div>
                        <small>Chấm công thực tế</small>
                        <p>{wall(item.gioVaoThucTe)}</p>
                        <p>{wall(item.gioRaThucTe)}</p>
                      </div>

                      <div>
                        <small>Giờ đề xuất</small>
                        <p>{wall(item.gioVaoDeXuat)}</p>
                        <p>{wall(item.gioRaDeXuat)}</p>
                      </div>

                      {item.gioVaoDuocDuyet && (
                        <div>
                          <small>Được duyệt</small>
                          <p>{wall(item.gioVaoDuocDuyet)}</p>
                          <p>{wall(item.gioRaDuocDuyet)}</p>
                        </div>
                      )}
                    </div>

                    <p>{item.lyDo}</p>

                    {item.phanHoi && (
                      <div className="kgm-note">
                        Phản hồi: {item.phanHoi}
                      </div>
                    )}

                    {owner &&
                      item.trangThai === "ChoDuyet" && (
                        <div className="kgm-review">

                          <textarea
                            aria-label="Phản hồi duyệt giờ công"
                            rows={2}
                            maxLength={1000}
                            placeholder="Phản hồi, bắt buộc nếu từ chối..."
                            value={
                              feedback[item.maXacNhan] || ""
                            }
                            onChange={e => setFeedback(old => ({
                              ...old,
                              [item.maXacNhan]: e.target.value,
                            }))}
                          />

                          <div className="kgm-actions">

                            <button
                              type="button"
                              className="kgm-button danger"
                              disabled={saving}
                              onClick={() => review(item, "TuChoi")}
                            >
                              Từ chối
                            </button>

                            <button
                              type="button"
                              className="kgm-button primary"
                              disabled={saving}
                              onClick={() => review(item, "DaDuyet")}
                            >
                              Duyệt giờ công
                            </button>

                          </div>
                        </div>
                      )}
                  </article>
                ))}

              </div>
            )}
          </>
        )}

        {/* ==========================================
            BÀN GIAO CA
        ========================================== */}

        {tab === "ban-giao" && (
          <>
            {showForm && !ref && (
              <form
                className="kgm-form"
                onSubmit={guiBanGiao}
              >
                <h3>Tạo bàn giao ca</h3>

                <div className="kgm-form-grid">

                  <label className="kgm-wide">
                    <span>Người nhận bàn giao</span>

                    <select
                      required
                      value={draftBan.maNhanVienNhan}
                      onChange={e => setDraftBan(d => ({
                        ...d,
                        maNhanVienNhan: e.target.value,
                      }))}
                    >
                      <option value="">
                        Chọn đồng nghiệp
                      </option>

                      {people.filter(
                        p => p.maNhanVien !== profile?.maNhanVien
                      ).map(p => (
                        <option
                          key={p.maNhanVien}
                          value={p.maNhanVien}
                        >
                          {p.hoTen}
                        </option>
                      ))}

                    </select>
                  </label>

                  <label>
                    <span>Tình hình ca vừa hoàn thành</span>

                    <textarea
                      rows={4}
                      required
                      maxLength={2000}
                      value={draftBan.noiDung}
                      placeholder="Bàn, đơn hàng, nguyên liệu..."
                      onChange={e => setDraftBan(d => ({
                        ...d,
                        noiDung: e.target.value,
                      }))}
                    />
                  </label>

                  <label>
                    <span>Công việc cần tiếp tục</span>

                    <textarea
                      rows={4}
                      maxLength={1000}
                      value={draftBan.congViecConLai}
                      placeholder="Những công việc còn lại..."
                      onChange={e => setDraftBan(d => ({
                        ...d,
                        congViecConLai: e.target.value,
                      }))}
                    />
                  </label>

                </div>

                <div className="kgm-actions">
                  <button
                    type="submit"
                    className="kgm-button primary"
                    disabled={saving}
                  >
                    Gửi bàn giao
                  </button>
                </div>
              </form>
            )}

            <div className="kgm-toolbar">

              <Search
                value={search}
                onChange={setSearch}
                placeholder="Tìm bàn giao..."
              />

              <select
                aria-label="Lọc bàn giao ca"
                value={filter}
                onChange={e => setFilter(e.target.value)}
              >
                <option value="all">Tất cả</option>
                <option value="sent">Tôi đã gửi</option>
                <option value="received">Gửi đến tôi</option>
                <option value="pending">Chờ tiếp nhận</option>
                <option value="done">Đã tiếp nhận</option>
              </select>

            </div>

            {loading ? (
              <Empty text="Đang tải bàn giao..." />
            ) : banHienThi.length === 0 ? (
              <Empty
                icon="transfer"
                text="Không có bàn giao phù hợp."
              />
            ) : (
              <div className="kgm-list">

                {banHienThi.map(item => (
                  <article
                    className="kgm-item"
                    key={item.maBanGiao}
                  >
                    <div className="kgm-item-head">
                      <div>
                        <h3>
                          {item.tenNguoiGui}
                          {" → "}
                          {item.tenNguoiNhan}
                        </h3>

                        <small>{utc(item.ngayTao)}</small>
                      </div>

                      <Status
                        value={
                          item.daNhan ? "DaNhan" : "ChoNhan"
                        }
                      />
                    </div>

                    <p className="kgm-wrap">
                      {item.noiDung}
                    </p>

                    {item.congViecConLai && (
                      <div className="kgm-note">
                        <strong>Công việc còn lại</strong>

                        <p>{item.congViecConLai}</p>
                      </div>
                    )}

                    {item.daNhan && (
                      <small>
                        Tiếp nhận lúc {utc(item.ngayNhan)}
                      </small>
                    )}

                    {!item.daNhan &&
                      item.maNhanVienNhan ===
                        profile?.maNhanVien && (
                        <div className="kgm-actions">

                          <button
                            type="button"
                            className="kgm-button primary"
                            disabled={saving}
                            onClick={() => void action(
                              () => api.patch(
                                ROOT +
                                `/ban-giao/${item.maBanGiao}/nhan`
                              ),
                              "Đã xác nhận tiếp nhận."
                            )}
                          >
                            Xác nhận tiếp nhận
                          </button>

                        </div>
                      )}
                  </article>
                ))}

              </div>
            )}
          </>
        )}

        {/* ==========================================
            SỔ TAY NHÂN VIÊN
        ========================================== */}

        {tab === "so-tay" && (
          <SoTayNhanVienPage
            embedded
            requestedId={ref}
            refreshKey={revision}
          />
        )}
      </section>

      </main>
    </div>
  );
}