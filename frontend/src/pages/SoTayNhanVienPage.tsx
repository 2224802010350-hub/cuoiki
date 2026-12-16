import { useEffect, useState, type FormEvent } from "react";
import axios from "axios";
import api from "../services/api";
import SoTayTheoDoi from "./SoTayTheoDoi";
import "./SoTayNhanVienPage.css";

const ROOT = "/SoTayNhanVien";

type BaiViet = {
  maBai: number;
  maChiNhanh: number | null;
  tieuDe: string;
  noiDung: string;
  danhMuc: string;
  khuVuc: string;
  trangThai: boolean;
  ngayTao: string;
  ngayCapNhat: string | null;
  phienBan: number;
  daDoc: boolean;
  ngayDoc: string | null;
};

type Response = {
  coQuyenChinhSua: boolean;
  danhMucs: string[];
  khuVucs: string[];
  danhSach: BaiViet[];
};

type Draft = {
  tieuDe: string;
  noiDung: string;
  danhMuc: string;
  khuVuc: string;
  trangThai: boolean;
};

type Props = {
  embedded?: boolean;
  requestedId?: number;
  refreshKey?: number;
};

const EMPTY: Draft = {
  tieuDe: "",
  noiDung: "",
  danhMuc: "Nội quy chung",
  khuVuc: "Tất cả",
  trangThai: false,
};

const ICONS: Record<string, string> = {
  "Nội quy chung": "clipboard",
  "Quy trình làm việc": "checklist",
  "Phúc lợi": "gift",
  "Khen thưởng và kỷ luật": "award",
  "Đào tạo kỹ năng": "training",
  "An toàn và PCCC": "shield",
};

const PATHS: Record<string, string> = {
  clipboard: "M8 4h8v4H8zM8 6H5v15h14V6h-3M8 12h8M8 16h8",
  checklist: "M9 6h12M9 12h12M9 18h12M3 6l1 1 2-2M3 12l1 1 2-2M3 18l1 1 2-2",
  gift: "M3 8h18v4H3zM5 12h14v9H5zM12 8v13M12 8C2 8 7 0 12 8c5-8 10 0 0 0z",
  award: "M12 3a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM8 14l-1 7 5-3 5 3-1-7",
  training: "m2 9 10-5 10 5-10 5-10-5zM6 11v6c4 4 8 4 12 0v-6M22 9v7",
  shield: "M12 3l9 4v5c0 5-4 8-9 10-5-2-9-5-9-10V7zM8 12l3 3 5-6",
  book: "M4 4h13a3 3 0 0 1 3 3v13H7a3 3 0 0 1-3-3zM8 4v16M11 9h6M11 13h6",
  search: "M10 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM15 15l6 6",
  plus: "M12 5v14M5 12h14",
  edit: "M4 16l12-12 4 4L8 20H4zM14 6l4 4",
  refresh: "M20 10a8 8 0 1 0-1 7M20 4v6h-6",
  arrow: "m9 6 6 6-6 6",
  close: "m6 6 12 12M18 6 6 18",
};

function Icon({ name, size = 22 }: {
  name: string;
  size?: number;
}) {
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
      <path d={PATHS[name] || PATHS.book} />
    </svg>
  );
}

function fold(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d");
}

function formatDate(value: string) {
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
    const data = error.response?.data;

    if (typeof data?.message === "string") {
      return data.message;
    }

    if (error.response?.status === 403) {
      return "Tài khoản không có quyền thực hiện thao tác này.";
    }

    if (error.response?.status === 401) {
      return "Phiên đăng nhập đã hết hạn.";
    }

    if (error.response?.status === 404) {
      return "Không tìm thấy API hoặc nội dung sổ tay.";
    }

    if (data?.errors) {
      return Object.values(data.errors).flat().join(" ");
    }

    if (error.response) {
      return `Lỗi API: ${error.response.status}.`;
    }
  }

  return "Không thể kết nối máy chủ. Vui lòng thử lại.";
}

