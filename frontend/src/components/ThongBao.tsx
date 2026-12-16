import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import { useNavigate } from "react-router-dom";

import {
  HubConnectionBuilder,
  HubConnectionState,
  LogLevel,
} from "@microsoft/signalr";

import api from "../services/api";
import "./ThongBao.css";

// =====================================================
// TYPES
// =====================================================

type Props = {
  vaiTro: string;
  variant?: "default" | "header" | "sidebar";
  onNavigate?: () => void;
};

type ThongBaoItem = {
  maThongBao: number;
  maChiNhanh: number | null;
  tenChiNhanh: string | null;
  loaiThongBao: string;
  tieuDe: string;
  noiDung: string;
  mucDo: string;
  maThamChieu: number | null;
  ngayTao: string;
  daDoc: boolean;
  ngayDoc: string | null;
};

type ThongBaoResponse = {
  soChuaDoc: number;
  tongSo: number;
  trang: number;
  soLuong: number;
  danhSach: ThongBaoItem[];
};

type IconName =
  | "bell"
  | "report"
  | "warning"
  | "gift"
  | "box"
  | "check"
  | "close"
  | "arrow"
  | "clock"
  | "refresh"
  | "calendar"
  | "book"
  | "handoff";

const PAGE_SIZE = 30;

// =====================================================
// ICON
// =====================================================

function Icon({
  name,
  size = 22,
}: {
  name: IconName;
  size?: number;
}) {
  const paths: Record<IconName, string> = {
    bell:
      "M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4",

    report:
      "M5 3h10l4 4v14H5ZM14 3v5h5M8 12h8M8 16h8",

    warning:
      "M12 3 2 21h20L12 3ZM12 9v5M12 17h.01",

    gift:
      "M3 8h18v5H3ZM5 13v8h14v-8M12 8v13M12 8C1 8 5 0 9 4ZM12 8c11 0 7-8 3-4Z",

    box:
      "M3 7 12 3l9 4v10l-9 4-9-4ZM3 7l9 5 9-5M12 12v9M7 5l10 5",

    check:
      "m3 12 4 4 10-10M12 16l9-9",

    close:
      "m6 6 12 12M18 6 6 18",

    arrow:
      "M4 12h16m-6-6 6 6-6 6",

    clock:
      "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 7v5l3 2",

    refresh:
      "M20 10a8 8 0 1 0-2 8M20 4v6h-6",

    calendar:
      "M4 5h16v16H4ZM8 3v4M16 3v4M4 10h16M8 15h2m4 0h2",

    book:
      "M4 4h13a3 3 0 0 1 3 3v13H7a3 3 0 0 1-3-3V4ZM7 20V7a3 3 0 0 1 3-3M9 9h8m-8 4h8",

    handoff:
      "M4 8h16m-4-4 4 4-4 4M20 16H4m4-4-4 4 4 4",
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

// =====================================================
// KIỂU THÔNG BÁO
// =====================================================

function getStyle(item: ThongBaoItem): {
  icon: IconName;
  color: string;
} {
  if (item.mucDo === "KhanCap") {
    return {
      icon: "warning",
      color: "red",
    };
  }

  switch (item.loaiThongBao) {
    case "TonKho":
    case "DuBaoNguyenLieu":
      return {
        icon: "box",
        color: "orange",
      };

    case "BaoCao":
      return {
        icon: "report",
        color: "blue",
      };

    case "KhenThuong":
      return {
        icon: "gift",
        color: "green",
      };

    case "ViPham":
    case "VanDe":
    case "PhanAnh":
      return {
        icon: "warning",
        color: "orange",
      };

    case "ChamCong":
    case "YeuCauGioCong":
      return {
        icon: "clock",
        color: "orange",
      };

    case "KetQuaGioCong":
      return {
        icon: "clock",
        color: "green",
      };

    case "LichLamViec":
      return {
        icon: "calendar",
        color: "blue",
      };

    case "SoTayNhanVien":
      return {
        icon: "book",
        color: "green",
      };

    case "BanGiaoCa":
      return {
        icon: "handoff",
        color: "blue",
      };

    default:
      return {
        icon: "bell",
        color: "green",
      };
  }
}

// =====================================================
// HIỂN THỊ THỜI GIAN
// =====================================================

function timeAgo(value: string) {
  if (!value) return "—";

  const date = new Date(
    /Z$|[+-]\d{2}:\d{2}$/.test(value)
      ? value
      : value + "Z"
  );

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  const seconds = Math.max(
    0,
    Math.floor(
      (Date.now() - date.getTime()) / 1000
    )
  );

  if (seconds < 60)
    return "Vừa xong";

  const minutes = Math.floor(seconds / 60);

  if (minutes < 60)
    return `${minutes} phút trước`;

  const hours = Math.floor(minutes / 60);

  if (hours < 24)
    return `${hours} giờ trước`;

  return date.toLocaleString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "Asia/Ho_Chi_Minh",
  });
}

