import { useRef, useState } from "react";
import ExcelJS from "exceljs";
import api from "../services/api";

type BangLuong = {
  maBangLuong: number;
  maNhanVien: number;
  hoTenNhanVien: string;
  tenChiNhanh: string;
  maChiNhanh: number;
  thang: number;
  nam: number;
  tongSoGiayLam: number;
  tongTienLuong: number;
  tongTienThuong: number;
  tongThanhToan: number;
  trangThai: string;
  ghiChu: string | null;
};

type ChiTietLuong = {
  maXacNhan: number;
  maChiNhanh: number;
  ngayLam: string;
  gioBatDau: string;
  gioKetThuc: string;
  soGiayLam: number;
  luongTheoGio: number;
  thanhTien: number;
};

type TienThuong = {
  maGhiNhan: number;
  noiDung: string;
  ngaySuViec: string;
  soTienThuong: number;
};

type ChiTietBangLuong = {
  bangLuong: BangLuong;
  chiTiet: ChiTietLuong[];
  tienThuong: TienThuong[];
};

type Props = {
  thang: number;
  nam: number;
  maChiNhanh: string;
  disabled?: boolean;
};

const GREEN = "155738";
const GOLD = "D8AD58";
const CREAM = "F7F5EF";

function ngayVN(value: string) {
  return value.slice(0, 10)
    .split("-")
    .reverse()
    .join("/");
}

function gioVN(value: string) {
  return ngayVN(value) + " " + value.slice(11, 19);
}

function trangThai(value: string) {
  if (value === "DaChot") return "Đã chốt";
  if (value === "BanNhap") return "Bản nháp";
  return value;
}

// ==========================================
// ĐỊNH DẠNG SHEET
// ==========================================

function taoSheet(
  workbook: ExcelJS.Workbook,
  name: string,
  title: string,
  subtitle: string,
  headers: string[],
  widths: number[]
) {
  const sheet = workbook.addWorksheet(name);

  const count = headers.length;

  sheet.columns = widths.map(width => ({ width }));

  sheet.mergeCells(1, 1, 1, count);

  const brand = sheet.getCell("A1");

  brand.value = "RESTOREVENUE AI";
  brand.font = {
    name: "Arial",
    size: 20,
    bold: true,
    color: { argb: "FFEDC675" },
  };

  brand.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF103F2D" },
  };

  brand.alignment = {
    horizontal: "center",
    vertical: "middle",
  };

  sheet.getRow(1).height = 42;

  sheet.mergeCells(2, 1, 2, count);

  const titleCell = sheet.getCell("A2");

  titleCell.value = title;
  titleCell.font = {
    name: "Arial",
    size: 17,
    bold: true,
    color: { argb: "FF" + GREEN },
  };

  titleCell.alignment = {
    horizontal: "center",
    vertical: "middle",
  };

  sheet.getRow(2).height = 35;

  sheet.mergeCells(3, 1, 3, count);

  sheet.getCell("A3").value = subtitle;
  sheet.getCell("A3").alignment = {
    horizontal: "center",
    vertical: "middle",
    wrapText: true,
  };

  sheet.getRow(3).height = 35;

  sheet.getRow(5).values = headers;
  sheet.getRow(5).height = 32;

  sheet.getRow(5).eachCell(cell => {
    cell.font = {
      name: "Arial",
      bold: true,
      size: 11,
      color: { argb: "FFFFFFFF" },
    };

    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF" + GREEN },
    };

    cell.alignment = {
      horizontal: "center",
      vertical: "middle",
      wrapText: true,
    };

    cell.border = {
      bottom: {
        style: "medium",
        color: { argb: "FF" + GOLD },
      },
    };
  });

  sheet.views = [
    {
      state: "frozen",
      ySplit: 5,
    },
  ];

  sheet.autoFilter = {
    from: { row: 5, column: 1 },
    to: { row: 5, column: count },
  };

  sheet.pageSetup = {
    paperSize: 9,
    orientation: "landscape",
    fitToPage: true,
    fitToWidth: 1,
    fitToHeight: 0,
    printTitlesRow: "1:5",
  };

  return sheet;
}

