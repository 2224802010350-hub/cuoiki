
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import api from "../services/api";

import "./QuanLyMonAnPage.css";
import "./DoanhThuPage.css";
import "./AIPage.css";
import "./DuBaoNguyenLieuPage.css";

type ChiNhanh = {
  maChiNhanh: number;
  tenChiNhanh: string;
  trangThai: boolean;
};

type MonAn = {
  maMon: number;
  tenMon: string;
  giaBan: number;
  soNgayCoBan: number;
  soLuongDuBao: number;
  doanhThuUocTinh: number;
  coBOM: boolean;
  moHinh: string;
  wape: number | null;
};

type ChiTietNgay = {
  ngay: string;
  nhuCauBOM: number | null;
};

type NguyenLieu = {
  maNguyenLieu: number;
  tenNguyenLieu: string;
  donViTinh: string;
  tenDanhMucNguyenLieu: string;

  duBaoBOM: number | null;
  duBaoTrucTiep: number | null;

  chenhLech: number | null;
  tyLeChenhLech: number | null;

  tonHienTai: number | null;
  mucTonToiThieu: number | null;

  deXuatNhap: number | null;
  donGiaNhap: number | null;
  chiPhiNhapDuKien: number | null;

  nguonDeXuat: string;
  trangThai: string;

  coDinhMucGiaDinh: boolean;
  moHinhTrucTiep: string | null;
  wapeTrucTiep: number | null;

  chiTietNgay: ChiTietNgay[];
};

type KetQua = {
  duDuLieu: boolean;
  message?: string;

  maChiNhanh: number;
  tenChiNhanh: string;

  soNgayLichSu: number;
  soNgayDuBao: number;

  tuNgayDuBao: string;
  denNgayDuBao: string;

  tongMonDangBan: number;
  soMonDuocDuBao: number;
  soMonDuocQuyDoiBOM: number;

  monChuaCoBOM: string[];
  monThieuLichSu: string[];

  soNguyenLieuCoBOM: number;
  soNguyenLieuCoHaiNguon: number;
  soNguyenLieuCanNhap: number;
  soNguyenLieuThieuGia: number;

  tongChiPhiNhapDuKien: number;

  danhSachMon: MonAn[];
  danhSachNguyenLieu: NguyenLieu[];

  ghiChu: string;
};

function so(value?: number | null) {
  if (value == null) return "—";

  return value.toLocaleString("vi-VN", {
    maximumFractionDigits: 4,
  });
}

function tien(value?: number | null) {
  if (value == null) return "Chưa xác định";

  return Math.round(value)
    .toLocaleString("vi-VN") + " đ";
}

function ngay(value?: string) {
  if (!value) return "—";

  return value.substring(0, 10)
    .split("-")
    .reverse()
    .join("/");
}

function layLoi(error: unknown) {
  if (axios.isAxiosError(error)) {
    if (error.response?.status === 401) {
      return "Phiên đăng nhập hết hạn. Vui lòng đăng nhập lại.";
    }

    if (error.response?.status === 403) {
      return "Chức năng này chỉ dành cho chủ quán.";
    }

    return error.response?.data?.message ||
      `Lỗi API: ${error.response?.status || "Mất kết nối"}`;
  }

  return error instanceof Error
    ? error.message
    : "Không thể tải dữ liệu.";
}

function Stat({
  label,
  value,
  note,
}: {
  label: string;
  value: string;
  note?: string;
}) {
  return (
    <div className="dt-stat">
      <span>{label}</span>
      <strong>{value}</strong>
      {note && <small>{note}</small>}
    </div>
  );
}

function tenTrangThai(value: string) {
  const map: Record<string, string> = {
    DuTon: "Đủ tồn kho",
    CanNhap: "Cần nhập",
    HetHang: "Hết hàng",
    ChuaCoTonKho: "Chưa có tồn kho",
    ChuaDuDuLieu: "Thiếu dữ liệu",
  };

  return map[value] || value;
}

