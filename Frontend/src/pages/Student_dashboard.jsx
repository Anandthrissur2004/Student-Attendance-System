import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import "./Student_dashboard.css";
import { RulesContent } from "./Rules";
import { COURSE_CODES as VALID_COURSES, COURSES, getCourseSheetUrl } from "../data/courseCatalog";

const VALID_SEMESTERS = ["1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th", "9th", "10th"];

const validateStudentField = (field, value, { isEdit = false, hasExistingPhoto = false } = {}) => {
  switch (field) {
    case "name": {
      const trimmed = String(value || "").trim();
      if (!trimmed) return "Full name is required.";
      if (!/^[A-Za-z][A-Za-z\s.'-]{2,99}$/.test(trimmed)) {
        return "Must be 3-100 letters (start with a letter).";
      }
      return "";
    }
    case "email": {
      const trimmed = String(value || "").trim();
      if (!trimmed) return "Email is required.";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
        return "Please enter a valid email address.";
      }
      return "";
    }
    case "rollNumber": {
      const trimmed = String(value || "").trim();
      if (!trimmed) return "Roll number is required.";
      if (!/^[A-Za-z0-9/-]{2,30}$/.test(trimmed)) {
        return "Must be 2-30 alphanumeric characters (- or / allowed).";
      }
      return "";
    }
    case "course":
      return VALID_COURSES.includes(value) ? "" : "Please select a valid course.";
    case "semester":
      return VALID_SEMESTERS.includes(value) ? "" : "Please select a valid semester.";
    case "studentPhone":
    case "parentPhone": {
      const trimmed = String(value || "").trim();
      if (!trimmed) return "Phone number is required.";
      if (!/^\d{10}$/.test(trimmed)) return "Must be exactly 10 digits.";
      return "";
    }
    case "passportPhoto": {
      if (!value) {
        return !isEdit && !hasExistingPhoto ? "Passport photo is required." : "";
      }
      const allowedTypes = ["image/jpeg", "image/png", "image/jpg"];
      if (!allowedTypes.includes(value.type)) {
        return "Only JPG or PNG image files are allowed.";
      }
      if (value.size > 2 * 1024 * 1024) {
        return "Photo must be 2MB or smaller.";
      }
      return "";
    }
    default:
      return "";
  }
};

const VALID_FEEDBACK_LABELS = {
  name: "Valid full name",
  email: "Valid email address",
  rollNumber: "Valid roll number",
  course: "Valid course selected",
  semester: "Valid semester selected",
  studentPhone: "Valid 10-digit phone number",
  parentPhone: "Valid 10-digit phone number",
  passportPhoto: "Valid photo selected"
};

