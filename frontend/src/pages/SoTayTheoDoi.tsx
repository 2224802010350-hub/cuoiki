import { useState } from "react";
import axios from "axios";
import api from "../services/api";

type NguoiDoc = {
  maNhanVien: number;
  hoTen: string;
  maChiNhanh: number;
  tenChiNhanh: string;
  vaiTro: string;
  daDoc: boolean;
  ngayDoc: string | null;
};

type TheoDoiResponse = {
  maBai: number;
  phienBan: number;
  tongSo: number;
  soDaDoc: number;
  soChuaDoc: number;
  danhSach: NguoiDoc[];
};

type Props = {
  owner: boolean;
  maBai: number;
  phienBan: number;
  daDoc: boolean;
  ngayDoc: string | null;
  onConfirmed: () => void;
};

function formatDate(value: string | null) {
  if (!value) return "—";

  return new Date(value).toLocaleString("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    dateStyle: "short",
    timeStyle: "short",
  });
}

function errorText(err: unknown) {
  if (axios.isAxiosError(err)) {
    if (typeof err.response?.data?.message === "string") {
      return err.response.data.message;
    }

    if (err.response?.status === 403) {
      return "Tài khoản không có quyền thực hiện.";
    }
  }

  return "Không thể thực hiện thao tác. Vui lòng thử lại.";
}

export default function SoTayTheoDoi({
  owner,
  maBai,
  phienBan,
  daDoc,
  ngayDoc,
  onConfirmed,
}: Props) {
  const [stats, setStats] =
    useState<TheoDoiResponse | null>(null);

  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");
  const [branch, setBranch] = useState("");

  async function loadStats() {
    if (!owner || busy) return;

    setBusy(true);
    setError("");
    setShow(true);

    try {
      const response = await api.get<TheoDoiResponse>(
        `/SoTayNhanVien/${maBai}/theo-doi`
      );

      setStats(response.data);
    } catch (err) {
      setError(errorText(err));
      setStats(null);
    } finally {
      setBusy(false);
    }
  }

  async function confirmRead() {
    if (owner || daDoc || busy) return;

    setBusy(true);
    setError("");

    try {
      await api.post(
        `/SoTayNhanVien/${maBai}/xac-nhan-doc`,
        { phienBan }
      );

      onConfirmed();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  const rows = (stats?.danhSach ?? []).filter(item =>
    (filter === "all" ||
      (filter === "read" ? item.daDoc : !item.daDoc)) &&
    (!branch || String(item.maChiNhanh) === branch)
  );

  const branches = Array.from(
    new Map(
      (stats?.danhSach ?? []).map(item => [
        item.maChiNhanh,
        item.tenChiNhanh,
      ])
    ).entries()
  );

  const percent = stats && stats.tongSo > 0
    ? Math.round(stats.soDaDoc / stats.tongSo * 100)
    : 0;

  return (
    <section className="stnv-tracking">

      <div className="stnv-tracking-head">
        <span className="stnv-version">
          Phiên bản {phienBan}
        </span>

        {owner ? (
          <div className="stnv-actions">
            <button
              type="button"
              className="stnv-button primary"
              disabled={busy}
              onClick={() => {
                if (show) {
                  setShow(false);
                } else {
                  void loadStats();
                }
              }}
            >
              {busy
                ? "Đang tải..."
                : show
                  ? "Đóng theo dõi"
                  : "Theo dõi xác nhận đọc"}
            </button>
          </div>
        ) : (
          <span
            className={`stnv-status ${daDoc ? "published" : "draft"}`}
          >
            {daDoc ? "Đã đọc" : "Chưa đọc"}
          </span>
        )}
      </div>

      {error && (
        <div className="stnv-alert error" role="alert">
          {error}
          <button
            type="button"
            className="stnv-button"
            onClick={onConfirmed}
          >
            Tải lại tài liệu
          </button>
        </div>
      )}

      {!owner && (
        <div className="stnv-confirm">
          {daDoc ? (
            <div>
              <strong>Đã xác nhận đọc nội dung</strong>
              <p>Thời điểm: {formatDate(ngayDoc)}</p>
            </div>
          ) : (
            <>
              <div>
                <strong>Xác nhận đọc tài liệu</strong>
                <p>
                  Sau khi đọc và hiểu nội dung,
                  hãy xác nhận để hoàn thành.
                </p>
              </div>

              <button
                type="button"
                className="stnv-button primary"
                disabled={busy}
                onClick={() => void confirmRead()}
              >
                {busy ? "Đang xác nhận..." : "Đã đọc và hiểu nội dung"}
              </button>
            </>
          )}
        </div>
      )}

      {owner && show && stats && (
        <div className="stnv-tracking-panel">

          <div className="stnv-tracking-title">
            <h3>Tình trạng xác nhận đọc</h3>

            <button
              type="button"
              className="stnv-button"
              disabled={busy}
              onClick={() => void loadStats()}
            >
              Làm mới
            </button>
          </div>

          <div className="stnv-summary">

            <div>
              <span>Tổng nhân sự</span>
              <strong>{stats.tongSo}</strong>
            </div>

            <div>
              <span>Đã đọc</span>
              <strong>{stats.soDaDoc}</strong>
            </div>

            <div>
              <span>Chưa đọc</span>
              <strong>{stats.soChuaDoc}</strong>
            </div>

          </div>

          <div className="stnv-progress-label">
            <strong>Tỷ lệ xác nhận đọc</strong>
            <strong>{percent}%</strong>
          </div>

          <div
            className="stnv-progress"
            role="progressbar"
            aria-valuenow={percent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Tỷ lệ xác nhận đọc"
          >
            <div style={{ width: `${percent}%` }} />
          </div>

          <div className="stnv-toolbar">

            <select
              aria-label="Lọc trạng thái đọc"
              value={filter}
              onChange={e => setFilter(e.target.value)}
            >
              <option value="all">Tất cả nhân sự</option>
              <option value="read">Đã đọc</option>
              <option value="unread">Chưa đọc</option>
            </select>

            <select
              aria-label="Lọc chi nhánh"
              value={branch}
              onChange={e => setBranch(e.target.value)}
            >
              <option value="">Tất cả chi nhánh</option>
              {branches.map(([id, name]) => (
                <option key={id} value={id}>{name}</option>
              ))}
            </select>

          </div>

          <div className="stnv-table-wrap">
            <table className="stnv-tracking-table">

              <thead>
                <tr>
                  <th>Nhân viên</th>
                  <th>Chi nhánh</th>
                  <th>Vai trò</th>
                  <th>Trạng thái</th>
                  <th>Thời điểm xác nhận</th>
                </tr>
              </thead>

              <tbody>
                {rows.map(item => (
                  <tr key={item.maNhanVien}>
                    <td><strong>{item.hoTen}</strong></td>
                    <td>{item.tenChiNhanh}</td>
                    <td>
                      {item.vaiTro === "QuanLyChiNhanh"
                        ? "Quản lý"
                        : "Nhân viên"}
                    </td>
                    <td>
                      <span
                        className={`stnv-status ${item.daDoc ? "published" : "draft"}`}
                      >
                        {item.daDoc ? "Đã đọc" : "Chưa đọc"}
                      </span>
                    </td>
                    <td>{formatDate(item.ngayDoc)}</td>
                  </tr>
                ))}

                {rows.length === 0 && (
                  <tr>
                    <td colSpan={5}>
                      Không có nhân sự phù hợp.
                    </td>
                  </tr>
                )}
              </tbody>

            </table>
          </div>

        </div>
      )}

    </section>
  );
}