
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import api from "../services/api";
import "./ChamCongPage.css";
import useFaceScan from "../hooks/useFaceScan";
import ChamCongCanXuLy from "./ChamCongCanXuLy";

import FaceScanOverlay from "../components/FaceScanOverlay";

type User = {
  maTaiKhoan: number;
  tenDangNhap: string;
  vaiTro: string;
};

type TrangThai = {
  maNhanVien: number;
  hoTen: string;
  maChiNhanh: number;
  tenChiNhanh: string;
  dangLamViec: boolean;
  conCaDangMo: boolean;
  daCauHinhViTri: boolean;
  loaiChamCongTiepTheo: "VaoCa" | "RaCa";
  banKinhChamCong: number;
  thoiGianMayChu: string;
};

type ViTri = {
  viDo: number;
  kinhDo: number;
  doChinhXacGPS: number;
  timestamp: number;
};

type ChamCong = {
  maChamCong: number;
  maNhanVien: number;
  hoTen: string;
  maChiNhanh: number;
  tenChiNhanh: string;
  thoiGian: string;
  loaiChamCong: string;
  hinhAnh?: string | null;
  viDo?: number | null;
  kinhDo?: number | null;
  khoangCach?: number | null;
  doChinhXacGPS?: number | null;
  phuongThuc: string;
};

type ChiNhanh = {
  maChiNhanh: number;
  tenChiNhanh: string;
  diaChi: string;
  viDo?: number | null;
  kinhDo?: number | null;
  banKinhChamCong: number;
};

type Tab =
  | "cham-cong"
  | "lich-su"
  | "cau-hinh"
  | "can-xu-ly";

function layLoi(error: unknown) {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data;

    if (typeof data?.message === "string")
      return data.message;

    if (data?.errors)
      return Object.values(data.errors)
        .flat()
        .join(" ");

    if (error.response?.status === 403)
      return "Bạn không có quyền truy cập.";

    if (error.response?.status === 401)
      return "Phiên đăng nhập đã hết hạn.";
  }

  if (error instanceof Error)
    return error.message;

  return "Có lỗi xảy ra. Vui lòng thử lại.";
}

function docNgay(value: string) {
  return new Date(
    /(?:Z|[+-]\d{2}:\d{2})$/i.test(value)
      ? value
      : value + "+07:00"
  );
}

function dinhDangNgay(value: string) {
  return docNgay(value).toLocaleString("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
  });
}

function ngayHienTai() {
  return new Date(Date.now() + 7 * 3600000)
    .toISOString()
    .slice(0, 10);
}

function layViTriGPS(): Promise<ViTri> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error(
        "Thiết bị không hỗ trợ định vị GPS."
      ));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      position => resolve({
        viDo: position.coords.latitude,
        kinhDo: position.coords.longitude,
        doChinhXacGPS: position.coords.accuracy,
        timestamp: position.timestamp,
      }),

      error => {
        let message = "Không thể lấy vị trí hiện tại.";

        if (error.code === 1)
          message = "Bạn chưa cấp quyền truy cập vị trí.";

        if (error.code === 2)
          message = "Không xác định được vị trí. Hãy bật GPS.";

        if (error.code === 3)
          message = "GPS phản hồi quá chậm. Vui lòng thử lại.";

        reject(new Error(message));
      },

      {
        enableHighAccuracy: true,
        timeout: 20000,
        maximumAge: 0,
      }
    );
  });
}

function CameraIcon() {
  return (
    <svg viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round">
      <path d="M4 7h4l2-3h4l2 3h4a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Z" />
      <circle cx="12" cy="14" r="4" />
    </svg>
  );
}

function AnhChamCong({
  record,
}: {
  record: ChamCong;
}) {
  const [src, setSrc] = useState("");
  const [loi, setLoi] = useState(false);

  useEffect(() => {
    if (!record.hinhAnh) return;

    let cancelled = false;
    let objectUrl = "";

    const controller = new AbortController();

    api.get(
      `/ChamCong/${record.maChamCong}/anh`,
      {
        responseType: "blob",
        signal: controller.signal,
      }
    ).then(response => {
      if (cancelled) return;

      objectUrl = URL.createObjectURL(response.data);
      setSrc(objectUrl);

    }).catch(() => {
      if (!cancelled) setLoi(true);
    });

    return () => {
      cancelled = true;
      controller.abort();

      if (objectUrl)
        URL.revokeObjectURL(objectUrl);
    };
  }, [record.maChamCong, record.hinhAnh]);

  if (!record.hinhAnh || loi) {
    return (
      <div className="cc-photo-empty">
        <CameraIcon />
        <span>Không có ảnh xác thực</span>
      </div>
    );
  }

  if (!src) {
    return (
      <div className="cc-photo-empty">
        Đang tải ảnh...
      </div>
    );
  }

  return (
    <div className="cc-stamped-photo">
      <img
        src={src}
        alt={`Ảnh chấm công ${record.hoTen}`}
        onError={() => setLoi(true)}
      />

      <div className="cc-photo-stamp">
        <strong>{record.hoTen}</strong>
        <span>{dinhDangNgay(record.thoiGian)}</span>
        <span>{record.tenChiNhanh}</span>

        {record.viDo != null &&
          record.kinhDo != null && (
            <span>
              GPS: {record.viDo.toFixed(6)},
              {" "}{record.kinhDo.toFixed(6)}
            </span>
        )}

        {record.khoangCach != null && (
          <span>
            Cách quán: {record.khoangCach.toFixed(1)} m
          </span>
        )}
      </div>
    </div>
  );
}