export default function SoTayNhanVienPage({
  embedded = false,
  requestedId,
  refreshKey = 0,
}: Props) {
  const [data, setData] = useState<Response | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [revision, setRevision] = useState(0);

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [area, setArea] = useState("");
  const [status, setStatus] = useState("");

  const [openId, setOpenId] =
    useState<number | null>(requestedId ?? null);

  const [draft, setDraft] = useState<Draft | null>(null);
  const [editId, setEditId] = useState<number | null>(null);

  // Quyền trả về từ backend.
  const owner = data?.coQuyenChinhSua === true;

  const articles = data?.danhSach ?? [];
  const categories = data?.danhMucs ?? [];
  const areas = data?.khuVucs ?? [];

  useEffect(() => {
    const controller = new AbortController();

    setLoading(true);
    setError("");

    api.get<Response>(ROOT, {
      signal: controller.signal,
    })
      .then(response => {
        if (!controller.signal.aborted) {
          setData(response.data);
        }
      })
      .catch(err => {
        if (!controller.signal.aborted) {
          setData(null);
          setError(errorText(err));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [revision, refreshKey]);

  useEffect(() => {
    setSearch("");
    setCategory("");
    setArea("");
    setStatus("");
    setOpenId(requestedId ?? null);
  }, [requestedId]);

  const query = fold(search.trim());

  const filtered = articles.filter(item =>
    (owner || item.trangThai) &&
    (!category || item.danhMuc === category) &&
    (!area || item.khuVuc === area) &&
    (!owner || !status ||
      item.trangThai === (status === "published")) &&
    fold(
      `${item.tieuDe} ${item.noiDung} ${item.danhMuc} ${item.khuVuc}`
    ).includes(query)
  );

  const published = articles.filter(x => x.trangThai).length;

  function reload() {
    setRevision(v => v + 1);
  }

  function startCreate() {
    if (!owner) return;

    setEditId(null);
    setDraft({
      ...EMPTY,
      danhMuc: categories[0] || EMPTY.danhMuc,
      khuVuc: areas[0] || EMPTY.khuVuc,
    });

    setError("");
    setMessage("");
  }

  function startEdit(item: BaiViet) {
    if (!owner) return;

    setEditId(item.maBai);
    setDraft({
      tieuDe: item.tieuDe,
      noiDung: item.noiDung,
      danhMuc: item.danhMuc,
      khuVuc: item.khuVuc,
      trangThai: item.trangThai,
    });

    setError("");
    setMessage("");
  }

  function closeEditor() {
    if (saving) return;
    setDraft(null);
    setEditId(null);
  }

  async function saveArticle(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!owner || !draft || saving) return;

    const payload = {
      ...draft,
      tieuDe: draft.tieuDe.trim(),
      noiDung: draft.noiDung.trim(),
    };

    if (!payload.tieuDe || !payload.noiDung) {
      setError("Vui lòng nhập tiêu đề và nội dung.");
      return;
    }

    setSaving(true);
    setError("");
    setMessage("");

    try {
      if (editId !== null) {
        await api.put(`${ROOT}/${editId}`, payload);
      } else {
        await api.post(ROOT, payload);
      }

      setMessage(payload.trangThai
        ? "Đã lưu và công bố nội dung."
        : "Đã lưu nội dung chưa công bố.");

      setDraft(null);
      setEditId(null);
      reload();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setSaving(false);
    }
  }

  async function changeStatus(item: BaiViet) {
    if (!owner || saving) return;

    if (!window.confirm(
      item.trangThai
        ? "Ẩn bài viết này khỏi sổ tay nhân viên?"
        : "Công bố bài viết này?"
    )) return;

    setSaving(true);
    setError("");
    setMessage("");

    try {
      await api.patch(
        `${ROOT}/${item.maBai}/trang-thai`,
        { trangThai: !item.trangThai }
      );

      setMessage(item.trangThai
        ? "Đã ẩn bài viết."
        : "Đã công bố bài viết.");

      reload();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className={`stnv ${embedded ? "stnv-embedded" : "stnv-page"}`}>

      {!embedded && (
        <header className="stnv-hero">
          <div className="stnv-hero-text">
            <div className="stnv-brand">BÚN ĐẬU HÀ NỘI PHỐ</div>
            <h1>
              {owner ? "Nội quy & đào tạo" : "Sổ tay nhân viên"}
            </h1>
            <p>
              {owner
                ? "Quản lý quy trình, chính sách và tài liệu đào tạo toàn hệ thống."
                : "Tìm hiểu nội quy, quy trình làm việc và phát triển kỹ năng."}
            </p>
          </div>
          <div className="stnv-hero-image" aria-hidden="true" />
        </header>
      )}

      <div className="stnv-content">

        {owner && (
          <div className="stnv-summary">
            <div>
              <span>Tổng nội dung</span>
              <strong>{articles.length}</strong>
            </div>
            <div>
              <span>Đã công bố</span>
              <strong>{published}</strong>
            </div>
            <div>
              <span>Chưa công bố</span>
              <strong>{articles.length - published}</strong>
            </div>
          </div>
        )}

        <section className="stnv-library">

          <div className="stnv-section-head">
            <div>
              <h2>{owner ? "Quản lý nội dung" : "Thư viện tài liệu"}</h2>
              <p>
                {owner
                  ? "Nội dung công bố sẽ xuất hiện trong sổ tay."
                  : "Chọn chủ đề hoặc khu vực để tìm tài liệu."}
              </p>
            </div>

            <div className="stnv-actions">
              <button
                type="button"
                className="stnv-button"
                disabled={loading || saving}
                onClick={reload}
              >
                <Icon name="refresh" size={17} />
                Làm mới
              </button>

              {owner && (
                <button
                  type="button"
                  className="stnv-button primary"
                  disabled={saving || loading}
                  onClick={startCreate}
                >
                  <Icon name="plus" size={18} />
                  Thêm nội dung
                </button>
              )}
            </div>
          </div>

          {error && (
            <div className="stnv-alert error" role="alert">
              {error}
            </div>
          )}

          {message && (
            <div className="stnv-alert success" role="status">
              {message}
            </div>
          )}

          {owner && draft && (
            <form className="stnv-editor" onSubmit={saveArticle}>

              <div className="stnv-section-head">
                <h2>
                  {editId === null ? "Tạo nội dung mới" : "Chỉnh sửa nội dung"}
                </h2>
                <button
                  type="button"
                  className="stnv-button"
                  onClick={closeEditor}
                  disabled={saving}
                >
                  <Icon name="close" size={18} />
                  Đóng
                </button>
              </div>

              <fieldset disabled={saving}>
                <div className="stnv-form-grid">

                  <label className="wide">
                    Tiêu đề
                    <input
                      required
                      maxLength={150}
                      value={draft.tieuDe}
                      onChange={e => setDraft(d => d && ({
                        ...d, tieuDe: e.target.value,
                      }))}
                      placeholder="Nhập tiêu đề bài viết"
                    />
                  </label>

                  <label>
                    Danh mục
                    <select
                      value={draft.danhMuc}
                      onChange={e => setDraft(d => d && ({
                        ...d, danhMuc: e.target.value,
                      }))}
                    >
                      {categories.map(x => (
                        <option key={x} value={x}>{x}</option>
                      ))}
                    </select>
                  </label>

                  <label>
                    Khu vực làm việc
                    <select
                      value={draft.khuVuc}
                      onChange={e => setDraft(d => d && ({
                        ...d, khuVuc: e.target.value,
                      }))}
                    >
                      {areas.map(x => (
                        <option key={x} value={x}>{x}</option>
                      ))}
                    </select>
                  </label>

                  <label className="wide">
                    Nội dung chi tiết
                    <textarea
                      required
                      rows={10}
                      maxLength={12000}
                      value={draft.noiDung}
                      onChange={e => setDraft(d => d && ({
                        ...d, noiDung: e.target.value,
                      }))}
                      placeholder="Nhập nội quy hoặc tài liệu hướng dẫn..."
                    />
                    <small className="stnv-counter">
                      {draft.noiDung.length}/12000 ký tự
                    </small>
                  </label>

                  <label className="wide">
                    Trạng thái
                    <select
                      value={draft.trangThai ? "publish" : "draft"}
                      onChange={e => setDraft(d => d && ({
                        ...d, trangThai: e.target.value === "publish",
                      }))}
                    >
                      <option value="draft">Chưa công bố</option>
                      <option value="publish">Công bố cho nhân viên</option>
                    </select>
                  </label>

                </div>
              </fieldset>

              <div className="stnv-actions editor-actions">
                <button
                  className="stnv-button"
                  type="button"
                  onClick={closeEditor}
                  disabled={saving}
                >
                  Hủy
                </button>
                <button
                  className="stnv-button primary"
                  type="submit"
                  disabled={saving}
                >
                  {saving
                    ? "Đang lưu..."
                    : draft.trangThai ? "Lưu và công bố" : "Lưu nội dung"}
                </button>
              </div>

            </form>
          )}

          <div className="stnv-categories">
            <button
              type="button"
              className={`stnv-category ${category === "" ? "active" : ""}`}
              onClick={() => setCategory("")}
            >
              <Icon name="book" size={23} />
              <span>Tất cả nội dung</span>
              <small>{articles.length} bài</small>
            </button>

            {categories.map(item => (
              <button
                key={item}
                type="button"
                className={`stnv-category ${category === item ? "active" : ""}`}
                onClick={() => setCategory(category === item ? "" : item)}
              >
                <Icon name={ICONS[item] || "book"} size={23} />
                <span>{item}</span>
                <small>
                  {articles.filter(x => x.danhMuc === item).length} bài
                </small>
              </button>
            ))}
          </div>

          <div className="stnv-toolbar">
            <label className="stnv-search">
              <Icon name="search" size={19} />
              <input
                aria-label="Tìm kiếm tài liệu"
                placeholder="Tìm nội quy, quy trình, kỹ năng..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </label>

            <select
              aria-label="Lọc khu vực làm việc"
              value={area}
              onChange={e => setArea(e.target.value)}
            >
              <option value="">Mọi khu vực</option>
              {areas.map(x => (
                <option key={x} value={x}>{x}</option>
              ))}
            </select>

            {owner && (
              <select
                aria-label="Lọc trạng thái"
                value={status}
                onChange={e => setStatus(e.target.value)}
              >
                <option value="">Mọi trạng thái</option>
                <option value="published">Đã công bố</option>
                <option value="draft">Chưa công bố</option>
              </select>
            )}
          </div>

          {!loading && requestedId &&
            !articles.some(x => x.maBai === requestedId) && (
              <div className="stnv-alert">
                Nội dung được liên kết hiện không còn khả dụng.
              </div>
            )}

          {loading ? (
            <div className="stnv-empty">
              Đang tải tài liệu...
            </div>
          ) : filtered.length === 0 ? (
            <div className="stnv-empty">
              <Icon name="book" size={42} />
              <strong>Không có tài liệu phù hợp</strong>
              <span>
                {owner
                  ? "Bạn có thể tạo hoặc điều chỉnh bộ lọc."
                  : "Thử thay đổi từ khóa hoặc chọn danh mục khác."}
              </span>
            </div>
          ) : (
            <div className="stnv-list">
              {filtered.map(item => (
                <article
                  className={`stnv-article ${openId === item.maBai ? "expanded" : ""}`}
                  key={item.maBai}
                >
                  <button
                    type="button"
                    className="stnv-article-head"
                    aria-expanded={openId === item.maBai}
                    onClick={() => setOpenId(
                      openId === item.maBai ? null : item.maBai
                    )}
                  >
                    <div className="stnv-article-icon">
                      <Icon name={ICONS[item.danhMuc] || "book"} size={25} />
                    </div>

                    <div className="stnv-article-title">
                      <div className="stnv-tags">
                        <span>{item.danhMuc}</span>
                        <span>{item.khuVuc}</span>
                      </div>
                      <h3>{item.tieuDe}</h3>
                      <small>
                        Cập nhật {formatDate(item.ngayCapNhat || item.ngayTao)}
                      </small>
                    </div>

                    {owner && (
                      <span className={`stnv-status ${item.trangThai ? "published" : "draft"}`}>
                        {item.trangThai ? "Đã công bố" : "Chưa công bố"}
                      </span>
                    )}

                    {!owner && (
                      <span
                        className={`stnv-status ${item.daDoc ? "published" : "draft"}`}
                      >
                        {item.daDoc ? "Đã đọc" : "Chưa đọc"}
                      </span>
                    )}

                    <div className="stnv-chevron">
                      <Icon name="arrow" size={20} />
                    </div>
                  </button>

                  {openId === item.maBai && (
                    <div className="stnv-article-body">
                      <div className="stnv-scope">
                        {item.maChiNhanh === null
                          ? "Áp dụng toàn hệ thống"
                          : `Áp dụng chi nhánh #${item.maChiNhanh}`}
                      </div>
                      <div className="stnv-document">
                        {item.noiDung}
                      </div>

                      <SoTayTheoDoi
                        key={`${item.maBai}:${item.phienBan}`}
                        owner={owner}
                        maBai={item.maBai}
                        phienBan={item.phienBan}
                        daDoc={item.daDoc}
                        ngayDoc={item.ngayDoc}
                        onConfirmed={reload}
                      />
                    </div>
                  )}

                  {owner && (
                    <div className="stnv-article-actions">
                      <button
                        className="stnv-button"
                        type="button"
                        disabled={saving || loading}
                        onClick={() => startEdit(item)}
                      >
                        <Icon name="edit" size={16} />
                        Chỉnh sửa
                      </button>

                      <button
                        className={`stnv-button ${item.trangThai ? "warning" : "primary"}`}
                        type="button"
                        disabled={saving || loading}
                        onClick={() => void changeStatus(item)}
                      >
                        {item.trangThai ? "Ẩn nội dung" : "Công bố"}
                      </button>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </section>
  );
}