// ==========================================
// ĐỊNH DẠNG DÒNG DỮ LIỆU
// ==========================================

function dinhDangDong(
  row: ExcelJS.Row,
  count: number,
  moneyColumns: number[] = [],
  hourColumns: number[] = []
) {
  row.height = 28;

  for (let i = 1; i <= count; i++) {
    const cell = row.getCell(i);

    cell.font = {
      name: "Arial",
      size: 11,
      color: { argb: "FF244C36" },
    };

    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: {
        argb: row.number % 2 === 0
          ? "FFFFFFFF"
          : "FF" + CREAM,
      },
    };

    cell.alignment = {
      vertical: "middle",
      wrapText: true,
    };

    cell.border = {
      bottom: {
        style: "thin",
        color: { argb: "FFE1E7DB" },
      },
    };

    if (moneyColumns.includes(i)) {
      cell.numFmt = '#,##0.00" đ"';
      cell.alignment = {
        horizontal: "right",
        vertical: "middle",
      };
    }

    if (hourColumns.includes(i)) {
      cell.numFmt = "0.0000";
    }
  }
}

function dinhDangTong(row: ExcelJS.Row, count: number) {
  row.height = 34;

  for (let i = 1; i <= count; i++) {
    const cell = row.getCell(i);

    cell.font = {
      name: "Arial",
      size: 11,
      bold: true,
      color: { argb: "FFFFFFFF" },
    };

    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF" + GREEN },
    };

    cell.alignment = {
      vertical: "middle",
    };
  }
}

// ==========================================
// COMPONENT XUẤT EXCEL
// ==========================================