export default function ChamCongPage() {
  const navigate = useNavigate();

  const [user] = useState<User | null>(() => {
    try {
      return JSON.parse(
        localStorage.getItem("user") || "null"
      );
    } catch {
      return null;
    }
  });

  const laChuQuan = user?.vaiTro === "ChuQuan";
  const laQuanLy = user?.vaiTro === "QuanLyChiNhanh";
  const coQuyenQuanTri = laChuQuan || laQuanLy;

  const [tab, setTab] = useState<Tab>(() => {
  const params = new URLSearchParams(
    window.location.search
  );

  if (
    laChuQuan &&
    params.get("tab") === "can-xu-ly"
  ) {
    return "can-xu-ly";
  }

  return laChuQuan ? "lich-su" : "cham-cong";
});

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const mountedRef = useRef(true);
  const cameraSession = useRef(0);
  const requestLock = useRef(false);
  const countdownRef = useRef<number | null>(null);

  const [trangThai, setTrangThai] =
    useState<TrangThai | null>(null);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [checkingGPS, setCheckingGPS] = useState(false);

  const [loi, setLoi] = useState("");
  const [thongBao, setThongBao] = useState("");

  const [now, setNow] = useState(Date.now());

  const [cameraActive, setCameraActive] =
    useState(false);
 const faceAI = useFaceScan(
  videoRef,
  cameraActive
);

  const [cameraLoading, setCameraLoading] =
    useState(false);

  const [countdown, setCountdown] =
    useState<number | null>(null);

  const [anh, setAnh] = useState("");
  const [viTri, setViTri] = useState<ViTri | null>(null);
  const [lucChup, setLucChup] = useState(0);

  const [canDongBo, setCanDongBo] =
    useState(false);

  // ==========================================
  // DỮ LIỆU QUẢN TRỊ
  // ==========================================

  const [lichSu, setLichSu] =
    useState<ChamCong[]>([]);

  const [daTaiLichSu, setDaTaiLichSu] =
    useState(false);

  const [chiNhanhs, setChiNhanhs] =
    useState<ChiNhanh[]>([]);

  const [tuNgay, setTuNgay] =
    useState(ngayHienTai().slice(0, 7) + "-01");

  const [denNgay, setDenNgay] =
    useState(ngayHienTai());

  const [locChiNhanh, setLocChiNhanh] =
    useState("");

  const [tuKhoa, setTuKhoa] =
    useState("");

  const [locLoai, setLocLoai] =
    useState("all");

  const [xemAnh, setXemAnh] =
    useState<ChamCong | null>(null);

  // ==========================================
  // CẤU HÌNH TỌA ĐỘ CHI NHÁNH
  // ==========================================

  const [cnCauHinh, setCnCauHinh] =
    useState("");

  const [viDo, setViDo] = useState("");
  const [kinhDo, setKinhDo] = useState("");
  const [banKinh, setBanKinh] = useState("100");

  function xuLyLoi(error: unknown) {
    if (axios.isAxiosError(error) &&
        error.response?.status === 401) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      navigate("/login", { replace: true });
      return;
    }

    setLoi(layLoi(error));
  }

  function dungCamera() {
    cameraSession.current++;

    if (countdownRef.current !== null) {
      window.clearInterval(countdownRef.current);
      countdownRef.current = null;
    }

    streamRef.current?.getTracks()
      .forEach(track => track.stop());

    streamRef.current = null;

    if (videoRef.current)
      videoRef.current.srcObject = null;

    setCameraActive(false);
    setCameraLoading(false);
    setCountdown(null);
  }

  async function taiTrangThai() {
    try {
      setLoading(true);
      setLoi("");

      const response = await api.get<TrangThai>(
        "/ChamCong/trang-thai"
      );

      setTrangThai(response.data);

      setCanDongBo(false);

      return true;

    } catch (error) {
      setCanDongBo(true);
      xuLyLoi(error);
      return false;

    } finally {
      setLoading(false);
    }
  }

  async function taiChiNhanh() {
    try {
      const response = await api.get<ChiNhanh[]>(
        "/ChiNhanh"
      );

      setChiNhanhs(response.data);
    } catch (error) {
      xuLyLoi(error);
    }
  }

  async function taiLichSu() {
    try {
      setLoi("");

      if (!tuNgay || !denNgay || tuNgay > denNgay) {
        setLoi("Vui lòng chọn khoảng ngày hợp lệ.");
        return;
      }

      setLoading(true);

      const response = await api.get<ChamCong[]>(
        "/ChamCong",
        {
          params: {
            tuNgay,
            denNgay,
            maChiNhanh: locChiNhanh || undefined,
          },
        }
      );

      setLichSu(response.data);
      setDaTaiLichSu(true);

    } catch (error) {
      setDaTaiLichSu(false);
      xuLyLoi(error);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    mountedRef.current = true;

    if (!user) {
      navigate("/login", { replace: true });
      return;
    }

    if (laChuQuan) {
      void taiChiNhanh();
      void taiLichSu();
    } else {
      void taiTrangThai();
    }

    const timer = window.setInterval(
      () => setNow(Date.now()),
      1000
    );

    return () => {
      mountedRef.current = false;
      cameraSession.current++;

      window.clearInterval(timer);

      if (countdownRef.current !== null)
        window.clearInterval(countdownRef.current);

      streamRef.current?.getTracks()
        .forEach(track => track.stop());

      streamRef.current = null;
    };
  }, []);

  // Tắt camera khi rời trang trình duyệt.
  useEffect(() => {
    function visibilityChanged() {
      if (document.visibilityState === "hidden") {
        dungCamera();
      }
    }

    document.addEventListener(
      "visibilitychange",
      visibilityChanged
    );

    return () => document.removeEventListener(
      "visibilitychange",
      visibilityChanged
    );
  }, []);

  function doiTab(value: Tab) {
    if (saving || checkingGPS || loading)
      return;

    dungCamera();

    setAnh("");
    setViTri(null);
    setLucChup(0);

    setTab(value);
    setLoi("");
    setThongBao("");

    if (value === "cham-cong")
      void taiTrangThai();

    if (value === "lich-su")
      void taiLichSu();

    if (value === "cau-hinh")
      void taiChiNhanh();
  }

  // ==========================================
  // BƯỚC 1: LẤY VỊ TRÍ GPS
  // ==========================================

  async function kiemTraGPS() {
    if (checkingGPS || saving) return;

    try {
      setCheckingGPS(true);
      setLoi("");
      setViTri(null);
      setAnh("");
      setLucChup(0);

      dungCamera();

      const position = await layViTriGPS();

      if (!mountedRef.current) return;

      if (position.doChinhXacGPS >500) {
        setLoi(
          `GPS đang có sai số khoảng ${
            Math.round(position.doChinhXacGPS)
          } m. Hãy di chuyển đến nơi thoáng hơn và thử lại.`
        );

        return;
      }

      setViTri(position);

    } catch (error) {
      if (mountedRef.current)
        xuLyLoi(error);
    } finally {
      if (mountedRef.current)
        setCheckingGPS(false);
    }
  }

  // ==========================================
  // BƯỚC 2: MỞ CAMERA
  // ==========================================

  async function moCamera() {
    if (!viTri || saving || cameraLoading)
      return;

    if (!window.isSecureContext ||
        !navigator.mediaDevices?.getUserMedia) {
      setLoi(
        "Camera yêu cầu website chạy qua HTTPS hoặc localhost."
      );
      return;
    }

    dungCamera();

    const session = cameraSession.current;

    try {
      setLoi("");
      setAnh("");
      setLucChup(0);
      setCameraLoading(true);

      const stream =
        await navigator.mediaDevices.getUserMedia({
          audio: false,

          video: {
            facingMode: "user",
            width: { ideal: 960 },
            height: { ideal: 1280 },
          },
        });

      if (!mountedRef.current ||
          session !== cameraSession.current) {
        stream.getTracks()
          .forEach(track => track.stop());
        return;
      }

      streamRef.current = stream;

      const video = videoRef.current;

      if (!video)
        throw new Error("Không tìm thấy khung camera.");

      video.srcObject = stream;

      await video.play();

      if (session !== cameraSession.current)
        return;

      setCameraActive(true);

    } catch (error) {
      if (session !== cameraSession.current)
        return;

      dungCamera();

      if (error instanceof DOMException &&
          error.name === "NotAllowedError") {
        setLoi("Bạn chưa cấp quyền sử dụng camera.");

      } else {
        setLoi(
          "Không thể mở camera. Hãy kiểm tra thiết bị và quyền truy cập."
        );
      }

    } finally {
      if (mountedRef.current)
        setCameraLoading(false);
    }
  }

  // ==========================================
  // BƯỚC 3: CHỤP ẢNH JPEG
  // ==========================================

  function chupAnh() {
    const video = videoRef.current;

    if (!video ||
        !video.videoWidth ||
        !video.videoHeight) {
      setLoi("Camera chưa sẵn sàng.");
      return;
    }

    const canvas = document.createElement("canvas");

    const scale = Math.min(
      1,
      1200 / Math.max(
        video.videoWidth,
        video.videoHeight
      )
    );

    canvas.width =
      Math.round(video.videoWidth * scale);

    canvas.height =
      Math.round(video.videoHeight * scale);

    const ctx = canvas.getContext("2d");

    if (!ctx) {
      setLoi("Không thể tạo ảnh chấm công.");
      return;
    }

    ctx.drawImage(
      video,
      0,
      0,
      canvas.width,
      canvas.height
    );

    const aiResult = faceAI.validateCapture(canvas);

if (!aiResult.valid) {
  setLoi(aiResult.message);
  return;
}

setLoi("");

    const image = canvas.toDataURL(
      "image/jpeg",
      0.82
    );

    if (image.length > 2796000) {
      setLoi("Ảnh quá lớn. Vui lòng chụp lại.");
      return;
    }

    setAnh(image);
    setLucChup(Date.now());

    dungCamera();
  }

  function batDauDemNguoc() {
     
  if (
    !cameraActive ||
    countdownRef.current !== null
  ) {
    return;
  }

  if (!faceAI.latestRef.current.valid) {
    setLoi(
      faceAI.latestRef.current.message
    );
    return;
  }

  setLoi("");

  let remaining = 3;

  setCountdown(remaining);

  countdownRef.current =
    window.setInterval(() => {

      if (!faceAI.latestRef.current.valid) {

        if (countdownRef.current !== null) {
          window.clearInterval(
            countdownRef.current
          );

          countdownRef.current = null;
        }

        setCountdown(null);

        setLoi(
          "Khuôn mặt không còn đạt yêu cầu. Hãy thử lại."
        );

        return;
      }

      remaining--;

      if (remaining <= 0) {

        if (countdownRef.current !== null) {

          window.clearInterval(
            countdownRef.current
          );

          countdownRef.current = null;
        }

        setCountdown(null);

        chupAnh();

      } else {
        setCountdown(remaining);
      }

    }, 1000);
}
  

  // ==========================================
  // BƯỚC 4: XÁC NHẬN CHẤM CÔNG
  // ==========================================

  async function xacNhanChamCong() {
    if (requestLock.current ||
        !trangThai ||
        !viTri ||
        !anh ||
        canDongBo)
      return;

    if (!trangThai.daCauHinhViTri) {
      setLoi("Chi nhánh chưa cấu hình vị trí.");
      return;
    }

    if (Date.now() - lucChup > 120000) {
      setLoi("Ảnh đã quá 2 phút. Vui lòng chụp lại.");
      setAnh("");
      return;
    }

    if (Date.now() - viTri.timestamp > 120000) {
      setLoi("Vị trí đã quá 2 phút. Vui lòng lấy lại GPS.");
      setViTri(null);
      setAnh("");
      return;
    }

    requestLock.current = true;

    try {
      setSaving(true);
      setLoi("");
      setThongBao("");

      const response = await api.post(
        "/ChamCong",
        {
          loaiChamCong:
            trangThai.loaiChamCongTiepTheo,

          hinhAnh: anh,

          viDo: viTri.viDo,
          kinhDo: viTri.kinhDo,

          doChinhXacGPS:
            viTri.doChinhXacGPS,
        }
      );

      setThongBao(
        response.data.message ||
        "Chấm công thành công."
      );

      setAnh("");
      setViTri(null);
      setLucChup(0);

      dungCamera();

      await taiTrangThai();

    } catch (error) {
      xuLyLoi(error);

      // Khi chưa rõ yêu cầu đã được lưu hay chưa,
      // bắt buộc đồng bộ lại trạng thái trước khi thử lại.

      setCanDongBo(true);

      setAnh("");
      setViTri(null);
      setLucChup(0);

    } finally {
      requestLock.current = false;
      setSaving(false);
    }
  }

  // ==========================================
  // CHỦ QUÁN CẤU HÌNH VỊ TRÍ
  // ==========================================

  function chonChiNhanh(value: string) {
    setCnCauHinh(value);

    const cn = chiNhanhs.find(
      c => String(c.maChiNhanh) === value
    );

    setViDo(
      cn?.viDo != null
        ? String(cn.viDo)
        : ""
    );

    setKinhDo(
      cn?.kinhDo != null
        ? String(cn.kinhDo)
        : ""
    );

    setBanKinh(
      String(cn?.banKinhChamCong || 100)
    );
  }

  async function layViTriChiNhanh() {
    if (!cnCauHinh || checkingGPS) return;

    try {
      setCheckingGPS(true);
      setLoi("");

      const position = await layViTriGPS();

      setViDo(String(position.viDo));
      setKinhDo(String(position.kinhDo));

      setThongBao(
        `Đã lấy tọa độ thiết bị, sai số khoảng ${
          Math.round(position.doChinhXacGPS)
        } m. Chỉ lưu nếu bạn đang ở đúng nhà hàng.`
      );
    } catch (error) {
      xuLyLoi(error);
    } finally {
      setCheckingGPS(false);
    }
  }

  async function luuCauHinh() {
    if (!laChuQuan ||
        saving ||
        requestLock.current)
      return;

    if (!cnCauHinh ||
        !viDo.trim() ||
        !kinhDo.trim() ||
        !banKinh.trim()) {
      setLoi("Vui lòng nhập đầy đủ thông tin.");
      return;
    }

    const lat = Number(viDo);
    const lng = Number(kinhDo);
    const radius = Number(banKinh);

    if (!Number.isFinite(lat) ||
        !Number.isFinite(lng) ||
        lat < -90 || lat > 90 ||
        lng < -180 || lng > 180 ||
        !Number.isInteger(radius) ||
        radius < 20 || radius > 500) {
      setLoi("Tọa độ hoặc bán kính không hợp lệ.");
      return;
    }

    if (!window.confirm(
      "Xác nhận đây là vị trí thực tế của chi nhánh?"
    )) return;

    requestLock.current = true;

    try {
      setSaving(true);
      setLoi("");
      setThongBao("");

      await api.patch(
        `/ChiNhanh/${cnCauHinh}/vi-tri-cham-cong`,
        {
          viDo: lat,
          kinhDo: lng,
          banKinhChamCong: radius,
        }
      );

      setThongBao(
        "Đã lưu cấu hình vị trí chấm công."
      );

      await taiChiNhanh();

    } catch (error) {
      xuLyLoi(error);
    } finally {
      requestLock.current = false;
      setSaving(false);
    }
  }

  // ==========================================
  // LỌC LỊCH SỬ
  // ==========================================

  const danhSachLoc = lichSu.filter(item => {
    const keyword = tuKhoa.toLowerCase().trim();

    return (
      `${item.hoTen} ${item.maNhanVien} ${item.tenChiNhanh}`
        .toLowerCase()
        .includes(keyword)
      &&
      (
        locLoai === "all" ||
        item.loaiChamCong === locLoai
      )
    );
  });

  const soVao = lichSu.filter(
    x => x.loaiChamCong === "VaoCa"
  ).length;

  const soRa = lichSu.filter(
    x => x.loaiChamCong === "RaCa"
  ).length;

  const soNhanVien = new Set(
    lichSu.map(x => x.maNhanVien)
  ).size;

  const raCa =
    trangThai?.loaiChamCongTiepTheo === "RaCa";

  const biKhoa =
    loading ||
    saving ||
    canDongBo ||
    !trangThai?.daCauHinhViTri ||
    (raCa && trangThai?.conCaDangMo);

  // ==========================================
  // GIAO DIỆN
  // ==========================================

  return (
    <div className="cc-page">

      

      <section className="cc-hero">
        <div className="cc-hero-image" />

        <div className="cc-hero-content">
          <small>QUẢN TRỊ NHÂN SỰ</small>
          <h1>Chấm công thông minh</h1>

          <p>
            Xác thực hình ảnh và vị trí,
            ghi nhận thời gian làm việc chính xác.
          </p>

          <span>✦ Camera & GPS</span>
        </div>
      </section>

      <main className="cc-main">

        {coQuyenQuanTri && (
          <div className="cc-tabs">

            {laChuQuan && (
  <button
    className={
      tab === "can-xu-ly" ? "active" : ""
    }
    disabled={saving || loading || checkingGPS}
    onClick={() => doiTab("can-xu-ly")}
  >
    ⚠ Chấm công cần xử lý
  </button>
)}
            <button
              className={tab === "lich-su" ? "active" : ""}
              disabled={saving || loading || checkingGPS}
              onClick={() => doiTab("lich-su")}
            >
              ▤ Lịch sử chấm công
            </button>

            {laChuQuan && (
              <button
                className={tab === "cau-hinh" ? "active" : ""}
                disabled={saving || loading || checkingGPS}
                onClick={() => doiTab("cau-hinh")}
              >
                ⚙ Cấu hình GPS
              </button>
            )}
          </div>
        )}

        {loi && (
          <div className="cc-alert error" role="alert">
            {loi}
          </div>
        )}

        {thongBao && (
          <div className="cc-alert success" role="status">
            ✓ {thongBao}
          </div>
        )}

        {/* =====================================
            GIAO DIỆN NHÂN VIÊN
        ===================================== */}

        {tab === "cham-cong" && (

          <div className="cc-layout">

            <aside className="cc-status-column">

              <div className="cc-clock-card">
                <small>THỜI GIAN HIỆN TẠI</small>

                <strong className="cc-clock">
                  {new Date(now).toLocaleTimeString(
                    "vi-VN",
                    { timeZone: "Asia/Ho_Chi_Minh" }
                  )}
                </strong>

                <p>
                  {new Date(now).toLocaleDateString(
                    "vi-VN",
                    {
                      timeZone: "Asia/Ho_Chi_Minh",
                      weekday: "long",
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    }
                  )}
                </p>

                <div className="cc-line" />

                <div className="cc-avatar">♙</div>

                <h2>
                  {trangThai?.hoTen || "Nhân viên"}
                </h2>

                <p>{trangThai?.tenChiNhanh}</p>

                <div className={`cc-current-status ${
                  trangThai?.dangLamViec
                    ? "working" : ""
                }`}>
                  {!trangThai
                    ? "Chưa xác định trạng thái"
                    : trangThai.dangLamViec
                      ? "● Đang làm việc"
                      : "● Chưa vào ca"}
                </div>
              </div>

              <div className="cc-panel cc-note">
                <h3>Quy định chấm công</h3>

                <p>Chụp rõ khuôn mặt và không gian tại quán.</p>
                <p>Bật vị trí khi thực hiện chấm công.</p>
                <p>Chấm công đầy đủ cả khi vào và ra.</p>
                <p>Ảnh và vị trí được lưu để quản lý xác minh.</p>
              </div>

            </aside>

            <section className="cc-panel">

              <div className="cc-heading">
                <div>
                  <small>XÁC THỰC CHẤM CÔNG</small>

                  <h2>
                    {raCa
                      ? "Chấm công ra ca"
                      : "Chấm công vào ca"}
                  </h2>

                  <p>
                    Hoàn thành các bước xác thực bên dưới.
                  </p>
                </div>

                <button
                  className="cc-btn outline"
                  disabled={
                    saving || loading || checkingGPS
                  }
                  onClick={() => {
                    dungCamera();
                    setAnh("");
                    setViTri(null);
                    void taiTrangThai();
                  }}
                >
                  ↻ Làm mới
                </button>
              </div>

              {loading && !trangThai && (
                <div className="cc-empty">
                  Đang tải thông tin...
                </div>
              )}

              {trangThai &&
                !trangThai.daCauHinhViTri && (
                  <div className="cc-alert warning">
                    Chủ quán chưa thiết lập tọa độ nhà hàng.
                    Vui lòng liên hệ quản lý.
                  </div>
              )}

              {raCa && trangThai?.conCaDangMo && (
                <div className="cc-alert warning">
                  Bạn cần đóng ca bán hàng trước khi
                  chấm công ra.

                  <button
                    className="cc-btn outline"
                    onClick={() => navigate("/dashboard")}
                  >
                    Về Dashboard
                  </button>
                </div>
              )}

              {canDongBo && (
                <div className="cc-alert warning">
                  Hãy làm mới trạng thái trước khi
                  thực hiện chấm công tiếp theo.
                </div>
              )}

              {/* GPS */}

              <div className="cc-step">

                <div className="cc-step-title">
                  <span className="cc-step-number">01</span>

                  <div>
                    <h3>Xác thực vị trí</h3>
                    <p>
                      Phạm vi chấm công:
                      {" "}
                      {trangThai?.banKinhChamCong || 100} m
                    </p>
                  </div>

                  {viTri && (
                    <span className="cc-done">✓</span>
                  )}
                </div>

                {viTri ? (
                  <div className="cc-gps-info">
                    <strong>Đã lấy vị trí GPS</strong>

                    <span>
                      Vĩ độ: {viTri.viDo.toFixed(6)}
                    </span>

                    <span>
                      Kinh độ: {viTri.kinhDo.toFixed(6)}
                    </span>

                    <span>
                      Độ chính xác:
                      {" "}
                      {Math.round(viTri.doChinhXacGPS)} m
                    </span>

                    <small>
                      Khoảng cách sẽ được Backend kiểm tra
                      khi xác nhận chấm công.
                    </small>
                  </div>
                ) : (
                  <p className="cc-muted">
                    Cho phép trình duyệt truy cập vị trí.
                  </p>
                )}

                <button
                  className="cc-btn primary"
                  disabled={!!biKhoa || checkingGPS}
                  onClick={() => void kiemTraGPS()}
                >
                  {checkingGPS
                    ? "Đang xác định vị trí..."
                    : viTri
                      ? "↻ Lấy lại vị trí"
                      : "◎ Lấy vị trí hiện tại"}
                </button>

              </div>

              {/* CAMERA */}

              <div className="cc-step">

                <div className="cc-step-title">
                  <span className="cc-step-number">02</span>

                  <div>
                    <h3>Ảnh xác thực</h3>
                    <p>Chụp trực tiếp bằng camera thiết bị</p>
                  </div>

                  {anh && (
                    <span className="cc-done">✓</span>
                  )}
                </div>

                <div className="cc-camera-frame">

                  <video
                    ref={videoRef}
                    autoPlay
                    muted
                    playsInline
                    className={
                      cameraActive
                        ? "cc-video"
                        : "cc-video hidden"
                    }
                  />

                  {!cameraActive && anh && (
                    <img
                      className="cc-captured"
                      src={anh}
                      alt="Ảnh vừa chụp"
                    />
                  )}

                  {!cameraActive && !anh && (
                    <div className="cc-camera-placeholder">
                      <CameraIcon />

                      <strong>
                        {cameraLoading
                          ? "Đang kết nối camera..."
                          : "Camera chưa được mở"}
                      </strong>

                      <small>
                        Hoàn thành xác thực vị trí trước.
                      </small>
                    </div>
                  )}

                  {cameraActive && (
  <FaceScanOverlay
    result={faceAI.result}
    loading={faceAI.loading}
    videoRef={videoRef}
  />
)}

                  {countdown !== null && (
                    <div className="cc-countdown">
                      {countdown}
                    </div>
                  )}

                  {anh && (
                    <div className="cc-preview-stamp">

                      <strong>{trangThai?.hoTen}</strong>

                      <span>{trangThai?.tenChiNhanh}</span>

                      <span>
                        Giờ chụp thiết bị:
                        {" "}
                        {new Date(lucChup)
                          .toLocaleString("vi-VN", {
                            timeZone: "Asia/Ho_Chi_Minh",
                          })}
                      </span>

                      <span>
                        {raCa
                          ? "CHẤM CÔNG RA CA"
                          : "CHẤM CÔNG VÀO CA"}
                      </span>

                      <small>
                        Thời gian chính thức do máy chủ ghi nhận.
                      </small>

                    </div>
                  )}

                </div>

                <div className="cc-camera-actions">

                  {!cameraActive ? (
                    <button
                      className="cc-btn outline"
                      disabled={
                        !!biKhoa ||
                        !viTri ||
                        cameraLoading ||
                        checkingGPS
                      }
                      onClick={() => void moCamera()}
                    >
                      <CameraIcon />
                      {anh ? "Chụp lại ảnh" : "Mở camera"}
                    </button>
                  ) : (
                    <>
                      <button
                        className="cc-btn outline"
                        onClick={dungCamera}
                      >
                        Tắt camera
                      </button>

                      <button
                        className="cc-btn primary"
                       disabled={
  countdown !== null ||
  !faceAI.ready
}
onClick={batDauDemNguoc}
                      >
                        <CameraIcon />
                        {faceAI.loading
  ? "Đang tải AI..."
  : !faceAI.ready
    ? "Đang kiểm tra khuôn mặt"
    : "Chụp ảnh"}
                      </button>
                    </>
                  )}

                </div>
              </div>

              {/* XÁC NHẬN */}

              <div className="cc-step">

                <div className="cc-step-title">
                  <span className="cc-step-number">03</span>
                  <div>
                    <h3>Xác nhận chấm công</h3>
                    <p>
                      Máy chủ kiểm tra và lưu kết quả.
                    </p>
                  </div>
                </div>

                <button
                  className={`cc-btn cc-submit ${
                    raCa ? "gold" : "primary"
                  }`}
                  disabled={
                    !!biKhoa ||
                    !viTri ||
                    !anh ||
                    cameraLoading ||
                    checkingGPS
                  }
                  onClick={() => void xacNhanChamCong()}
                >
                  {saving
                    ? "Đang xác thực..."
                    : raCa
                      ? "✓ XÁC NHẬN RA CA"
                      : "✓ XÁC NHẬN VÀO CA"}
                </button>

                <small className="cc-privacy">
                  Camera và GPS chỉ được sử dụng
                  trong quá trình chấm công.
                </small>

              </div>

            </section>

          </div>
        )}

        {/* =====================================
            GIAO DIỆN QUẢN LÝ LỊCH SỬ
        ===================================== */}
{tab === "can-xu-ly" && laChuQuan && (
  <ChamCongCanXuLy />
)}
        {tab === "lich-su" && coQuyenQuanTri && (

          <>

            <div className="cc-stats">

              {[
                ["Nhân viên đã ghi nhận", soNhanVien],
                ["Lượt chấm công vào", soVao],
                ["Lượt chấm công ra", soRa],
                ["Tổng lượt chấm công", lichSu.length],
              ].map(([label, value]) => (
                <div className="cc-stat" key={label}>
                  <small>{label}</small>
                  <strong>
                    {daTaiLichSu ? value : "—"}
                  </strong>
                </div>
              ))}

            </div>

            <section className="cc-panel">

              <div className="cc-heading">
                <div>
                  <small>QUẢN LÝ NHÂN SỰ</small>
                  <h2>Lịch sử chấm công</h2>
                  <p>
                    Kiểm tra hình ảnh và dữ liệu xác thực.
                  </p>
                </div>

                <button
                  className="cc-btn primary"
                  disabled={loading}
                  onClick={() => void taiLichSu()}
                >
                  {loading ? "Đang tải..." : "↻ Cập nhật"}
                </button>
              </div>

              <div className="cc-filters">

                <label>
                  Từ ngày
                  <input
                    type="date"
                    value={tuNgay}
                    onChange={e => setTuNgay(e.target.value)}
                  />
                </label>

                <label>
                  Đến ngày
                  <input
                    type="date"
                    value={denNgay}
                    onChange={e => setDenNgay(e.target.value)}
                  />
                </label>

                {laChuQuan && (
                  <label>
                    Chi nhánh

                    <select
                      value={locChiNhanh}
                      onChange={e =>
                        setLocChiNhanh(e.target.value)
                      }
                    >
                      <option value="">Toàn chuỗi</option>

                      {chiNhanhs.map(c => (
                        <option
                          key={c.maChiNhanh}
                          value={c.maChiNhanh}
                        >
                          {c.tenChiNhanh}
                        </option>
                      ))}

                    </select>
                  </label>
                )}

                <label>
                  Loại chấm công

                  <select
                    value={locLoai}
                    onChange={e =>
                      setLocLoai(e.target.value)
                    }
                  >
                    <option value="all">Tất cả</option>
                    <option value="VaoCa">Vào ca</option>
                    <option value="RaCa">Ra ca</option>
                  </select>

                </label>

                <label>
                  Tìm nhân viên

                  <input
                    value={tuKhoa}
                    onChange={e => setTuKhoa(e.target.value)}
                    placeholder="Tên hoặc mã nhân viên..."
                  />
                </label>

              </div>

              <p className="cc-muted">
                Nhấn Cập nhật sau khi thay đổi
                khoảng ngày hoặc chi nhánh.
              </p>

              {!daTaiLichSu ? (

                <div className="cc-empty">
                  Chưa tải được dữ liệu chấm công.
                </div>

              ) : (

                <div className="cc-record-grid">

                  {danhSachLoc.map(item => (

                    <article
                      className="cc-record"
                      key={item.maChamCong}
                    >

                      <div className="cc-record-heading">

                        <small>CC-{item.maChamCong}</small>

                        <span className={`cc-tag ${
                          item.loaiChamCong === "VaoCa"
                            ? "in" : "out"
                        }`}>
                          {item.loaiChamCong === "VaoCa"
                            ? "Vào ca" : "Ra ca"}
                        </span>

                      </div>

                      <h3>{item.hoTen}</h3>

                      <small>
                        NV-{item.maNhanVien}
                        {" · "}
                        {item.tenChiNhanh}
                      </small>

                      <AnhChamCong record={item} />

                      <strong className="cc-record-time">
                        {dinhDangNgay(item.thoiGian)}
                      </strong>

                      <div className="cc-record-details">

                        <p>
                          Phương thức:
                          {" "}
                          {item.phuongThuc === "CameraGPS"
                            ? "Camera & GPS"
                            : "Chấm công cũ"}
                        </p>

                        <p>
                          Khoảng cách:
                          {" "}
                          {item.khoangCach != null
                            ? `${item.khoangCach.toFixed(1)} m`
                            : "Chưa xác định"}
                        </p>

                        <p>
                          Sai số GPS:
                          {" "}
                          {item.doChinhXacGPS != null
                            ? `${Math.round(item.doChinhXacGPS)} m`
                            : "Chưa xác định"}
                        </p>

                      </div>

                      <button
                        className="cc-btn outline"
                        disabled={!item.hinhAnh}
                        onClick={() => setXemAnh(item)}
                      >
                        Xem ảnh xác thực
                      </button>

                    </article>

                  ))}

                  {!danhSachLoc.length && (
                    <div className="cc-empty">
                      Không tìm thấy bản ghi phù hợp.
                    </div>
                  )}

                </div>
              )}

            </section>

          </>
        )}

        {/* =====================================
            CHỦ QUÁN CẤU HÌNH GPS
        ===================================== */}

        {tab === "cau-hinh" && laChuQuan && (

          <section className="cc-panel cc-config">

            <div className="cc-heading">
              <div>
                <small>THIẾT LẬP HỆ THỐNG</small>
                <h2>Vị trí chấm công chi nhánh</h2>

                <p>
                  Thiết lập tọa độ nhà hàng và phạm vi
                  cho phép nhân viên chấm công.
                </p>
              </div>
            </div>

            <label>
              Chọn chi nhánh

              <select
                value={cnCauHinh}
                onChange={e =>
                  chonChiNhanh(e.target.value)
                }
                disabled={saving || checkingGPS}
              >
                <option value="">
                  -- Chọn chi nhánh --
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
            </label>

            <div className="cc-coordinate-grid">

              <label>
                Vĩ độ

                <input
                  type="number"
                  step="any"
                  value={viDo}
                  onChange={e => setViDo(e.target.value)}
                  disabled={saving || checkingGPS}
                />
              </label>

              <label>
                Kinh độ

                <input
                  type="number"
                  step="any"
                  value={kinhDo}
                  onChange={e => setKinhDo(e.target.value)}
                  disabled={saving || checkingGPS}
                />
              </label>

            </div>

            <label>
              Bán kính chấm công (mét)

              <input
                type="number"
                min="20"
                max="500"
                value={banKinh}
                disabled={saving || checkingGPS}
                onChange={e => setBanKinh(e.target.value)}
              />
            </label>

            <div className="cc-alert warning">
              Chỉ dùng vị trí hiện tại nếu thiết bị
              đang ở đúng nhà hàng. Không lấy vị trí tại nhà
              hoặc nơi khác để cấu hình chi nhánh thật.
            </div>

            <div className="cc-camera-actions">

              <button
                className="cc-btn outline"
                disabled={
                  !cnCauHinh ||
                  saving ||
                  checkingGPS
                }
                onClick={() => void layViTriChiNhanh()}
              >
                {checkingGPS
                  ? "Đang lấy GPS..."
                  : "◎ Lấy tọa độ hiện tại"}
              </button>

              <button
                className="cc-btn primary"
                disabled={
                  saving ||
                  checkingGPS ||
                  !cnCauHinh
                }
                onClick={() => void luuCauHinh()}
              >
                ✓ Lưu cấu hình
              </button>

            </div>

          </section>
        )}

      </main>

      {xemAnh && coQuyenQuanTri && (
        <div
          className="cc-modal-overlay"
          onClick={() => setXemAnh(null)}
        >

          <div
            className="cc-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Ảnh xác thực chấm công"
            onClick={e => e.stopPropagation()}
          >

            <div className="cc-heading">
              <h2>{xemAnh.hoTen}</h2>
              <button
                className="cc-btn outline"
                onClick={() => setXemAnh(null)}
              >
                Đóng
              </button>
            </div>

            <AnhChamCong record={xemAnh} />

            <p className="cc-muted">
              Thời gian và vị trí hiển thị trên khung ảnh
              được lấy từ dữ liệu đã lưu trong hệ thống.
            </p>

          </div>
        </div>
      )}

      <footer className="cc-footer">
        RestoRevenue AI — Bún đậu Hà Nội Phố
      </footer>

    </div>
  );
}