// =====================================================
// ĐIỀU HƯỚNG KHÔNG GIAN NHÂN VIÊN
// =====================================================

function staffRoute(
  tab: string,
  maThamChieu?: number | null
) {
  const params = new URLSearchParams({
    tab,
  });

  if (
    maThamChieu != null &&
    maThamChieu > 0
  ) {
    params.set(
      "ref",
      String(maThamChieu)
    );
  }

  return `/khong-gian-nhan-vien?${params.toString()}`;
}

// =====================================================
// ĐIỀU HƯỚNG CHI TIẾT THÔNG BÁO
// =====================================================

function getRoute(
  item: ThongBaoItem,
  vaiTro: string
): string {
  const owner = vaiTro === "ChuQuan";

  const manager = vaiTro === "QuanLyChiNhanh";

  const employee = vaiTro === "NhanVien";

  const management = owner || manager;

  // -----------------------------------------------
  // THÔNG BÁO CÁ NHÂN
  // -----------------------------------------------

  switch (item.loaiThongBao) {
    case "LichLamViec":
      return owner
        ? staffRoute("thong-bao")
        : staffRoute(
            "lich",
            item.maThamChieu
          );

    case "SoTayNhanVien":
      return owner
        ? staffRoute("thong-bao")
        : staffRoute(
            "so-tay",
            item.maThamChieu
          );

    case "BanGiaoCa":
      return owner
        ? staffRoute("thong-bao")
        : staffRoute(
            "ban-giao",
            item.maThamChieu
          );

    case "YeuCauGioCong":
    case "KetQuaGioCong":
      return staffRoute(
        "gio-cong",
        item.maThamChieu
      );
  }

  // -----------------------------------------------
  // TRỢ LÝ NGUYÊN LIỆU AI
  // -----------------------------------------------

  if (
    item.loaiThongBao === "TonKho" ||
    item.loaiThongBao === "DuBaoNguyenLieu"
  ) {
    if (!management) {
      return staffRoute("thong-bao");
    }

    const params = new URLSearchParams();

    if (
      item.maChiNhanh != null &&
      item.maChiNhanh > 0
    ) {
      params.set(
        "maChiNhanh",
        String(item.maChiNhanh)
      );
    }

    if (
      item.loaiThongBao === "DuBaoNguyenLieu" &&
      item.maThamChieu != null &&
      item.maThamChieu > 0
    ) {
      params.set(
        "maNguyenLieu",
        String(item.maThamChieu)
      );
    }

    const query = params.toString();

    return query
      ? `/du-bao-nguyen-lieu?${query}`
      : "/du-bao-nguyen-lieu";
  }

  // -----------------------------------------------
  // THÔNG BÁO CŨ
  // -----------------------------------------------

  switch (item.loaiThongBao) {
    case "VanDe":
    case "PhanAnh":
      return owner
        ? "/doanh-thu"
        : "/van-de";

    case "BaoCao":
      if (owner) return "/doanh-thu";

      if (manager) return "/bao-cao-cuoi-ngay";

      return staffRoute("thong-bao");

    case "KhenThuong":
    case "ViPham":
      return employee
        ? staffRoute("thong-bao")
        : "/nhan-vien";

    case "ChamCong":
      return "/cham-cong";

    default:
      return employee
        ? staffRoute("thong-bao")
        : "";
  }
}

// =====================================================
// MAIN COMPONENT
// =====================================================

