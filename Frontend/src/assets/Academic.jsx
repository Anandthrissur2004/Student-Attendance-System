import React from "react";
import { Link } from "react-router-dom";
import "./Academic.css";

import bscImage from "../assets/BSc.jpg";
import bfaImage from "../assets/BFA-min.jpg";
import bcomImage from "../assets/B-Com.jpg";

const Academic = () => {
  return (
    <div className="academic-container">
      {/* 🔹 Header */}
      <header className="academic-header">
        <h1 className="academic-logo">NISH</h1>
      </header>

      {/* 🔹 Navbar */}
      <nav className="academic-navbar">
        <div className="nav-left">
          <Link to="/">Home</Link>
          <Link to="/rules">Rules</Link>
          <Link to="/academic" className="active">Academic</Link>
        </div>
        <div className="nav-right">
          <Link to="/login" className="login-btn">Login</Link>
        </div>
      </nav>

      {/* 🔹 Content */}
      <main className="academic-content">
        <div className="academic-intro">
          <h2 className="section-title">Academics at NISH</h2>
          <div className="accent-dot"></div>
          <p className="intro-text">
            Academics at NISH is unique in the sense that NISH has an integrated campus where students with hearing impairment and students with normal hearing share the same campus.
            Bachelor’s level courses exclusively for students with hearing impairment include Degree courses in Fine Arts, Computer Science and Commerce affiliated to University of Kerala.
            On the other hand, NISH also provides RCI approved professional courses at undergraduate level and graduate level in Audiology and Speech Language Pathology as well as diploma courses.
          </p>
        </div>

        <div className="course-grid">
          {/* 🔹 BSc Computer Science Section */}
          <div className="course-detail-card" id="bsc-cs">
            <div className="course-header">
              <h3>BSc (Computer Science) (HI)</h3>
            </div>
            <div className="course-body">
              <div className="course-image-container">
                <img src={bscImage} alt="BSc Computer Science" className="course-image" />
              </div>
              <p className="course-desc">
                NISH is the first Institution in the country to propose new degree programme exclusively for students with hearing impairment.
                NISH started the three year B.Sc. (Computer Science) (HI) exclusively for students with hearing impairment during 2008-09.
                The scheme and syllabus have been so designed that there is substantial practical content and less theory.
                From 2013 onwards the duration of the programme is 4 years having 8 semesters. The first year is Preparatory year and will focus exclusively in Basic Mathematics and Communicative English.
              </p>
              
              <div className="info-grid">
                <div className="info-block">
                  <h4>ADMISSION</h4>
                  <ul>
                    <li>Restricted to hearing impaired (loss of 60 dB or more).</li>
                    <li>Requirement: Plus Two / Pre-degree or equivalent.</li>
                    <li>Basis: Degree Admission Competency Examination (DACE).</li>
                    <li>Total Seats: 30</li>
                  </ul>
                </div>
                
                <div className="info-block">
                  <h4>FEES</h4>
                  <p><strong>Tuition Fee:</strong> Rs 6,000/- per semester</p>
                  <p><strong>Caution Deposit:</strong> Rs 2,000/- (Refundable)</p>
                </div>
              </div>

              <div className="course-features">
                <span>Highly job oriented</span>
                <span>Computer aided teaching</span>
                <span>Suitable curriculum</span>
              </div>
            </div>
          </div>

          {/* 🔹 Bachelor of Fine Arts Section */}
          <div className="course-detail-card" id="bfa">
            <div className="course-header">
              <h3>Bachelor of Fine Arts (HI)</h3>
            </div>
            <div className="course-body">
              <div className="course-image-container">
                <img src={bfaImage} alt="Bachelor of Fine Arts" className="course-image" />
              </div>
              <p className="course-desc">
                NISH started the four year Bachelor of Fine Arts (HI) exclusively for students with hearing impairment during 2008-09.
                The program is innovative and is expected to fulfil the long felt dreams of students with hearing impairment for higher education.
                From 2013 onwards the duration of the programme is 5 years having 10 semesters.
                The first year is Preparatory year and will focus exclusively in Basic Mathematics and Communicative English.
              </p>

              <div className="info-grid">
                <div className="info-block">
                  <h4>ADMISSION</h4>
                  <ul>
                    <li>Restricted to hearing impaired (loss of 60 dB or more).</li>
                    <li>Requirement: Plus Two / Pre-degree or equivalent.</li>
                    <li>Basis: Degree Admission Competency Examination (DACE).</li>
                    <li>Total Seats: 30</li>
                  </ul>
                </div>
                
                <div className="info-block">
                  <h4>FEES</h4>
                  <p><strong>Tuition Fee:</strong> Rs 6,000/- per semester</p>
                  <p><strong>Caution Deposit:</strong> Rs 2,000/- (Refundable)</p>
                </div>
              </div>

              <div className="course-features">
                <span>Creative Studio focus</span>
                <span>Practical training</span>
                <span>University of Kerala Degree</span>
              </div>
            </div>
          </div>

          {/* 🔹 Bachelor of Commerce Section */}
          <div className="course-detail-card" id="bcom">
            <div className="course-header">
              <h3>Bachelor of Commerce (HI)</h3>
            </div>
            <div className="course-body">
              <div className="course-image-container">
                <img src={bcomImage} alt="Bachelor of Commerce" className="course-image" />
              </div>
              <p className="course-desc">
                Aims to equip students with the knowledge and competence in the field of business and commerce to pursue a professional career.
                The curriculum includes commerce subjects, CSR, Organizational Study and Field Report etc. It also includes individual live projects.
              </p>

              <div className="info-grid">
                <div className="info-block">
                  <h4>PROGRAM DETAILS</h4>
                  <ul>
                    <li>Duration: 4 years</li>
                    <li>Curriculum focus: Business & Commerce</li>
                    <li>Includes: CSR, Organizational Study, Field Report</li>
                    <li>Features: Individual live projects</li>
                  </ul>
                </div>

                <div className="info-block">
                  <h4>ADMISSION & FEES</h4>
                  <ul>
                    <li>Hearing loss: 60 dB or more.</li>
                    <li>Basis: DACE Marks.</li>
                    <li>Tuition: Rs 6,000/- per semester.</li>
                    <li>Caution: Rs 2,000/- (Refundable).</li>
                  </ul>
                </div>
              </div>

              <div className="course-features">
                <span>Business Competence</span>
                <span>Live Projects</span>
                <span>Professional Career</span>
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer className="academic-footer">
        <p>© 2024 NISH - National Institute of Speech & Hearing</p>
      </footer>
    </div>
  );
};

export default Academic;
