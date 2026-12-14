import {
  useEffect,
  useRef,
  useState,
} from "react";

import { useNavigate } from "react-router-dom";

import {
  HubConnectionBuilder,
  LogLevel,
} from "@microsoft/signalr";

import api from "../services/api";

import "./ThongBao.css";

// =========================================
// TYPES
// =========================================

type Props = {
  vaiTro: string;
};

type ThongBaoItem = {
  maThongBao: number;
  maChiNhanh: number;
  tenChiNhanh: string;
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
  | "refresh";

// =========================================
// ICON
// =========================================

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

// =========================================
// HELPERS
// =========================================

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
      return {
        icon: "warning",
        color: "orange",
      };

    case "VanDe":
    case "PhanAnh":
      return {
        icon: "warning",
        color: "orange",
      };

    default:
      return {
        icon: "bell",
        color: "green",
      };
  }
}

function timeAgo(value: string) {
  const seconds = Math.max(
    0,
    Math.floor(
      (Date.now() - new Date(value).getTime()) / 1000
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

  return new Date(value).toLocaleString(
    "vi-VN",
    {
      hour: "2-digit",
      minute: "2-digit",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      timeZone: "Asia/Ho_Chi_Minh",
    }
  );
}

function getRoute(
  item: ThongBaoItem,
  vaiTro: string
) {
  const owner = vaiTro === "ChuQuan";

  switch (item.loaiThongBao) {
    case "VanDe":
    case "PhanAnh":
      return owner
        ? "/doanh-thu"
        : "/van-de";

    case "BaoCao":
      return owner
        ? "/doanh-thu"
        : "/bao-cao-cuoi-ngay";

    case "TonKho":
      return owner
        ? "/du-bao-nguyen-lieu"
        : "/quan-ly-kho";

    case "KhenThuong":
    case "ViPham":
      return "/nhan-vien";

    case "ChamCong":
      return "/cham-cong";

    case "DuBaoNguyenLieu":
      return "/du-bao-nguyen-lieu";

    default:
      return "";
  }
}

// =========================================
// MAIN COMPONENT
// =========================================

export default function ThongBao({
  vaiTro,
}: Props) {
  const navigate = useNavigate();

  const rootRef = useRef<HTMLDivElement>(null);

  const mountedRef = useRef(false);

  const loadingRef = useRef(false);

  const refreshPending = useRef(false);

  const initializedRef = useRef(false);

  const seenIds = useRef(new Set<number>());

  const toastTimer = useRef<
    ReturnType<typeof setTimeout> | null
  >(null);

  const [open, setOpen] = useState(false);

  const [tab, setTab] = useState<
    "all" | "unread"
  >("all");

  const [items, setItems] =
    useState<ThongBaoItem[]>([]);

  const [count, setCount] = useState(0);

  const [total, setTotal] = useState(0);

  const [page, setPage] = useState(1);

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

  const allowed =
    vaiTro === "ChuQuan" ||
    vaiTro === "QuanLyChiNhanh";

  // =======================================
  // TOAST
  // =======================================

  function showToast(item: ThongBaoItem) {
    if (toastTimer.current) {
      clearTimeout(toastTimer.current);
    }

    setToast(item);

    toastTimer.current = setTimeout(() => {
      setToast(null);
    }, item.mucDo === "KhanCap" ? 10000 : 6000);
  }

  // =======================================
  // LOAD NOTIFICATIONS
  // =======================================

  async function loadNotifications(
    showLoading = false
  ) {
    if (loadingRef.current) {
      refreshPending.current = true;
      return;
    }

    loadingRef.current = true;

    if (showLoading) setLoading(true);

    try {
      const response =
        await api.get<ThongBaoResponse>(
          "/ThongBao",
          {
            params: {
              trang: 1,
              soLuong: 30,
            },
          }
        );

      if (!mountedRef.current) return;

      const data = response.data;

      const fresh = data.danhSach.filter(
        item =>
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
          item => item.mucDo === "KhanCap"
        );

        showToast(urgent || fresh[0]);
      }

      data.danhSach.forEach(item => {
        seenIds.current.add(
          item.maThongBao
        );
      });

      initializedRef.current = true;

      setItems(data.danhSach);

      setCount(data.soChuaDoc);

      setTotal(data.tongSo);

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

        if (refreshPending.current) {
          refreshPending.current = false;
          void loadNotifications();
        }
      }
    }
  }

  // =======================================
  // SIGNALR CONNECTION
  // =======================================

  useEffect(() => {
    if (!allowed) return;

    mountedRef.current = true;

    const connection =
      new HubConnectionBuilder()
        .withUrl("/hubs/thong-bao", {
          accessTokenFactory: () =>
            localStorage.getItem("token") || "",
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
        void loadNotifications();
      }
    );

    connection.onreconnecting(() => {
      if (!disposed)
        setConnected(false);
    });

    connection.onreconnected(() => {
      if (disposed) return;

      setConnected(true);

      void loadNotifications();
    });

    connection.onclose(() => {
      if (!disposed)
        setConnected(false);
    });

    async function connect() {
      if (
        disposed ||
        connection.state !== "Disconnected"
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
        if (!disposed)
          setConnected(false);
      }
    }

    void loadNotifications(true);

    void connect();

    // Dự phòng nếu SignalR bị mất kết nối.

    const interval = window.setInterval(() => {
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

      clearInterval(interval);

      if (toastTimer.current) {
        clearTimeout(toastTimer.current);
      }

      window.removeEventListener(
        "focus",
        onFocus
      );

      connection.off("ThongBaoMoi");

      void connection.stop();
    };

  }, [allowed]);

  // =======================================
  // CLOSE DROPDOWN
  // =======================================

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

  // =======================================
  // MARK AS READ
  // =======================================

  async function markRead(
    item: ThongBaoItem
  ) {
    if (item.daDoc) return;

    await api.patch(
      `/ThongBao/${item.maThongBao}/da-doc`
    );

    setItems(previous =>
      previous.map(n =>
        n.maThongBao === item.maThongBao
          ? { ...n, daDoc: true }
          : n
      )
    );

    setCount(previous =>
      Math.max(0, previous - 1)
    );
  }

  async function markAllRead() {
    if (saving || count === 0) return;

    try {
      setSaving(true);

      await api.patch(
        "/ThongBao/doc-tat-ca"
      );

      setToast(null);

      await loadNotifications();

    } catch {
      setError(
        "Không thể đánh dấu đã đọc."
      );

    } finally {
      setSaving(false);
    }
  }

  // =======================================
  // OPEN NOTIFICATION
  // =======================================

  async function openItem(
    item: ThongBaoItem
  ) {
    if (saving) return;

    try {
      setSaving(true);

      await markRead(item);

      setOpen(false);

      setToast(null);

      const route = getRoute(
        item,
        vaiTro
      );

      if (route) {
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

  // =======================================
  // LOAD MORE
  // =======================================

  async function loadMore() {
    if (loading || loadingRef.current) {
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
              soLuong: 30,
            },
          }
        );

      if (!mountedRef.current) return;

      const data = response.data;

      setItems(previous => {
        const map = new Map(
          previous.map(n => [
            n.maThongBao,
            n,
          ])
        );

        data.danhSach.forEach(n => {
          map.set(n.maThongBao, n);
        });

        return Array.from(map.values());
      });

      setPage(page + 1);

      setTotal(data.tongSo);

      setCount(data.soChuaDoc);

    } catch {
      setError(
        "Không tải được thông báo cũ hơn."
      );

    } finally {
      loadingRef.current = false;

      setLoading(false);

      if (refreshPending.current) {
        refreshPending.current = false;
        void loadNotifications();
      }
    }
  }

  if (!allowed) return null;

  const visibleItems = items.filter(
    item =>
      tab === "all" || !item.daDoc
  );

  // =======================================
  // RENDER
  // =======================================

  return (
    <div
      className="nt-root"
      ref={rootRef}
    >

      {/* BELL */}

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
            {count > 99 ? "99+" : count}
          </span>
        )}

      </button>

      {/* NOTIFICATION PANEL */}

      {open && (
        <section className="nt-panel">

          <header className="nt-header">

            <div>
              <small>
                RESTOREVENUE AI
              </small>

              <h2>Thông báo</h2>

              <p>
                Cập nhật hoạt động nhà hàng
              </p>
            </div>

            <button
              className="nt-icon-btn"
              aria-label="Đóng thông báo"
              onClick={() => setOpen(false)}
            >
              <Icon name="close" />
            </button>

          </header>

          {/* CONNECTION STATUS */}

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

          {/* FILTER */}

          <div className="nt-toolbar">

            <div className="nt-tabs">

              <button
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
                  <span>{count}</span>
                )}
              </button>

            </div>

            <button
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

          {/* NOTIFICATION LIST */}

          <div className="nt-list">

            {error && (
              <div className="nt-error">
                <p>{error}</p>

                <button
                  onClick={() =>
                    void loadNotifications(true)
                  }
                >
                  Thử lại
                </button>
              </div>
            )}

            {visibleItems.map(item => {
              const style = getStyle(item);

              return (
                <button
                  key={item.maThongBao}
                  disabled={saving}
                  className={
                    `nt-item ${
                      item.daDoc
                        ? "read"
                        : "unread"
                    } ${
                      item.mucDo === "KhanCap"
                        ? "urgent"
                        : ""
                    }`
                  }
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
                      name={style.icon}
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

                    <p>{item.noiDung}</p>

                    <div className="nt-meta">

                      <span>
                        {item.tenChiNhanh}
                      </span>

                      <span>
                        {timeAgo(item.ngayTao)}
                      </span>

                    </div>

                    {item.mucDo === "KhanCap" && (
                      <span className="nt-urgent-label">
                        Cần xử lý ngay
                      </span>
                    )}

                  </div>

                  <div className="nt-item-arrow">
                    <Icon
                      name="arrow"
                      size={16}
                    />
                  </div>

                </button>
              );
            })}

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
                      ? "Đã đọc hết thông báo"
                      : "Chưa có thông báo"}
                  </strong>

                  <p>
                    {tab === "unread"
                      ? "Bạn không có thông báo chưa đọc trong danh sách hiện tại."
                      : "Thông báo mới sẽ xuất hiện tại đây."}
                  </p>

                </div>
              )}

            {loading && (
              <div className="nt-loading">
                <span />
                Đang tải thông báo...
              </div>
            )}

            {items.length < total && (
              <button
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

            <button
              onClick={() =>
                void loadNotifications(true)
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

      {/* LIVE TOAST */}

      {toast && (
        <div
          className={
            `nt-toast ${
              toast.mucDo === "KhanCap"
                ? "urgent"
                : ""
            }`
          }
          role="status"
        >

          <div className={
            `nt-item-icon ${
              getStyle(toast).color
            }`
          }>
            <Icon
              name={getStyle(toast).icon}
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

            <p>{toast.noiDung}</p>

            <button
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
            className="nt-icon-btn"
            aria-label="Đóng popup"
            onClick={() => setToast(null)}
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