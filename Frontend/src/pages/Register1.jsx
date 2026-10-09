import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import "./Register1.css"; 

const Register = () => {
  const navigate = useNavigate();
  
  // Form state
  const [formData, setFormData] = useState({
    fullName: "",                             
    email: "",
    password: "",
    confirmPassword: ""
  });

  const [emailCheckMsg, setEmailCheckMsg] = useState({ text: "", type: "" });

  const checkEmail = async (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email) {
      setEmailCheckMsg({ text: "", type: "" });
      return;
    }
    if (!emailRegex.test(email)) {
      setEmailCheckMsg({ text: "Incorrect email", type: "error" });
      return;
    }
    try {
      const res = await axios.get(`http://localhost:5000/api/auth/check-email/${encodeURIComponent(email)}`);
      if (res.data.exists) {
        setEmailCheckMsg({ text: "Login email is correct", type: "success" });
      } else {
        setEmailCheckMsg({ text: "", type: "" });
      }
    } catch (err) {
      console.error(err);
    }
  };
  
  // UI state
  const [uiState, setUiState] = useState({
    loading: false,
    errors: {},
    success: null,
    showPassword: false,
    showConfirmPassword: false
  });

  // Handle input changes
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    
    // Clear field error when user types
    if (uiState.errors[name]) {
      setUiState(prev => ({
        ...prev,
        errors: { ...prev.errors, [name]: null }
      }));
    }

    if (name === "email") {
      checkEmail(value);
    }
  };

  // Validate form fields
  const validateForm = () => {
    const errors = {};
    
    // Name validation
    if (!formData.fullName.trim()) {
      errors.fullName = "Full name is required";
    } else if (formData.fullName.trim().length < 3) {
      errors.fullName = "Name must be at least 3 characters";
    }
    
    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!formData.email.trim()) {
      errors.email = "Email is required";
    } else if (!emailRegex.test(formData.email)) {
      errors.email = "Please enter a valid email address";
    }


    
    // Password validation
    if (!formData.password) {
      errors.password = "Password is required";
    } else if (formData.password.length < 6) {
      errors.password = "Password must be at least 6 characters";
    }
    
    // Confirm password validation
    if (formData.password !== formData.confirmPassword) {
      errors.confirmPassword = "Passwords do not match";
    }
    
    return errors;
  };

  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validate
    const validationErrors = validateForm();
    if (Object.keys(validationErrors).length > 0) {
      setUiState(prev => ({ ...prev, errors: validationErrors }));
      return;
    }

    // Submit
    setUiState(prev => ({ 
      ...prev, 
      loading: true, 
      success: null, 
      errors: {} 
    }));

    try {
     await axios.post("http://localhost:5000/api/auth/register", {
        name: formData.fullName.trim(),
        email: formData.email.trim().toLowerCase(),
        password: formData.password,
        role: "student",
        faceData: []
      });
      localStorage.setItem("studentName", formData.fullName);
      localStorage.setItem("studentEmail", formData.email);

      setUiState(prev => ({ 
        ...prev, 
        loading: false, 
        success: "Registration successful! Redirecting..." 
      }));

      // Redirect to login after delay
      setTimeout(() => navigate("/login"), 1500);

    } catch (error) {
      const message = error.response?.data?.message || "Registration failed. Please try again.";
      setUiState(prev => ({ 
        ...prev, 
        loading: false, 
        errors: { api: message } 
      }));
    }
  };

  // Toggle password visibility
  const togglePasswordVisibility = () => {
    setUiState(prev => ({ ...prev, showPassword: !prev.showPassword }));
  };

  const toggleConfirmPasswordVisibility = () => {
    setUiState(prev => ({ ...prev, showConfirmPassword: !prev.showConfirmPassword }));
  };

  return (
    <div className="register-container1">
      
      {/* 🔹 Header */}
      <header className="register-header">
        <h1 className="register-logo">NISH</h1>
      </header>

      {/* 🔹 Navbar */}
      <nav className="register-navbar">
        <div className="nav-left">
          <Link to="/">Home</Link>
          <Link to="/academic">Academic</Link>
        </div>
        <div className="nav-right">
          <Link to="/login">Login</Link>
        </div>
      </nav>

      {/* 🔹 Main Content */}
      <main className="register-main">
        <div className="register-card">
          
          <div className="register-card-header">
            <h2>Create Account</h2>
            <p>Join the NISH community</p>
          </div>

          {/* Status Messages */}
          {uiState.success && (
            <div className="success-message" role="status">
              ✓ {uiState.success}
            </div>
          )}
          {uiState.errors.api && (
            <div className="error-message" role="alert">
              ⚠️ {uiState.errors.api}
            </div>
          )}

          {/* Registration Form */}
          <form onSubmit={handleSubmit} className="register-form1" noValidate>
            
            {/* Full Name */}
            <div className={`form-group ${uiState.errors.fullName ? 'has-error' : ''}`}>
              <label htmlFor="fullName">Full Name *</label>
              <div className="input-wrapper">
                <span className="input-icon" aria-hidden="true">👤</span>
                <input
                  id="fullName"
                  type="text"
                  name="fullName"
                  value={formData.fullName}
                  onChange={handleInputChange}
                  placeholder="John Doe"
                  autoComplete="name"
                  required
                  disabled={uiState.loading}
                  aria-required="true"
                  aria-invalid={!!uiState.errors.fullName}
                />
              </div>
              {uiState.errors.fullName && (
                <span className="error-text" role="alert">{uiState.errors.fullName}</span>
              )}
            </div>

            {/* Email */}
            <div className={`form-group ${uiState.errors.email ? 'has-error' : ''}`}>
              <label htmlFor="email">Email Address *</label>
              <div className="input-wrapper">
                <span className="input-icon" aria-hidden="true">✉️</span>
                <input
                  id="email"
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  placeholder="you@example.com"
                  autoComplete="email"
                  required
                  disabled={uiState.loading}
                  aria-required="true"
                  aria-invalid={!!uiState.errors.email}
                />
              </div>
              {emailCheckMsg.text && (
                <span style={{ 
                  display: "block", 
                  fontSize: "13px", 
                  marginTop: "6px", 
                  fontWeight: "600",
                  color: emailCheckMsg.type === "success" ? "#16a34a" : "#dc2626" 
                }}>
                  {emailCheckMsg.text}
                </span>
              )}
              {uiState.errors.email && (
                <span className="error-text" role="alert">{uiState.errors.email}</span>
              )}
            </div>

            {/* Password */}
            <div className={`form-group ${uiState.errors.password ? 'has-error' : ''}`}>
              <label htmlFor="password">Password *</label>
              <div className="input-wrapper">
                <span className="input-icon" aria-hidden="true">🔒</span>
                <input
                  id="password"
                  type={uiState.showPassword ? "text" : "password"}
                  name="password"
                  value={formData.password}
                  onChange={handleInputChange}
                  placeholder="Min. 6 characters"
                  autoComplete="new-password"
                  required
                  disabled={uiState.loading}
                  aria-required="true"
                  aria-invalid={!!uiState.errors.password}
                />
                <button
                  type="button"
                  className="toggle-password"
                  onClick={togglePasswordVisibility}
                  aria-label={uiState.showPassword ? "Hide password" : "Show password"}
                  disabled={uiState.loading}
                  tabIndex={0}
                >
                  {uiState.showPassword ? "🙈" : "👁️"}
                </button>
              </div>
              {uiState.errors.password && (
                <span className="error-text" role="alert">{uiState.errors.password}</span>
              )}
            </div>

            {/* Confirm Password */}
            <div className={`form-group ${uiState.errors.confirmPassword ? 'has-error' : ''}`}>
              <label htmlFor="confirmPassword">Confirm Password *</label>
              <div className="input-wrapper">
                <span className="input-icon" aria-hidden="true">🔒</span>
                <input
                  id="confirmPassword"
                  type={uiState.showConfirmPassword ? "text" : "password"}
                  name="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={handleInputChange}
                  placeholder="Re-enter password"
                  autoComplete="new-password"
                  required
                  disabled={uiState.loading}
                  aria-required="true"
                  aria-invalid={!!uiState.errors.confirmPassword}
                />
                <button
                  type="button"
                  className="toggle-password"
                  onClick={toggleConfirmPasswordVisibility}
                  aria-label={uiState.showConfirmPassword ? "Hide password" : "Show password"}
                  disabled={uiState.loading}
                  tabIndex={0}
                >
                  {uiState.showConfirmPassword ? "🙈" : "👁️"}
                </button>
              </div>
              {uiState.errors.confirmPassword && (
                <span className="error-text" role="alert">{uiState.errors.confirmPassword}</span>
              )}
            </div>


            {/* Submit Button */}
            <button 
              type="submit" 
              className="register-btn"
              disabled={uiState.loading}
            >
              {uiState.loading ? (
                <span className="loader" aria-label="Registering"></span>
              ) : (
                "Create Account"
              )}
            </button>

          </form>

          {/* Footer Link */}
          <div className="register-footer">
            <p>
              Already have an account?{" "}
              <Link to="/login" className="login-link">
                Sign In
              </Link>
            </p>
          </div>

        </div>
      </main>

      {/* 🔹 Page Footer */}
      <footer className="register-footer-bar">
        <p>© 2026 NISH - National Institute of Speech & Hearing</p>
      </footer>

    </div>
  );
};

export default Register;