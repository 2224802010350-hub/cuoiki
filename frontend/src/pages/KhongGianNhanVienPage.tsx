
import KhongGianNhanVienMoi from "./KhongGianNhanVienMoi";

import LichLamViecTuan from "./LichLamViecTuan";

export default function KhongGianNhanVienPage() {
  return (
    <KhongGianNhanVienMoi
      renderSchedule={(onPublished) => (
        <LichLamViecTuan
          onPublished={onPublished}
        />
      )}
    />
  );
}
