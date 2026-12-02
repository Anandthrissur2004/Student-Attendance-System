import React from "react";
import { Link } from "react-router-dom";
import "./About.css";
import { COURSES } from "../data/courseCatalog";

const About = () => {
  const visionMission = [
    "To implement modern teaching and learning practices with qualified faculty and supportive infrastructure.",
    "To create a quality education system that encourages students and faculty to participate in meaningful research.",
    "To develop leadership qualities, ethical values and professionalism.",
    "To encourage innovation, creativity and lifelong learning among students."
  ];

  const facilities = [
    "Modern classrooms and laboratories.",
    "Computer laboratories with technical facilities.",
    "Library and digital learning resources.",
    "Seminar halls and conference facilities.",
    "Workshops and project development facilities.",
    "Sports and recreational facilities.",
    "Placement and career development support.",
    "Student clubs and technical associations."
  ];

  const coreValues = [
    "Faith in God.",
    "Moral uprightness.",
    "Integrity and teamwork.",
    "Empathy and compassion.",
    "Innovation and professionalism."
  ];

  return (
    <div className="about-container">
      
      {/* 🔹 Header */}
      <header className="about-header">
        <h1 className="about-logo">CCE</h1>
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
          <h2>About CCE</h2>
          <p>Christ College of Engineering | Irinjalakuda</p>
        </div>
      </section>

      {/* 🔹 Main Content */}
      <main className="about-main">
        
        {/* Introduction Section */}
        <section className="about-section intro-section">
          <div className="section-card">
            <h3>Introduction</h3>
            <p className="intro-text">
              Christ College of Engineering (CCE), Irinjalakuda, is an autonomous engineering institution located in Thrissur district, Kerala. The college was established in 2015 with the objective of providing quality technical education and developing skilled, responsible and innovative professionals.
            </p>
            <p className="intro-text">
              The institution is managed by the CMI (Carmelites of Mary Immaculate) congregation under Christ Educational and Charitable Trust, Irinjalakuda. The college is affiliated with APJ Abdul Kalam Technological University (KTU), Thiruvananthapuram, and is approved by the All India Council for Technical Education (AICTE), New Delhi.
            </p>
            <p className="intro-text">
              Since its establishment, CCE has focused on academic excellence, technical knowledge, research, innovation and the overall development of students. Within a decade, the institution has achieved important milestones, including autonomous status and NBA accreditation for eligible programmes.
            </p>
            <p className="intro-text">
              The college aims to create an educational environment where students can develop their technical abilities, communication skills, leadership qualities and professional knowledge. It encourages students to participate in academic activities, workshops, seminars, technical competitions, cultural programmes and industry-related activities.
            </p>
          </div>
        </section>

        {/* Educational Approach */}
        <section className="about-section">
          <div className="section-card">
            <h3>Educational Approach</h3>
            <p className="intro-text">
              CCE follows a student-centred learning approach that combines theoretical knowledge with practical experience. The institution provides opportunities for students to improve their technical skills through laboratory sessions, projects, internships, industrial visits and research activities.
            </p>
            <p className="intro-text">
              The college also encourages innovation, entrepreneurship, teamwork and problem-solving abilities. Students are motivated to work on real-world problems and develop solutions using modern technologies.
            </p>
          </div>
        </section>

        {/* Vision and Mission */}
        <section className="about-section">
          <div className="section-card">
            <h3>Vision</h3>
            <p className="intro-text">
              To be a premier technical institution that nurtures professionally competent and socially responsible engineers through quality education, training and research.
            </p>
            <h3>Mission</h3>
            <ul className="activities-list">
              {visionMission.map((item, index) => (
                <li key={index} className="activity-item">
                  <span className="activity-bullet"></span>
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Academic Programmes */}
        <section className="about-section">
          <h3 className="section-title">Academic Programmes</h3>
          <div className="activities-container">
            <ul className="activities-list">
              {COURSES.map(({ code, name }) => (
                <li key={code} className="activity-item">
                  <span className="activity-bullet"></span>
                  {code} – {name}.
                </li>
              ))}
            </ul>
          </div>
          <p className="intro-text">
            The programmes aim to provide students with the academic knowledge, technical expertise and professional skills required to succeed in their respective fields.
          </p>
        </section>

        {/* Infrastructure */}
        <section className="about-section">
          <h3 className="section-title">Infrastructure and Facilities</h3>
          <div className="activities-container">
            <ul className="activities-list">
              {facilities.map((facility, index) => (
                <li key={index} className="activity-item">
                  <span className="activity-bullet"></span>
                  {facility}
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Additional Sections */}
        <section className="about-section">
          <div className="section-card">
            <h3>Placement and Career Development</h3>
            <p className="intro-text">
              CCE focuses on preparing students for professional careers through placement training programmes and student enrichment programmes. These initiatives help students improve their technical knowledge, aptitude, communication, interview skills and professional behaviour.
            </p>
            <p className="intro-text">
              The institution provides opportunities for students to interact with industries, participate in internships and attend career development sessions. Students are encouraged to develop the skills required for employment in national and international organisations.
            </p>

            <h3>Research and Innovation</h3>
            <p className="intro-text">
              Research and innovation are important parts of the institution's academic activities. Students and faculty are encouraged to explore emerging technologies, participate in technical events, develop innovative projects and work collaboratively.
            </p>
            <p className="intro-text">
              The college promotes areas such as Artificial Intelligence, Machine Learning, Data Science, Cybersecurity, Internet of Things, Robotics and other emerging technologies.
            </p>

            <h3>Student Development and Activities</h3>
            <p className="intro-text">
              CCE believes that education is not limited to classroom learning. Students are encouraged to participate in technical clubs, cultural programmes, sports, workshops, seminars, social activities and leadership programmes.
            </p>
            <p className="intro-text">
              These activities help students improve their confidence, creativity, teamwork, communication and decision-making abilities.
            </p>

            <h3>Core Values</h3>
            <ol className="activities-list">
              {coreValues.map((value, index) => (
                <li key={index} className="activity-item">{value}</li>
              ))}
            </ol>

            <h3>Quality Policy</h3>
            <p className="intro-text">
              Christ College of Engineering is committed to achieving excellence in higher education by providing a supportive environment for students and faculty. The institution focuses on quality education, ethical values, continuous improvement in teaching and learning practices, and the holistic development of students to meet the changing needs of industry and society.
            </p>

            <h3>Conclusion</h3>
            <p className="intro-text">
              Christ College of Engineering aims to develop competent professionals who can contribute positively to society and the nation. Through quality education, modern technology, research opportunities, industry interaction and extracurricular activities, the institution strives to prepare students for the challenges of the professional world.
            </p>
          </div>
        </section>

      </main>

      {/* 🔹 Footer */}
      <footer className="about-footer">
        <p>© 2026 CCE - Christ College of Engineering</p>
        <p className="footer-sub">Irinjalakuda | Thrissur District, Kerala</p>
      </footer>

    </div>
  );
};

export default About;