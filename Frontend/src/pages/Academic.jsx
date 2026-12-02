import React from "react";
import { Link } from "react-router-dom";
import "./Academic.css";
import { COURSES } from "../data/courseCatalog";

const Academic = () => {
  return (
    <div className="academic-container">
      {/* 🔹 Header */}
      <header className="academic-header">
        <h1 className="academic-logo">CCE</h1>
      </header>

      {/* 🔹 Navbar */}
      <nav className="academic-navbar">
        <div className="nav-left">
          <Link to="/">Home</Link>
          <Link to="/academic" className="active">Academic</Link>
        </div>
        <div className="nav-right">
          <Link to="/login" className="login-btn">Login</Link>
        </div>
      </nav>

      {/* 🔹 Content */}
      <main className="academic-content">
        <div className="academic-intro">
          <h2 className="section-title">Academics – Christ College of Engineering (CCE), Irinjalakuda</h2>
          <div className="accent-dot"></div>
          <p className="intro-text">
            The Academic section of CCE provides information about postgraduate programmes, course structures, departments, admission and fee details.
          </p>
        </div>

        <div className="course-grid">
          {COURSES.map((course) => (
            <div
              className="course-detail-card"
              id={course.code.toLowerCase().replace(/[^a-z0-9]/g, "")}
              key={course.code}
            >
              <div className="course-header">
                <h3>{course.code} – {course.name}</h3>
              </div>
              <div className="course-body">
                <p className="course-desc">Duration: {course.duration}</p>
                <div className="info-block">
                  <h4>FOCUS</h4>
                  <p>{course.focus}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </main>

      <footer className="academic-footer">
        <p>© 2026 CCE - Christ College of Engineering</p>
      </footer>
    </div>
  );
};

export default Academic;
