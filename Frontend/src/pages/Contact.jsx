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
    { icon: "📍", label: "Address", value: "Christ College Road, Irinjalakuda, Thrissur, Kerala – 680125, India." },
    { icon: "📞", label: "Telephone", value: "0480 2825355 | +91 8301945355" },
    { icon: "✉️", label: "Email", value: "contact@cce.edu.in" },
    { icon: "🌐", label: "Website", value: "www.cce.edu.in" },
    { icon: "🕐", label: "Office Hours", value: "9:00 AM – 5:00 PM" }
  ];

  return (
    <div className="contact-container">
      
      {/* 🔹 Header */}
      <header className="contact-header">
        <h1 className="contact-logo">CCE</h1>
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
          <h2>Contact Us – Christ College of Engineering (Autonomous)</h2>
          <p>We would love to hear from you. Send us a message!</p>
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
                    <option value="Admission Enquiry">Admission Enquiry</option>
                    <option value="Placement and Careers">Placement and Careers</option>
                    <option value="Research and Innovation">Research and Innovation</option>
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
                onClick={() => window.open("https://www.google.com/maps/search/?api=1&query=Christ+College+of+Engineering+Irinjalakuda+Thrissur", "_blank")}
              >
                <div className="map-accent"></div>
                <div className="map-content">
                  <span className="map-icon">📍</span>
                  <h4>CCE Location</h4>
                  <p>Christ College of Engineering (Autonomous)</p>
                  <span className="view-map-btn">View on Google Maps</span>
                </div>
              </div>
            </div>
          </section>

        </div>
      </main>

      {/* 🔹 Footer */}
      <footer className="contact-footer">
        <p>© 2026 CCE - Christ College of Engineering</p>
      </footer>

    </div>
  );
};

export default Contact;