export default function XuatBangLuong({
  thang,
  nam,
  maChiNhanh,
  disabled = false,
}: Props) {
  const [loading, setLoading] = useState(false);
  const requestLock = useRef(false);

  async function xuatExcel() {
    if (requestLock.current || disabled) return;

    requestLock.current = true;
    setLoading(true);

    try {
      // LẤY DANH SÁCH BẢNG LƯƠNG ĐÃ LƯU

      const response = await api.get<BangLuong[]>(
        "/BangLuong",
        {
          params: {
            thang,
            nam,
            maChiNhanh:
              maChiNhanh === "all"
                ? undefined
                : Number(maChiNhanh),
          },
        }
      );

      const rows = response.data;

      if (!rows.length) {
        window.alert(
          "Chưa có bảng lương được lưu trong kỳ này."
        );
        return;
      }

      const soBanNhap = rows.filter(
        b => b.trangThai === "BanNhap"
      ).length;

      if (soBanNhap > 0) {
        const ok = window.confirm(
          `Có ${soBanNhap} bảng lương chưa chốt.\n` +
          "File Excel sẽ ghi rõ trạng thái bản nháp.\n" +
          "Bạn có muốn tiếp tục xuất không?"
        );

        if (!ok) return;
      }

      // LẤY CHI TIẾT THEO NHÓM ĐỂ GIẢM TẢI API

      const details: ChiTietBangLuong[] = [];

      for (let i = 0; i < rows.length; i += 5) {
        const batch = rows.slice(i, i + 5);

        const results = await Promise.all(
          batch.map(b =>
            api.get<ChiTietBangLuong>(
              `/BangLuong/${b.maBangLuong}`
            )
          )
        );

        results.forEach(result => {
          details.push(result.data);
        });
      }

      const salaries = details.map(d => d.bangLuong);

      // KIỂM TRA DỮ LIỆU CÓ THAY ĐỔI TRONG LÚC TẢI

      const changed = salaries.some(b => {
        const old = rows.find(
          r => r.maBangLuong === b.maBangLuong
        );

        return !old ||
          old.tongThanhToan !== b.tongThanhToan ||
          old.tongSoGiayLam !== b.tongSoGiayLam ||
          old.tongTienLuong !== b.tongTienLuong ||
          old.tongTienThuong !== b.tongTienThuong ||
          old.trangThai !== b.trangThai ||
          old.maChiNhanh !== b.maChiNhanh;
      });

      if (changed) {
        window.alert(
          "Dữ liệu bảng lương vừa thay đổi. Vui lòng xuất lại."
        );
        return;
      }

      const workbook = new ExcelJS.Workbook();

      workbook.creator = "RestoRevenue AI";
      workbook.created = new Date();

      const ky =
        `Tháng ${String(thang).padStart(2, "0")}/${nam}`;

      const chiNhanh =
        maChiNhanh === "all"
          ? "Toàn hệ thống"
          : salaries[0].tenChiNhanh;

      const subtitle =
        `${ky} | ${chiNhanh} | ` +
        "Lương cơ bản và thưởng";

      // ======================================
      // SHEET 1: TỔNG HỢP LƯƠNG
      // ======================================

      const sheet1 = taoSheet(
        workbook,
        "Tong hop luong",
        "BẢNG TỔNG HỢP TIỀN LƯƠNG",
        subtitle,
        [
          "STT",
          "Mã NV",
          "Họ và tên",
          "Chi nhánh",
          "Tổng giờ làm",
          "Lương cơ bản",
          "Tiền thưởng",
          "Tổng cộng",
          "Trạng thái",
          "Ghi chú",
        ],
        [8, 12, 30, 38, 18, 22, 22, 23, 18, 40]
      );

      salaries.forEach((b, i) => {
        const row = sheet1.addRow([
          i + 1,
          b.maNhanVien,
          b.hoTenNhanVien,
          b.tenChiNhanh,
          b.tongSoGiayLam / 3600,
          b.tongTienLuong,
          b.tongTienThuong,
          b.tongThanhToan,
          trangThai(b.trangThai),
          b.ghiChu || "",
        ]);

        dinhDangDong(row, 10, [6, 7, 8], [5]);

        row.getCell(8).font = {
          bold: true,
          color: { argb: "FF" + GREEN },
        };

        row.getCell(9).fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: {
            argb: b.trangThai === "DaChot"
              ? "FFE3EFE0"
              : "FFFFEDC5",
          },
        };
      });

      const total = sheet1.addRow([
        "",
        "",
        "TỔNG CỘNG",
        "",
        salaries.reduce(
          (s, b) => s + b.tongSoGiayLam,
          0
        ) / 3600,
        salaries.reduce(
          (s, b) => s + b.tongTienLuong, 0
        ),
        salaries.reduce(
          (s, b) => s + b.tongTienThuong, 0
        ),
        salaries.reduce(
          (s, b) => s + b.tongThanhToan, 0
        ),
        "",
        "",
      ]);

      dinhDangDong(total, 10, [6, 7, 8], [5]);
      dinhDangTong(total, 10);

      sheet1.addRow([]);

      sheet1.mergeCells(
        sheet1.rowCount + 1,
        1,
        sheet1.rowCount + 1,
        10
      );

      const note = sheet1.getCell(
        sheet1.rowCount,
        1
      );

      note.value =
        "Lưu ý: Chưa bao gồm phụ trội làm thêm giờ, " +
        "bảo hiểm, thuế và phụ cấp. " +
        "Bảng lương đã chốt không đồng nghĩa đã thanh toán.";

      note.alignment = {
        wrapText: true,
        vertical: "middle",
      };

      note.font = {
        italic: true,
        size: 10,
        color: { argb: "FF98732D" },
      };

      sheet1.getRow(sheet1.rowCount).height = 32;

      // ======================================
      // SHEET 2: CHI TIẾT GIỜ CÔNG
      // ======================================

      const sheet2 = taoSheet(
        workbook,
        "Chi tiet gio cong",
        "CHI TIẾT GIỜ CÔNG TÍNH LƯƠNG",
        subtitle,
        [
          "STT",
          "Mã NV",
          "Họ và tên",
          "Mã chi nhánh",
          "Ngày làm",
          "Giờ bắt đầu",
          "Giờ kết thúc",
          "Số giờ làm",
          "Lương theo giờ",
          "Thành tiền",
          "Trạng thái lương",
        ],
        [8, 12, 30, 16, 17, 25, 25, 17, 22, 23, 20]
      );

      let stt = 1;

      for (const detail of details) {
        for (const ca of detail.chiTiet) {
          const row = sheet2.addRow([
            stt++,
            detail.bangLuong.maNhanVien,
            detail.bangLuong.hoTenNhanVien,
            ca.maChiNhanh,
            ngayVN(ca.ngayLam),
            gioVN(ca.gioBatDau),
            gioVN(ca.gioKetThuc),
            ca.soGiayLam / 3600,
            ca.luongTheoGio,
            ca.thanhTien,
            trangThai(detail.bangLuong.trangThai),
          ]);

          dinhDangDong(row, 11, [9, 10], [8]);
        }
      }

      // ======================================
      // SHEET 3: CHI TIẾT TIỀN THƯỞNG
      // ======================================

      const sheet3 = taoSheet(
        workbook,
        "Chi tiet tien thuong",
        "CHI TIẾT TIỀN THƯỞNG",
        subtitle,
        [
          "STT",
          "Mã NV",
          "Họ và tên",
          "Chi nhánh",
          "Mã ghi nhận",
          "Ngày ghi nhận",
          "Nội dung",
          "Tiền thưởng",
          "Trạng thái lương",
        ],
        [8, 12, 30, 35, 15, 20, 55, 23, 20]
      );

      stt = 1;

      for (const detail of details) {
        for (const bonus of detail.tienThuong) {
          const row = sheet3.addRow([
            stt++,
            detail.bangLuong.maNhanVien,
            detail.bangLuong.hoTenNhanVien,
            detail.bangLuong.tenChiNhanh,
            bonus.maGhiNhan,
            ngayVN(bonus.ngaySuViec),
            bonus.noiDung,
            bonus.soTienThuong,
            trangThai(detail.bangLuong.trangThai),
          ]);

          dinhDangDong(row, 9, [8]);

          row.height = Math.max(
            28,
            Math.min(
              180,
              Math.ceil(bonus.noiDung.length / 45) * 15
            )
          );
        }
      }

      // ======================================
      // TẠO FILE XLSX
      // ======================================

      const buffer = await workbook.xlsx.writeBuffer();

      const blob = new Blob(
        [new Uint8Array(buffer)],
        {
          type:
            "application/vnd.openxmlformats-officedocument" +
            ".spreadsheetml.sheet",
        }
      );

      const url = URL.createObjectURL(blob);

      const link = document.createElement("a");

      const suffix =
        maChiNhanh === "all"
          ? "ToanHeThong"
          : `ChiNhanh_${maChiNhanh}`;

      link.href = url;

      link.download =
        `BangLuong_${nam}_` +
        `${String(thang).padStart(2, "0")}_` +
        `${suffix}.xlsx`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.setTimeout(() => {
        URL.revokeObjectURL(url);
      }, 1000);

    } catch (error) {
      console.error("Lỗi xuất bảng lương:", error);

      window.alert(
        "Không thể xuất Excel. Hãy kiểm tra Backend và thử lại."
      );

    } finally {
      requestLock.current = false;
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      className="bl-btn primary"
      disabled={disabled || loading}
      onClick={() => void xuatExcel()}
      style={{
        background: "#23744e",
        borderColor: "#155738",
      }}
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M12 3v12M7 10l5 5 5-5" />
        <path d="M4 16v5h16v-5" />
      </svg>

      {loading ? "Đang xuất Excel..." : "Xuất Excel"}
    </button>
  );
}