import { useEffect, useRef, useState } from "react";
import type { RefObject } from "react";

import {
  loadFaceAI,
  checkFace,
} from "../services/faceAI";

import type {
  FaceCheckResult,
} from "../services/faceAI";

type AIModel = Awaited<
  ReturnType<typeof loadFaceAI>
>;

function initialResult(
  message: string
): FaceCheckResult {
  return {
    valid: false,
    message,
    faceCount: 0,
    points: [],
    box: null,
  };
}

export default function useFaceScan(
  videoRef: RefObject<HTMLVideoElement | null>,
  active: boolean
) {
  const modelRef = useRef<AIModel | null>(null);

  const stableRef = useRef(0);

  const latestRef = useRef<FaceCheckResult>(
    initialResult("Camera chưa hoạt động.")
  );

  const [loading, setLoading] = useState(false);

  const [result, setResult] =
    useState<FaceCheckResult>(
      initialResult("Camera chưa hoạt động.")
    );

  useEffect(() => {
    let cancelled = false;
    let timer: number | null = null;

    stableRef.current = 0;

    const initial = initialResult(
      active
        ? "Đang khởi động mô hình AI..."
        : "Camera chưa hoạt động."
    );

    latestRef.current = initial;
    setResult(initial);
    setLoading(active);

    if (!active) return;

    const canvas = document.createElement("canvas");

    const ctx = canvas.getContext("2d", {
      willReadFrequently: true,
    });

    function publish(data: FaceCheckResult) {
      if (cancelled) return;

      latestRef.current = data;
      setResult(data);
    }

    function scan() {
      if (cancelled) return;

      const video = videoRef.current;
      const model = modelRef.current;

      if (
        !ctx ||
        !model ||
        !video ||
        video.readyState < 2 ||
        !video.videoWidth ||
        !video.videoHeight
      ) {
        stableRef.current = 0;

        publish(
          initialResult("Đang chờ hình ảnh camera...")
        );

        return;
      }

      try {
        const scale = Math.min(
          1,
          640 / Math.max(
            video.videoWidth,
            video.videoHeight
          )
        );

        const width = Math.max(
          1,
          Math.round(video.videoWidth * scale)
        );

        const height = Math.max(
          1,
          Math.round(video.videoHeight * scale)
        );

        if (
          canvas.width !== width ||
          canvas.height !== height
        ) {
          canvas.width = width;
          canvas.height = height;
        }

        ctx.drawImage(
          video,
          0,
          0,
          width,
          height
        );

        const detected = checkFace(model, canvas);

        if (detected.valid) {
          stableRef.current++;
        } else {
          stableRef.current = 0;
        }

        const valid =
          detected.valid &&
          stableRef.current >= 3;

        publish({
          ...detected,
          valid,
          message: valid
            ? "Khuôn mặt đạt yêu cầu."
            : detected.valid
              ? "Giữ khuôn mặt ổn định..."
              : detected.message,
        });

      } catch {
        stableRef.current = 0;

        publish(
          initialResult(
            "AI không thể xử lý hình ảnh."
          )
        );
      }
    }

    async function start() {
      try {
        const model = await loadFaceAI();

        if (cancelled) return;

        modelRef.current = model;
        setLoading(false);

        scan();

        timer = window.setInterval(
          scan,
          200
        );

      } catch (error) {
        if (cancelled) return;

        console.error("Face AI:", error);

        setLoading(false);

        publish(
          initialResult(
            "Không thể tải mô hình AI. Hãy mở lại camera."
          )
        );
      }
    }

    void start();

    return () => {
      cancelled = true;

      stableRef.current = 0;

      latestRef.current = initialResult(
        "Camera đã dừng."
      );

      if (timer !== null) {
        window.clearInterval(timer);
      }
    };

  }, [active, videoRef]);

  function validateCapture(
    canvas: HTMLCanvasElement
  ): FaceCheckResult {
    if (!modelRef.current) {
      return initialResult(
        "Mô hình AI chưa sẵn sàng."
      );
    }

    try {
      return checkFace(
        modelRef.current,
        canvas
      );
    } catch {
      return initialResult(
        "Không thể kiểm tra ảnh vừa chụp."
      );
    }
  }

  return {
    loading,
    result,
    ready: active && result.valid && !loading,
    latestRef,
    validateCapture,
  };
}