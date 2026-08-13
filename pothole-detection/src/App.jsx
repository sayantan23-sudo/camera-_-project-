import { useEffect, useRef, useState } from "react";
import "./App.css";

function App() {
  // ================= REFERENCES =================

  const videoRef = useRef(null);
  const streamRef = useRef(null);

  // ================= STATE =================

  const [cameraOn, setCameraOn] = useState(false);
  const [cameraError, setCameraError] = useState("");

  // "environment" = rear camera
  // "user" = front camera
  const [cameraFacing, setCameraFacing] = useState("environment");

  const [isMobile, setIsMobile] = useState(false);

  // ================= DETECT MOBILE =================

  useEffect(() => {
    const checkMobile = () => {
      const userAgent =
        navigator.userAgent ||
        navigator.vendor ||
        window.opera;

      const mobile =
        /android|iphone|ipad|ipod|blackberry|iemobile|opera mini/i.test(
          userAgent
        ) || window.innerWidth <= 768;

      setIsMobile(mobile);
    };

    checkMobile();

    window.addEventListener("resize", checkMobile);

    return () => {
      window.removeEventListener("resize", checkMobile);
    };
  }, []);

  // ================= START CAMERA =================

  const startCamera = async (facing = cameraFacing) => {
    setCameraError("");

    try {
      // Make sure old camera is stopped
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => {
          track.stop();
        });

        streamRef.current = null;
      }

      /*
        Request camera.

        environment = rear camera
        user = front camera

        "ideal" is used so that desktop webcams
        don't fail if they don't support facingMode.
      */

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: {
            ideal: facing,
          },

          width: {
            ideal: 1280,
          },

          height: {
            ideal: 720,
          },
        },

        audio: false,
      });

      // Save stream
      streamRef.current = stream;

      // Attach stream to video element
      if (videoRef.current) {
        videoRef.current.srcObject = stream;

        try {
          await videoRef.current.play();
        } catch (playError) {
          console.log(
            "Video autoplay/playback message:",
            playError
          );
        }
      }

      // Update state
      setCameraFacing(facing);
      setCameraOn(true);

      console.log("Camera started:", facing);
    } catch (error) {
      console.error("Camera error:", error);

      setCameraOn(false);

      if (error.name === "NotAllowedError") {
        setCameraError(
          "Camera permission was denied. Please allow camera access in your browser settings."
        );
      } else if (error.name === "NotFoundError") {
        setCameraError(
          "No camera was found on this device."
        );
      } else if (error.name === "NotReadableError") {
        setCameraError(
          "The camera is already being used by another application."
        );
      } else if (error.name === "OverconstrainedError") {
        setCameraError(
          "This camera does not support the requested camera mode."
        );
      } else if (error.name === "SecurityError") {
        setCameraError(
          "Camera access was blocked for security reasons. Please use HTTPS or localhost."
        );
      } else {
        setCameraError(
          "Unable to access the camera. Please check your camera settings."
        );
      }
    }
  };

  // ================= SWITCH CAMERA =================

  const switchCamera = async () => {
    const newFacing =
      cameraFacing === "environment"
        ? "user"
        : "environment";

    console.log("Switching camera to:", newFacing);

    await startCamera(newFacing);
  };

  // ================= STOP CAMERA =================

  const stopCamera = () => {
    console.log("Stopping camera");

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        track.stop();
      });

      streamRef.current = null;
    }

    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.srcObject = null;
    }

    setCameraOn(false);
    setCameraError("");
  };

  // ================= CLEANUP =================

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => {
          track.stop();
        });

        streamRef.current = null;
      }
    };
  }, []);

  // ================= RENDER =================

  return (
    <div className="app">

      {/* ================= NAVBAR ================= */}

      <header className="navbar">

        <div className="logo">
          🚧 Pothole<span>Detect</span>
        </div>

        <nav>
          <a href="#dashboard">
            Dashboard
          </a>

          <a href="#detection">
            Detection
          </a>

          <a href="#about">
            About
          </a>
        </nav>

        <div className="status">
          <span className="status-dot">
            ●
          </span>

          System Online
        </div>

      </header>

      {/* ================= MAIN ================= */}

      <main id="dashboard">

        <section className="hero">

          {/* ================= LEFT CONTENT ================= */}

          <div className="hero-content">

            <p className="subtitle">
              AI-POWERED ROAD SAFETY
            </p>

            <h1>
              Real-Time
              <br />
              <span>Pothole Detection</span>
            </h1>

            <p className="description">
              Detect potholes on roads in real time
              using Artificial Intelligence and
              Computer Vision.
            </p>

            {/* ================= BUTTONS ================= */}

            <div className="buttons">

              {!cameraOn ? (

                <button
                  className="primary-btn"
                  onClick={() =>
                    startCamera(
                      isMobile
                        ? "environment"
                        : "user"
                    )
                  }
                  type="button"
                >
                  📷 Start Camera
                </button>

              ) : (

                <>

                  <button
                    className="stop-btn"
                    onClick={stopCamera}
                    type="button"
                  >
                    ⛔ Stop Camera
                  </button>

                  {isMobile && (

                    <button
                      className="switch-btn"
                      onClick={switchCamera}
                      type="button"
                    >
                      🔄 Switch Camera
                    </button>

                  )}

                </>

              )}

              <button
                className="secondary-btn"
                type="button"
                onClick={() => {

                  const detectionSection =
                    document.getElementById(
                      "detection"
                    );

                  if (detectionSection) {

                    detectionSection.scrollIntoView({
                      behavior: "smooth",
                    });

                  }

                }}
              >
                View Camera
              </button>

            </div>

            {/* ================= MOBILE CAMERA INFO ================= */}

            {isMobile && cameraOn && (

              <div className="camera-mode-info">

                📱 Currently using{" "}

                <strong>
                  {cameraFacing === "environment"
                    ? "Rear Camera"
                    : "Front Camera"}
                </strong>

              </div>

            )}

          </div>

          {/* ================= CAMERA ================= */}

          <div
            className="camera-card"
            id="detection"
          >

            {/* CAMERA HEADER */}

            <div className="camera-header">

              <strong>
                LIVE CAMERA
              </strong>

              <span
                className={
                  cameraOn
                    ? "live"
                    : "offline"
                }
              >
                ●{" "}
                {cameraOn
                  ? "LIVE"
                  : "OFFLINE"}
              </span>

            </div>

            {/* CAMERA BOX */}

            <div className="camera-box">

              {/* VIDEO */}

              <video
                ref={videoRef}
                className="camera-video"
                autoPlay
                playsInline
                muted
              />

              {/* OFFLINE PLACEHOLDER */}

              {!cameraOn && (

                <div className="camera-placeholder">

                  <div className="camera-icon">
                    📷
                  </div>

                  <h3>
                    Camera Feed
                  </h3>

                  <p>
                    Click "Start Camera"
                    to access your camera.
                  </p>

                  <small>
                    Camera is currently offline
                  </small>

                </div>

              )}

              {/* LIVE BADGE */}

              {cameraOn && (

                <div className="camera-live-badge">

                  <span>
                    ●
                  </span>

                  LIVE

                </div>

              )}

              {/* CAMERA MODE BADGE */}

              {cameraOn && isMobile && (

                <div className="camera-mode-badge">

                  {cameraFacing ===
                  "environment"
                    ? "📱 REAR"
                    : "🤳 FRONT"}

                </div>

              )}

            </div>

            {/* CAMERA ERROR */}

            {cameraError && (

              <div className="camera-error">

                ⚠️ {cameraError}

              </div>

            )}

          </div>

        </section>

        {/* ================= STATISTICS ================= */}

        <section className="stats">

          <div className="stat-card">

            <div className="stat-icon">
              🕳️
            </div>

            <div>

              <h3>
                0
              </h3>

              <p>
                Potholes Detected
              </p>

            </div>

          </div>

          <div className="stat-card">

            <div className="stat-icon">
              🎯
            </div>

            <div>

              <h3>
                0%
              </h3>

              <p>
                Detection Confidence
              </p>

            </div>

          </div>

          <div className="stat-card">

            <div className="stat-icon">
              📍
            </div>

            <div>

              <h3>
                0
              </h3>

              <p>
                Locations Detected
              </p>

            </div>

          </div>

          <div className="stat-card">

            <div className="stat-icon">
              🟢
            </div>

            <div>

              <h3>
                {cameraOn
                  ? "Active"
                  : "Online"}
              </h3>

              <p>
                System Status
              </p>

            </div>

          </div>

        </section>

      </main>

      {/* ================= FOOTER ================= */}

      <footer id="about">

        <p>
          © 2026 PotholeDetect —
          AI Road Safety System
        </p>

      </footer>

    </div>
  );
}

export default App;