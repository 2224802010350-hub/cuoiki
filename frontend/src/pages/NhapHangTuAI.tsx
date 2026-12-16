import { useRef, useState } from "react";
import axios from "axios";
import api from "../services/api";

import "./NhapHangTuAI.css";

// ==========================================
// TYPES
// ==========================================

type NguyenLieu = {
  maNguyenLieu: number;
  tenNguyenLieu: string;
  donViTinh: string;

  nhuCauDuBao?: number | null;
  deXuatNhap?: number | null;
  tonHienTai?: number | null;
};

type NhaCungCap = {
  maNhaCungCap: number;
  tenNhaCungCap: string;

  donGiaNhapGanNhat: number | null;
  ngayNhapGanNhat: string | null;

  soPhieuNhap: number;
  tongSoLuongNhap: number;
};

type GoiYNhap = {
  maChiNhanh: number;
  tenChiNhanh: string;

  maNguyenLieu: number;
  tenNguyenLieu: string;
  donViTinh: string;

  tonHienTai: number | null;
  mucTonToiThieu: number | null;

  maNhaCungCapDeXuat: number | null;

  nhaCungCaps: NhaCungCap[];

  coTheNhap: boolean;
  lyDoKhongTheNhap: string | null;
};

type KetQuaNhap = {
  maPhieuNhap: number;
  tongTien: number;
  message: string;
};

type Props = {
  item: NguyenLieu;
  maChiNhanh: number;

  onNhapThanhCong: (
    result: KetQuaNhap
  ) => void;
};

// ==========================================
// HELPERS
// ==========================================

function tien(value: number) {
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
  }).format(value);
}

function so(value: number) {
  return value.toLocaleString("vi-VN", {
    maximumFractionDigits: 2,
  });
}

function ngay(value: string | null) {
  if (!value) return "Chưa có dữ liệu";

  return new Date(value).toLocaleDateString("vi-VN");
}

function layLoi(error: unknown) {
  if (axios.isAxiosError(error)) {
    return (
      error.response?.data?.message ||
      error.response?.data?.title ||
      "Không thể kết nối với máy chủ."
    );
  }

  return "Đã xảy ra lỗi. Vui lòng thử lại.";
}

// ==========================================
// COMPONENT
// ==========================================