const Student_dashboard = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("dashboard");

  // Handle logout
  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/login");
  };

  // Student data
  const [studentInfo, setStudentInfo] = useState({
    name: localStorage.getItem("studentName") || "",
    email: localStorage.getItem("studentEmail") || "",
    studentId: localStorage.getItem("studentId") || null,
    rollNumber: localStorage.getItem("studentRoll") || null,
    course: localStorage.getItem("studentCourse") || null,
    semester: localStorage.getItem("studentSemester") || null,
    studentPhone: localStorage.getItem("studentPhone") || null,
    parentPhone: localStorage.getItem("studentParentPhone") || null,
    passportPhoto: localStorage.getItem("studentPassportPhoto") || null,
    attendance: localStorage.getItem("studentAttendance") || "0%"
  });
  const [attendanceSyncError, setAttendanceSyncError] = useState("");

  const [nextStudentId, setNextStudentId] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [feedbacks, setFeedbacks] = useState([]);

  // Registration form controlled state + validation
  const [regForm, setRegForm] = useState(() => ({
    name: localStorage.getItem("studentName") || "",
    email: localStorage.getItem("studentEmail") || "",
    rollNumber: localStorage.getItem("studentRoll") || "",
    course: localStorage.getItem("studentCourse") || "",
    semester: localStorage.getItem("studentSemester") || "",
    studentPhone: localStorage.getItem("studentPhone") || "",
    parentPhone: localStorage.getItem("studentParentPhone") || ""
  }));
  const [regPhoto, setRegPhoto] = useState(null);
  const [regTouched, setRegTouched] = useState(() => ({
    name: Boolean(localStorage.getItem("studentName")),
    email: Boolean(localStorage.getItem("studentEmail"))
  }));
  const [regErrors, setRegErrors] = useState(() => ({
    name: localStorage.getItem("studentName") ? validateStudentField("name", localStorage.getItem("studentName")) : "",
    email: localStorage.getItem("studentEmail") ? validateStudentField("email", localStorage.getItem("studentEmail")) : ""
  }));
  const [regBackendValid, setRegBackendValid] = useState({});
  const [regSubmitMsg, setRegSubmitMsg] = useState({ type: "", text: "" });

  // Edit profile form controlled state + validation
  const [editForm, setEditForm] = useState({
    name: "",
    rollNumber: "",
    course: "",
    semester: "",
    studentPhone: "",
    parentPhone: ""
  });
  const [editPhoto, setEditPhoto] = useState(null);
  const [editTouched, setEditTouched] = useState({});
  const [editErrors, setEditErrors] = useState({});
  const [editBackendValid, setEditBackendValid] = useState({});
  const [editSubmitMsg, setEditSubmitMsg] = useState({ type: "", text: "" });

  const validationTimers = useRef({});

  const startEditingProfile = () => {
    const initial = {
      name: studentInfo.name || "",
      rollNumber: studentInfo.rollNumber || "",
      course: studentInfo.course || "",
      semester: studentInfo.semester || "",
      studentPhone: studentInfo.studentPhone || "",
      parentPhone: studentInfo.parentPhone || ""
    };
    setEditForm(initial);
    setEditPhoto(null);
    setEditSubmitMsg({ type: "", text: "" });
    const initialTouched = {};
    const initialErrors = {};
    Object.entries(initial).forEach(([key, val]) => {
      initialTouched[key] = Boolean(val);
      if (val) {
        initialErrors[key] = validateStudentField(key, val, { isEdit: true });
      }
    });
    setEditTouched(initialTouched);
    setEditErrors(initialErrors);
    setEditBackendValid({});
    setIsEditing(true);
  };

  const triggerBackendFieldCheck = (mode, field, value, currentForm) => {
    const backendFieldMap = {
      name: "name",
      email: "email",
      rollNumber: "admissionNo",
      course: "course",
      semester: "semester",
      studentPhone: "mobile",
      parentPhone: "parentPhone"
    };
    const apiField = backendFieldMap[field];
    if (!apiField) return;

    const timerKey = `${mode}_${field}`;
    if (validationTimers.current[timerKey]) {
      clearTimeout(validationTimers.current[timerKey]);
    }

    validationTimers.current[timerKey] = setTimeout(async () => {
      try {
        const res = await axios.post("http://localhost:5000/api/students/validate", {
          field: field === "rollNumber" ? "rollNumber" : field,
          name: currentForm.name,
          email: currentForm.email || studentInfo.email,
          admissionNo: currentForm.rollNumber,
          course: currentForm.course,
          semester: currentForm.semester,
          mobile: currentForm.studentPhone,
          parentPhone: currentForm.parentPhone,
          isEdit: mode === "edit",
          currentEmail: mode === "edit" ? studentInfo.email : null
        });

        if (mode === "reg") {
          setRegBackendValid(prev => ({ ...prev, [field]: Boolean(res.data.valid) }));
          if (!res.data.valid && res.data.error) {
            setRegErrors(prev => ({ ...prev, [field]: res.data.error }));
          }
        } else {
          setEditBackendValid(prev => ({ ...prev, [field]: Boolean(res.data.valid) }));
          if (!res.data.valid && res.data.error) {
            setEditErrors(prev => ({ ...prev, [field]: res.data.error }));
          }
        }
      } catch {
        // Keep client-side validation result if backend check is unreachable
      }
    }, 250);
  };

  const handleRegFieldChange = (e) => {
    const { name, value } = e.target;
    const nextValue = (name === "studentPhone" || name === "parentPhone")
      ? value.replace(/\D/g, "").slice(0, 10)
      : value;

    const updatedForm = { ...regForm, [name]: nextValue };
    setRegForm(updatedForm);
    setRegTouched(prev => ({ ...prev, [name]: true }));
    setRegSubmitMsg({ type: "", text: "" });

    const clientErr = validateStudentField(name, nextValue, {
      isEdit: false,
      hasExistingPhoto: Boolean(studentInfo.passportPhoto)
    });
    setRegErrors(prev => ({ ...prev, [name]: clientErr }));

    if (!clientErr) {
      triggerBackendFieldCheck("reg", name, nextValue, updatedForm);
    } else {
      setRegBackendValid(prev => ({ ...prev, [name]: false }));
    }
  };

  const handleRegPhotoChange = (e) => {
    const file = e.target.files[0] || null;
    setRegPhoto(file);
    setRegTouched(prev => ({ ...prev, passportPhoto: true }));
    setRegSubmitMsg({ type: "", text: "" });
    const err = validateStudentField("passportPhoto", file, {
      isEdit: false,
      hasExistingPhoto: Boolean(studentInfo.passportPhoto)
    });
    setRegErrors(prev => ({ ...prev, passportPhoto: err }));
  };

  const handleEditFieldChange = (e) => {
    const { name, value } = e.target;
    const nextValue = (name === "studentPhone" || name === "parentPhone")
      ? value.replace(/\D/g, "").slice(0, 10)
      : value;

    const updatedForm = { ...editForm, [name]: nextValue };
    setEditForm(updatedForm);
    setEditTouched(prev => ({ ...prev, [name]: true }));
    setEditSubmitMsg({ type: "", text: "" });

    const clientErr = validateStudentField(name, nextValue, { isEdit: true });
    setEditErrors(prev => ({ ...prev, [name]: clientErr }));

    if (!clientErr) {
      triggerBackendFieldCheck("edit", name, nextValue, updatedForm);
    } else {
      setEditBackendValid(prev => ({ ...prev, [name]: false }));
    }
  };

  const handleEditPhotoChange = (e) => {
    const file = e.target.files[0] || null;
    setEditPhoto(file);
    setEditTouched(prev => ({ ...prev, passportPhoto: true }));
    setEditSubmitMsg({ type: "", text: "" });
    const err = validateStudentField("passportPhoto", file, { isEdit: true });
    setEditErrors(prev => ({ ...prev, passportPhoto: err }));
  };

  const getFieldStatus = (mode, field) => {
    const touched = mode === "reg" ? regTouched[field] : editTouched[field];
    const error = mode === "reg" ? regErrors[field] : editErrors[field];
    const value = mode === "reg"
      ? (field === "passportPhoto" ? regPhoto : regForm[field])
      : (field === "passportPhoto" ? editPhoto : editForm[field]);
    const backendOk = mode === "reg" ? regBackendValid[field] : editBackendValid[field];

    if (!touched && !value) {
      return { state: "neutral", message: "" };
    }
    if (error) {
      return { state: "invalid", message: error };
    }
    if (value) {
      const label = VALID_FEEDBACK_LABELS[field] || "Valid";
      return {
        state: "valid",
        message: backendOk ? `${label} (verified)` : label
      };
    }
    return { state: "neutral", message: "" };
  };

  useEffect(() => {
    if (activeTab === "register" && !studentInfo.studentId) {
      axios.get("http://localhost:5000/api/students/next-id")
        .then(res => setNextStudentId(res.data.studentId))
        .catch(err => console.error("Failed to fetch next student ID", err));
    }

    if (activeTab === "messages" && studentInfo.email) {
      axios.get(`http://localhost:5000/api/feedback/email/${studentInfo.email}`)
        .then(res => setFeedbacks(res.data))
        .catch(err => console.error("Failed to fetch feedbacks:", err));
    }
  }, [activeTab, studentInfo.studentId, studentInfo.email]);

  useEffect(() => {
    if (!studentInfo.email || !studentInfo.rollNumber) return undefined;

    let active = true;
    let fetching = false;
    const refreshAttendance = async () => {
      if (fetching) return;
      fetching = true;
      try {
        const res = await axios.get(
          `http://localhost:5000/api/students/attendance/${encodeURIComponent(studentInfo.email)}`
        );
        if (!active) return;
        if (typeof res.data.attendance !== "string") {
          throw new Error("Attendance response is missing a rate.");
        }

        setStudentInfo(prev => ({ ...prev, attendance: res.data.attendance }));
        localStorage.setItem("studentAttendance", res.data.attendance);
        setAttendanceSyncError("");
      } catch (err) {
        if (!active) return;
        console.error("Failed to refresh attendance:", err);
        setAttendanceSyncError("Attendance could not be refreshed. Showing the last saved rate.");
      } finally {
        fetching = false;
      }
    };

    refreshAttendance();
    const intervalId = setInterval(refreshAttendance, 60000);
    return () => {
      active = false;
      clearInterval(intervalId);
    };
  }, [studentInfo.email, studentInfo.rollNumber, studentInfo.course]);

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setRegSubmitMsg({ type: "", text: "" });

    const fieldsToValidate = ["name", "email", "rollNumber", "course", "semester", "studentPhone", "parentPhone"];
    const nextTouched = { passportPhoto: true };
    const nextErrors = {};

    fieldsToValidate.forEach((field) => {
      nextTouched[field] = true;
      nextErrors[field] = validateStudentField(field, regForm[field], {
        isEdit: false,
        hasExistingPhoto: Boolean(studentInfo.passportPhoto)
      });
    });
    nextErrors.passportPhoto = validateStudentField("passportPhoto", regPhoto, {
      isEdit: false,
      hasExistingPhoto: Boolean(studentInfo.passportPhoto)
    });

    setRegTouched(nextTouched);
    setRegErrors(nextErrors);

    const hasClientError = Object.values(nextErrors).some(Boolean);
    if (hasClientError) {
      setRegSubmitMsg({ type: "error", text: "Please correct the highlighted fields before submitting." });
      return;
    }

    try {
      const checkRes = await axios.post("http://localhost:5000/api/students/validate", {
        name: regForm.name,
        email: regForm.email,
        admissionNo: regForm.rollNumber,
        course: regForm.course,
        semester: regForm.semester,
        mobile: regForm.studentPhone,
        parentPhone: regForm.parentPhone,
        isEdit: false
      });

      if (!checkRes.data.valid) {
        setRegErrors(prev => ({ ...prev, ...checkRes.data.errors }));
        setRegSubmitMsg({ type: "error", text: "Backend validation failed. Please review the highlighted fields." });
        return;
      }
    } catch {
      // Proceed to main POST which also enforces server validation
    }

    const formData = new FormData();
    formData.append("name", regForm.name.trim());
    formData.append("email", regForm.email.trim().toLowerCase());
    formData.append("admissionNo", regForm.rollNumber.trim().toUpperCase());
    formData.append("course", regForm.course);
    formData.append("semester", regForm.semester);
    formData.append("mobile", regForm.studentPhone.trim());
    formData.append("parentPhone", regForm.parentPhone.trim());
    if (regPhoto) {
      formData.append("photo", regPhoto);
    }

    try {
      const res = await axios.post("http://localhost:5000/api/students", formData);

      console.log("✅ Response:", res.data);

      const savedPath = res.data.fullPath;
      const photoUrl = res.data.photoUrl;

      alert(`✅ Registration Success!\n\n📁 Saved Path:\n${savedPath}\n\nFace Folder: ✅ Copied!\n\nPhoto URL: ${photoUrl}`);

      const newStudent = res.data.student;
      localStorage.setItem("studentId", newStudent.studentId);
      localStorage.setItem("studentRoll", newStudent.admissionNo);
      localStorage.setItem("studentCourse", newStudent.course);
      localStorage.setItem("studentSemester", newStudent.semester);
      localStorage.setItem("studentPhone", newStudent.mobile);
      localStorage.setItem("studentParentPhone", newStudent.parentPhone);
      localStorage.setItem("studentName", newStudent.name);
      localStorage.setItem("studentEmail", newStudent.email);
      if (photoUrl) localStorage.setItem("studentPassportPhoto", photoUrl);
      localStorage.setItem("studentAttendance", "0%");

      setStudentInfo(prev => ({
        ...prev,
        name: newStudent.name,
        email: newStudent.email,
        studentId: newStudent.studentId,
        rollNumber: newStudent.admissionNo,
        course: newStudent.course,
        semester: newStudent.semester,
        studentPhone: newStudent.mobile,
        parentPhone: newStudent.parentPhone,
        passportPhoto: photoUrl,
        attendance: "0%"
      }));

      setActiveTab("profile");
    } catch (err) {
      console.error("FULL ERROR:", err.response?.data || err.message);
      if (err.response?.data?.fieldErrors) {
        setRegErrors(prev => ({ ...prev, ...err.response.data.fieldErrors }));
      }
      setRegSubmitMsg({
        type: "error",
        text: err.response?.data?.error || "Registration failed!"
      });
    }
  };

  // Handle Edit Profile Submission
  const handleEditSubmit = async (e) => {
    e.preventDefault();
    setEditSubmitMsg({ type: "", text: "" });

    const fieldsToValidate = ["name", "rollNumber", "course", "semester", "studentPhone", "parentPhone"];
    const nextTouched = { passportPhoto: Boolean(editPhoto) };
    const nextErrors = {};

    fieldsToValidate.forEach((field) => {
      nextTouched[field] = true;
      nextErrors[field] = validateStudentField(field, editForm[field], { isEdit: true });
    });
    if (editPhoto) {
      nextErrors.passportPhoto = validateStudentField("passportPhoto", editPhoto, { isEdit: true });
    }

    setEditTouched(nextTouched);
    setEditErrors(nextErrors);

    const hasClientError = Object.values(nextErrors).some(Boolean);
    if (hasClientError) {
      setEditSubmitMsg({ type: "error", text: "Please fix the invalid fields before saving." });
      return;
    }

    try {
      const checkRes = await axios.post("http://localhost:5000/api/students/validate", {
        name: editForm.name,
        email: studentInfo.email,
        admissionNo: editForm.rollNumber,
        course: editForm.course,
        semester: editForm.semester,
        mobile: editForm.studentPhone,
        parentPhone: editForm.parentPhone,
        isEdit: true,
        currentEmail: studentInfo.email
      });

      if (!checkRes.data.valid) {
        setEditErrors(prev => ({ ...prev, ...checkRes.data.errors }));
        setEditSubmitMsg({ type: "error", text: "Backend validation failed. Please review the highlighted fields." });
        return;
      }
    } catch {
      // Proceed to main PUT which also enforces server validation
    }

    const formData = new FormData();
    formData.append("name", editForm.name.trim());
    formData.append("admissionNo", editForm.rollNumber.trim().toUpperCase());
    formData.append("course", editForm.course);
    formData.append("semester", editForm.semester);
    formData.append("mobile", editForm.studentPhone.trim());
    formData.append("parentPhone", editForm.parentPhone.trim());
    if (editPhoto) {
      formData.append("photo", editPhoto);
    }

    try {
      const res = await axios.put(`http://localhost:5000/api/students/email/${studentInfo.email}`, formData);

      const updatedStudent = res.data.student;
      const photoUrl = updatedStudent.photo ? `http://localhost:5000/uploads/${updatedStudent.photo}` : studentInfo.passportPhoto;

      // Update local storage
      localStorage.setItem("studentName", updatedStudent.name);
      localStorage.setItem("studentRoll", updatedStudent.admissionNo);
      localStorage.setItem("studentCourse", updatedStudent.course);
      localStorage.setItem("studentSemester", updatedStudent.semester);
      localStorage.setItem("studentPhone", updatedStudent.mobile);
      localStorage.setItem("studentParentPhone", updatedStudent.parentPhone);
      if (updatedStudent.photo) localStorage.setItem("studentPassportPhoto", photoUrl);

      setStudentInfo(prev => ({
        ...prev,
        name: updatedStudent.name,
        rollNumber: updatedStudent.admissionNo,
        course: updatedStudent.course,
        semester: updatedStudent.semester,
        studentPhone: updatedStudent.mobile,
        parentPhone: updatedStudent.parentPhone,
        passportPhoto: photoUrl
      }));

      if (updatedStudent.status === 'pending') {
        alert("Profile updated successfully! Semester change sent to Admin for approval. ✅");
      } else {
        alert("Profile updated successfully! ✅");
      }
      setIsEditing(false);
    } catch (err) {
      console.error(err);
      if (err.response?.data?.fieldErrors) {
        setEditErrors(prev => ({ ...prev, ...err.response.data.fieldErrors }));
      }
      setEditSubmitMsg({
        type: "error",
        text: err.response?.data?.error || "Failed to update profile."
      });
    }
  };



  return (
    <div className="student-container">

      {/* 🔹 Header */}
      <header className="student-header">
        <h1 className="student-logo">STUDENT DASHBOARD</h1>
        <button onClick={handleLogout} className="logout-btn" aria-label="Logout">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
            <polyline points="16 17 21 12 16 7" />
            <line x1="21" y1="12" x2="9" y2="12" />
          </svg>
          Logout
        </button>
      </header>

      <div className="student-wrapper">

        {/* 🔹 Sidebar */}
        <aside className="student-sidebar">
          <nav className="sidebar-nav">
            <button
              className={`nav-item ${activeTab === "dashboard" ? "active" : ""}`}
              onClick={() => setActiveTab("dashboard")}
            >
              📊 Dashboard
            </button>
            {!studentInfo.rollNumber && (
              <button
                className={`nav-item ${activeTab === "register" ? "active" : ""}`}
                onClick={() => setActiveTab("register")}
              >
                📝 Registration
              </button>
            )}
            <button
              className={`nav-item ${activeTab === "attendance" ? "active" : ""}`}
              onClick={() => setActiveTab("attendance")}
            >
              📅 View Attendance
            </button>
            <button
              className={`nav-item ${activeTab === "profile" ? "active" : ""}`}
              onClick={() => setActiveTab("profile")}
            >
              👤 My Profile
            </button>
            <button
              className={`nav-item ${activeTab === "rules" ? "active" : ""}`}
              onClick={() => setActiveTab("rules")}
            >
              📜 Attendance Rules
            </button>
            <button
              className={`nav-item ${activeTab === "messages" ? "active" : ""}`}
              onClick={() => setActiveTab("messages")}
            >
              💬 Messages
            </button>
          </nav>
        </aside>

        {/* 🔹 Main Content */}
        <main className="student-main">

          {activeTab === "rules" && (
            <RulesContent />
          )}

          {activeTab === "dashboard" && (
            <div className="dashboard-content">

              {/* Welcome Section */}
              <div className="welcome-banner">
                <div className="welcome-text">
                  <h2>Welcome {studentInfo.name}! 👋</h2>
                </div>
                {studentInfo.passportPhoto ? (
                  <div className="student-avatar" style={{ overflow: 'hidden' }}>
                    <img src={studentInfo.passportPhoto} alt="Profile" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  </div>
                ) : (
                  <div className="student-avatar">
                    <span>🎓</span>
                  </div>
                )}
              </div>

              {/* Stats Grid */}
              <div className="stats-grid">
                <div className="stat-card">
                  <div className="stat-icon">📅</div>
                  <div className="stat-info">
                    <h3>{studentInfo.rollNumber ? studentInfo.attendance : "N/A"}</h3>
                    <p>Attendance Rate</p>
                    {studentInfo.rollNumber && (
                      <p
                        role="status"
                        style={{
                          color: attendanceSyncError ? "#b91c1c" : "#64748b",
                          fontSize: "12px"
                        }}
                      >
                        {attendanceSyncError || "Auto-refreshes every minute"}
                      </p>
                    )}
                  </div>
                </div>

              </div>

              {/* Quick Actions */}
              <div className="quick-actions">
                <h3>Quick Actions</h3>
                <div className="action-buttons">
                  <button
                    className="action-btn primary"
                    onClick={() => setActiveTab("attendance")}
                  >
                    📅 View My Attendance
                  </button>
                  {studentInfo.rollNumber && (
                    <button
                      className="action-btn secondary"
                      onClick={() => {
                        startEditingProfile();
                        setActiveTab("profile");
                      }}
                    >
                      👤 Edit Profile
                    </button>
                  )}
                </div>
              </div>



            </div>
          )}

          {activeTab === "register" && (
            <div className="register-student-content">
              <h2>Registration</h2>
              <p style={{ marginBottom: '20px' }}>Fill out all details below. Fields turn green when valid.</p>

              {regSubmitMsg.text && (
                <div className={`validation-banner ${regSubmitMsg.type}`}>
                  {regSubmitMsg.type === "error" ? "⚠️ " : "✓ "}
                  {regSubmitMsg.text}
                </div>
              )}

              <form onSubmit={handleRegisterSubmit} noValidate className="student-validated-form">
                <div className="validated-field-group">
                  <label className="validated-label">Student ID</label>
                  <input
                    type="text"
                    name="studentId"
                    value={nextStudentId || "Auto-generating..."}
                    readOnly
                    className="validated-input readonly"
                    title="Student ID is automatically generated by the system"
                  />
                </div>

                {[
                  { name: "name", label: "Full Name", type: "text", placeholder: "Enter Full Name" },
                  { name: "email", label: "Email", type: "email", placeholder: "Enter Email" },
                  { name: "rollNumber", label: "Roll Number", type: "text", placeholder: "Enter Roll Number" }
                ].map((fieldCfg) => {
                  const status = getFieldStatus("reg", fieldCfg.name);
                  return (
                    <div className="validated-field-group" key={fieldCfg.name}>
                      <label className="validated-label">{fieldCfg.label} *</label>
                      <div className="validated-input-wrap">
                        <input
                          type={fieldCfg.type}
                          name={fieldCfg.name}
                          value={regForm[fieldCfg.name]}
                          onChange={handleRegFieldChange}
                          required
                          className={`validated-input ${status.state}`}
                          placeholder={fieldCfg.placeholder}
                        />
                        {status.state === "valid" && <span className="field-badge valid">✓</span>}
                        {status.state === "invalid" && <span className="field-badge invalid">✕</span>}
                      </div>
                      {status.message && (
                        <span className={`field-feedback ${status.state}`}>
                          {status.state === "valid" ? `✓ ${status.message}` : `✕ ${status.message}`}
                        </span>
                      )}
                    </div>
                  );
                })}

                <div className="validated-field-group">
                  <label className="validated-label">Course *</label>
                  {(() => {
                    const status = getFieldStatus("reg", "course");
                    return (
                      <>
                        <select
                          name="course"
                          value={regForm.course}
                          onChange={handleRegFieldChange}
                          required
                          className={`validated-input select-centered ${status.state}`}
                        >
                          <option value="" disabled>Select Course</option>
                          {VALID_COURSES.map((c) => (
                            <option key={c} value={c}>{c}</option>
                          ))}
                        </select>
                        {status.message && (
                          <span className={`field-feedback ${status.state}`}>
                            {status.state === "valid" ? `✓ ${status.message}` : `✕ ${status.message}`}
                          </span>
                        )}
                      </>
                    );
                  })()}
                </div>

                <div className="validated-field-group">
                  <label className="validated-label">Semester *</label>
                  {(() => {
                    const status = getFieldStatus("reg", "semester");
                    return (
                      <>
                        <select
                          name="semester"
                          value={regForm.semester}
                          onChange={handleRegFieldChange}
                          required
                          className={`validated-input select-centered ${status.state}`}
                        >
                          <option value="" disabled>Select Semester</option>
                          {VALID_SEMESTERS.map((sem) => (
                            <option key={sem} value={sem}>{sem}</option>
                          ))}
                        </select>
                        {status.message && (
                          <span className={`field-feedback ${status.state}`}>
                            {status.state === "valid" ? `✓ ${status.message}` : `✕ ${status.message}`}
                          </span>
                        )}
                      </>
                    );
                  })()}
                </div>

                {[
                  { name: "studentPhone", label: "My Phone Number", placeholder: "Enter 10-digit Phone Number" },
                  { name: "parentPhone", label: "Parent's Phone Number", placeholder: "Enter 10-digit Parent Phone" }
                ].map((phoneCfg) => {
                  const status = getFieldStatus("reg", phoneCfg.name);
                  return (
                    <div className="validated-field-group" key={phoneCfg.name}>
                      <label className="validated-label">{phoneCfg.label} *</label>
                      <div className="validated-input-wrap">
                        <input
                          type="tel"
                          name={phoneCfg.name}
                          value={regForm[phoneCfg.name]}
                          onChange={handleRegFieldChange}
                          required
                          maxLength={10}
                          className={`validated-input ${status.state}`}
                          placeholder={phoneCfg.placeholder}
                        />
                        {status.state === "valid" && <span className="field-badge valid">✓</span>}
                        {status.state === "invalid" && <span className="field-badge invalid">✕</span>}
                      </div>
                      {status.message && (
                        <span className={`field-feedback ${status.state}`}>
                          {status.state === "valid" ? `✓ ${status.message}` : `✕ ${status.message}`}
                        </span>
                      )}
                    </div>
                  );
                })}

                <div className="validated-field-group">
                  <label className="validated-label">Passport Photo *</label>
                  <p className="field-hint">
                    * Required: Clear face photo. Max size: 2MB. Formats: JPG, PNG.
                  </p>
                  {(() => {
                    const status = getFieldStatus("reg", "passportPhoto");
                    return (
                      <>
                        <input
                          type="file"
                          name="passportPhoto"
                          accept="image/jpeg, image/png, image/jpg"
                          onChange={handleRegPhotoChange}
                          required={!studentInfo.passportPhoto}
                          className={`validated-input file-input ${status.state}`}
                        />
                        {status.message && (
                          <span className={`field-feedback ${status.state}`}>
                            {status.state === "valid" ? `✓ ${status.message}` : `✕ ${status.message}`}
                          </span>
                        )}
                      </>
                    );
                  })()}
                </div>

                <button type="submit" className="action-btn primary" style={{ width: '100%' }}>Save Details</button>
              </form>
            </div>
          )}

          {activeTab === "attendance" && (
            <div className="attendance-content" style={{ color: 'black' }}>
              <h2>Student Attendance</h2>
              {studentInfo.course && studentInfo.semester ? (
                <>
                  <p>Open the attendance sheet for <strong>{studentInfo.course}</strong> ({studentInfo.semester}).</p>
                  <div style={{ marginTop: '30px', background: '#fff', padding: '20px', borderRadius: '12px', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}>
                    <button
                      className="action-btn primary"
                      onClick={() => {
                        const url = getCourseSheetUrl(studentInfo.course, studentInfo.semester);
                        if (url) window.open(url, '_blank');
                      }}
                      style={{ width: '100%', maxWidth: '320px', padding: '12px', borderRadius: '10px' }}
                    >
                      📊 View My Attendance Sheet
                    </button>
                    <p style={{ marginTop: '12px', color: '#666' }}>
                      If the semester-specific sheet is unavailable, the course-level sheet will open automatically.
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <p>Select a course to view the attendance sheet.</p>
                  <div style={{ marginTop: '30px', background: '#fff', padding: '20px', borderRadius: '12px', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}>
                    <h3 style={{ marginBottom: '15px', color: 'black' }}>Select Course</h3>
                    <select
                      onChange={(e) => {
                        if (e.target.value) {
                          window.open(e.target.value, '_blank');
                          e.target.value = '';
                        }
                      }}
                      style={{ width: '100%', maxWidth: '300px', padding: '10px', borderRadius: '8px', border: '1px solid #ddd', color: 'black', fontSize: '15px', cursor: 'pointer' }}
                    >
                      <option value="">-- Select Course --</option>
                      {COURSES.map(({ code }) => (
                        <option key={code} value={getCourseSheetUrl(code)}>{code}</option>
                      ))}
                    </select>
                  </div>
                </>
              )}
            </div>
          )}

          {activeTab === "profile" && (
            <div className="profile-content">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
                <h2>My Profile</h2>
                {studentInfo.rollNumber && !isEditing && (
                  <button
                    className="action-btn secondary"
                    onClick={startEditingProfile}
                    style={{ padding: "8px 16px", fontSize: "14px" }}
                  >
                    ✏️ Edit Profile
                  </button>
                )}
              </div>

              {isEditing ? (
                <div className="profile-card">
                  {editSubmitMsg.text && (
                    <div className={`validation-banner ${editSubmitMsg.type}`}>
                      {editSubmitMsg.type === "error" ? "⚠️ " : "✓ "}
                      {editSubmitMsg.text}
                    </div>
                  )}
                  <form onSubmit={handleEditSubmit} noValidate className="profile-edit-form">
                    <div className="profile-header">
                      <div className="profile-avatar-container" style={{ position: 'relative' }}>
                        {studentInfo.passportPhoto ? (
                          <div className="profile-avatar" style={{ overflow: 'hidden' }}>
                            <img src={studentInfo.passportPhoto} alt="Profile" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                          </div>
                        ) : (
                          <div className="profile-avatar">🎓</div>
                        )}
                        <input
                          type="file"
                          name="passportPhoto"
                          accept="image/jpeg, image/png, image/jpg"
                          onChange={handleEditPhotoChange}
                          className={`validated-input file-input ${getFieldStatus("edit", "passportPhoto").state}`}
                          style={{ marginTop: "10px", fontSize: "12px", width: "220px" }}
                        />
                        {getFieldStatus("edit", "passportPhoto").message && (
                          <span className={`field-feedback ${getFieldStatus("edit", "passportPhoto").state}`}>
                            {getFieldStatus("edit", "passportPhoto").state === "valid"
                              ? `✓ ${getFieldStatus("edit", "passportPhoto").message}`
                              : `✕ ${getFieldStatus("edit", "passportPhoto").message}`}
                          </span>
                        )}
                      </div>
                      <div style={{ flex: 1, textAlign: 'left' }}>
                        <label style={{ display: 'block', fontSize: '12px', color: '#475569', marginBottom: '4px', fontWeight: '600' }}>Full Name *</label>
                        {(() => {
                          const status = getFieldStatus("edit", "name");
                          return (
                            <>
                              <div className="validated-input-wrap">
                                <input
                                  type="text"
                                  name="name"
                                  value={editForm.name}
                                  onChange={handleEditFieldChange}
                                  required
                                  className={`edit-input validated-input ${status.state}`}
                                  style={{ fontSize: '1.25rem', fontWeight: 'bold', width: '100%' }}
                                />
                                {status.state === "valid" && <span className="field-badge valid">✓</span>}
                                {status.state === "invalid" && <span className="field-badge invalid">✕</span>}
                              </div>
                              {status.message && (
                                <span className={`field-feedback ${status.state}`}>
                                  {status.state === "valid" ? `✓ ${status.message}` : `✕ ${status.message}`}
                                </span>
                              )}
                            </>
                          );
                        })()}
                      </div>
                    </div>

                    <div className="profile-details">
                      <div className="detail-row">
                        <span className="label">Student ID:</span>
                        <span className="value">{studentInfo.studentId || "Not Set"} (Read-only)</span>
                      </div>
                      <div className="detail-row">
                        <span className="label">Email:</span>
                        <span className="value">{studentInfo.email} (Read-only)</span>
                      </div>
                      <div className="detail-row detail-row-validated">
                        <span className="label">Roll Number:</span>
                        <div className="edit-field-col">
                          <div className="validated-input-wrap">
                            <input
                              type="text"
                              name="rollNumber"
                              value={editForm.rollNumber}
                              onChange={handleEditFieldChange}
                              required
                              className={`edit-input-field validated-input ${getFieldStatus("edit", "rollNumber").state}`}
                            />
                            {getFieldStatus("edit", "rollNumber").state === "valid" && <span className="field-badge valid">✓</span>}
                            {getFieldStatus("edit", "rollNumber").state === "invalid" && <span className="field-badge invalid">✕</span>}
                          </div>
                          {getFieldStatus("edit", "rollNumber").message && (
                            <span className={`field-feedback ${getFieldStatus("edit", "rollNumber").state}`}>
                              {getFieldStatus("edit", "rollNumber").state === "valid"
                                ? `✓ ${getFieldStatus("edit", "rollNumber").message}`
                                : `✕ ${getFieldStatus("edit", "rollNumber").message}`}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="detail-row detail-row-validated">
                        <span className="label">Course:</span>
                        <div className="edit-field-col">
                          <select
                            name="course"
                            value={editForm.course}
                            onChange={handleEditFieldChange}
                            required
                            className={`edit-input-field validated-input ${getFieldStatus("edit", "course").state}`}
                          >
                            {VALID_COURSES.map((c) => (
                              <option key={c} value={c}>{c}</option>
                            ))}
                          </select>
                          {getFieldStatus("edit", "course").message && (
                            <span className={`field-feedback ${getFieldStatus("edit", "course").state}`}>
                              {getFieldStatus("edit", "course").state === "valid"
                                ? `✓ ${getFieldStatus("edit", "course").message}`
                                : `✕ ${getFieldStatus("edit", "course").message}`}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="detail-row detail-row-validated">
                        <span className="label">Semester:</span>
                        <div className="edit-field-col">
                          <select
                            name="semester"
                            value={editForm.semester}
                            onChange={handleEditFieldChange}
                            required
                            className={`edit-input-field validated-input ${getFieldStatus("edit", "semester").state}`}
                          >
                            {VALID_SEMESTERS.map((sem) => (
                              <option key={sem} value={sem}>{sem}</option>
                            ))}
                          </select>
                          {getFieldStatus("edit", "semester").message && (
                            <span className={`field-feedback ${getFieldStatus("edit", "semester").state}`}>
                              {getFieldStatus("edit", "semester").state === "valid"
                                ? `✓ ${getFieldStatus("edit", "semester").message}`
                                : `✕ ${getFieldStatus("edit", "semester").message}`}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="detail-row detail-row-validated">
                        <span className="label">My Phone:</span>
                        <div className="edit-field-col">
                          <div className="validated-input-wrap">
                            <input
                              type="tel"
                              name="studentPhone"
                              value={editForm.studentPhone}
                              onChange={handleEditFieldChange}
                              required
                              maxLength={10}
                              className={`edit-input-field validated-input ${getFieldStatus("edit", "studentPhone").state}`}
                            />
                            {getFieldStatus("edit", "studentPhone").state === "valid" && <span className="field-badge valid">✓</span>}
                            {getFieldStatus("edit", "studentPhone").state === "invalid" && <span className="field-badge invalid">✕</span>}
                          </div>
                          {getFieldStatus("edit", "studentPhone").message && (
                            <span className={`field-feedback ${getFieldStatus("edit", "studentPhone").state}`}>
                              {getFieldStatus("edit", "studentPhone").state === "valid"
                                ? `✓ ${getFieldStatus("edit", "studentPhone").message}`
                                : `✕ ${getFieldStatus("edit", "studentPhone").message}`}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="detail-row detail-row-validated">
                        <span className="label">Parent's Phone:</span>
                        <div className="edit-field-col">
                          <div className="validated-input-wrap">
                            <input
                              type="tel"
                              name="parentPhone"
                              value={editForm.parentPhone}
                              onChange={handleEditFieldChange}
                              required
                              maxLength={10}
                              className={`edit-input-field validated-input ${getFieldStatus("edit", "parentPhone").state}`}
                            />
                            {getFieldStatus("edit", "parentPhone").state === "valid" && <span className="field-badge valid">✓</span>}
                            {getFieldStatus("edit", "parentPhone").state === "invalid" && <span className="field-badge invalid">✕</span>}
                          </div>
                          {getFieldStatus("edit", "parentPhone").message && (
                            <span className={`field-feedback ${getFieldStatus("edit", "parentPhone").state}`}>
                              {getFieldStatus("edit", "parentPhone").state === "valid"
                                ? `✓ ${getFieldStatus("edit", "parentPhone").message}`
                                : `✕ ${getFieldStatus("edit", "parentPhone").message}`}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
                      <button type="submit" className="action-btn primary" style={{ flex: 1 }}>Save Changes</button>
                      <button type="button" className="action-btn secondary" style={{ flex: 1 }} onClick={() => setIsEditing(false)}>Cancel</button>
                    </div>
                  </form>
                </div>
              ) : (
                <div className="profile-card">
                  <div className="profile-header">
                    {studentInfo.passportPhoto ? (
                      <div className="profile-avatar" style={{ overflow: 'hidden' }}>
                        <img src={studentInfo.passportPhoto} alt="Profile" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      </div>
                    ) : (
                      <div className="profile-avatar">🎓</div>
                    )}
                    <h3>{studentInfo.name}</h3>
                  </div>
                  <div className="profile-details">
                    <div className="detail-row">
                      <span className="label">Student ID:</span>
                      <span className="value">{studentInfo.studentId || "Not Set"}</span>
                    </div>
                    <div className="detail-row">
                      <span className="label">Email:</span>
                      <span className="value">{studentInfo.email}</span>
                    </div>
                    <div className="detail-row">
                      <span className="label">Roll Number:</span>
                      <span className="value">{studentInfo.rollNumber || "Not Set"}</span>
                    </div>
                    <div className="detail-row">
                      <span className="label">Course:</span>
                      <span className="value">{studentInfo.course || "Not Set"}</span>
                    </div>
                    <div className="detail-row">
                      <span className="label">Semester:</span>
                      <span className="value">{studentInfo.semester || "Not Set"}</span>
                    </div>
                    <div className="detail-row">
                      <span className="label">My Phone:</span>
                      <span className="value">{studentInfo.studentPhone || "Not Set"}</span>
                    </div>
                    <div className="detail-row">
                      <span className="label">Parent's Phone:</span>
                      <span className="value">{studentInfo.parentPhone || "Not Set"}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === "messages" && (
            <div className="messages-content" style={{ color: 'black' }}>
              <h2>My Feedback & Messages</h2>
              <p>View your submitted feedbacks and replies from the admin.</p>
              <div className="messages-list" style={{ marginTop: '20px' }}>
                {feedbacks.length > 0 ? (
                  feedbacks.map(msg => (
                    <div key={msg._id} className="message-card" style={{ background: '#fff', padding: '20px', borderRadius: '12px', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', marginBottom: '15px' }}>
                      <div className="message-header" style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px', borderBottom: '1px solid #eee', paddingBottom: '10px' }}>
                        <h3 style={{ margin: 0, fontSize: '18px' }}>Subject: {msg.subject}</h3>
                        <span style={{ fontSize: '14px', color: '#888' }}>{new Date(msg.date).toLocaleDateString()}</span>
                      </div>
                      <div className="message-body" style={{ marginBottom: '15px' }}>
                        <p style={{ margin: 0 }}>{msg.message}</p>
                      </div>
                      {msg.adminReply && (
                        <div className="admin-reply" style={{ background: '#f5f5f5', padding: '15px', borderRadius: '8px', borderLeft: '4px solid #4CAF50' }}>
                          <strong style={{ display: 'block', marginBottom: '5px', color: '#4CAF50' }}>Admin Reply:</strong>
                          <p style={{ margin: 0, color: '#333' }}>{msg.adminReply}</p>
                        </div>
                      )}
                    </div>
                  ))
                ) : (
                  <div style={{ textAlign: 'center', padding: '40px', background: '#fff', borderRadius: '12px', color: '#888' }}>
                    <p>You haven't submitted any feedback or messages yet.</p>
                  </div>
                )}
              </div>
            </div>
          )}

        </main>
      </div>

    </div>
  );
};

export default Student_dashboard;