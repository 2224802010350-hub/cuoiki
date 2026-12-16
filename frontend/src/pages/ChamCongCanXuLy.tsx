import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import api from "../services/api";

type NhanVien = {
  maNhanVien: number;
  hoTen: string;
  tenChiNhanh: string;
};

type ChamCongCanXuLyItem = {
  maChamCong: number;
  maNhanVien: number;
  maChiNhanh: number;
  hoTen: string;
  tenChiNhanh: string;
  thoiGian: string;
  loaiChamCong: string;
  coHinhAnh: boolean;
  viDo?: number | null;
  kinhDo?: number | null;
  khoangCach?: number | null;
  doChinhXacGPS?: number | null;
  maChamCongVao?: number | null;
  maChamCongRa?: number | null;
  gioVaoThucTe?: string | null;
  gioRaThucTe?: string | null;
  maXacNhan?: number | null;
  trangThai: string;
  maVanDe: string;
  nguyenNhan: string;
  coTheTaoDeXuat: boolean;
  coTheDuyet: boolean;
};

function layLoi(error: unknown): string {
  if (axios.isAxiosError(error)) {
    return (
      error.response?.data?.message ||
      error.message
    );
  }

  return "Có lỗi xảy ra. Vui lòng thử lại.";
}

function hienThiGio(value?: string | null) {
  if (!value) return "Chưa ghi nhận";

  const date = new Date(
    /(?:Z|[+-]\d{2}:\d{2})$/i.test(value)
      ? value
      : `${value}+07:00`
  );

  return date.toLocaleString("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
  });
}

function AnhMinhChung({
  id,
}: {
  id: number;
}) {
  const [src, setSrc] = useState("");
  const [loi, setLoi] = useState(false);

  useEffect(() => {
    let active = true;
    let url = "";

    const controller = new AbortController();

    setSrc("");
    setLoi(false);

    api
      .get(`/ChamCong/${id}/anh`, {
        responseType: "blob",
        signal: controller.signal,
      })
      .then(response => {
        if (!active) return;

        url = URL.createObjectURL(response.data);
        setSrc(url);
      })
      .catch(() => {
        if (active) setLoi(true);
      });

    return () => {
      active = false;
      controller.abort();

      if (url) URL.revokeObjectURL(url);
    };
  }, [id]);

  if (loi) {
    return <p>Không tải được ảnh minh chứng.</p>;
  }

  if (!src) {
    return <p>Đang tải ảnh...</p>;
  }

  return (
    <img
      className="cc-review-photo"
      src={src}
      alt={`Minh chứng chấm công ${id}`}
    />
  );
}

