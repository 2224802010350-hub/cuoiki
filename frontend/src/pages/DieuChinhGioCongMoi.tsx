import { useState, type FormEvent } from "react";

export type ChamCong = {
  maChamCong: number;
  loaiChamCong: string;
  thoiGian: string;
};

export type YeuCauGioCong = {
  maChamCongVao: number | null;
  maChamCongRa: number | null;
  gioVaoDeXuat: string;
  gioRaDeXuat: string;
  lyDo: string;
};

type Props = {
  chamCongs: ChamCong[];
  saving: boolean;
  onSubmit: (data: YeuCauGioCong) => void;
};

function nowVN() {
  return new Date(Date.now() + 7 * 3600000)
    .toISOString()
    .slice(0, 16);
}

function formatTime(value: string) {
  return value.slice(11, 16);
}

function timestamp(value: string) {
  return new Date(value.slice(0, 16) + "Z")
    .getTime();
}

function minDate() {
  const date = new Date(Date.now() + 7 * 3600000);

  date.setUTCDate(date.getUTCDate() - 90);

  return date.toISOString().slice(0, 10);
}

export default function DieuChinhGioCongMoi({
  chamCongs,
  saving,
  onSubmit,
}: Props) {
  const [ngay, setNgay] =
    useState(nowVN().slice(0, 10));

  const [vao, setVao] = useState("");

  const [ra, setRa] = useState("");

  const [gioVao, setGioVao] = useState("");

  const [gioRa, setGioRa] = useState("");

  const [loai, setLoai] = useState(
    "Quên chấm công ra"
  );

  const [ghiChu, setGhiChu] = useState("");

  const [error, setError] = useState("");

  const danhSachVao = chamCongs.filter(
    item =>
      item.loaiChamCong === "VaoCa" &&
      item.thoiGian.slice(0, 10) === ngay
  );

  const danhSachRa = chamCongs.filter(item => {
    if (item.loaiChamCong !== "RaCa") {
      return false;
    }

    if (!gioVao) {
      return item.thoiGian.slice(0, 10) === ngay;
    }

    const duration =
      timestamp(item.thoiGian) -
      timestamp(gioVao);

    return duration > 0 &&
      duration <= 24 * 3600000;
  });

  const phut = gioVao && gioRa
    ? Math.round(
        (timestamp(gioRa) - timestamp(gioVao)) /
        60000
      )
    : 0;

  function doiNgay(value: string) {
    setNgay(value);
    setVao("");
    setRa("");
    setGioVao("");
    setGioRa("");
    setError("");
  }

  function chonVao(value: string) {
    setVao(value);
    setRa("");
    setGioRa("");

    const item = chamCongs.find(
      c => c.maChamCong === Number(value)
    );

    setGioVao(
      item?.thoiGian.slice(0, 16) || ""
    );
  }

  function chonRa(value: string) {
    setRa(value);

    const item = chamCongs.find(
      c => c.maChamCong === Number(value)
    );

    setGioRa(
      item?.thoiGian.slice(0, 16) || ""
    );
  }

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setError("");

    if (saving) return;

    if (!gioVao || !gioRa) {
      setError("Vui lòng nhập đầy đủ giờ vào và giờ ra.");
      return;
    }

    if (gioVao.slice(0, 10) !== ngay) {
      setError("Giờ vào phải thuộc ngày làm việc đã chọn.");
      return;
    }

    if (
      !Number.isFinite(phut) ||
      phut <= 0 ||
      phut > 1440
    ) {
      setError("Thời gian làm việc không hợp lệ.");
      return;
    }

    if (gioRa > nowVN()) {
      setError("Chỉ được gửi yêu cầu cho ca đã kết thúc.");
      return;
    }

    const actualIn = chamCongs.find(
      c => c.maChamCong === Number(vao)
    );

    const actualOut = chamCongs.find(
      c => c.maChamCong === Number(ra)
    );

    if (
      actualIn &&
      actualOut &&
      timestamp(actualOut.thoiGian) <=
        timestamp(actualIn.thoiGian)
    ) {
      setError("Hai lượt chấm công không hợp lệ.");
      return;
    }

    if (
      actualOut &&
      !danhSachRa.some(
        c => c.maChamCong === actualOut.maChamCong
      )
    ) {
      setError("Vui lòng chọn lại lượt chấm công ra.");
      return;
    }

    if (loai === "Khác" && !ghiChu.trim()) {
      setError("Vui lòng nhập lý do điều chỉnh.");
      return;
    }

    onSubmit({
      maChamCongVao: Number(vao) || null,
      maChamCongRa: Number(ra) || null,
      gioVaoDeXuat: gioVao,
      gioRaDeXuat: gioRa,
      lyDo: ghiChu.trim()
        ? `${loai}: ${ghiChu.trim()}`
        : loai,
    });
  }

  return (
    <form className="kgm-form" onSubmit={submit}>

      <div className="kgm-form-title">
        <h3>Tạo yêu cầu điều chỉnh</h3>

        <p>
          Bổ sung giờ công thực tế bị thiếu hoặc sai.
        </p>
      </div>

      <div className="kgm-form-grid">

        <label>
          <span>Ngày làm việc</span>

          <input
            type="date"
            required
            value={ngay}
            min={minDate()}
            max={nowVN().slice(0, 10)}
            onChange={e => doiNgay(e.target.value)}
          />
        </label>

        <label>
          <span>Lý do điều chỉnh</span>

          <select
            value={loai}
            onChange={e => setLoai(e.target.value)}
          >
            <option>Quên chấm công vào</option>
            <option>Quên chấm công ra</option>
            <option>Lỗi camera hoặc GPS</option>
            <option>Chấm công sai giờ</option>
            <option>Khác</option>
          </select>
        </label>

        <label>
          <span>Chấm công vào thực tế</span>

          <select
            value={vao}
            onChange={e => chonVao(e.target.value)}
          >
            <option value="">Không chọn lượt vào</option>

            {danhSachVao.map(item => (
              <option
                key={item.maChamCong}
                value={item.maChamCong}
              >
                {formatTime(item.thoiGian)}
              </option>
            ))}
          </select>
        </label>

        <label>
          <span>Chấm công ra thực tế</span>

          <select
            value={ra}
            onChange={e => chonRa(e.target.value)}
          >
            <option value="">Không chọn lượt ra</option>

            {danhSachRa.map(item => (
              <option
                key={item.maChamCong}
                value={item.maChamCong}
              >
                {item.thoiGian.slice(0, 10) === ngay
                  ? formatTime(item.thoiGian)
                  : `${formatTime(item.thoiGian)} (hôm sau)`}
              </option>
            ))}
          </select>
        </label>

        <label>
          <span>Giờ vào đề xuất</span>

          <input
            type="datetime-local"
            value={gioVao}
            required
            onChange={e => {
              setGioVao(e.target.value);
              setRa("");
              setGioRa("");
            }}
          />
        </label>

        <label>
          <span>Giờ ra đề xuất</span>

          <input
            type="datetime-local"
            value={gioRa}
            required
            min={gioVao || undefined}
            max={nowVN()}
            onChange={e => setGioRa(e.target.value)}
          />
        </label>

        <label className="kgm-wide">
          <span>Giải thích thêm</span>

          <textarea
            value={ghiChu}
            rows={3}
            maxLength={900}
            placeholder="Mô tả tình huống phát sinh..."
            onChange={e => setGhiChu(e.target.value)}
          />
        </label>

      </div>

      {error && (
        <div className="kgm-alert error" role="alert">
          {error}
        </div>
      )}

      <div className="kgm-form-footer">

        <div className="kgm-hour-total">
          <small>Tổng giờ công đề xuất</small>

          <strong>
            {Number.isFinite(phut) && phut > 0
              ? `${Math.floor(phut / 60)} giờ ${
                  phut % 60
                } phút`
              : "0 giờ"}
          </strong>
        </div>

        <button
          type="submit"
          className="kgm-button primary"
          disabled={saving}
        >
          {saving ? "Đang gửi..." : "Gửi yêu cầu"}
        </button>

      </div>

    </form>
  );
}