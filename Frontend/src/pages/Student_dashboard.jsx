import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import "./Student_dashboard.css";

const Student_dashboard = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("dashboard");

  // Handle logout
  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/login");
  };

  // Student data (mock)
  const [studentInfo, setStudentInfo] = useState({
    name: localStorage.getItem("studentName") || "",
    email: localStorage.getItem("studentEmail") || "",
    studentId: localStorage.getItem("studentId") || null,
    rollNumber: localStorage.getItem("studentRoll") || null,
    course: localStorage.getItem("studentCourse") || null,
    semester: localStorage.getItem("studentSemester") || null,
    studentPhone: localStorage.getItem("studentPhone") || null,
    parentPhone: localStorage.getItem("studentParentPhone") || null,
    parentEmail: localStorage.getItem("studentParentEmail") || "",
    passportPhoto: localStorage.getItem("studentPassportPhoto") || null,
    attendance: localStorage.getItem("studentAttendance") || "0%"
  });

  const [nextStudentId, setNextStudentId] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [feedbacks, setFeedbacks] = useState([]);

  useEffect(() => {
    if (activeTab === "register" && !studentInfo.studentId) {
      axios.get("http://localhost:5000/api/students/next-id")
        .then(res => setNextStudentId(res.data.studentId))
        .catch(err => console.error("Failed to fetch next student ID", err));
    }

    // Fetch attendance from Google Sheet via Backend
    if (studentInfo.email) {
      axios.get(`http://localhost:5000/api/students/attendance/${studentInfo.email}`)
        .then(res => {
          setStudentInfo(prev => ({ ...prev, attendance: res.data.attendance }));
          localStorage.setItem("studentAttendance", res.data.attendance);
        })
        .catch(err => console.error("Failed to fetch attendance:", err));
    }

    if (activeTab === "messages" && studentInfo.email) {
      axios.get(`http://localhost:5000/api/feedback/email/${studentInfo.email}`)
        .then(res => setFeedbacks(res.data))
        .catch(err => console.error("Failed to fetch feedbacks:", err));
    }
  }, [activeTab, studentInfo.studentId, studentInfo.email]);

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    const form = e.target;
    const formData = new FormData();

    formData.append("name", form.name.value);
    formData.append("email", form.email.value);
    formData.append("admissionNo", form.rollNumber.value);
    formData.append("course", form.course.value);
    formData.append("semester", form.semester.value);
    formData.append("mobile", form.studentPhone.value);
    formData.append("parentPhone", form.parentPhone.value);
    formData.append("parentEmail", "");

    const photoFile = form.passportPhoto.files[0];
    if (photoFile) {
      const maxSize = 2 * 1024 * 1024;
      if (photoFile.size > maxSize) {
        alert("Passport photo must be 2MB or smaller. Please choose a smaller image.");
        return;
      }
      formData.append("photo", photoFile);
    }

    try {
      const res = await axios.post("http://localhost:5000/api/students", formData);

      console.log("✅ Response:", res.data);

      // Show saved path to user
      const savedPath = res.data.fullPath;
      const photoUrl = res.data.photoUrl;

      alert(`✅ Registration Success!\n\n📁 Saved Path:\n${savedPath}\n\nFace Folder: ✅ Copied!\n\nPhoto URL: ${photoUrl}`);

      // Update localStorage and state
      const newStudent = res.data.student;
      localStorage.setItem("studentId", newStudent.studentId);
      localStorage.setItem("studentRoll", newStudent.admissionNo);
      localStorage.setItem("studentCourse", newStudent.course);
      localStorage.setItem("studentSemester", newStudent.semester);
      localStorage.setItem("studentPhone", newStudent.mobile);
      localStorage.setItem("studentParentPhone", newStudent.parentPhone);
      localStorage.setItem("studentParentEmail", newStudent.parentEmail || "");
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
        parentEmail: newStudent.parentEmail || "",
        passportPhoto: photoUrl,
        attendance: "0%"
      }));

      setActiveTab("profile");
    } catch (err) {
      console.error("FULL ERROR:", err.response?.data || err.message);
      alert(err.response?.data?.error || "Registration failed!");
    }
  };

  // Handle Edit Profile Submission
  const handleEditSubmit = async (e) => {
    e.preventDefault();
    const form = e.target;
    const formData = new FormData();

    formData.append("name", form.name.value);
    formData.append("admissionNo", form.rollNumber.value);
    formData.append("course", form.course.value);
    formData.append("semester", form.semester.value);
    formData.append("mobile", form.studentPhone.value);
    formData.append("parentPhone", form.parentPhone.value);
    formData.append("parentEmail", "");

    const photoFile = form.passportPhoto.files[0];
    if (photoFile) {
      const maxSize = 2 * 1024 * 1024;
      if (photoFile.size > maxSize) {
        alert("File size exceeds 2MB limit!");
        return;
      }
      formData.append("photo", photoFile);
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
      localStorage.setItem("studentParentEmail", updatedStudent.parentEmail || "");
      if (updatedStudent.photo) localStorage.setItem("studentPassportPhoto", photoUrl);

      setStudentInfo(prev => ({
        ...prev,
        name: updatedStudent.name,
        rollNumber: updatedStudent.admissionNo,
        course: updatedStudent.course,
        semester: updatedStudent.semester,
        studentPhone: updatedStudent.mobile,
        parentPhone: updatedStudent.parentPhone,
        parentEmail: updatedStudent.parentEmail || "",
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
      alert(err.response?.data?.error || "Failed to update profile.");
    }
  };



  const SHEET_CONFIG = {
    "BSc Computer Science": {
      spreadsheetId: "1UR0Zw643YRMOd8VvXUx8pgrYtcpFI6Y3ycvGNApLUrs",
      gidMap: [
        { semesters: [1, 2], gid: 0 },
        { semesters: [3, 4], gid: 1500646844 },
        { semesters: [5, 6, 7, 8], gid: 171610451 }
      ]
    },
    "B.Com": {
      spreadsheetId: "1v7BF_57vWOMl-FVd1Jqky5k20IyzEBWddOGnTOMofko",
      gidMap: [
        { semesters: [1, 2], gid: 0 },
        { semesters: [3, 4], gid: 1500646844 },
        { semesters: [5, 6, 7, 8], gid: 171610451 }
      ]
    },
    "BFA": {
      spreadsheetId: "1O_G1mSjX0nUP6mUnbeodyj4-KQRFnMePWLsUn1SGt94",
      gidMap: [
        { semesters: [1, 2], gid: 0 },
        { semesters: [3, 4], gid: 1500646844 },
        { semesters: [5, 6], gid: 769427752 },
        { semesters: [7, 8, 9, 10], gid: 779003569 }
      ]
    }
  };

  const getSheetUrl = (course, semester) => {
    const courseConfig = SHEET_CONFIG[course];
    if (!courseConfig) return null;
    const baseUrl = `https://docs.google.com/spreadsheets/d/${courseConfig.spreadsheetId}/edit`;
    const semNumber = parseInt(semester, 10);

    if (!semester || Number.isNaN(semNumber) || !courseConfig.gidMap?.length) {
      return `${baseUrl}?usp=sharing`;
    }

    const mapping = courseConfig.gidMap.find(entry => entry.semesters.includes(semNumber));
    return mapping ? `${baseUrl}?gid=${mapping.gid}#gid=${mapping.gid}` : `${baseUrl}?usp=sharing`;
  };

  const getCourseBaseUrl = (course) => {
    const courseConfig = SHEET_CONFIG[course];
    return courseConfig ? `https://docs.google.com/spreadsheets/d/${courseConfig.spreadsheetId}/edit?usp=sharing` : null;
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
            <div className="rules-tab-container">
              <div className="rules-tab-header">
                <h2>📋 Attendance Rules & Guidelines</h2>
                <p>Please follow these rules to ensure your attendance is marked correctly.</p>
              </div>

              <div className="rules-grid">
                {[
                  { icon: "📁", text: "All attendance records are stored safely in Google Sheets." },
                  { icon: "⏰", text: "Students detected before 08:45 AM will be marked Present." },
                  { icon: "🚶", text: "Students detected after 08:45 AM will be marked Late." },
                  { icon: "❌", text: "If no face is detected, the student will be marked Absent and an email will be sent to parents from parent's email." },
                  { icon: "📷", text: "Attendance is marked only through the AI face detection camera system." }
                ].map((rule, index) => (
                  <div key={index} className="rule-card-item">
                    <div className="rule-icon-box">{rule.icon}</div>
                    <div className="rule-text-box">{rule.text}</div>
                  </div>
                ))}
              </div>

              <div className="rules-note">
                <p><strong>Note:</strong> Ensure you are standing in a well-lit area when the camera is active for best detection results. Parents will receive email notifications for absences.</p>
              </div>

              <div className="rules-note exam-eligibility-note" style={{ borderLeft: '5px solid var(--student-warning)', background: 'rgba(245, 158, 11, 0.05)', color: '#a16207', borderStyle: 'solid', borderWidth: '1px 1px 1px 5px', borderColor: '#f59e0b', marginTop: '20px' }}>
                <p style={{ margin: 0, lineHeight: '1.6' }}>
                  <strong>⚠️ Semester Exam Eligibility:</strong> Students who secure a minimum of <strong>75% attendance</strong> in the aggregate for all the Courses of a semester taken together alone will be allowed to appear for the End Semester Examination. Others shall have to repeat the semester along with the next batch, unless they could make up the shortage of attendance through condonation. However, the award of Grade for attendance in CE shall be made course‐wise.
                </p>
              </div>

              <div className="attendance-grading-section" style={{ marginTop: '30px', padding: '25px', background: '#fff', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
                <h3 style={{ fontSize: '20px', color: 'var(--student-gray)', marginBottom: '15px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  📊 Attendance Grading System
                </h3>
                <p style={{ color: '#666', fontSize: '15px', marginBottom: '20px', lineHeight: '1.6' }}>
                  Percentage of attendance shall be calculated at the end of the Semester for each Course individually. The attendance shall be graded as given below:
                </p>
                <div className="grading-table-wrapper" style={{ overflowX: 'auto' }}>
                  <table className="grading-table" style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '400px' }}>
                    <thead>
                      <tr style={{ background: 'var(--student-primary)', color: 'var(--student-white)' }}>
                        <th style={{ padding: '12px 15px', borderRadius: '8px 0 0 8px', fontWeight: '600' }}>% of Attendance</th>
                        <th style={{ padding: '12px 15px', borderRadius: '0 8px 8px 0', fontWeight: '600', textAlign: 'center' }}>Marks</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[
                        { range: "91 - 100", marks: "5" },
                        { range: "81 - 90", marks: "4" },
                        { range: "71 - 80", marks: "3" },
                        { range: "61 - 70", marks: "2" },
                        { range: "51 - 60", marks: "1" },
                        { range: "<51", marks: "0" }
                      ].map((item, idx) => (
                        <tr key={idx} style={{
                          borderBottom: '1px solid #eee',
                          background: idx % 2 === 0 ? 'rgba(107, 74, 58, 0.02)' : 'transparent',
                          transition: 'background 0.2s'
                        }}
                          className="grading-row"
                        >
                          <td style={{ padding: '12px 15px', color: '#555', fontWeight: '500' }}>{item.range}</td>
                          <td style={{ padding: '12px 15px', color: 'var(--student-primary)', fontWeight: 'bold', textAlign: 'center' }}>{item.marks}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p style={{ fontSize: '13px', color: '#888', fontStyle: 'italic', marginTop: '15px' }}>
                  *(Decimals are to be rounded to the next higher whole number)
                </p>
              </div>
            </div>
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
                  <button
                    className="action-btn secondary"
                    onClick={() => {
                      setIsEditing(true);
                      setActiveTab("profile");
                    }}
                  >
                    👤 Edit Profile
                  </button>
                </div>
              </div>



            </div>
          )}

          {activeTab === "register" && (
            <div className="register-student-content">
              <h2>Registration</h2>

              <form onSubmit={handleRegisterSubmit} style={{ marginTop: '20px', maxWidth: '400px' }}>
                <div style={{ marginBottom: '15px' }}>
                  <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold', color: 'var(--student-gray)' }}>Student ID</label>
                  <input
                    type="text"
                    name="studentId"
                    value={nextStudentId || "Auto-generating..."}
                    readOnly
                    style={{ width: '100%', padding: '10px', borderRadius: '5px', border: '1px solid #ccc', backgroundColor: '#f5f5f5', color: '#888', cursor: 'not-allowed' }}
                    title="Student ID is automatically generated by the system"
                  />
                </div>
                <div style={{ marginBottom: '15px' }}>
                  <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold', color: 'var(--student-gray)' }}>Full Name</label>
                  <input
                    type="text"
                    name="name"
                    defaultValue={studentInfo.name || ""}
                    required
                    style={{ width: '100%', padding: '10px', borderRadius: '5px', border: '1px solid #ccc', color: '#000000' }}
                    placeholder="Enter Full Name"
                  />
                </div>
                <div style={{ marginBottom: '15px' }}>
                  <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold', color: 'var(--student-gray)' }}>Email</label>
                  <input
                    type="email"
                    name="email"
                    defaultValue={studentInfo.email || ""}
                    required
                    style={{ width: '100%', padding: '10px', borderRadius: '5px', border: '1px solid #ccc', color: '#000000' }}
                    placeholder="Enter Email"
                  />
                </div>
                <div style={{ marginBottom: '15px' }}>
                  <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold', color: 'var(--student-gray)' }}>Roll Number</label>
                  <input
                    type="text"
                    name="rollNumber"
                    defaultValue={studentInfo.rollNumber || ""}
                    required
                    style={{ width: '100%', padding: '10px', borderRadius: '5px', border: '1px solid #ccc', color: '#000000' }}
                    placeholder="Enter Roll Number"
                  />
                </div>
                <div style={{ marginBottom: '15px' }}>
                  <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold', color: 'var(--student-gray)' }}>Course</label>
                  <select
                    name="course"
                    defaultValue={studentInfo.course || ""}
                    required
                    style={{ width: '100%', padding: '10px', borderRadius: '5px', border: '1px solid #ccc', backgroundColor: 'white', color: '#000000', textAlign: 'center', textAlignLast: 'center' }}
                  >
                    <option value="" disabled>Select Course</option>
                    <option value="BSc Computer Science">BSc Computer Science</option>
                    <option value="B.Com">B.Com</option>
                    <option value="BFA">BFA</option>
                  </select>
                </div>
                <div style={{ marginBottom: '15px' }}>
                  <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold', color: 'var(--student-gray)' }}>Semester</label>
                  <select
                    name="semester"
                    defaultValue={studentInfo.semester || ""}
                    required
                    style={{ width: '100%', padding: '10px', borderRadius: '5px', border: '1px solid #ccc', backgroundColor: 'white', color: '#000000', textAlign: 'center', textAlignLast: 'center' }}
                  >
                    <option value="" disabled>Select Semester</option>
                    {["1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th", "9th", "10th"].map((sem) => (
                      <option key={sem} value={sem}>{sem}</option>
                    ))}
                  </select>
                </div>
                <div style={{ marginBottom: '15px' }}>
                  <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold', color: 'var(--student-gray)' }}>My Phone Number</label>
                  <input
                    type="tel"
                    name="studentPhone"
                    defaultValue={studentInfo.studentPhone || ""}
                    required
                    maxLength={10}
                    pattern="[0-9]{10}"
                    title="Please enter a valid 10-digit phone number"
                    style={{ width: '100%', padding: '10px', borderRadius: '5px', border: '1px solid #ccc', color: '#000000' }}
                    placeholder="Enter Your Phone Number"
                  />
                </div>
                <div style={{ marginBottom: '20px' }}>
                  <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold', color: 'var(--student-gray)' }}>Parent's Phone Number</label>
                  <input
                    type="tel"
                    name="parentPhone"
                    defaultValue={studentInfo.parentPhone || ""}
                    required
                    maxLength={10}
                    pattern="[0-9]{10}"
                    title="Please enter a valid 10-digit phone number"
                    style={{ width: '100%', padding: '10px', borderRadius: '5px', border: '1px solid #ccc', color: '#000000' }}
                    placeholder="Enter Parent's Phone Number"
                  />
                </div>

                <div style={{ marginBottom: '20px' }}>
                  <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold', color: 'var(--student-gray)' }}>Passport Photo</label>
                  <p style={{ fontSize: '13px', color: '#666', marginBottom: '8px', marginTop: '0' }}>
                    * Required: Clear face photo. Max size: 2MB. Formats: JPG, PNG.
                  </p>
                  <input
                    type="file"
                    name="passportPhoto"
                    accept="image/jpeg, image/png, image/jpg"
                    required={!studentInfo.passportPhoto}
                    style={{ width: '100%', padding: '10px', borderRadius: '5px', border: '1px solid #ccc', backgroundColor: 'white', color: '#000000' }}
                  />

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
                        const url = getSheetUrl(studentInfo.course, studentInfo.semester);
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
                      <option value={getCourseBaseUrl("BSc Computer Science")}>BSc Computer Science</option>
                      <option value={getCourseBaseUrl("B.Com")}>B.Com</option>
                      <option value={getCourseBaseUrl("BFA")}>BFA</option>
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
                {!isEditing && (
                  <button
                    className="action-btn secondary"
                    onClick={() => setIsEditing(true)}
                    style={{ padding: "8px 16px", fontSize: "14px" }}
                  >
                    ✏️ Edit Profile
                  </button>
                )}
              </div>

              {isEditing ? (
                <div className="profile-card">
                  <form onSubmit={handleEditSubmit} className="profile-edit-form">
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
                          accept="image/*"
                          style={{ marginTop: "10px", fontSize: "12px", width: "200px" }}
                        />
                      </div>
                      <div style={{ flex: 1 }}>
                        <label style={{ display: 'block', fontSize: '12px', color: '#666' }}>Full Name</label>
                        <input
                          type="text"
                          name="name"
                          defaultValue={studentInfo.name}
                          required
                          className="edit-input"
                          style={{ fontSize: '1.5rem', fontWeight: 'bold', width: '100%', border: '1px solid #ddd', borderRadius: '4px', padding: '5px', color: 'black' }}
                        />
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
                      <div className="detail-row">
                        <span className="label">Roll Number:</span>
                        <input type="text" name="rollNumber" defaultValue={studentInfo.rollNumber} required className="edit-input-field" />
                      </div>
                      <div className="detail-row">
                        <span className="label">Course:</span>
                        <select name="course" defaultValue={studentInfo.course} required className="edit-input-field">
                          <option value="BSc Computer Science">BSc Computer Science</option>
                          <option value="B.Com">B.Com</option>
                          <option value="BFA">BFA</option>
                        </select>
                      </div>
                      <div className="detail-row">
                        <span className="label">Semester:</span>
                        <select name="semester" defaultValue={studentInfo.semester} required className="edit-input-field">
                          {["1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th", "9th", "10th"].map((sem) => (
                            <option key={sem} value={sem}>{sem}</option>
                          ))}
                        </select>
                      </div>
                      <div className="detail-row">
                        <span className="label">My Phone:</span>
                        <input type="tel" name="studentPhone" defaultValue={studentInfo.studentPhone} required pattern="[0-9]{10}" maxLength={10} className="edit-input-field" />
                      </div>
                      <div className="detail-row">
                        <span className="label">Parent's Phone:</span>
                        <input type="tel" name="parentPhone" defaultValue={studentInfo.parentPhone} required pattern="[0-9]{10}" maxLength={10} className="edit-input-field" />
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
                      <span className="value" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        {studentInfo.parentPhone || "Not Set"}
                        {studentInfo.parentPhone && (
                          <a
                            href={`https://wa.me/91${studentInfo.parentPhone.trim()}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="whatsapp-link"
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '5px',
                              background: '#25D366',
                              color: '#fff',
                              padding: '4px 10px',
                              borderRadius: '20px',
                              textDecoration: 'none',
                              fontSize: '12px',
                              fontWeight: '600',
                              transition: 'background 0.3s'
                            }}
                          >
                            💬 WhatsApp
                          </a>
                        )}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === "courses" && (
            <div className="courses-content">
              <h2>My Courses</h2>
              <p>View and manage your enrolled courses</p>
              {/* Add courses list here */}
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