export default function NhapHangTuAI({
  item,
  maChiNhanh,
  onNhapThanhCong,
}: Props) {
  const [open, setOpen] = useState(false);

  const [loading, setLoading] =
    useState(false);

  const [saving, setSaving] =
    useState(false);

  const [data, setData] =
    useState<GoiYNhap | null>(null);

  const [maNhaCungCap, setMaNhaCungCap] =
    useState("");

  const [soLuong, setSoLuong] =
    useState("");

  const [donGia, setDonGia] =
    useState("");

  const [ghiChu, setGhiChu] =
    useState("Nhập hàng từ Trợ lý nguyên liệu AI.");

  const [daNhanHang, setDaNhanHang] =
    useState(false);

  const [error, setError] =
    useState("");

  const [chuaRoKetQua, setChuaRoKetQua] =
    useState(false);

  const [ketQua, setKetQua] =
    useState<KetQuaNhap | null>(null);

  const savingRef = useRef(false);

  const nhaCungCap = data?.nhaCungCaps.find(
    (n) =>
      n.maNhaCungCap === Number(maNhaCungCap)
  );

  const deXuat = data?.nhaCungCaps.find(
    (n) =>
      n.maNhaCungCap ===
      data.maNhaCungCapDeXuat
  );

  const soLuongNumber = Number(soLuong);
  const donGiaNumber = Number(donGia);

  const tongTien =
    Number.isFinite(soLuongNumber) &&
    Number.isFinite(donGiaNumber)
      ? Math.max(0, soLuongNumber) *
        Math.max(0, donGiaNumber)
      : 0;

  const soLuongHopLe =
    soLuong.trim() !== "" &&
    Number.isFinite(soLuongNumber) &&
    soLuongNumber >= 0.01;

  const donGiaHopLe =
    donGia.trim() !== "" &&
    Number.isFinite(donGiaNumber) &&
    donGiaNumber >= 0;

  const coTheLuu =
    data?.coTheNhap === true &&
    !!nhaCungCap &&
    soLuongHopLe &&
    donGiaHopLe &&
    daNhanHang &&
    !saving &&
    !chuaRoKetQua &&
    !ketQua;

  // ==========================================
  // MỞ FORM VÀ LẤY GỢI Ý
  // ==========================================

  async function moForm() {
    setOpen(true);
    setLoading(true);
    setError("");
    setData(null);
    setDaNhanHang(false);

    try {
      const response = await api.get<GoiYNhap>(
        "/PhieuNhap/goi-y-nhap",
        {
          params: {
            maChiNhanh,
            maNguyenLieu: item.maNguyenLieu,
          },
        }
      );

      const result = response.data;

      setData(result);

      const ncc = result.nhaCungCaps.find(
        (n) =>
          n.maNhaCungCap ===
          result.maNhaCungCapDeXuat
      );

      setMaNhaCungCap(
        ncc ? String(ncc.maNhaCungCap) : ""
      );

      setDonGia(
        ncc?.donGiaNhapGanNhat != null
          ? String(ncc.donGiaNhapGanNhat)
          : ""
      );

      // Tính lại số lượng nhập theo tồn kho
      // mới nhất từ Backend.

      let canNhap = 0;

      const nhuCau = item.nhuCauDuBao ?? 0;

      if (
        nhuCau > 0 &&
        result.tonHienTai != null &&
        result.mucTonToiThieu != null
      ) {
        canNhap = Math.max(
          0,
          nhuCau +
            result.mucTonToiThieu -
            result.tonHienTai
        );
      } else if (
        (item.deXuatNhap ?? 0) > 0 &&
        item.tonHienTai != null &&
        result.tonHienTai != null
      ) {
        canNhap = Math.max(
          0,
          (item.deXuatNhap ?? 0) +
            item.tonHienTai -
            result.tonHienTai
        );
      }

      // Không tự bịa số lượng nếu AI
      // chưa dự báo được nhu cầu.

      setSoLuong(
        canNhap > 0
          ? String(Math.ceil(canNhap * 100) / 100)
          : ""
      );
    } catch (error) {
      setError(layLoi(error));
    } finally {
      setLoading(false);
    }
  }

  // ==========================================
  // THAY ĐỔI NHÀ CUNG CẤP
  // ==========================================

  function chonNhaCungCap(value: string) {
    setMaNhaCungCap(value);

    const ncc = data?.nhaCungCaps.find(
      (n) => n.maNhaCungCap === Number(value)
    );

    setDonGia(
      ncc?.donGiaNhapGanNhat != null
        ? String(ncc.donGiaNhapGanNhat)
        : ""
    );

    setDaNhanHang(false);
  }

  // ==========================================
  // LƯU PHIẾU NHẬP
  // ==========================================

  async function luuPhieuNhap() {
    if (!coTheLuu || savingRef.current)
      return;

    savingRef.current = true;

    setSaving(true);
    setError("");

    let result: KetQuaNhap;

    try {
      const response = await api.post<KetQuaNhap>(
        "/PhieuNhap",
        {
          maNhaCungCap: Number(maNhaCungCap),

          ghiChu: ghiChu.trim(),

          chiTiet: [
            {
              maNguyenLieu: item.maNguyenLieu,
              soLuong: soLuongNumber,
              donGiaNhap: donGiaNumber,
            },
          ],
        },
        {
          params: {
            maChiNhanh,
          },
        }
      );

      result = response.data;
    } catch (error) {
      if (
        axios.isAxiosError(error) &&
        (!error.response ||
          error.response.status >= 500)
      ) {
        setChuaRoKetQua(true);

        setError(
          "Chưa xác định được phiếu đã lưu hay chưa. " +
          "Vui lòng kiểm tra lịch sử nhập hàng trước khi thực hiện lại."
        );
      } else {
        setError(layLoi(error));
      }

      return;
    } finally {
      savingRef.current = false;
      setSaving(false);
    }

    setKetQua(result);
    onNhapThanhCong(result);
  }

  // ==========================================
  // NÚT MỞ FORM
  // ==========================================

  if (!open) {
    return (
      <div className="ai-buy-launch">
        <div>
          <strong>Nhập hàng thông minh</strong>

          <p>
            Gợi ý nhà cung cấp và lập phiếu
            nhập nguyên liệu ngay tại đây.
          </p>
        </div>

        <button
          type="button"
          className="ai-buy-primary"
          onClick={() => void moForm()}
          disabled={loading}
        >
          + Lập phiếu nhập hàng
        </button>
      </div>
    );
  }

  // ==========================================
  // TRẠNG THÁI THÀNH CÔNG
  // ==========================================

  if (ketQua) {
    return (
      <div className="ai-buy-card">
        <div className="ai-buy-success">
          <strong>Nhập hàng thành công</strong>

          <p>
            Phiếu nhập #{ketQua.maPhieuNhap}
            {" — "}
            {tien(ketQua.tongTien)}
          </p>

          <p>
            Tồn kho đã được cập nhật.
          </p>
        </div>
      </div>
    );
  }

  // ==========================================
  // FORM NHẬP HÀNG
  // ==========================================

  return (
    <section className="ai-buy-card">
      <header className="ai-buy-header">
        <div>
          <span className="ai-buy-eyebrow">
            TRỢ LÝ NHẬP HÀNG
          </span>

          <h3>
            Nhập {item.tenNguyenLieu}
          </h3>

          <p>
            {data?.tenChiNhanh ||
              "Đang lấy thông tin chi nhánh..."}
          </p>
        </div>

        <button
          type="button"
          className="ai-buy-close"
          disabled={saving || loading}
          onClick={() => setOpen(false)}
          aria-label="Đóng form nhập hàng"
        >
          ×
        </button>
      </header>

      {loading && (
        <div className="ai-buy-message">
          Đang phân tích lịch sử nhập hàng...
        </div>
      )}

      {error && (
        <div
          className="ai-buy-error"
          role="alert"
        >
          {error}
        </div>
      )}

      {!data && !loading && (
        <button
          type="button"
          className="ai-buy-secondary"
          onClick={() => void moForm()}
        >
          Thử lại
        </button>
      )}

      {data && (
        <>
          <div className="ai-buy-stocks">
            <div>
              <span>Tồn hiện tại</span>

              <strong>
                {data.tonHienTai == null
                  ? "Chưa xác định"
                  : `${so(data.tonHienTai)} ${item.donViTinh}`}
              </strong>
            </div>

            <div>
              <span>Tồn tối thiểu</span>

              <strong>
                {data.mucTonToiThieu == null
                  ? "Chưa xác định"
                  : `${so(data.mucTonToiThieu)} ${item.donViTinh}`}
              </strong>
            </div>
          </div>

          {deXuat ? (
            <div className="ai-buy-recommend">
              <div className="ai-buy-recommend-label">
                Nhà cung cấp đề xuất
              </div>

              <strong>
                {deXuat.tenNhaCungCap}
              </strong>

              <p>
                Đã nhập nguyên liệu này{" "}
                {deXuat.soPhieuNhap} lần
                tại chi nhánh trong 365 ngày.
              </p>

              <p>
                Nhập gần nhất:{" "}
                {ngay(deXuat.ngayNhapGanNhat)}
              </p>

              {deXuat.donGiaNhapGanNhat != null && (
                <span className="ai-buy-price">
                  {tien(deXuat.donGiaNhapGanNhat)}
                  {" / "}
                  {item.donViTinh}
                </span>
              )}
            </div>
          ) : (
            <div className="ai-buy-message">
              Chưa có lịch sử nhập nguyên liệu
              từ nhà cung cấp đang hoạt động.
              Vui lòng chọn nhà cung cấp.
            </div>
          )}

          {!data.coTheNhap && (
            <div className="ai-buy-error">
              {data.lyDoKhongTheNhap}
            </div>
          )}

          <fieldset
            disabled={saving || chuaRoKetQua}
            className="ai-buy-fields"
          >
            <label className="ai-buy-field">
              <span>Nhà cung cấp</span>

              <select
                value={maNhaCungCap}
                onChange={(e) =>
                  chonNhaCungCap(e.target.value)
                }
              >
                <option value="">
                  Chọn nhà cung cấp
                </option>

                {data.nhaCungCaps.map((ncc) => (
                  <option
                    key={ncc.maNhaCungCap}
                    value={ncc.maNhaCungCap}
                  >
                    {ncc.tenNhaCungCap}

                    {ncc.maNhaCungCap ===
                      data.maNhaCungCapDeXuat
                      ? " — Đề xuất"
                      : ""}
                  </option>
                ))}
              </select>
            </label>

            {nhaCungCap &&
              nhaCungCap.donGiaNhapGanNhat == null && (
              <div className="ai-buy-message">
                Nhà cung cấp chưa có giá nhập
                trong lịch sử của nguyên liệu này.
                Hãy nhập giá thực tế.
              </div>
            )}

            <div className="ai-buy-grid">
              <label className="ai-buy-field">
                <span>
                  Số lượng ({item.donViTinh})
                </span>

                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={soLuong}
                  placeholder="Nhập số lượng"
                  onChange={(e) => {
                    setSoLuong(e.target.value);
                    setDaNhanHang(false);
                  }}
                />
              </label>

              <label className="ai-buy-field">
                <span>Đơn giá nhập (đ)</span>

                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={donGia}
                  placeholder="Nhập đơn giá"
                  onChange={(e) => {
                    setDonGia(e.target.value);
                    setDaNhanHang(false);
                  }}
                />
              </label>
            </div>

            {(item.nhuCauDuBao ?? 0) <= 0 &&
              (item.deXuatNhap ?? 0) <= 0 && (
              <div className="ai-buy-message">
                AI chưa đề xuất số lượng nhập.
                Vui lòng xác định số lượng cần mua
                theo nhu cầu thực tế.
              </div>
            )}

            <label className="ai-buy-field">
              <span>Ghi chú</span>

              <textarea
                rows={2}
                maxLength={500}
                value={ghiChu}
                onChange={(e) =>
                  setGhiChu(e.target.value)
                }
              />
            </label>

            <div className="ai-buy-total">
              <div>
                <span>
                  Tổng chi phí nhập hàng
                </span>

                <strong>{tien(tongTien)}</strong>
              </div>

              <div>
                <span>Tồn sau khi nhập</span>

                <b>
                  {data.tonHienTai == null
                    ? "Chưa xác định"
                    : `${so(
                        data.tonHienTai +
                          (soLuongHopLe
                            ? soLuongNumber
                            : 0)
                      )} ${item.donViTinh}`}
                </b>
              </div>
            </div>

            <label className="ai-buy-confirm">
              <input
                type="checkbox"
                checked={daNhanHang}
                onChange={(e) =>
                  setDaNhanHang(e.target.checked)
                }
              />

              <span>
                Xác nhận đã nhận hàng thực tế.
                Hệ thống sẽ cập nhật tồn kho
                ngay khi lưu phiếu.
              </span>
            </label>
          </fieldset>

          <footer className="ai-buy-actions">
            <button
              type="button"
              className="ai-buy-secondary"
              onClick={() => setOpen(false)}
              disabled={saving}
            >
              Đóng
            </button>

            <button
              type="button"
              className="ai-buy-primary"
              disabled={!coTheLuu}
              onClick={() => void luuPhieuNhap()}
            >
              {saving
                ? "Đang lưu phiếu nhập..."
                : "Xác nhận nhập hàng"}
            </button>
          </footer>
        </>
      )}
    </section>
  );
}