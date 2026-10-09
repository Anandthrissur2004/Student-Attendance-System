import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import "./Login.css";

const Login = () => {
  const navigate = useNavigate();

  // ✅ Form state
  const [form, setForm] = useState({  
    email: "",
    password: ""
  });

  const [passwordAttempts, setPasswordAttempts] = useState(0);



  // ✅ UI state
  const [uiState, setUiState] = useState({
    loading: false,
    error: null,
    showPassword: false
  });

  // Handle input change
  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm({ ...form, [name]: value });
    if (uiState.error) {
      setUiState({ ...uiState, error: null });
    }
  };

  // Handle login
  const handleSubmit = async (e) => {
    e.preventDefault();
    setUiState({ ...uiState, loading: true, error: null });

    try {
      const { data } = await axios.post(
        "http://localhost:5000/api/auth/login",
        form
      );

      console.log("User role:", data.user?.role); // 👈 here
      const role = data.user?.role?.toLowerCase();
      localStorage.setItem("token", data.token);
      
      // Save basic user info
      localStorage.setItem("studentName", data.user?.name || "");
      localStorage.setItem("studentEmail", form.email);

      // If user is a student, check if they already registered their full profile
      if (data.user?.role !== "admin") {
        try {
          const studentRes = await axios.get(`http://localhost:5000/api/students/email/${form.email}`);
          const studentData = studentRes.data;
          
          // Profile exists! Save to localStorage so Registration tab disappears
          localStorage.setItem("studentId", studentData.studentId);
          localStorage.setItem("studentRoll", studentData.admissionNo);
          localStorage.setItem("studentCourse", studentData.course);
          localStorage.setItem("studentSemester", studentData.semester);
          localStorage.setItem("studentPhone", studentData.mobile);
          localStorage.setItem("studentParentPhone", studentData.parentPhone);
          localStorage.setItem("studentParentEmail", studentData.parentEmail || "");
          if (studentData.photo) {
            localStorage.setItem("studentPassportPhoto", `http://localhost:5000/uploads/${studentData.photo}`);
          }
        } catch (err) {
          // If 404, they haven't registered their student profile yet. Clear old data.
          localStorage.removeItem("studentId");
          localStorage.removeItem("studentRoll");
          localStorage.removeItem("studentCourse");
          localStorage.removeItem("studentSemester");
          localStorage.removeItem("studentPhone");
          localStorage.removeItem("studentParentPhone");
          localStorage.removeItem("studentParentEmail");
          localStorage.removeItem("studentPassportPhoto");
        }
      }

      setUiState({ ...uiState, loading: false });
      setPasswordAttempts(0);
      alert("Login successful!");

      // Redirect based on role
      if (data.user?.role === "admin") {
        navigate("/admin");
      } else {
        navigate("/student");
      }

    } catch (err) {
      const errMsg = err.response?.data?.message || "Login failed";
      if (errMsg === "Invalid password") {
        const nextAttempts = passwordAttempts + 1;
        setPasswordAttempts(nextAttempts);
        if (nextAttempts >= 3) {
          localStorage.setItem("resetEmail", form.email);
          alert("Invalid password! Maximum attempts (3) reached. Redirecting to Forgot Password page.");
          navigate("/forgot");
        } else {
          alert(`Invalid password! Try again. Attempts remaining: ${3 - nextAttempts}`);
          setUiState({
            ...uiState,
            loading: false,
            error: `Invalid password! Try again. Attempts remaining: ${3 - nextAttempts}`
          });
        }
        return;
      }
      setUiState({
        ...uiState,
        loading: false,
        error: errMsg
      });
    }
  };

  // Toggle password visibility
  const togglePasswordVisibility = () => {
    setUiState({
      ...uiState,
      showPassword: !uiState.showPassword
    });
  };

  return (
    <div className="login-container">

      {/* 🔹 Header */}
      <header className="login-header">
        <h1 className="login-logo">NISH</h1>
      </header>

      {/* 🔹 Navbar */}
      <nav className="login-navbar">
        <div className="nav-left">
          <Link to="/">Home</Link>
          <Link to="/academic">Academic</Link>
        </div>
        <div className="nav-right">
          <Link to="/login" className="active">Login</Link>
        </div>
      </nav>

      {/* 🔹 Main Content */}
      <main className="login-main">
        <div className="login-card">

          <div className="login-card-header">
            <h2>Welcome Back</h2>
            <p>Sign in to your NISH account</p>
          </div>

          {/* Error Message */}
          {uiState.error && (
            <div className="error-message" role="alert">
              ⚠️ {uiState.error}
            </div>
          )}

          {/* Login Form */}
          <form onSubmit={handleSubmit} className="login-form">

            {/* Email Field */}
            <div className="form-group">
              <label htmlFor="email">Email</label>
              <div className="input-wrapper">
                <input
                  id="email"
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  required
                  placeholder="Enter your email"
                  style={{ paddingLeft: '18px' }}
                  autoComplete="email"
                />
              </div>
            </div>

            {/* Password Field */}
            <div className="form-group">
              <label htmlFor="password">Password</label>
              <div className="input-wrapper">
                <input
                  id="password"
                  type={uiState.showPassword ? "text" : "password"}
                  name="password"
                  value={form.password}
                  onChange={handleChange}
                  required
                  placeholder="Enter your password"
                  style={{ paddingLeft: '18px' }}
                  autoComplete="current-password"
                />
                <button 
                  type="button" 
                  className="toggle-password" 
                  onClick={togglePasswordVisibility}
                  aria-label={uiState.showPassword ? "Hide password" : "Show password"}
                >
                  {uiState.showPassword ? "🙈" : "👁️"}
                </button>
              </div>
              
              {/* 🔹 Forgot Password Link */}
              <div className="form-options">
                <Link to="/forgot" className="forgot-link">
                  Forgot password?
                </Link>
              </div>
            </div>

            {/* Submit Button */}
            <button type="submit" className="login-btn" disabled={uiState.loading}>
              {uiState.loading ? (
                <>
                  <span className="loader"></span> Loading...
                </>
              ) : (
                "Login"
              )}
            </button>

          </form>

          {/* Footer Link */}
          <div className="login-footer">
            <p>
              Don't have an account?{" "}
              <Link to="/register" className="register-link">Register</Link>
            </p>
          </div>

        </div>
      </main>

    </div>
  );
};

export default Login;