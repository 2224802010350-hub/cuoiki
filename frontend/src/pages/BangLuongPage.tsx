
import { useEffect, useMemo, useState, type FormEvent } from "react";
import axios from "axios";
import api from "../services/api";
import bangLuongApi from "../services/bangLuongApi";
import "./BangLuongPage.css";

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

type LoaiKhoan = "Thuong" | "Phat" | "HoTro";

const today = new Date(
  Date.now() + 7 * 60 * 60 * 1000
).toISOString().slice(0, 10);

const currentMonth = Number(today.slice(5, 7));
const currentYear = Number(today.slice(0, 4));

function tien(value: number | null | undefined) {
  return Number(value || 0).toLocaleString("vi-VN") + " đ";
}

function gio(seconds: number) {
  return (Number(seconds || 0) / 3600).toLocaleString(
    "vi-VN",
    { maximumFractionDigits: 2 }
  ) + " giờ";
}

function ngay(value?: string | null) {
  if (!value) return "—";
  return value.slice(0, 10).split("-").reverse().join("/");
}

function gioPhut(value?: string | null) {
  if (!value) return "—";
  return value.slice(11, 16);
}

function loiApi(error: unknown) {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data;

    if (data?.message) {
      return String(data.message) +
        (Array.isArray(data.canhBao)
          ? "\n" + data.canhBao.join("\n")
          : "");
    }

    if (error.response?.status === 401)
      return "Phiên đăng nhập đã hết hạn.";

    if (error.response?.status === 403)
      return "Bạn không có quyền thực hiện thao tác.";

    return error.response
      ? `Lỗi máy chủ: ${error.response.status}`
      : "Không thể kết nối Backend.";
  }

  return error instanceof Error
    ? error.message
    : "Đã xảy ra lỗi.";
}

function nhanTrangThai(value: string) {
  if (value === "DaChot") return "Đã chốt";
  if (value === "BanNhap") return "Bản nháp";
  return value;
}