export default function DuBaoBOMTab() {
  const navigate = useNavigate();

  const [chiNhanhs, setChiNhanhs] =
    useState<ChiNhanh[]>([]);

  const [maChiNhanh, setMaChiNhanh] =
    useState("");

  const [soNgay, setSoNgay] =
    useState("7");

  const [lichSu, setLichSu] =
    useState("180");

  const [ketQua, setKetQua] =
    useState<KetQua | null>(null);

  const [loading, setLoading] =
    useState(false);

  const [loi, setLoi] =
    useState("");

  const [tuKhoa, setTuKhoa] =
    useState("");

  const [danhMuc, setDanhMuc] =
    useState("all");

  const [trangThai, setTrangThai] =
    useState("all");

  const [tab, setTab] =
    useState<"nguyen-lieu" | "mon-an">(
      "nguyen-lieu"
    );

  const [chiTiet, setChiTiet] =
    useState<NguyenLieu | null>(null);

  // ==========================================
  // TẢI CHI NHÁNH
  // ==========================================

  useEffect(() => {
    async function taiChiNhanh() {
      try {
        const response =
          await api.get<ChiNhanh[]>(
            "/ChiNhanh"
          );

        const active =
          response.data.filter(
            c => c.trangThai
          );

        setChiNhanhs(active);

        if (active.length > 0) {
          setMaChiNhanh(
            String(active[0].maChiNhanh)
          );
        }

      } catch (error) {
        setLoi(layLoi(error));
      }
    }

    void taiChiNhanh();
  }, []);

  // ==========================================
  // GỌI API DỰ BÁO
  // ==========================================

  async function duBao() {
    if (!maChiNhanh || loading) return;

    try {
      setLoading(true);
      setLoi("");
      setKetQua(null);
      setChiTiet(null);
      setDanhMuc("all");
      setTrangThai("all");

      const response =
        await api.get<KetQua>(
          "/DuBaoBOM/du-bao",
          {
            params: {
              maChiNhanh:
                Number(maChiNhanh),

              soNgay:
                Number(soNgay),

              lichSu:
                Number(lichSu),
            },
          }
        );

      setKetQua(response.data);

    } catch (error) {
      setLoi(layLoi(error));

    } finally {
      setLoading(false);
    }
  }

  function xoaKetQua() {
    setKetQua(null);
    setChiTiet(null);
  }

  // ==========================================
  // BỘ LỌC
  // ==========================================

  const danhSach =
    ketQua?.danhSachNguyenLieu || [];

  const danhMucs = Array.from(
    new Set(
      danhSach.map(
        n => n.tenDanhMucNguyenLieu
      )
    )
  );

  const nguyenLieuLoc = danhSach
    .filter(n => {

      const dungTuKhoa =
        n.tenNguyenLieu.toLowerCase()
          .includes(
            tuKhoa.trim().toLowerCase()
          );

      const dungDanhMuc =
        danhMuc === "all" ||
        n.tenDanhMucNguyenLieu ===
          danhMuc;

      const dungTrangThai =
        trangThai === "all" ||

        (
          trangThai === "can-nhap" &&
          (n.deXuatNhap || 0) > 0
        ) ||

        (
          trangThai === "hai-nguon" &&
          n.duBaoBOM != null &&
          n.duBaoTrucTiep != null
        ) ||

        n.trangThai === trangThai;

      return dungTuKhoa &&
        dungDanhMuc &&
        dungTrangThai;

    })
    .sort((a, b) =>
      (b.chiPhiNhapDuKien || 0) -
      (a.chiPhiNhapDuKien || 0)
    );

  const monAnLoc =
    [...(ketQua?.danhSachMon || [])]
      .filter(m =>
        m.tenMon.toLowerCase()
          .includes(
            tuKhoa.trim().toLowerCase()
          )
      )
      .sort((a, b) =>
        b.soLuongDuBao -
        a.soLuongDuBao
      );

  // ==========================================
  // GIAO DIỆN
  // ==========================================

  return (
    <div className="ma-page ai-page dbnl-page">

      <div className="ma-heading">
        <div>
          <h1>Dự báo nguyên liệu theo BOM</h1>

          <p>
            Phân tích doanh số kết hợp
            định mức chế biến.
          </p>
        </div>

        <div className="ma-actions">
          <button
            className="ma-btn ma-outline"
            onClick={() =>
              navigate("/dinh-muc-nguyen-lieu")
            }
          >
            Quản lý định mức
          </button>

          <button
            className="ma-btn ma-outline"
            onClick={() =>
              navigate("/dashboard")
            }
          >
            ← Dashboard
          </button>
        </div>
      </div>

      {/* BANNER */}

      <section className="ai-banner">

        <small>RESTOREVENUE AI — BOM</small>

        <h2>Dự báo nhu cầu theo doanh số</h2>

        <p>
          Kết hợp dự báo số lượng món bán,
          định mức nguyên liệu và lịch sử
          tiêu dùng để xây dựng kế hoạch
          nhập hàng.
        </p>

      </section>

      {/* CẤU HÌNH */}

      <section className="ma-panel">

        <h2>Cấu hình dự báo</h2>

        <div className="dt-filter-grid">

          <div className="ma-field">

            <label>Chi nhánh</label>

            <select
              value={maChiNhanh}
              disabled={loading}
              onChange={e => {
                setMaChiNhanh(e.target.value);
                xoaKetQua();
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

          </div>

          <div className="ma-field">

            <label>Dữ liệu lịch sử</label>

            <select
              value={lichSu}
              disabled={loading}
              onChange={e => {
                setLichSu(e.target.value);
                xoaKetQua();
              }}
            >
              <option value="90">
                90 ngày
              </option>

              <option value="180">
                180 ngày
              </option>

              <option value="365">
                365 ngày
              </option>
            </select>

          </div>

          <div className="ma-field">

            <label>Khoảng dự báo</label>

            <select
              value={soNgay}
              disabled={loading}
              onChange={e => {
                setSoNgay(e.target.value);
                xoaKetQua();
              }}
            >
              <option value="7">
                7 ngày
              </option>

              <option value="14">
                14 ngày
              </option>

              <option value="30">
                30 ngày
              </option>
            </select>

          </div>

          <button
            className="ma-btn ma-primary"
            disabled={loading || !maChiNhanh}
            onClick={() => void duBao()}
          >
            {loading
              ? "Đang phân tích..."
              : "Thực hiện dự báo"}
          </button>

        </div>

      </section>

      {loi && (
        <div className="ma-error">
          {loi}
        </div>
      )}

      {loading && (
        <section className="ma-panel ma-empty">
          Đang phân tích doanh số và định mức...
        </section>
      )}

      {!ketQua && !loading && !loi && (
        <section className="ma-panel ma-empty">
          Chọn chi nhánh và thực hiện dự báo.
        </section>
      )}

      {ketQua && !ketQua.duDuLieu && (
        <section className="ma-panel">

          <h2>Chưa đủ dữ liệu</h2>

          <p className="ai-warning">
            {ketQua.message}
          </p>

        </section>
      )}

      {/* KẾT QUẢ */}

      {ketQua?.duDuLieu && (
        <>

          <section className="ma-panel">

            <h2>{ketQua.tenChiNhanh}</h2>

            <p>
              Dự báo từ
              {" "}
              {ngay(ketQua.tuNgayDuBao)}
              {" đến "}
              {ngay(ketQua.denNgayDuBao)}
            </p>

          </section>

          <div className="dt-stats">

            <Stat
              label="Món được dự báo"
              value={
                `${ketQua.soMonDuocDuBao}/` +
                ketQua.tongMonDangBan
              }
            />

            <Stat
              label="Món quy đổi theo BOM"
              value={
                `${ketQua.soMonDuocQuyDoiBOM}/` +
                ketQua.tongMonDangBan
              }
            />

            <Stat
              label="Nguyên liệu có hai nguồn"
              value={
                so(
                  ketQua.soNguyenLieuCoHaiNguon
                )
              }
            />

            <Stat
              label="Nguyên liệu cần nhập"
              value={
                so(
                  ketQua.soNguyenLieuCanNhap
                )
              }
            />

            <Stat
              label="Chi phí nhập dự kiến"
              value={
                tien(
                  ketQua.tongChiPhiNhapDuKien
                )
              }
              note="Chỉ tính mặt hàng có giá nhập"
            />

          </div>

          <div className="ai-warning">
            Đề xuất dựa trên định mức và dữ liệu
            hiện có. Không sử dụng làm kế hoạch
            nhập thực tế khi chưa xác nhận
            công thức, đơn giá và số lượng.
          </div>

          {(ketQua.monChuaCoBOM || [])
            .length > 0 && (
            <div className="ai-warning">

              <strong>
                Món chưa có BOM hợp lệ:
              </strong>

              {" "}

              {ketQua.monChuaCoBOM.join(", ")}

            </div>
          )}

          {(ketQua.monThieuLichSu || [])
            .length > 0 && (
            <div className="ai-warning">

              <strong>
                Món thiếu lịch sử:
              </strong>

              {" "}

              {ketQua.monThieuLichSu.join(", ")}

            </div>
          )}

          {ketQua.soNguyenLieuThieuGia > 0 && (
            <div className="ai-warning">
              Có {ketQua.soNguyenLieuThieuGia}
              {" "}nguyên liệu cần nhập
              nhưng chưa có đơn giá.
            </div>
          )}

          {/* TAB KẾT QUẢ */}

          <section className="ma-panel">

            <div className="dbnl-categories">

              <button
                className={`ma-btn ${
                  tab === "nguyen-lieu"
                    ? "ma-primary"
                    : "ma-outline"
                }`}
                onClick={() => {
                  setTab("nguyen-lieu");
                  setTuKhoa("");
                }}
              >
                So sánh nhu cầu nguyên liệu
              </button>

              <button
                className={`ma-btn ${
                  tab === "mon-an"
                    ? "ma-primary"
                    : "ma-outline"
                }`}
                onClick={() => {
                  setTab("mon-an");
                  setTuKhoa("");
                }}
              >
                Dự báo số lượng món bán
              </button>

            </div>

            {/* TAB NGUYÊN LIỆU */}

            {tab === "nguyen-lieu" && (
              <>

                <h2>
                  So sánh hai phương pháp dự báo
                </h2>

                <p>
                  Nhu cầu theo BOM được đối chiếu
                  với nhu cầu từ lịch sử tiêu dùng.
                </p>

                <div className="ma-filters">

                  <input
                    placeholder="Tìm nguyên liệu..."
                    value={tuKhoa}
                    onChange={e =>
                      setTuKhoa(e.target.value)
                    }
                  />

                  <select
                    value={danhMuc}
                    onChange={e =>
                      setDanhMuc(e.target.value)
                    }
                  >

                    <option value="all">
                      Tất cả danh mục
                    </option>

                    {danhMucs.map(d => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}

                  </select>

                  <select
                    value={trangThai}
                    onChange={e =>
                      setTrangThai(e.target.value)
                    }
                  >

                    <option value="all">
                      Tất cả trạng thái
                    </option>

                    <option value="can-nhap">
                      Cần nhập
                    </option>

                    <option value="hai-nguon">
                      Có cả hai nguồn dự báo
                    </option>

                    <option value="DuTon">
                      Đủ tồn kho
                    </option>

                    <option value="HetHang">
                      Hết hàng
                    </option>

                    <option value="ChuaCoTonKho">
                      Chưa có tồn kho
                    </option>

                    <option value="ChuaDuDuLieu">
                      Thiếu dữ liệu
                    </option>

                  </select>

                </div>

                <div className="ma-table-wrapper">

                  <table
                    className="ma-table dbnl-table"
                  >

                    <thead>
                      <tr>
                        <th>Nguyên liệu</th>
                        <th>ĐVT</th>
                        <th>Tồn kho</th>
                        <th>Dự báo BOM</th>
                        <th>Dự báo trực tiếp</th>
                        <th>Chênh lệch</th>
                        <th>Đề xuất nhập</th>
                        <th>Nguồn đề xuất</th>
                        <th>Chi phí</th>
                        <th>Trạng thái</th>
                        <th>Chi tiết</th>
                      </tr>
                    </thead>

                    <tbody>

                      {nguyenLieuLoc.map(n => (
                        <tr key={n.maNguyenLieu}>

                          <td>

                            <strong>
                              {n.tenNguyenLieu}
                            </strong>

                            {n.coDinhMucGiaDinh && (
                              <div
                                style={{
                                  fontSize: 11,
                                  color: "#a47724",
                                  marginTop: 5,
                                }}
                              >
                                BOM giả định
                              </div>
                            )}

                          </td>

                          <td>{n.donViTinh}</td>

                          <td>
                            {so(n.tonHienTai)}
                          </td>

                          <td>
                            {so(n.duBaoBOM)}
                          </td>

                          <td>
                            {so(n.duBaoTrucTiep)}
                          </td>

                          <td>
                            {n.tyLeChenhLech == null
                              ? "—"
                              : `${
                                  n.tyLeChenhLech > 0
                                    ? "+"
                                    : ""
                                }${
                                  so(n.tyLeChenhLech)
                                }%`}
                          </td>

                          <td
                            className={
                              (n.deXuatNhap || 0) > 0
                                ? "dbnl-need"
                                : ""
                            }
                          >
                            {so(n.deXuatNhap)}
                          </td>

                          <td>
                            {n.nguonDeXuat === "BOM"
                              ? "Theo BOM"
                              : n.nguonDeXuat ===
                                "TrucTiep"
                                ? "Tiêu dùng"
                                : "Chưa xác định"}
                          </td>

                          <td>
                            {tien(
                              n.chiPhiNhapDuKien
                            )}
                          </td>

                          <td>
                            {tenTrangThai(n.trangThai)}
                          </td>

                          <td>

                            <button
                              className="ma-btn ma-outline ma-small"
                              onClick={() =>
                                setChiTiet(n)
                              }
                            >
                              Xem
                            </button>

                          </td>

                        </tr>
                      ))}

                      {!nguyenLieuLoc.length && (
                        <tr>
                          <td
                            colSpan={11}
                            className="ma-empty"
                          >
                            Không tìm thấy nguyên liệu.
                          </td>
                        </tr>
                      )}

                    </tbody>

                  </table>

                </div>

                <p className="dbnl-result-note">
                  Hiển thị
                  {" "}
                  {nguyenLieuLoc.length}/
                  {danhSach.length}
                  {" "}nguyên liệu.
                </p>

              </>
            )}

            {/* TAB DỰ BÁO MÓN ĂN */}

            {tab === "mon-an" && (
              <>

                <h2>Dự báo số lượng món bán</h2>

                <div className="ma-filters">

                  <input
                    placeholder="Tìm món ăn..."
                    value={tuKhoa}
                    onChange={e =>
                      setTuKhoa(e.target.value)
                    }
                  />

                </div>

                <div className="ma-table-wrapper">

                  <table className="ma-table">

                    <thead>
                      <tr>
                        <th>Món ăn</th>
                        <th>Giá bán</th>
                        <th>Số lượng dự báo</th>
                        <th>Doanh thu ước tính</th>
                        <th>Mô hình</th>
                        <th>WAPE</th>
                        <th>Định mức</th>
                      </tr>
                    </thead>

                    <tbody>

                      {monAnLoc.map(m => (
                        <tr key={m.maMon}>

                          <td>
                            <strong>
                              {m.tenMon}
                            </strong>
                          </td>

                          <td>
                            {tien(m.giaBan)}
                          </td>

                          <td>
                            {so(m.soLuongDuBao)}
                          </td>

                          <td>
                            {tien(
                              m.doanhThuUocTinh
                            )}
                          </td>

                          <td>
                            {m.moHinh}
                          </td>

                          <td>
                            {m.wape == null
                              ? "—"
                              : `${so(m.wape)}%`}
                          </td>

                          <td>
                            {m.coBOM
                              ? "Có BOM"
                              : "Chưa có BOM"}
                          </td>

                        </tr>
                      ))}

                      {!monAnLoc.length && (
                        <tr>
                          <td colSpan={7}>
                            Không tìm thấy món ăn.
                          </td>
                        </tr>
                      )}

                    </tbody>

                    <tfoot>
                      <tr>

                        <td colSpan={2}>
                          <strong>
                            Tổng theo bộ lọc
                          </strong>
                        </td>

                        <td>
                          <strong>
                            {so(
                              monAnLoc.reduce(
                                (sum, m) =>
                                  sum +
                                  m.soLuongDuBao,
                                0
                              )
                            )}
                          </strong>
                        </td>

                        <td>
                          <strong>
                            {tien(
                              monAnLoc.reduce(
                                (sum, m) =>
                                  sum +
                                  m.doanhThuUocTinh,
                                0
                              )
                            )}
                          </strong>
                        </td>

                        <td colSpan={3}></td>

                      </tr>
                    </tfoot>

                  </table>

                </div>

                <p className="dbnl-result-note">
                  Số lượng dự báo là giá trị kỳ vọng
                  nên có thể chứa số thập phân.
                </p>

              </>
            )}

          </section>

          {/* GIẢI THÍCH PHƯƠNG PHÁP */}

          <section className="ma-panel">

            <h2>Phương pháp phân tích</h2>

            <div className="ai-model-info">

              <p>
                <strong>Phương pháp BOM:</strong>
                {" "}
                Số lượng món dự báo nhân với
                định mức nguyên liệu tương ứng.
              </p>

              <p>
                <strong>Phương pháp trực tiếp:</strong>
                {" "}
                Dự báo từ lịch sử xuất kho
                tiêu dùng hằng ngày.
              </p>

              <p>
                <strong>Đề xuất nhập:</strong>
                {" "}
                Nhu cầu dự báo cộng tồn tối thiểu
                trừ số lượng tồn hiện tại.
              </p>

              <p>
                <strong>Chênh lệch:</strong>
                {" "}
                Mức khác biệt giữa hai phương pháp,
                không phải tỷ lệ hao hụt thực tế.
              </p>

            </div>

          </section>

          <p className="ai-disclaimer">
            {ketQua.ghiChu}
          </p>

        </>
      )}

      {/* CHI TIẾT NGUYÊN LIỆU */}

      {chiTiet && (
        <div className="ma-modal-overlay">

          <div className="ma-modal dbnl-modal">

            <div className="ma-modal-header">

              <h2>{chiTiet.tenNguyenLieu}</h2>

              <button
                className="ma-close"
                onClick={() =>
                  setChiTiet(null)
                }
              >
                ×
              </button>

            </div>

            <p>
              {chiTiet.tenDanhMucNguyenLieu}
              {" — Đơn vị: "}
              {chiTiet.donViTinh}
            </p>

            <div className="dt-stats">

              <Stat
                label="Nhu cầu BOM"
                value={
                  so(chiTiet.duBaoBOM)
                }
              />

              <Stat
                label="Nhu cầu trực tiếp"
                value={
                  so(chiTiet.duBaoTrucTiep)
                }
              />

              <Stat
                label="Tồn hiện tại"
                value={
                  so(chiTiet.tonHienTai)
                }
              />

              <Stat
                label="Đề xuất nhập"
                value={
                  so(chiTiet.deXuatNhap)
                }
              />

            </div>

            <h3>So sánh nhu cầu dự báo</h3>

            {[
              {
                label: "Dự báo theo BOM",
                value: chiTiet.duBaoBOM,
                color: "#23744e",
              },
              {
                label: "Dự báo trực tiếp",
                value: chiTiet.duBaoTrucTiep,
                color: "#c99a43",
              },
            ].map(item => (

              <div
                className="dt-bar-item"
                key={item.label}
              >

                <div className="dt-bar-heading">

                  <span>{item.label}</span>

                  <strong>
                    {item.value == null
                      ? "Chưa xác định"
                      : `${so(item.value)} ${
                          chiTiet.donViTinh
                        }`}
                  </strong>

                </div>

                <div className="dt-bar-track">

                  <div
                    className="dt-bar-fill"
                    style={{
                      background: item.color,

                      width: `${
                        (item.value || 0) /
                        Math.max(
                          1,
                          chiTiet.duBaoBOM || 0,
                          chiTiet.duBaoTrucTiep || 0
                        ) * 100
                      }%`,
                    }}
                  />

                </div>

              </div>

            ))}

            <div className="ai-model-info">

              <p>
                <strong>
                  Chênh lệch số lượng:
                </strong>
                {" "}
                {so(chiTiet.chenhLech)}
                {" "}
                {chiTiet.donViTinh}
              </p>

              <p>
                <strong>
                  Mô hình tiêu dùng:
                </strong>
                {" "}
                {chiTiet.moHinhTrucTiep ||
                  "Chưa xác định"}
              </p>

              <p>
                <strong>
                  WAPE trực tiếp:
                </strong>
                {" "}
                {chiTiet.wapeTrucTiep == null
                  ? "—"
                  : `${so(
                      chiTiet.wapeTrucTiep
                    )}%`}
              </p>

              <p>
                <strong>Đơn giá nhập:</strong>
                {" "}
                {tien(chiTiet.donGiaNhap)}
              </p>

              <p>
                <strong>Chi phí dự kiến:</strong>
                {" "}
                {tien(
                  chiTiet.chiPhiNhapDuKien
                )}
              </p>

            </div>

            {chiTiet.coDinhMucGiaDinh && (
              <div className="ai-warning">
                Kết quả sử dụng định mức giả định.
              </div>
            )}

            <h3>Nhu cầu BOM từng ngày</h3>

            <div className="ma-table-wrapper">

              <table className="ma-table">

                <thead>
                  <tr>
                    <th>Ngày</th>
                    <th>Nhu cầu</th>
                    <th>ĐVT</th>
                  </tr>
                </thead>

                <tbody>

                  {(chiTiet.chiTietNgay || [])
                    .map(d => (
                      <tr key={d.ngay}>

                        <td>{ngay(d.ngay)}</td>

                        <td>
                          {so(d.nhuCauBOM)}
                        </td>

                        <td>
                          {chiTiet.donViTinh}
                        </td>

                      </tr>
                    ))}

                </tbody>

              </table>

            </div>

            <div className="ma-form-actions">

              <button
                className="ma-btn ma-primary"
                onClick={() =>
                  setChiTiet(null)
                }
              >
                Đóng
              </button>

            </div>

          </div>

        </div>
      )}

    </div>
  );
}
