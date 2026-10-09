import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import "./Camera.css";

const Camera = () => {
  const [course, setCourse] = useState("BSc Computer Science");
  const [isCameraRunning, setIsCameraRunning] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState("");
  const [statusMsg, setStatusMsg] = useState("");

  const checkCameraStatus = async () => {
    try {
      const response = await fetch("http://localhost:5000/api/camera/status");
      if (response.ok) {
        const data = await response.json();
        setIsCameraRunning(data.running);
      }
    } catch (err) {
      console.error("Error checking camera status:", err);
    }
  };

  useEffect(() => {
    checkCameraStatus();
    // Poll status every 3 seconds to keep UI in sync
    const interval = setInterval(checkCameraStatus, 3000);
    return () => clearInterval(interval);
  }, []);

  const handleStartCamera = async () => {
    setActionLoading(true);
    setError("");
    setStatusMsg("");
    try {
      const response = await fetch("http://localhost:5000/api/camera/start", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ course }),
      });
      const data = await response.json();
      if (response.ok) {
        setIsCameraRunning(true);
        setStatusMsg("AI Camera launched successfully! Look at the camera window.");
      } else {
        setError(data.error || "Failed to start AI camera");
      }
    } catch (err) {
      console.error("Start camera error:", err);
      setError("Network error. Please make sure the backend server is running.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleStopCamera = async () => {
    setActionLoading(true);
    setError("");
    setStatusMsg("");
    try {
      const response = await fetch("http://localhost:5000/api/camera/stop", {
        method: "POST",
      });
      const data = await response.json();
      if (response.ok) {
        setIsCameraRunning(false);
        setStatusMsg("AI Camera stopped successfully.");
      } else {
        setError(data.error || "Failed to stop AI camera");
      }
    } catch (err) {
      console.error("Stop camera error:", err);
      setError("Network error. Failed to stop camera.");
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="camera-page-container">
      {/* 🔹 Top Header */}
      <header className="top-header">
        <h1 className="logo">NISH</h1>
      </header>

      {/* 🔹 Navbar */}
      <nav className="second-navbar">
        <div className="nav-left">
          <Link to="/" className="nav-link">Home</Link>
          <Link to="/academic" className="nav-link">Academic</Link>
          <Link to="/camera" className="nav-link active-nav">AI Camera</Link>
        </div>
        <div className="nav-right">
          <Link to="/login" className="nav-link login-btn">Login</Link>
        </div>
      </nav>

      {/* 🔹 Main Content Area */}
      <main className="camera-main-content">
        <div className="camera-dashboard-layout">
          {/* 🔹 Control Card (Left / Center) */}
          <div className="camera-control-card-wrapper">
            <div className="camera-control-card glass-panel">
              <h2>AI Attendance Camera</h2>
              <p className="card-desc">
                Select a class section below and start the smart face-recognition camera.
              </p>

              <div className="course-select-wrapper">
                <label htmlFor="course-select" className="course-select-label">
                  Class Room / Course
                </label>
                <select
                  id="course-select"
                  value={course}
                  onChange={(e) => setCourse(e.target.value)}
                  disabled={isCameraRunning || actionLoading}
                  className="course-select"
                >
                  <option value="BSc Computer Science">BSc Computer Science (HI)</option>
                  <option value="B.Com">Bachelor of Commerce (HI)</option>
                  <option value="BFA">Bachelor of Fine Arts (HI)</option>
                </select>
              </div>

              <div className="status-container">
                {isCameraRunning ? (
                  <div className="status-badge active">
                    <span className="status-dot"></span>
                    Camera Live & Active
                  </div>
                ) : (
                  <div className="status-badge offline">
                    <span className="status-dot"></span>
                    Camera Offline
                  </div>
                )}
              </div>

              {error && <div className="camera-error-message">{error}</div>}
              {statusMsg && <div className="camera-status-message">{statusMsg}</div>}

              <button
                onClick={isCameraRunning ? handleStopCamera : handleStartCamera}
                disabled={actionLoading}
                className={`camera-btn ${isCameraRunning ? "stop" : "start"}`}
              >
                {actionLoading ? (
                  <span>Processing...</span>
                ) : isCameraRunning ? (
                  <span>Stop AI Camera</span>
                ) : (
                  <span>Start AI Camera</span>
                )}
              </button>
            </div>
          </div>
        </div>
      </main>

      {/* 🔹 Footer */}
      <footer className="footer-home">
        <p>© 2026 NISH - National Institute of Speech & Hearing</p>
      </footer>
    </div>
  );
};

export default Camera;
