import {
  FaceLandmarker,
  FilesetResolver,
} from "@mediapipe/tasks-vision";

export type FaceCheckResult = {
  valid: boolean;
  message: string;
  faceCount: number;
  points: { x: number; y: number }[];
  box: {
    x: number;
    y: number;
    width: number;
    height: number;
  } | null;
};

let modelPromise: Promise<FaceLandmarker> | null = null;

export function loadFaceAI() {
  if (!modelPromise) {
    modelPromise = (async () => {
      const vision = await FilesetResolver
        .forVisionTasks("/wasm");

      return await FaceLandmarker.createFromOptions(
        vision,
        {
          baseOptions: {
            modelAssetPath:
              "/models/face_landmarker.task",
            delegate: "CPU",
          },

          runningMode: "IMAGE",
          numFaces: 2,

          minFaceDetectionConfidence: 0.7,
          minFacePresenceConfidence: 0.7,
          minTrackingConfidence: 0.6,

          outputFaceBlendshapes: false,
          outputFacialTransformationMatrixes: false,
        }
      );
    })().catch(error => {
      modelPromise = null;
      throw error;
    });
  }

  return modelPromise;
}

export function checkFace(
  model: FaceLandmarker,
  canvas: HTMLCanvasElement
): FaceCheckResult {

  const result = model.detect(canvas);

  const faces = result.faceLandmarks;
  const faceCount = faces.length;

  const fail = (
    message: string
  ): FaceCheckResult => ({
    valid: false,
    message,
    faceCount,
    points: [],
    box: null,
  });

  // KHÔNG CÓ KHUÔN MẶT

  if (faceCount === 0) {
    return fail(
      "Không tìm thấy khuôn mặt."
    );
  }

  // CÓ NHIỀU KHUÔN MẶT

  if (faceCount !== 1) {
    return fail(
      "Chỉ được có một người trong khung hình."
    );
  }

  const landmarks = faces[0];

  const xs = landmarks.map(p => p.x);
  const ys = landmarks.map(p => p.y);

  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);

  const width = maxX - minX;
  const height = maxY - minY;

  const box = {
    x: minX,
    y: minY,
    width,
    height,
  };

  const response = (
    valid: boolean,
    message: string
  ): FaceCheckResult => ({
    valid,
    message,
    faceCount,
    points: landmarks.map(p => ({
      x: p.x,
      y: p.y,
    })),
    box,
  });

  // KIỂM TRA KHUÔN MẶT NẰM TRONG ẢNH

  if (
    minX < 0.04 ||
    minY < 0.04 ||
    maxX > 0.96 ||
    maxY > 0.96
  ) {
    return response(
      false,
      "Đưa toàn bộ khuôn mặt vào khung hình."
    );
  }

  // KIỂM TRA KHOẢNG CÁCH

  if (width < 0.20 || height < 0.28) {
    return response(
      false,
      "Vui lòng đưa khuôn mặt lại gần hơn."
    );
  }

  if (width > 0.85 || height > 0.88) {
    return response(
      false,
      "Vui lòng đưa khuôn mặt ra xa hơn."
    );
  }

  // KIỂM TRA VỊ TRÍ TRUNG TÂM

  const centerX = minX + width / 2;
  const centerY = minY + height / 2;

  if (
    Math.abs(centerX - 0.5) > 0.20 ||
    Math.abs(centerY - 0.5) > 0.22
  ) {
    return response(
      false,
      "Đưa khuôn mặt vào giữa khung hình."
    );
  }

  // KIỂM TRA GÓC MẶT

  const leftEye = landmarks[33];
  const rightEye = landmarks[263];
  const nose = landmarks[1];
  const mouth = landmarks[13];

  const eyeDistance = Math.abs(
    rightEye.x - leftEye.x
  );

  if (eyeDistance < 0.06) {
    return response(
      false,
      "Hãy nhìn thẳng vào camera."
    );
  }

  const eyeCenterX =
    (leftEye.x + rightEye.x) / 2;

  const noseOffset =
    Math.abs(nose.x - eyeCenterX) /
    eyeDistance;

  if (noseOffset > 0.30) {
    return response(
      false,
      "Không quay mặt sang bên."
    );
  }

  const tilt = Math.atan2(
    (rightEye.y - leftEye.y) * canvas.height,
    (rightEye.x - leftEye.x) * canvas.width
  ) * 180 / Math.PI;

  if (Math.abs(tilt) > 18) {
    return response(
      false,
      "Giữ đầu thẳng, không nghiêng."
    );
  }

  if (
    nose.y <= Math.min(leftEye.y, rightEye.y) ||
    mouth.y <= nose.y
  ) {
    return response(
      false,
      "Góc khuôn mặt chưa phù hợp."
    );
  }

  // KIỂM TRA ÁNH SÁNG VÙNG KHUÔN MẶT

  const ctx = canvas.getContext("2d");

  if (!ctx) {
    return response(
      false,
      "Không thể kiểm tra chất lượng ảnh."
    );
  }

  const cropX = Math.max(
    0,
    Math.floor(minX * canvas.width)
  );

  const cropY = Math.max(
    0,
    Math.floor(minY * canvas.height)
  );

  const cropWidth = Math.min(
    canvas.width - cropX,
    Math.max(1, Math.floor(width * canvas.width))
  );

  const cropHeight = Math.min(
    canvas.height - cropY,
    Math.max(1, Math.floor(height * canvas.height))
  );

  const pixels = ctx.getImageData(
    cropX,
    cropY,
    cropWidth,
    cropHeight
  ).data;

  let brightness = 0;
  let samples = 0;

  for (let i = 0; i < pixels.length; i += 16) {
    brightness +=
      pixels[i] * 0.299 +
      pixels[i + 1] * 0.587 +
      pixels[i + 2] * 0.114;

    samples++;
  }

  const average = brightness / Math.max(1, samples);

  if (average < 45) {
    return response(
      false,
      "Ánh sáng quá tối."
    );
  }

  if (average > 235) {
    return response(
      false,
      "Ánh sáng quá mạnh."
    );
  }

  return response(
    true,
    "Khuôn mặt đạt yêu cầu."
  );
}