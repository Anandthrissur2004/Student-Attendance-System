import React from "react";
import { Link } from "react-router-dom";
import "./Rules.css";

const Rules = () => {
  const rules = [
    { icon: "📁", text: "All attendance records are securely stored in a centralized Google Spreadsheet." },
    { icon: "⏰", text: "Be on time! Face detected before 8:45 AM will be marked as Present." },
    { icon: "🚶", text: "Late entry: Face detected after 8:45 AM will be recorded as Late." },
    { icon: "❌", text: "Absence: If your face is not detected during the session, you'll be marked Absent and an email will be sent to parents from parent's email." },
    { icon: "📷", text: "Attendance is exclusively marked using our AI camera face detection system." }
  ];

  return (
    <div className="rules-container">
      {/* 🔹 Header */}
      <header className="rules-header">
        <h1 className="rules-logo">NISH</h1>
      </header>

      {/* 🔹 Navbar */}
      <nav className="rules-navbar">
        <div className="nav-left">
          <Link to="/">Home</Link>
          <Link to="/rules" className="active">Rules</Link>
          <Link to="/academic">Academic</Link>
        </div>
        <div className="nav-right">
          <Link to="/login">Login</Link>
        </div>
      </nav>

      {/* 🔹 Content */}
      <main className="rules-content">
        <div className="rules-card-main">
          <h2 className="rules-title-main">Attendance Rules & Guidelines</h2>
          <div className="accent-dot"></div>
          <p className="rules-subtitle">Please follow these rules to ensure your attendance is marked correctly.</p>

          <div className="rules-grid-view">
            {rules.map((rule, index) => (
              <div key={index} className="rule-card-item-view">
                <div className="rule-icon-box-view">{rule.icon}</div>
                <div className="rule-text-box-view">{rule.text}</div>
              </div>
            ))}
          </div>

          <div className="rules-footer-note">
             <p><strong>Note:</strong> Ensure you are standing in a well-lit area when the camera is active for best detection results.</p>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Rules;