export default function BangLuongPage() {
  const [nhanViens, setNhanViens] = useState<NhanVien[]>([]);
  const [nhanVienId, setNhanVienId] = useState("");

  const [thang, setThang] = useState(currentMonth);
  const [nam, setNam] = useState(currentYear);

  const [mucLuongs, setMucLuongs] = useState<MucLuong[]>([]);
  const [tamTinh, setTamTinh] = useState<TamTinh | null>(null);
  const [bangLuongs, setBangLuongs] = useState<BangLuong[]>([]);
  const [dieuChinhs, setDieuChinhs] = useState<DieuChinh[]>([]);

  const [tuKhoa, setTuKhoa] = useState("");
  const [loaiKhoan, setLoaiKhoan] = useState<LoaiKhoan>("Thuong");
  const [soTien, setSoTien] = useState("");
  const [noiDung, setNoiDung] = useState("");

  const [luongMoi, setLuongMoi] = useState("");
  const [ngayApDung, setNgayApDung] = useState(today);
  const [ghiChuLuong, setGhiChuLuong] = useState("");
  const [ghiChuBangLuong, setGhiChuBangLuong] = useState("");

  const [loading, setLoading] = useState(true);
  const [loadingTinh, setLoadingTinh] = useState(false);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showRateForm, setShowRateForm] = useState(false);
  const [showAdjustmentForm, setShowAdjustmentForm] = useState(false);

  const [revision, setRevision] = useState(0);

  const nhanVien = nhanViens.find(
    x => String(x.maNhanVien) === nhanVienId
  );

  const kyDaChot = bangLuongs.some(
    x =>
      x.maNhanVien === Number(nhanVienId) &&
      x.thang === thang &&
      x.nam === nam &&
      x.trangThai === "DaChot"
  );

  const luongHienTai = useMemo(() => {
    return [...mucLuongs]
      .filter(x => x.ngayApDung.slice(0, 10) <= today)
      .sort((a, b) =>
        b.ngayApDung.localeCompare(a.ngayApDung)
      )[0];
  }, [mucLuongs]);

  const nhanVienLoc = useMemo(() => {
    const key = tuKhoa.trim().toLowerCase();

    return nhanViens.filter(x =>
      `${x.hoTen} ${x.tenChiNhanh} ${x.chucVu || ""}`
        .toLowerCase()
        .includes(key)
    );
  }, [nhanViens, tuKhoa]);

  const tongThuong = tamTinh?.tongTienThuong || 0;
  const tongPhat = tamTinh?.tongTienPhat || 0;
  const tongHoTro = tamTinh?.tongTienHoTro || 0;
  const tongLuong = tamTinh?.tongTienLuong || 0;

  const tongThucNhan =
    tongLuong + tongThuong + tongHoTro - tongPhat;

  const bangLuongDaLuu = bangLuongs.find(
    x =>
      x.maNhanVien === Number(nhanVienId) &&
      x.thang === thang &&
      x.nam === nam
  );

  async function taiDanhSachNhanVien() {
    setLoading(true);
    setError("");

    try {
      const response = await bangLuongApi.get<NhanVien[]>(
        "/BangLuong/nhan-vien"
      );

      setNhanViens(response.data);

      setNhanVienId(previous => {
        if (
          previous &&
          response.data.some(
            x => String(x.maNhanVien) === previous
          )
        ) return previous;

        return String(response.data[0]?.maNhanVien || "");
      });
    } catch (e) {
      setError(loiApi(e));
    } finally {
      setLoading(false);
    }
  }

  async function taiDuLieuNhanVien() {
    if (!nhanVienId) {
      setMucLuongs([]);
      setTamTinh(null);
      setDieuChinhs([]);
      setBangLuongs([]);
      return;
    }

    try {
      const [rates, adjustments, payrolls] = await Promise.all([
        bangLuongApi.get<MucLuong[]>(
          `/BangLuong/muc-luong/${nhanVienId}`
        ),
        bangLuongApi.get<DieuChinh[]>(
          "/DieuChinhLuong",
          {
            params: {
              maNhanVien: Number(nhanVienId),
              thang,
              nam
            }
          }
        ),
        bangLuongApi.get<BangLuong[]>(
          "/BangLuong",
          {
            params: {
              maNhanVien: Number(nhanVienId),
              thang,
              nam
            }
          }
        )
      ]);

      setMucLuongs(rates.data);
      setDieuChinhs(adjustments.data);
      setBangLuongs(payrolls.data);
    } catch (e) {
      setError(loiApi(e));
    }
  }

  useEffect(() => {
    void taiDanhSachNhanVien();
  }, []);

  useEffect(() => {
    setTamTinh(null);
    setSuccess("");
    void taiDuLieuNhanVien();
  }, [nhanVienId, thang, nam, revision]);

  async function tinhLuong() {
    if (!nhanVienId || kyDaChot) return;

    setLoadingTinh(true);
    setError("");
    setSuccess("");

    try {
      const response = await bangLuongApi.get<TamTinh>(
        "/BangLuong/tam-tinh",
        {
          params: {
            maNhanVien: Number(nhanVienId),
            thang,
            nam
          }
        }
      );

      setTamTinh(response.data);
    } catch (e) {
      setError(loiApi(e));
    } finally {
      setLoadingTinh(false);
    }
  }

  async function luuMucLuong(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!nhanVienId || !luongMoi || Number(luongMoi) <= 0) {
      setError("Vui lòng nhập mức lương hợp lệ.");
      return;
    }

    setSaving(true);
    setError("");

    try {
      await bangLuongApi.post("/BangLuong/muc-luong", {
        maNhanVien: Number(nhanVienId),
        luongTheoGio: Number(luongMoi),
        ngayApDung,
        ghiChu: ghiChuLuong.trim() || null
      });

      setShowRateForm(false);
      setLuongMoi("");
      setGhiChuLuong("");
      setSuccess("Đã cập nhật mức lương.");
      setRevision(x => x + 1);
    } catch (e) {
      setError(loiApi(e));
    } finally {
      setSaving(false);
    }
  }

  async function themDieuChinh(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (
      !nhanVienId ||
      !soTien ||
      Number(soTien) <= 0 ||
      !noiDung.trim()
    ) {
      setError("Vui lòng nhập đầy đủ nội dung và số tiền.");
      return;
    }

    setSaving(true);
    setError("");

    try {
      await bangLuongApi.post("/DieuChinhLuong", {
        maNhanVien: Number(nhanVienId),
        thang,
        nam,
        loaiKhoan,
        soTien: Number(soTien),
        noiDung: noiDung.trim()
      });

      setShowAdjustmentForm(false);
      setSoTien("");
      setNoiDung("");
      setSuccess("Đã thêm khoản điều chỉnh lương.");
      setTamTinh(null);
      setRevision(x => x + 1);
    } catch (e) {
      setError(loiApi(e));
    } finally {
      setSaving(false);
    }
  }

  async function xoaDieuChinh(id: number) {
    if (
      kyDaChot ||
      !window.confirm("Bạn có chắc muốn xóa khoản điều chỉnh này?")
    ) return;

    setSaving(true);
    setError("");

    try {
      await api.delete(`/DieuChinhLuong/${id}`);
      setTamTinh(null);
      setSuccess("Đã xóa khoản điều chỉnh.");
      setRevision(x => x + 1);
    } catch (e) {
      setError(loiApi(e));
    } finally {
      setSaving(false);
    }
  }

  async function luuBangLuong() {
    if (!tamTinh?.duDieuKienLuu || kyDaChot) return;

    setSaving(true);
    setError("");

    try {
      await bangLuongApi.post("/BangLuong/tao-bang-luong", {
        maNhanVien: Number(nhanVienId),
        thang,
        nam,
        ghiChu: ghiChuBangLuong.trim() || null
      });

      setSuccess("Đã lưu bảng lương nháp.");
      setRevision(x => x + 1);
    } catch (e) {
      setError(loiApi(e));
    } finally {
      setSaving(false);
    }
  }

  async function chotBangLuong() {
    const row = bangLuongDaLuu;

    if (!row || !tamTinh?.duDieuKienChot || saving) return;

    if (!window.confirm(
      `Chốt lương ${nhanVien?.hoTen} tháng ${thang}/${nam}?\n` +
      `Thực nhận: ${tien(tongThucNhan)}`
    )) return;

    setSaving(true);
    setError("");

    try {
      await api.patch(`/BangLuong/${row.maBangLuong}/chot`);
      setSuccess("Đã chốt bảng lương.");
      setRevision(x => x + 1);
    } catch (e) {
      setError(loiApi(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    
   
  <div className="payroll-page">

    <section className="rrnv-hero">
      <div className="rrnv-hero-image" />

      <div className="rrnv-hero-content">
        <small className="rrnv-eyebrow">
          QUẢN LÝ NHÂN SỰ
        </small>

        <h1>Quản lý bảng lương</h1>

        <p>
          Theo dõi chấm công, điều chỉnh mức lương,
          quản lý thưởng, phạt và tính lương nhân viên.
        </p>

        <span className="rrnv-hero-tag">
          ✦ Minh bạch tiền lương — Chính xác thu nhập
        </span>
      </div>
    </section>

    {/* Các phần còn lại giữ nguyên */}
      

      {error && (
        <div className="payroll-alert error">{error}</div>
      )}

      {success && (
        <div className="payroll-alert success">{success}</div>
      )}

      {loading && (
        <div className="payroll-empty">Đang tải danh sách nhân viên...</div>
      )}

      {!loading && (
        <>
          <section className="payroll-card">
            <div className="payroll-card-title">
              <span className="payroll-step">01</span>
              <div>
                <h2>Chọn nhân viên</h2>
                <p>Tìm kiếm và chọn nhân viên cần tính lương.</p>
              </div>
            </div>

            <div className="payroll-employee-tools">
              <input
                value={tuKhoa}
                onChange={e => setTuKhoa(e.target.value)}
                placeholder="Tìm tên nhân viên, chức vụ, chi nhánh..."
              />

              <select
                value={nhanVienId}
                onChange={e => setNhanVienId(e.target.value)}
              >
                <option value="">Chọn nhân viên</option>
                {nhanVienLoc.map(x => (
                  <option key={x.maNhanVien} value={x.maNhanVien}>
                    {x.hoTen} — {x.tenChiNhanh}
                  </option>
                ))}
              </select>
            </div>

            {nhanVien && (
              <div className="payroll-selected-employee">
                <div className="payroll-avatar">
                  {nhanVien.hoTen.trim().split(/\s+/)
                    .slice(-2).map(x => x[0]).join("").toUpperCase()}
                </div>
                <div>
                  <strong>{nhanVien.hoTen}</strong>
                  <span>
                    {nhanVien.chucVu || nhanVien.vaiTro}
                    {" · "}
                    {nhanVien.tenChiNhanh}
                  </span>
                </div>
                <span className={
                  nhanVien.trangThai ? "payroll-active" : "payroll-inactive"
                }>
                  {nhanVien.trangThai ? "Đang làm việc" : "Ngừng hoạt động"}
                </span>
              </div>
            )}
          </section>

          <section className="payroll-card">
            <div className="payroll-card-title">
              <span className="payroll-step">02</span>
              <div>
                <h2>Kỳ lương</h2>
                <p>Chọn tháng cần xem và tính lương.</p>
              </div>
            </div>

            <div className="payroll-period">
              <label>
                Tháng
                <select
                  value={thang}
                  onChange={e => setThang(Number(e.target.value))}
                >
                  {Array.from({ length: 12 }, (_, i) => i + 1).map(x => (
                    <option key={x} value={x}>Tháng {x}</option>
                  ))}
                </select>
              </label>

              <label>
                Năm
                <select
                  value={nam}
                  onChange={e => setNam(Number(e.target.value))}
                >
                  {Array.from({ length: 11 }, (_, i) => currentYear - 5 + i).map(x => (
                    <option key={x} value={x}>{x}</option>
                  ))}
                </select>
              </label>

              <button
                className="payroll-primary"
                disabled={!nhanVienId || loadingTinh || kyDaChot}
                onClick={() => void tinhLuong()}
              >
                {loadingTinh ? "Đang tính..." : "Tính lương"}
              </button>
            </div>

            {kyDaChot && (
              <div className="payroll-alert warning">
                Kỳ lương này đã được chốt. Không thể điều chỉnh.
              </div>
            )}
          </section>

          <section className="payroll-card">
            <div className="payroll-card-title">
              <span className="payroll-step">03</span>
              <div>
                <h2>Bảng chấm công</h2>
                <p>Giờ công được duyệt trong tháng đang chọn.</p>
              </div>
            </div>

            {!tamTinh ? (
              <div className="payroll-empty">
                Chọn nhân viên và nhấn Tính lương để xem bảng chấm công.
              </div>
            ) : (
              <>
                <div className="payroll-attendance-summary">
                  <div>
                    <span>Tổng giờ làm</span>
                    <strong>{gio(tamTinh.tongSoGiayLam)}</strong>
                  </div>
                  <div>
                    <span>Số dòng giờ công</span>
                    <strong>{tamTinh.chiTiet.length}</strong>
                  </div>
                  <div>
                    <span>Ca chờ duyệt</span>
                    <strong>{tamTinh.soCaChoDuyet}</strong>
                  </div>
                  <div>
                    <span>Lượt chưa xác nhận</span>
                    <strong>{tamTinh.soChamCongChuaXacNhan}</strong>
                  </div>
                </div>

                <div className="payroll-table-wrap">
                  <table className="payroll-table">
                    <thead>
                      <tr>
                        <th>Ngày làm</th>
                        <th>Giờ vào</th>
                        <th>Giờ ra</th>
                        <th>Tổng giờ</th>
                        <th>Lương/giờ</th>
                        <th>Thành tiền</th>
                      </tr>
                    </thead>
                    <tbody>
                      {tamTinh.chiTiet.map((x, i) => (
                        <tr key={`${x.maXacNhan}-${x.gioBatDau}-${i}`}>
                          <td>{ngay(x.ngayLam)}</td>
                          <td>{gioPhut(x.gioBatDau)}</td>
                          <td>{gioPhut(x.gioKetThuc)}</td>
                          <td>{gio(x.soGiayLam)}</td>
                          <td>{tien(x.luongTheoGio)}</td>
                          <td className="payroll-money">{tien(x.thanhTien)}</td>
                        </tr>
                      ))}
                      {!tamTinh.chiTiet.length && (
                        <tr>
                          <td colSpan={6} className="payroll-empty">
                            Chưa có giờ công được duyệt trong kỳ.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {tamTinh.canhBao.length > 0 && (
                  <div className="payroll-alert warning">
                    <strong>Cần lưu ý</strong>
                    {tamTinh.canhBao.map((x, i) => (
                      <p key={i}>{x}</p>
                    ))}
                  </div>
                )}
              </>
            )}
          </section>

          <section className="payroll-card">
            <div className="payroll-card-title">
              <span className="payroll-step">04</span>
              <div>
                <h2>Mức lương</h2>
                <p>Mức lương theo giờ và lịch sử áp dụng.</p>
              </div>
            </div>

            <div className="payroll-rate-row">
              <div>
                <span>Mức lương hiện tại</span>
                <strong>
                  {luongHienTai
                    ? tien(luongHienTai.luongTheoGio) + "/giờ"
                    : "Chưa thiết lập"}
                </strong>
                {luongHienTai && (
                  <small>Áp dụng từ {ngay(luongHienTai.ngayApDung)}</small>
                )}
              </div>

              <button
                className="payroll-outline"
                disabled={!nhanVienId || kyDaChot}
                onClick={() => setShowRateForm(x => !x)}
              >
                {showRateForm ? "Đóng" : "Điều chỉnh mức lương"}
              </button>
            </div>

            {showRateForm && (
              <form className="payroll-form" onSubmit={luuMucLuong}>
                <label>
                  Mức lương mới (VNĐ/giờ)
                  <input
                    type="number"
                    min="1"
                    step="100"
                    required
                    value={luongMoi}
                    onChange={e => setLuongMoi(e.target.value)}
                    placeholder="Ví dụ: 25000"
                  />
                </label>

                <label>
                  Ngày áp dụng
                  <input
                    type="date"
                    required
                    min={nhanVien?.ngayVaoLam?.slice(0, 10)}
                    value={ngayApDung}
                    onChange={e => setNgayApDung(e.target.value)}
                  />
                </label>

                <label className="payroll-full">
                  Ghi chú
                  <input
                    value={ghiChuLuong}
                    onChange={e => setGhiChuLuong(e.target.value)}
                    maxLength={500}
                    placeholder="Lý do điều chỉnh mức lương..."
                  />
                </label>

                <button className="payroll-primary" disabled={saving}>
                  {saving ? "Đang lưu..." : "Lưu mức lương"}
                </button>
              </form>
            )}

            {mucLuongs.length > 0 && (
              <details className="payroll-history">
                <summary>Xem lịch sử mức lương ({mucLuongs.length})</summary>
                {mucLuongs.map(x => (
                  <div key={x.maMucLuong}>
                    <span>{ngay(x.ngayApDung)}</span>
                    <strong>{tien(x.luongTheoGio)}/giờ</strong>
                    <small>{x.ghiChu || "Không có ghi chú"}</small>
                  </div>
                ))}
              </details>
            )}
          </section>

          <section className="payroll-card">
            <div className="payroll-card-title">
              <span className="payroll-step">05</span>
              <div>
                <h2>Thưởng, phạt và hỗ trợ</h2>
                <p>Nhập các khoản cộng hoặc trừ theo kỳ lương.</p>
              </div>
            </div>

            <button
              className="payroll-primary"
              disabled={!nhanVienId || kyDaChot}
              onClick={() => setShowAdjustmentForm(x => !x)}
            >
              {showAdjustmentForm ? "Đóng biểu mẫu" : "+ Thêm khoản điều chỉnh"}
            </button>

            {showAdjustmentForm && (
              <form className="payroll-form" onSubmit={themDieuChinh}>
                <label>
                  Loại khoản
                  <select
                    value={loaiKhoan}
                    onChange={e => setLoaiKhoan(e.target.value as LoaiKhoan)}
                  >
                    <option value="Thuong">Thưởng – cộng lương</option>
                    <option value="Phat">Phạt – trừ lương</option>
                    <option value="HoTro">Hỗ trợ – cộng lương</option>
                  </select>
                </label>

                <label>
                  Số tiền (VNĐ)
                  <input
                    type="number"
                    min="1"
                    step="1000"
                    required
                    value={soTien}
                    onChange={e => setSoTien(e.target.value)}
                    placeholder="Nhập số tiền"
                  />
                </label>

                <label className="payroll-full">
                  Nội dung / Lý do
                  <input
                    required
                    maxLength={500}
                    value={noiDung}
                    onChange={e => setNoiDung(e.target.value)}
                    placeholder="Ví dụ: Thưởng chuyên cần, hỗ trợ ăn trưa..."
                  />
                </label>

                <button className="payroll-primary" disabled={saving}>
                  {saving ? "Đang lưu..." : "Lưu khoản điều chỉnh"}
                </button>
              </form>
            )}

            <div className="payroll-adjustment-list">
              {dieuChinhs.map(x => (
                <div className="payroll-adjustment" key={x.maDieuChinh}>
                  <div>
                    <strong>
                      {x.loaiKhoan === "Thuong"
                        ? "Tiền thưởng"
                        : x.loaiKhoan === "Phat"
                          ? "Tiền phạt"
                          : "Phí hỗ trợ"}
                    </strong>
                    <span>{x.noiDung}</span>
                  </div>

                  <strong className={
                    x.loaiKhoan === "Phat" ? "negative" : "positive"
                  }>
                    {x.loaiKhoan === "Phat" ? "− " : "+ "}
                    {tien(x.soTien)}
                  </strong>

                  <button
                    className="payroll-delete"
                    disabled={saving || kyDaChot}
                    onClick={() => void xoaDieuChinh(x.maDieuChinh)}
                  >
                    Xóa
                  </button>
                </div>
              ))}

              {!dieuChinhs.length && (
                <div className="payroll-empty">
                  Chưa có khoản thưởng, phạt hoặc hỗ trợ trong kỳ.
                </div>
              )}
            </div>

            {tamTinh && tamTinh.tienThuong.length > 0 && (
              <div className="payroll-bonus-list">
                <strong>Thưởng đã được duyệt từ hệ thống khen thưởng</strong>
                {tamTinh.tienThuong.map(x => (
                  <div key={x.maGhiNhan}>
                    <span>{x.noiDung}</span>
                    <strong className="positive">{tien(x.soTienThuong)}</strong>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="payroll-card payroll-final-card">
            <div className="payroll-card-title">
              <span className="payroll-step">06</span>
              <div>
                <h2>Kết quả tính lương</h2>
                <p>Chi tiết các khoản và số tiền thực nhận.</p>
              </div>
            </div>

            {!tamTinh ? (
              <div className="payroll-empty">
                Nhấn Tính lương để xem kết quả.
              </div>
            ) : (
              <>
                <div className="payroll-calculation">
                  <div>
                    <span>Lương cơ bản theo giờ công</span>
                    <strong>{tien(tongLuong)}</strong>
                  </div>
                  <div>
                    <span>Thưởng</span>
                    <strong className="positive">+ {tien(tongThuong)}</strong>
                  </div>
                  <div>
                    <span>Hỗ trợ</span>
                    <strong className="positive">+ {tien(tongHoTro)}</strong>
                  </div>
                  <div>
                    <span>Phạt</span>
                    <strong className="negative">− {tien(tongPhat)}</strong>
                  </div>
                </div>

                <div className="payroll-total">
                  <span>TỔNG LƯƠNG THỰC NHẬN DỰ KIẾN</span>
                  <strong>{tien(tongThucNhan)}</strong>
                  <small>
                    {gio(tamTinh.tongSoGiayLam)} · Tháng {thang}/{nam}
                  </small>
                </div>

                <label className="payroll-note">
                  Ghi chú bảng lương
                  <textarea
                    rows={3}
                    maxLength={1000}
                    value={ghiChuBangLuong}
                    onChange={e => setGhiChuBangLuong(e.target.value)}
                    placeholder="Ghi chú thêm cho kỳ lương..."
                  />
                </label>

                <div className="payroll-bottom-actions">
                  <button
                    className="payroll-outline"
                    disabled={saving || !tamTinh.duDieuKienLuu || kyDaChot}
                    onClick={() => void luuBangLuong()}
                  >
                    {saving ? "Đang lưu..." : "Lưu bảng lương nháp"}
                  </button>

                  <button
                    className="payroll-primary"
                    disabled={
                      saving ||
                      !tamTinh.duDieuKienChot ||
                      !bangLuongDaLuu ||
                      kyDaChot
                    }
                    onClick={() => void chotBangLuong()}
                  >
                    Chốt bảng lương
                  </button>
                </div>

                {!tamTinh.duDieuKienChot && (
                  <p className="payroll-help">
                    Cần xử lý hết các cảnh báo chấm công và chờ duyệt trước khi chốt.
                  </p>
                )}
              </>
            )}
          </section>

          <section className="payroll-card">
            <div className="payroll-card-title">
              <span className="payroll-step">07</span>
              <div>
                <h2>Trạng thái bảng lương</h2>
                <p>Theo dõi tình trạng lưu của nhân viên trong kỳ.</p>
              </div>
            </div>

            {bangLuongDaLuu ? (
              <div className="payroll-saved">
                <div>
                  <strong>{bangLuongDaLuu.hoTenNhanVien}</strong>
                  <span>
                    Tháng {thang}/{nam} · {bangLuongDaLuu.tenChiNhanh}
                  </span>
                </div>
                <div className="payroll-saved-right">
                  <strong>{tien(bangLuongDaLuu.tongThanhToan)}</strong>
                  <span className={
                    bangLuongDaLuu.trangThai === "DaChot"
                      ? "payroll-active"
                      : "payroll-pending"
                  }>
                    {nhanTrangThai(bangLuongDaLuu.trangThai)}
                  </span>
                </div>
              </div>
            ) : (
              <div className="payroll-empty">
                Chưa lưu bảng lương cho nhân viên trong kỳ này.
              </div>
            )}
          </section>

          <div className="payroll-footer">
            RestoRevenue AI · Quản lý tiền lương
          </div>
        </>
      )}
    </div>
  );
}
