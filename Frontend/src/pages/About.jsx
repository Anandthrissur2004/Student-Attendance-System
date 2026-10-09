import React from "react";
import { Link } from "react-router-dom";
import "./About.css";

const About = () => {
  const accreditations = [
    {
      title: "Rehabilitation Council of India",
      badge: "Excellent",
      desc: "Recognized as an 'Excellent' institute for disability education and rehabilitation"
    },
    {
      title: "NAAC Accreditation",
      badge: "Grade B++",
      desc: "National Assessment and Accreditation Council certified for quality standards"
    }
  ];

  const activities = [
    "Implementation of various disability-related projects of Govt. of India and Govt. of Kerala",
    "Consultative work on policy formulation and implementation on disability as assigned by Government",
    "Trans-disciplinary assessment and intervention for various disabilities (Communication Disorders, Autism Spectrum Disorders, Other Developmental Disabilities) by audiologists, speech-language pathologists, physiotherapists, occupational therapists, special educators, psychologists, ENT doctors and Neurologists",
    "Early intervention programs for young hearing-impaired children before school age",
    "Early intervention programs for young children in the Autism Spectrum",
    "Academic programs including degree courses for Hearing Impaired students",
    "Professional rehabilitation courses like BASLP, MSc (Audio), MSc (Speech Pathology), BOT, DECSE and DISLI",
    "Assistive Technology (AT) assessment, implementation and follow-up",
    "Counselling and parent guidance",
    "Camps and outreach programs such as Public Seminars, Hands-on workshops, CRE programs",
    "Social relevant research in the field of disability & rehabilitation",
    "Collaborative projects with institutions in India as well as international",
    "Faculty exchange programs with institutions working in similar areas both domestic and international",
    "Internship and employment support for students with industrial organizations"
  ];

  const stats = [
    { number: "1997", label: "Year Established" },
    { number: "5000+", label: "Lives Impacted" },
    { number: "15+", label: "Professional Courses" },
    { number: "100+", label: "Expert Faculty" }
  ];

  return (
    <div className="about-container">
      
      {/* 🔹 Header */}
      <header className="about-header">
        <h1 className="about-logo">NISH</h1>
      </header>

      {/* 🔹 Navbar */}
      <nav className="about-navbar">
        <div className="nav-left">
          <Link to="/">Home</Link>
          <Link to="/academic">Academic</Link>
        </div>
        <div className="nav-right">
          <Link to="/login">Login</Link>
        </div>
      </nav>

      {/* 🔹 Hero Section */}
      <section className="about-hero">
        <div className="hero-content">
          <h2>About NISH</h2>
          <p>National Institute of Speech & Hearing | Empowering Abilities Since 1997</p>
        </div>
      </section>

      {/* 🔹 Main Content */}
      <main className="about-main">
        
        {/* Introduction Section */}
        <section className="about-section intro-section">
          <div className="section-card">
            <h3>Who We Are</h3>
            <p className="intro-text">
              NISH is an autonomous organization registered as a society by the 
              <strong> Social Justice Department, Government of Kerala</strong>. 
              We are a comprehensive multi-purpose institute focusing on the 
              <strong> identification, intervention, rehabilitation and education</strong> 
              of individuals with disabilities.
            </p>
            <p className="intro-text">
              Since our inception in 1997, NISH has made significant contributions to 
              improving the quality of life of individuals with disabilities and has 
              taken pioneering efforts in implementing various programs for the disabled 
              population across the state.
            </p>
            <div className="inclusive-badge">
              🌟 Inclusive Campus: Students & Staff with Diverse Abilities
            </div>
          </div>
        </section>

        {/* Accreditations Section */}
        <section className="about-section">
          <h3 className="section-title">Our Accreditations</h3>
          <div className="accreditations-grid">
            {accreditations.map((acc, index) => (
              <div key={index} className="accreditation-card">
                <div className="badge">{acc.badge}</div>
                <h4>{acc.title}</h4>
                <p>{acc.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Stats Section */}
        <section className="about-section stats-section">
          <div className="stats-grid">
            {stats.map((stat, index) => (
              <div key={index} className="stat-item">
                <span className="stat-number">{stat.number}</span>
                <span className="stat-label">{stat.label}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Activities Section */}
        <section className="about-section">
          <h3 className="section-title">Our Activities & Services</h3>
          <div className="activities-container">
            <ul className="activities-list">
              {activities.map((activity, index) => (
                <li key={index} className="activity-item">
                  <span className="activity-bullet"></span>
                  {activity}
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* CTA Section */}
        <section className="about-section cta-section">
          <div className="cta-card">
            <h3>Join Our Mission</h3>
            <p>
              Whether you're a student, professional, parent, or supporter — 
              there's a place for you at NISH. Together, we can create a more 
              inclusive world for everyone.
            </p>
            <div className="cta-buttons">
              <Link to="/contact" className="cta-btn primary">Contact Us</Link>
              <Link to="/academic" className="cta-btn secondary">View Programs</Link>
            </div>
          </div>
        </section>

      </main>

      {/* 🔹 Footer */}
      <footer className="about-footer">
        <p>© 2026 NISH - National Institute of Speech & Hearing</p>
        <p className="footer-sub">Registered Society | Social Justice Department, Govt. of Kerala</p>
      </footer>

    </div>
  );
};

export default About;