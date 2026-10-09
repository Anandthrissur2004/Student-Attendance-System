import React from "react";
import { Link } from "react-router-dom";
import "./Home.css";
import classroomImage from "../assets/image.png";

const Home = () => {
  return (
    <div className="home-container">

      {/* 🔹 Top Header */}
      <header className="top-header">
        <h1 className="logo">NISH</h1>
      </header>

      {/* 🔹 Navbar */}
      <nav className="second-navbar">
        <div className="nav-left">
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

        {/* 🔹 Bottom Right Links */}
        <div className="hero-footer">
          <Link to="/about" className="footer-link">About Us</Link>
          <Link to="/contact" className="footer-link">Contact Us</Link>
        </div>

        {/* 🔹 Minimal Footer (Inside Hero) */}
        <div className="hero-minimal-footer">
          © 2026 NISH
        </div>
      </section>

      {/* 🔹 Scrollable Content (Optional) */}
      <main className="home-content">
        <div className="welcome-section">
          <h2>Welcome to NISH</h2>
          <p>
            Welcome to our home on the web! With the start of the new academic year, our campus is bustling with activities. When NISH was established in 1997,
            it started small but we had a big vision.
            We are hoping to start new courses that will help people with disabilities to have higher education and also professionals to have the knowledge and expertise to serve well
          </p>
        </div>

        {/* 🔹 Academics Section */}
        <div className="academics-section">
          <h2>Academics</h2>
          <p>
            Academics at NISH is unique in the sense that NISH has an integrated campus where students with hearing impairment and students with normal hearing share the same campus.
            Bachelor’s level courses exclusively for students with hearing impairment include Degree courses in Fine Arts, Computer Science and Commerce affiliated to University of Kerala.
            On the other hand, NISH also provides RCI approved professional courses at undergraduate level and graduate level in Audiology and Speech Language Pathology as well as diploma courses.
          </p>
          <ul className="academics-list">
            <li>BSc (Computer Science) (HI)</li>
            <li>Bachelor of Fine Arts (HI)</li>
            <li>Bachelor of Commerce (HI)</li>
          </ul>
        </div>
      </main>

      {/* 🔹 Scrolling Footer (Bottom of Page) */}
      <footer className="footer-home">
        <p>© 2026 NISH - National Institute of Speech & Hearing</p>
      </footer>

    </div>
  );
};

export default Home;