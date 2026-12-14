import type {
  AxiosRequestConfig,
  AxiosResponse,
} from "axios";

import api from "./api";

type DongBoParams = {
  maNhanVien?: number | string | null;
  thang?: number | string;
  nam?: number | string;
};

// ==========================================
// TỰ ĐỘNG ĐỒNG BỘ GIỜ CÔNG
// ==========================================

async function dongBoGioCong(
  params: DongBoParams,
  signal?: AxiosRequestConfig["signal"]
) {
  const thang = Number(params.thang);
  const nam = Number(params.nam);

  if (
    !Number.isInteger(thang) ||
    thang < 1 ||
    thang > 12 ||
    !Number.isInteger(nam) ||
    nam < 2000 ||
    nam > 2100
  ) {
    return;
  }

  await api.post(
    "/DongBoGioCong",
    {
      maNhanVien: params.maNhanVien
        ? Number(params.maNhanVien)
        : null,

      thang,
      nam,
    },
    {
      signal,
    }
  );
}

// ==========================================
// API GET
// ==========================================

async function get<T = unknown>(
  url: string,
  config?: AxiosRequestConfig
): Promise<AxiosResponse<T>> {

  // Khi mở danh sách giờ công:
  // tự động đồng bộ tất cả nhân viên trong kỳ.
  if (url === "/BangLuong/gio-cong") {
    await dongBoGioCong(
      config?.params || {},
      config?.signal
    );
  }

  // Khi tạm tính lương:
  // tự động cập nhật giờ làm của nhân viên.
  if (url === "/BangLuong/tam-tinh") {
    await dongBoGioCong(
      config?.params || {},
      config?.signal
    );
  }

  return api.get<T>(url, config);
}

// ==========================================
// API POST
// ==========================================

async function post<T = unknown>(
  url: string,
  data?: unknown,
  config?: AxiosRequestConfig
): Promise<AxiosResponse<T>> {

  // Trước khi lưu bảng lương:
  // kiểm tra và cập nhật giờ công mới nhất.
  if (
    url === "/BangLuong/tao-bang-luong" &&
    data &&
    typeof data === "object"
  ) {
    await dongBoGioCong(
      data as DongBoParams,
      config?.signal
    );
  }

  return api.post<T>(url, data, config);
}

// ==========================================
// API PATCH
// ==========================================

async function patch<T = unknown>(
  url: string,
  data?: unknown,
  config?: AxiosRequestConfig
): Promise<AxiosResponse<T>> {
  return api.patch<T>(url, data, config);
}

const bangLuongApi = {
  get,
  post,
  patch,
};

export default bangLuongApi;