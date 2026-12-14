import type { RefObject } from "react";

import type {
  FaceCheckResult,
} from "../services/faceAI";

import "./FaceScanOverlay.css";

type Props = {
  result: FaceCheckResult;
  loading: boolean;
  videoRef: RefObject<HTMLVideoElement | null>;
};

export default function FaceScanOverlay({
  result,
  loading,
  videoRef,
}: Props) {

  const video = videoRef.current;

  const width = video?.videoWidth || 640;
  const height = video?.videoHeight || 480;

  const color = result.valid
    ? "#4ade80"
    : loading
      ? "#edc675"
      : "#f87171";

  const box = result.box;

  const x = box
    ? box.x * width
    : width * 0.25;

  const y = box
    ? box.y * height
    : height * 0.15;

  const w = box
    ? box.width * width
    : width * 0.5;

  const h = box
    ? box.height * height
    : height * 0.65;

  const margin = Math.min(width, height) * 0.035;

  const left = Math.max(0, x - margin);
  const top = Math.max(0, y - margin);

  const right = Math.min(
    width,
    x + w + margin
  );

  const bottom = Math.min(
    height,
    y + h + margin
  );

  const corner = Math.min(
    right - left,
    bottom - top
  ) * 0.16;

  return (
    <div
      className={`face-ai-overlay ${
        result.valid ? "valid" : "invalid"
      }`}
    >
      <div className="face-ai-header">
        <span className="face-ai-indicator" />

        {loading
          ? "AI INITIALIZING"
          : result.valid
            ? "AI FACE DETECTED"
            : "AI FACE SCANNING"}
      </div>

      <svg
        className="face-ai-svg"
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="xMidYMid meet"
        aria-hidden="true"
      >
        <rect
          x={left}
          y={top}
          width={right - left}
          height={bottom - top}
          rx="10"
          fill={color}
          fillOpacity="0.035"
          stroke={color}
          strokeOpacity="0.22"
          strokeWidth="1"
        />

        <path
          d={`
            M ${left} ${top + corner}
            V ${top}
            H ${left + corner}

            M ${right - corner} ${top}
            H ${right}
            V ${top + corner}

            M ${left} ${bottom - corner}
            V ${bottom}
            H ${left + corner}

            M ${right - corner} ${bottom}
            H ${right}
            V ${bottom - corner}
          `}
          fill="none"
          stroke={color}
          strokeWidth="3"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />

        {result.points
          .filter((_, index) => index % 3 === 0)
          .map((point, index) => (
            <circle
              key={index}
              cx={point.x * width}
              cy={point.y * height}
              r={Math.max(0.9, width / 500)}
              fill={color}
              opacity="0.75"
            />
          ))}

        {!loading && !result.valid && (
          <line
            x1={left}
            x2={right}
            y1={top}
            y2={top}
            stroke={color}
            strokeWidth="2"
            opacity="0.8"
          >
            <animate
              attributeName="y1"
              values={`${top};${bottom};${top}`}
              dur="2.5s"
              repeatCount="indefinite"
            />

            <animate
              attributeName="y2"
              values={`${top};${bottom};${top}`}
              dur="2.5s"
              repeatCount="indefinite"
            />
          </line>
        )}
      </svg>

      <div
        className="face-ai-status"
        role="status"
      >
        <strong>
          {result.valid
            ? "✓ Kiểm tra thành công"
            : result.message}
        </strong>

        <small>
          {result.valid
            ? "Bạn có thể chụp ảnh chấm công."
            : "Nhìn thẳng và giữ khuôn mặt trong khung."}
        </small>
      </div>
    </div>
  );
}