import React, { useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import "./Contact.css";

const Contact = () => {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    subject: "",
    message: ""
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState(null);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setSubmitStatus(null);
    
    try {
      await axios.post("http://127.0.0.1:5000/api/feedback", formData);
      setSubmitStatus("success");
      setFormData({ name: "", email: "", subject: "", message: "" });
      
      // Reset status after 5 seconds
      setTimeout(() => setSubmitStatus(null), 5000);
    } catch (err) {
      console.error("Feedback submission error:", err);
      setSubmitStatus("error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const contactInfo = [
    { icon: "📍", label: "Address", value: "NISH, NISH Road, Sreekariyam P. O., Thiruvananthapuram,  695017" },
    { icon: "📞", label: "Phone", value: "+91-471- 2944666" },
    { icon: "✉️", label: "Email", value: "nishinfo@nish.ac.in" },
    { icon: "🕐", label: "Office Hours", value: "08:30 A.M to 05:00 P.M on all working days. " }
  ];

  return (
    <div className="contact-container">
      
      {/* 🔹 Header */}
      <header className="contact-header">
        <h1 className="contact-logo">NISH</h1>
      </header>

      {/* 🔹 Navbar */}
      <nav className="contact-navbar">
        <div className="nav-left">
          <Link to="/">Home</Link>
          <Link to="/academic">Academic</Link>
        </div>
        <div className="nav-right">
          <Link to="/login">Login</Link>
        </div>
      </nav>

      {/* 🔹 Hero Section */}
      <section className="contact-hero">
        <div className="hero-content">
          <h2>Get In Touch</h2>
          <p>We'd love to hear from you. Send us a message!</p>
        </div>
      </section>

      {/* 🔹 Main Content */}
      <main className="contact-main">
        <div className="contact-grid">
          
          {/* Contact Form */}
          <section className="contact-form-section">
            <div className="form-card">
              <h3>Send a Message</h3>
              
              {submitStatus === "success" && (
                <div className="success-message">✓ Message sent successfully!</div>
              )}
              {submitStatus === "error" && (
                <div className="error-message">
                  ❌ Failed to send message. Please try again later.
                </div>
              )}
              
              <form onSubmit={handleSubmit} className="contact-form">
                <div className="form-group">
                  <label htmlFor="name">Full Name *</label>
                  <input
                    type="text"
                    id="name"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    required
                    placeholder="John Doe"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="email">Email Address *</label>
                  <input
                    type="email"
                    id="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    required
                    placeholder="john@example.com"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="subject">Subject *</label>
                  <select
                    id="subject"
                    name="subject"
                    value={formData.subject}
                    onChange={handleChange}
                    required
                  >
                    <option value="" disabled>Select a subject</option>
                    <option value="Academic Programs">Academic Programs</option>
                    <option value="Rehabilitation Services">Rehabilitation Services</option>
                    <option value="Technical Support">Technical Support</option>
                    <option value="Feedback">Feedback</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="message">Message *</label>
                  <textarea
                    id="message"
                    name="message"
                    value={formData.message}
                    onChange={handleChange}
                    required
                    rows="5"
                    placeholder="How can we help you?"
                  ></textarea>
                </div>

                <button 
                  type="submit" 
                  className="submit-btn"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? "Sending..." : "Send Message"}
                </button>
              </form>
            </div>
          </section>

          {/* Contact Info */}
          <section className="contact-info-section">
            <div className="contact-info-card">
              <h3>Contact Information</h3>
              
              <div className="contact-info-list">
                {contactInfo.map((item, index) => (
                  <div key={index} className="contact-info-item">
                    <span className="contact-info-icon">{item.icon}</span>
                    <div className="contact-info-details">
                      <span className="contact-info-label">{item.label}</span>
                      <span className="contact-info-value">{item.value}</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Interactive Map */}
              <div 
                className="map-link-card" 
                onClick={() => window.open("https://maps.app.goo.gl/DQP7FAS6g8zcxiaZA", "_blank")}
              >
                <div className="map-accent"></div>
                <div className="map-content">
                  <span className="map-icon">📍</span>
                  <h4>NISH Location</h4>
                  <p>National Institute of Speech & Hearing</p>
                  <span className="view-map-btn">View on Google Maps</span>
                </div>
              </div>
            </div>
          </section>

        </div>
      </main>

      {/* 🔹 Footer */}
      <footer className="contact-footer">
        <p>© 2026 NISH - National Institute of Speech & Hearing</p>
      </footer>

    </div>
  );
};

export default Contact;