export default function ThongBao({
  vaiTro,
  variant = "default",
  onNavigate,
}: Props) {
  const navigate = useNavigate();

  const rootRef =
    useRef<HTMLDivElement>(null);

  const mountedRef = useRef(false);

  const loadingRef = useRef(false);

  const refreshPending = useRef(false);

  const initializedRef = useRef(false);

  const seenIds =
    useRef(new Set<number>());

  const toastTimer = useRef<
    ReturnType<typeof setTimeout> | null
  >(null);

  const [open, setOpen] = useState(false);

  const [tab, setTab] = useState<
    "all" | "unread"
  >("all");

  const [items, setItems] =
    useState<ThongBaoItem[]>([]);

  const [count, setCount] =
    useState(0);

  const [total, setTotal] =
    useState(0);

  const [page, setPage] =
    useState(1);

  const [loading, setLoading] =
    useState(false);

  const [saving, setSaving] =
    useState(false);

  const [connected, setConnected] =
    useState(false);

  const [error, setError] =
    useState("");

  const [toast, setToast] =
    useState<ThongBaoItem | null>(null);

  // =====================================================
  // PHÂN QUYỀN
  // =====================================================

  const allowed =
    vaiTro === "ChuQuan" ||
    vaiTro === "QuanLyChiNhanh" ||
    vaiTro === "NhanVien";

  // =====================================================
  // THÔNG BÁO POPUP
  // =====================================================

  const showToast = useCallback(
    (item: ThongBaoItem) => {
      if (toastTimer.current) {
        clearTimeout(
          toastTimer.current
        );
      }

      setToast(item);

      toastTimer.current = setTimeout(
        () => {
          setToast(null);
        },
        item.mucDo === "KhanCap"
          ? 10000
          : 6000
      );
    },
    []
  );

  // =====================================================
  // TẢI THÔNG BÁO
  // =====================================================

  const loadNotifications = useCallback(
    async function load(showLoading = false) {
      if (loadingRef.current) {
        refreshPending.current = true;
        return;
      }

      loadingRef.current = true;

      if (showLoading) {
        setLoading(true);
      }

      try {
        const response =
          await api.get<ThongBaoResponse>(
            "/ThongBao",
            {
              params: {
                trang: 1,
                soLuong: PAGE_SIZE,
              },
            }
          );

        if (!mountedRef.current) {
          return;
        }

        const data = response.data;

        const danhSach =
          data.danhSach || [];

        const fresh = danhSach.filter(
          (item) =>
            !item.daDoc &&
            !seenIds.current.has(
              item.maThongBao
            )
        );

        if (
          initializedRef.current &&
          fresh.length > 0
        ) {
          const urgent = fresh.find(
            (item) =>
              item.mucDo === "KhanCap"
          );

          showToast(
            urgent || fresh[0]
          );
        }

        danhSach.forEach((item) => {
          seenIds.current.add(
            item.maThongBao
          );
        });

        initializedRef.current = true;

        setItems(danhSach);

        setCount(
          data.soChuaDoc || 0
        );

        setTotal(
          data.tongSo || 0
        );

        setPage(1);

        setError("");

      } catch {
        if (mountedRef.current) {
          setError(
            "Không thể tải thông báo. Hãy thử lại."
          );
        }
      } finally {
        loadingRef.current = false;

        if (mountedRef.current) {
          setLoading(false);

          if (
            refreshPending.current
          ) {
            refreshPending.current = false;

            void load();
          }
        }
      }
    },
    [showToast]
  );

  // =====================================================
  // SIGNALR REALTIME
  // =====================================================

  useEffect(() => {
    if (!allowed) return;

    mountedRef.current = true;

    initializedRef.current = false;

    seenIds.current.clear();

    setConnected(false);

    const connection =
      new HubConnectionBuilder()
        .withUrl("/hubs/thong-bao", {
          accessTokenFactory: () =>
            localStorage.getItem(
              "token"
            ) || "",
        })
        .withAutomaticReconnect([
          0,
          2000,
          5000,
          10000,
          30000,
        ])
        .configureLogging(
          LogLevel.Warning
        )
        .build();

    let disposed = false;

    connection.on(
      "ThongBaoMoi",
      () => {
        if (!disposed) {
          void loadNotifications();
        }
      }
    );

    connection.onreconnecting(
      () => {
        if (!disposed) {
          setConnected(false);
        }
      }
    );

    connection.onreconnected(
      () => {
        if (disposed) return;

        setConnected(true);

        void loadNotifications();
      }
    );

    connection.onclose(() => {
      if (!disposed) {
        setConnected(false);
      }
    });

    async function connect() {
      if (
        disposed ||
        connection.state !==
          HubConnectionState.Disconnected
      ) {
        return;
      }

      try {
        await connection.start();

        if (!disposed) {
          setConnected(true);

          void loadNotifications();
        }
      } catch {
        if (!disposed) {
          setConnected(false);
        }
      }
    }

    // Trì hoãn kết nối để giảm lỗi khi
    // React StrictMode mount lại component.

    const startTimer =
      window.setTimeout(() => {
        void loadNotifications(true);

        void connect();
      }, 100);

    const interval =
      window.setInterval(() => {
        void connect();

        void loadNotifications();
      }, 30000);

    function onFocus() {
      void connect();

      void loadNotifications();
    }

    window.addEventListener(
      "focus",
      onFocus
    );

    return () => {
      disposed = true;

      mountedRef.current = false;

      window.clearTimeout(startTimer);

      window.clearInterval(interval);

      refreshPending.current = false;

      if (toastTimer.current) {
        clearTimeout(
          toastTimer.current
        );
      }

      window.removeEventListener(
        "focus",
        onFocus
      );

      connection.off("ThongBaoMoi");

      void connection
        .stop()
        .catch(() => undefined);
    };
  }, [
    allowed,
    vaiTro,
    loadNotifications,
  ]);

  // =====================================================
  // ĐÓNG DROPDOWN
  // =====================================================

  useEffect(() => {
    if (!open) return;

    function handleOutside(
      e: MouseEvent
    ) {
      if (
        rootRef.current &&
        !rootRef.current.contains(
          e.target as Node
        )
      ) {
        setOpen(false);
      }
    }

    function handleEscape(
      e: KeyboardEvent
    ) {
      if (e.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener(
      "mousedown",
      handleOutside
    );

    document.addEventListener(
      "keydown",
      handleEscape
    );

    return () => {
      document.removeEventListener(
        "mousedown",
        handleOutside
      );

      document.removeEventListener(
        "keydown",
        handleEscape
      );
    };
  }, [open]);

  // =====================================================
  // ĐÁNH DẤU ĐÃ ĐỌC
  // =====================================================

  async function markRead(
    item: ThongBaoItem
  ) {
    if (item.daDoc) return;

    await api.patch(
      `/ThongBao/${item.maThongBao}/da-doc`
    );

    setItems((previous) =>
      previous.map((n) =>
        n.maThongBao ===
        item.maThongBao
          ? {
              ...n,
              daDoc: true,
              ngayDoc:
                new Date().toISOString(),
            }
          : n
      )
    );

    setCount((previous) =>
      Math.max(
        0,
        previous - 1
      )
    );
  }

  // =====================================================
  // ĐỌC TẤT CẢ
  // =====================================================

  async function markAllRead() {
    if (
      saving ||
      count === 0
    ) {
      return;
    }

    try {
      setSaving(true);

      await api.patch(
        "/ThongBao/doc-tat-ca"
      );

      setToast(null);

      setCount(0);

      setItems((previous) =>
        previous.map((item) => ({
          ...item,
          daDoc: true,
          ngayDoc:
            item.ngayDoc ||
            new Date().toISOString(),
        }))
      );

      await loadNotifications();

    } catch {
      setError(
        "Không thể đánh dấu đã đọc."
      );
    } finally {
      setSaving(false);
    }
  }

  // =====================================================
  // MỞ THÔNG BÁO
  // =====================================================

  async function openItem(
    item: ThongBaoItem
  ) {
    if (saving) return;

    try {
      setSaving(true);

      await markRead(item);

      setToast(null);

      const route = getRoute(
        item,
        vaiTro
      );

      if (route) {
        setOpen(false);

        onNavigate?.();
        navigate(route, {
          state: {
            maChiNhanh:
              item.maChiNhanh,

            maThamChieu:
              item.maThamChieu,

            loaiThongBao:
              item.loaiThongBao,
          },
        });
      }

    } catch {
      setError(
        "Không thể mở thông báo."
      );
    } finally {
      setSaving(false);
    }
  }

  // =====================================================
  // TẢI THÊM THÔNG BÁO CŨ
  // =====================================================

  async function loadMore() {
    if (
      loading ||
      loadingRef.current
    ) {
      return;
    }

    loadingRef.current = true;

    setLoading(true);

    try {
      const response =
        await api.get<ThongBaoResponse>(
          "/ThongBao",
          {
            params: {
              trang: page + 1,
              soLuong: PAGE_SIZE,
            },
          }
        );

      if (!mountedRef.current) {
        return;
      }

      const data =
        response.data;

      const danhSach =
        data.danhSach || [];

      danhSach.forEach((item) => {
        seenIds.current.add(
          item.maThongBao
        );
      });

      setItems((previous) => {
        const map = new Map(
          previous.map((n) => [
            n.maThongBao,
            n,
          ])
        );

        danhSach.forEach((n) => {
          map.set(
            n.maThongBao,
            n
          );
        });

        return Array.from(
          map.values()
        );
      });

      setPage((previous) =>
        previous + 1
      );

      setTotal(data.tongSo);

      setCount(data.soChuaDoc);

      setError("");

    } catch {
      if (mountedRef.current) {
        setError(
          "Không tải được thông báo cũ hơn."
        );
      }
    } finally {
      loadingRef.current = false;

      if (mountedRef.current) {
        setLoading(false);

        if (
          refreshPending.current
        ) {
          refreshPending.current = false;

          void loadNotifications();
        }
      }
    }
  }

  // =====================================================
  // RENDER
  // =====================================================

  if (!allowed) {
    return null;
  }

  const visibleItems = items.filter(
    (item) =>
      tab === "all" ||
      !item.daDoc
  );

  const employee =
    vaiTro === "NhanVien";

  return (
    <div
      className={variant === "sidebar" ? "nt-root nt-sidebar" : "nt-root"}
      ref={rootRef}
    >

      {/* NÚT CHUÔNG */}

      <button
        type="button"
        className={`nt-bell ${
          open ? "active" : ""
        }`}
        aria-label={
          `Thông báo, ${count} chưa đọc`
        }
        aria-expanded={open}
        onClick={() => {
          setOpen(!open);

          if (!open) {
            void loadNotifications();
          }
        }}
      >
        <Icon
          name="bell"
          size={24}
        />

        {count > 0 && (
          <span className="nt-badge">
            {count > 99
              ? "99+"
              : count}
          </span>
        )}
      </button>

      {/* KHUNG THÔNG BÁO */}

      {open && (
        <section className="nt-panel">

          {/* HEADER */}

          <header className="nt-header">
            <div>
              <small>
                RESTOREVENUE AI
              </small>

              <h2>
                {employee
                  ? "Thông báo cá nhân"
                  : "Thông báo"}
              </h2>

              <p>
                {employee
                  ? "Lịch làm việc và cập nhật dành cho bạn"
                  : "Cập nhật hoạt động nhà hàng"}
              </p>
            </div>

            <button
              type="button"
              className="nt-icon-btn"
              aria-label="Đóng thông báo"
              onClick={() =>
                setOpen(false)
              }
            >
              <Icon name="close" />
            </button>
          </header>

          {/* KẾT NỐI */}

          <div className="nt-connection">
            <span
              className={
                connected
                  ? "online"
                  : "offline"
              }
            />

            {connected
              ? "Đang cập nhật trực tiếp"
              : "Cập nhật định kỳ"}
          </div>

          {/* BỘ LỌC */}

          <div className="nt-toolbar">

            <div className="nt-tabs">

              <button
                type="button"
                className={
                  tab === "all"
                    ? "active"
                    : ""
                }
                onClick={() =>
                  setTab("all")
                }
              >
                Tất cả
              </button>

              <button
                type="button"
                className={
                  tab === "unread"
                    ? "active"
                    : ""
                }
                onClick={() =>
                  setTab("unread")
                }
              >
                Chưa đọc

                {count > 0 && (
                  <span>
                    {count}
                  </span>
                )}
              </button>

            </div>

            <button
              type="button"
              className="nt-read-all"
              disabled={
                saving ||
                count === 0
              }
              onClick={() =>
                void markAllRead()
              }
            >
              <Icon
                name="check"
                size={17}
              />

              Đọc tất cả
            </button>

          </div>

          {/* DANH SÁCH */}

          <div className="nt-list">

            {error && (
              <div className="nt-error">
                <p>{error}</p>

                <button
                  type="button"
                  onClick={() =>
                    void loadNotifications(
                      true
                    )
                  }
                >
                  Thử lại
                </button>
              </div>
            )}

            {visibleItems.map(
              (item) => {
                const style =
                  getStyle(item);

                const hasRoute =
                  Boolean(
                    getRoute(
                      item,
                      vaiTro
                    )
                  );

                return (
                  <button
                    type="button"
                    key={
                      item.maThongBao
                    }
                    disabled={saving}
                    className={`nt-item ${
                      item.daDoc
                        ? "read"
                        : "unread"
                    } ${
                      item.mucDo ===
                      "KhanCap"
                        ? "urgent"
                        : ""
                    }`}
                    onClick={() =>
                      void openItem(item)
                    }
                  >

                    <div
                      className={
                        `nt-item-icon ${style.color}`
                      }
                    >
                      <Icon
                        name={
                          style.icon
                        }
                      />
                    </div>

                    <div className="nt-content">

                      <div className="nt-item-title">
                        <strong>
                          {item.tieuDe}
                        </strong>

                        {!item.daDoc && (
                          <span className="nt-dot" />
                        )}
                      </div>

                      <p>
                        {item.noiDung}
                      </p>

                      <div className="nt-meta">

                        {item.tenChiNhanh && (
                          <span>
                            {item.tenChiNhanh}
                          </span>
                        )}

                        <span>
                          {timeAgo(
                            item.ngayTao
                          )}
                        </span>

                      </div>

                      {item.mucDo ===
                        "KhanCap" && (
                        <span className="nt-urgent-label">
                          Cần xử lý ngay
                        </span>
                      )}

                    </div>

                    {hasRoute && (
                      <div className="nt-item-arrow">
                        <Icon
                          name="arrow"
                          size={16}
                        />
                      </div>
                    )}

                  </button>
                );
              }
            )}

            {/* EMPTY STATE */}

            {!visibleItems.length &&
              !loading &&
              !error && (
                <div className="nt-empty">

                  <div className="nt-empty-icon">
                    <Icon
                      name="bell"
                      size={35}
                    />
                  </div>

                  <strong>
                    {tab === "unread"
                      ? count === 0
                        ? "Đã đọc hết thông báo"
                        : "Không có thông báo chưa đọc trong danh sách này"
                      : "Chưa có thông báo"}
                  </strong>

                  <p>
                    {tab === "unread"
                      ? count > 0
                        ? "Bạn có thể tải thêm thông báo cũ hơn."
                        : "Bạn đã đọc tất cả thông báo."
                      : "Thông báo mới sẽ xuất hiện tại đây."}
                  </p>

                </div>
              )}

            {/* LOADING */}

            {loading && (
              <div className="nt-loading">
                <span />

                Đang tải thông báo...
              </div>
            )}

            {/* LOAD MORE */}

            {items.length < total && (
              <button
                type="button"
                className="nt-more"
                disabled={loading}
                onClick={() =>
                  void loadMore()
                }
              >
                Xem thông báo cũ hơn
              </button>
            )}

          </div>

          {/* FOOTER */}

          <footer className="nt-footer">

            <span>
              {total} thông báo
            </span>

            {employee && (
              <button
                type="button"
                onClick={() => {
                  setOpen(false);

                  onNavigate?.();
                  navigate(
                    "/khong-gian-nhan-vien?tab=thong-bao"
                  );
                }}
              >
                Xem toàn bộ
              </button>
            )}

            <button
              type="button"
              onClick={() =>
                void loadNotifications(
                  true
                )
              }
            >
              <Icon
                name="refresh"
                size={15}
              />

              Làm mới
            </button>

          </footer>

        </section>
      )}

      {/* POPUP THÔNG BÁO MỚI */}

      {toast && (
        <div
          className={`nt-toast ${
            toast.mucDo === "KhanCap"
              ? "urgent"
              : ""
          }`}
          role="status"
        >

          <div
            className={
              `nt-item-icon ${getStyle(toast).color}`
            }
          >
            <Icon
              name={
                getStyle(toast).icon
              }
              size={25}
            />
          </div>

          <div className="nt-toast-content">

            <small>
              THÔNG BÁO MỚI
            </small>

            <strong>
              {toast.tieuDe}
            </strong>

            <p>
              {toast.noiDung}
            </p>

            <button
              type="button"
              disabled={saving}
              onClick={() =>
                void openItem(toast)
              }
            >
              Xem chi tiết

              <Icon
                name="arrow"
                size={15}
              />
            </button>

          </div>

          <button
            type="button"
            className="nt-icon-btn"
            aria-label="Đóng popup"
            onClick={() =>
              setToast(null)
            }
          >
            <Icon
              name="close"
              size={18}
            />
          </button>

          <div className="nt-toast-progress" />

        </div>
      )}

    </div>
  );
}