export default function ChamCongCanXuLy() {
  const navigate = useNavigate();

  const [params] = useState(
    () => new URLSearchParams(window.location.search)
  );

  const now = new Date();

  const [maNhanVien, setMaNhanVien] = useState(
    params.get("maNhanVien") || ""
  );

  const [thang, setThang] = useState(
    Number(params.get("thang")) || now.getMonth() + 1
  );

  const [nam, setNam] = useState(
    Number(params.get("nam")) || now.getFullYear()
  );

  const [nhanViens, setNhanViens] =
    useState<NhanVien[]>([]);

  const [danhSach, setDanhSach] =
    useState<ChamCongCanXuLyItem[]>([]);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loi, setLoi] = useState("");
  const [thongBao, setThongBao] = useState("");

  const [daTai, setDaTai] = useState(false);

  const [dangXuLy, setDangXuLy] =
    useState<ChamCongCanXuLyItem | null>(null);

  const [gioVao, setGioVao] = useState("");
  const [gioRa, setGioRa] = useState("");
  const [lyDo, setLyDo] = useState("");

  const [xemAnh, setXemAnh] =
    useState<number | null>(null);

  async function taiDanhSach() {
    if (!maNhanVien) {
      setLoi("Vui lòng chọn nhân viên.");
      return;
    }

    try {
      setLoading(true);
      setLoi("");
      setDaTai(false);
      setDanhSach([]);

      const response = await api.get<
        ChamCongCanXuLyItem[]
      >("/BangLuong/cham-cong-chua-xac-nhan", {
        params: {
          maNhanVien: Number(maNhanVien),
          thang,
          nam,
        },
      });

      setDanhSach(response.data);
      setDaTai(true);
    } catch (error) {
      setLoi(layLoi(error));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    api
      .get<NhanVien[]>("/BangLuong/nhan-vien")
      .then(response => {
        setNhanViens(response.data);
      })
      .catch(error => {
        setLoi(layLoi(error));
      });

    if (maNhanVien) {
      void taiDanhSach();
    }
  }, []);

  function doiBoLoc() {
    setDanhSach([]);
    setDaTai(false);
    setDangXuLy(null);
    setXemAnh(null);
    setThongBao("");
    setLoi("");
  }

  function moXuLy(item: ChamCongCanXuLyItem) {
    setDangXuLy(item);

    setGioVao(
      item.gioVaoThucTe?.slice(0, 16) || ""
    );

    setGioRa(
      item.gioRaThucTe?.slice(0, 16) || ""
    );

    setLyDo("");
    setLoi("");
    setThongBao("");
  }

  async function taoDeXuat() {
    if (!dangXuLy || saving) return;

    if (!gioVao || !gioRa || !lyDo.trim()) {
      setLoi(
        "Vui lòng nhập đủ giờ vào, giờ ra và lý do."
      );
      return;
    }

    const start = new Date(gioVao);
    const end = new Date(gioRa);

    if (
      end <= start ||
      end.getTime() - start.getTime() > 86400000
    ) {
      setLoi("Khoảng giờ công không hợp lệ.");
      return;
    }

    if (
      !window.confirm(
        "Xác nhận tạo đề xuất giờ công này?"
      )
    ) {
      return;
    }

    try {
      setSaving(true);
      setLoi("");

      await api.post("/BangLuong/gio-cong", {
        maNhanVien: dangXuLy.maNhanVien,
        maChiNhanh: dangXuLy.maChiNhanh,
        maChamCongVao:
          dangXuLy.maChamCongVao ?? null,
        maChamCongRa:
          dangXuLy.maChamCongRa ?? null,
        gioVaoDeXuat: gioVao,
        gioRaDeXuat: gioRa,
        lyDo: lyDo.trim(),
      });

      setDangXuLy(null);
      setThongBao(
        "Đã tạo đề xuất giờ công. Cần duyệt trước khi chốt lương."
      );

      await taiDanhSach();
    } catch (error) {
      setLoi(layLoi(error));
    } finally {
      setSaving(false);
    }
  }

  async function duyetGioCong(
    item: ChamCongCanXuLyItem
  ) {
    if (!item.maXacNhan || saving) return;

    try {
      setSaving(true);
      setLoi("");

      const response = await api.get(
        "/BangLuong/gio-cong",
        {
          params: {
            maNhanVien: item.maNhanVien,
            thang,
            nam,
            trangThai: "ChoDuyet",
          },
        }
      );

      const deXuat = response.data.find(
        (x: { maXacNhan: number }) =>
          x.maXacNhan === item.maXacNhan
      );

      if (!deXuat) {
        setLoi("Không tìm thấy đề xuất đang chờ duyệt.");
        return;
      }

      const message =
        "Xác nhận duyệt giờ công?\n\n" +
        `Giờ vào: ${hienThiGio(deXuat.gioVaoDeXuat)}\n` +
        `Giờ ra: ${hienThiGio(deXuat.gioRaDeXuat)}\n` +
        `Lý do: ${deXuat.lyDo || ""}`;

      if (!window.confirm(message)) return;

      await api.patch(
        `/BangLuong/gio-cong/${item.maXacNhan}/duyet`,
        {
          trangThai: "DaDuyet",
          gioVaoDuocDuyet: deXuat.gioVaoDeXuat,
          gioRaDuocDuyet: deXuat.gioRaDeXuat,
          phanHoi: "Đã kiểm tra và xác nhận giờ công.",
        }
      );

      setThongBao("Đã duyệt giờ công thành công.");

      await taiDanhSach();
    } catch (error) {
      setLoi(layLoi(error));
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="cc-panel cc-review">
      <div className="cc-heading">
        <div>
          <small>KIỂM SOÁT GIỜ CÔNG</small>
          <h2>Chấm công cần xử lý</h2>
          <p>
            Kiểm tra các lượt chấm công chưa được
            xác nhận trước khi chốt bảng lương.
          </p>
        </div>

        <button
          className="cc-btn primary"
          disabled={loading || saving}
          onClick={() =>
            navigate(
              `/bang-luong?maNhanVien=${maNhanVien}&thang=${thang}&nam=${nam}`
            )
          }
        >
          ← Về bảng lương
        </button>
      </div>

      <div className="cc-filters">
        <label>
          Nhân viên
          <select
            value={maNhanVien}
            disabled={loading || saving}
            onChange={e => {
              setMaNhanVien(e.target.value);
              doiBoLoc();
            }}
          >
            <option value="">
              Chọn nhân viên
            </option>

            {nhanViens.map(nv => (
              <option
                key={nv.maNhanVien}
                value={nv.maNhanVien}
              >
                {nv.hoTen} — {nv.tenChiNhanh}
              </option>
            ))}
          </select>
        </label>

        <label>
          Tháng
          <select
            value={thang}
            disabled={loading || saving}
            onChange={e => {
              setThang(Number(e.target.value));
              doiBoLoc();
            }}
          >
            {Array.from(
              { length: 12 },
              (_, i) => i + 1
            ).map(m => (
              <option key={m} value={m}>
                Tháng {m}
              </option>
            ))}
          </select>
        </label>

        <label>
          Năm
          <input
            type="number"
            min={2000}
            max={2100}
            value={nam}
            disabled={loading || saving}
            onChange={e => {
              setNam(Number(e.target.value));
              doiBoLoc();
            }}
          />
        </label>

        <button
          className="cc-btn primary"
          disabled={loading || saving || !maNhanVien}
          onClick={() => void taiDanhSach()}
        >
          {loading ? "Đang tải..." : "Kiểm tra"}
        </button>
      </div>

      {loi && (
        <div className="cc-alert error">
          {loi}
        </div>
      )}

      {thongBao && (
        <div className="cc-alert success">
          {thongBao}
        </div>
      )}

      {daTai && (
        <div className="cc-review-summary">
          <strong>{danhSach.length}</strong>
          <span>Lượt chấm công cần xử lý</span>
        </div>
      )}

      {daTai && danhSach.length === 0 && (
        <div className="cc-alert success">
          ✓ Không còn lượt chấm công chưa xác nhận
          trong kỳ đã chọn.
        </div>
      )}

      <div className="cc-review-list">
        {danhSach.map(item => (
          <article
            className="cc-review-card"
            key={item.maChamCong}
          >
            <div className="cc-review-header">
              <div>
                <small>CC-{item.maChamCong}</small>
                <h3>{item.hoTen}</h3>
                <p>{item.tenChiNhanh}</p>
              </div>

              <span className="cc-review-badge">
                {item.trangThai === "ChoDuyet"
                  ? "Chờ duyệt"
                  : "Cần kiểm tra"}
              </span>
            </div>

            <div className="cc-review-warning">
              {item.nguyenNhan}
            </div>

            <div className="cc-review-times">
              <div>
                <small>Giờ vào thực tế</small>
                <strong>
                  {hienThiGio(item.gioVaoThucTe)}
                </strong>
              </div>

              <div>
                <small>Giờ ra thực tế</small>
                <strong>
                  {hienThiGio(item.gioRaThucTe)}
                </strong>
              </div>
            </div>

            <p>
              Lượt ghi nhận:{" "}
              {hienThiGio(item.thoiGian)}
            </p>

            {item.viDo != null &&
              item.kinhDo != null && (
                <p>
                  GPS: {item.viDo.toFixed(6)},{" "}
                  {item.kinhDo.toFixed(6)}
                </p>
              )}

            {item.khoangCach != null && (
              <p>
                Khoảng cách đến quán:{" "}
                {item.khoangCach.toFixed(1)} m
              </p>
            )}

            <div className="cc-review-actions">
              {item.coHinhAnh && (
                <button
                  className="cc-btn"
                  onClick={() =>
                    setXemAnh(
                      xemAnh === item.maChamCong
                        ? null
                        : item.maChamCong
                    )
                  }
                >
                  {xemAnh === item.maChamCong
                    ? "Ẩn minh chứng"
                    : "Xem minh chứng"}
                </button>
              )}

              {item.coTheTaoDeXuat && (
                <button
                  className="cc-btn primary"
                  disabled={saving || loading}
                  onClick={() => moXuLy(item)}
                >
                  Xử lý giờ công
                </button>
              )}

              {item.coTheDuyet && (
                <button
                  className="cc-btn primary"
                  disabled={saving || loading}
                  onClick={() =>
                    void duyetGioCong(item)
                  }
                >
                  Duyệt giờ công
                </button>
              )}
            </div>

            {xemAnh === item.maChamCong && (
              <AnhMinhChung
                id={item.maChamCong}
              />
            )}
          </article>
        ))}
      </div>

      {dangXuLy && (
        <div className="cc-review-overlay">
          <div
            className="cc-review-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Xử lý giờ công"
          >
            <h2>Xử lý giờ công</h2>

            <p>{dangXuLy.hoTen}</p>
            <p>{dangXuLy.nguyenNhan}</p>

            <label>
              Giờ vào đề xuất
              <input
                type="datetime-local"
                value={gioVao}
                disabled={saving}
                onChange={e =>
                  setGioVao(e.target.value)
                }
              />
            </label>

            <label>
              Giờ ra đề xuất
              <input
                type="datetime-local"
                value={gioRa}
                disabled={saving}
                onChange={e =>
                  setGioRa(e.target.value)
                }
              />
            </label>

            <label>
              Lý do điều chỉnh
              <textarea
                rows={4}
                maxLength={500}
                value={lyDo}
                disabled={saving}
                placeholder="Nhập lý do và căn cứ xác nhận giờ công..."
                onChange={e =>
                  setLyDo(e.target.value)
                }
              />
            </label>

            {loi && (
              <div className="cc-alert error">
                {loi}
              </div>
            )}

            <div className="cc-review-actions">
              <button
                className="cc-btn"
                disabled={saving}
                onClick={() => setDangXuLy(null)}
              >
                Hủy
              </button>

              <button
                className="cc-btn primary"
                disabled={saving}
                onClick={() => void taoDeXuat()}
              >
                {saving
                  ? "Đang lưu..."
                  : "Lưu đề xuất"}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}