import React from "react";
import { Link } from "react-router-dom";
import "./Home.css";
import { COURSES } from "../data/courseCatalog";
import classroomImage from "../assets/image.png";

const Home = () => {
  return (
    <div className="home-container">

      {/* 🔹 Navbar */}
      <nav className="second-navbar">
        <div className="nav-left">
          <span className="brand">CCE</span>
          <Link to="/" className="nav-link">Home</Link>
          <Link to="/academic" className="nav-link">Academic</Link>
          <Link to="/camera" className="nav-link">AI Camera</Link>
        </div>
        <div className="nav-right">
          <Link to="/login" className="nav-link login-btn">Login</Link>
        </div>
      </nav>

      {/* 🔹 Hero Section - Fixed Background */}
      <section
        className="hero-section"
        style={{ '--hero-image': `url(${classroomImage})` }}
      >
        <div className="overlay"></div>
        <div className="hero-content">
          <span className="hero-eyebrow">Christ College of Engineering</span>
          <h2>Learn. Innovate. Lead.</h2>
        </div>

        {/* 🔹 Bottom Right Links */}
        <div className="hero-footer">
          <Link to="/about" className="footer-link">About Us</Link>
          <Link to="/contact" className="footer-link">Contact Us</Link>
        </div>

        {/* 🔹 Minimal Footer (Inside Hero) */}
        <div className="hero-minimal-footer">
          © 2026 CCE
        </div>
      </section>

      {/* 🔹 Scrollable Content (Optional) */}
      <main className="home-content">
        <div className="welcome-section">
          <h2>Welcome to CCE</h2>
          <p>
            Christ College of Engineering offers postgraduate programmes in computer applications,
            engineering and business administration to prepare students for professional careers.
          </p>
        </div>

        {/* 🔹 Academics Section */}
        <div className="academics-section">
          <h2>Academics</h2>
          <p>
            Explore the postgraduate programmes offered at CCE.
          </p>
          <ul className="academics-list">
            {COURSES.map(({ code, name }) => (
              <li key={code}>{code} – {name}</li>
            ))}
          </ul>
        </div>
      </main>

      {/* 🔹 Scrolling Footer (Bottom of Page) */}
      <footer className="footer-home">
        <p>© 2026 CCE - Christ College of Engineering</p>
      </footer>

    </div>
  );
};

export default Home;