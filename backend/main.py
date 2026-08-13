from pathlib import Path

import cv2
import numpy as np
from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from ultralytics import YOLO


# ============================================================
# 1. CREATE FASTAPI APP
# ============================================================

app = FastAPI(
    title="Pothole Detection API",
    description="Backend API for real-time pothole detection using YOLO",
    version="1.0.0"
)


# ============================================================
# 2. CORS
# ============================================================

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ============================================================
# 3. YOLO MODEL PATH
# ============================================================

BASE_DIR = Path(__file__).resolve().parent

MODEL_PATH = BASE_DIR / "model" / "best.pt"


# ============================================================
# 4. CHECK MODEL
# ============================================================

if not MODEL_PATH.exists():
    raise FileNotFoundError(
        f"YOLO model not found at: {MODEL_PATH}"
    )


# ============================================================
# 5. LOAD YOLO MODEL
# ============================================================

print("Loading YOLO model...")
model = YOLO(str(MODEL_PATH))
print("YOLO model loaded successfully!")


# ============================================================
# 6. ROOT API
# ============================================================

@app.get("/")
def root():
    return {
        "message": "Pothole Detection Backend is running",
        "status": "success"
    }


# ============================================================
# 7. HEALTH CHECK
# ============================================================

@app.get("/health")
def health():
    return {
        "status": "healthy",
        "model": "loaded"
    }


# ============================================================
# 8. POTHOLE DETECTION API
# ============================================================

@app.post("/detect")
async def detect_pothole(file: UploadFile = File(...)):

    # --------------------------------------------------------
    # Check file type
    # --------------------------------------------------------

    if not file.content_type:
        raise HTTPException(
            status_code=400,
            detail="File type could not be detected."
        )

    allowed_types = [
        "image/jpeg",
        "image/jpg",
        "image/png",
        "image/webp"
    ]

    if file.content_type not in allowed_types:
        raise HTTPException(
            status_code=400,
            detail="Please upload a JPG, PNG or WEBP image."
        )

    # --------------------------------------------------------
    # Read image
    # --------------------------------------------------------

    image_bytes = await file.read()

    if not image_bytes:
        raise HTTPException(
            status_code=400,
            detail="Empty image received."
        )

    # Convert bytes to NumPy array
    np_array = np.frombuffer(image_bytes, np.uint8)

    # Convert NumPy array to OpenCV image
    image = cv2.imdecode(np_array, cv2.IMREAD_COLOR)

    if image is None:
        raise HTTPException(
            status_code=400,
            detail="Could not read the image."
        )

    # --------------------------------------------------------
    # Run YOLO
    # --------------------------------------------------------

    results = model.predict(
        source=image,
        conf=0.25,
        verbose=False
    )

    result = results[0]

    # --------------------------------------------------------
    # Detection result
    # --------------------------------------------------------

    detections = []

    if result.boxes is not None:

        boxes = result.boxes

        for i in range(len(boxes)):

            # Bounding box
            xyxy = boxes.xyxy[i].cpu().numpy()

            x1, y1, x2, y2 = xyxy.tolist()

            # Confidence
            confidence = float(
                boxes.conf[i].cpu().numpy()
            )

            # Class ID
            class_id = int(
                boxes.cls[i].cpu().numpy()
            )

            # Class name
            class_name = result.names[class_id]

            detections.append({
                "class_id": class_id,
                "class_name": class_name,
                "confidence": round(confidence, 4),
                "confidence_percent": round(
                    confidence * 100,
                    2
                ),
                "box": {
                    "x1": round(x1, 2),
                    "y1": round(y1, 2),
                    "x2": round(x2, 2),
                    "y2": round(y2, 2)
                }
            })

    # --------------------------------------------------------
    # Response
    # --------------------------------------------------------

    return {
        "success": True,
        "message": "Detection completed",
        "total_potholes": len(detections),
        "detections": detections
    }