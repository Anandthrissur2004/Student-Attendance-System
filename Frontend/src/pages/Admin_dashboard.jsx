import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import "./Admin_dashboard.css";
import { COURSES, getCourseSheetUrl } from "../data/courseCatalog";

// PDF and Marks Helpers
const loadJsPDF = () => {
  return new Promise((resolve, reject) => {
    if (window.jspdf) {
      resolve(window.jspdf);
      return;
    }
    const script = document.createElement("script");
    script.src = "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js";
    script.onload = () => {
      const script2 = document.createElement("script");
      script2.src = "https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.5.28/jspdf.plugin.autotable.min.js";
      script2.onload = () => {
        resolve(window.jspdf);
      };
      script2.onerror = reject;
      document.body.appendChild(script2);
    };
    script.onerror = reject;
    document.body.appendChild(script);
  });
};

const getAttendancePercentage = (attStr) => {
  if (!attStr) return 0;
  const num = parseFloat(attStr.replace(/[^0-9.]/g, ""));
  return isNaN(num) ? 0 : num;
};

const calculateMarks = (attStr) => {
  const pct = getAttendancePercentage(attStr);
  if (pct >= 91) return 5;
  if (pct >= 81) return 4;
  if (pct >= 71) return 3;
  if (pct >= 61) return 2;
  if (pct >= 51) return 1;
  return 0;
};

const Admin_dashboard = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("dashboard");
  const [selectedAttendanceCourse, setSelectedAttendanceCourse] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [filterCourse, setFilterCourse] = useState("");
  const [filterSemester, setFilterSemester] = useState("");
  const [isSyncing, setIsSyncing] = useState(false);
  const [savedReports, setSavedReports] = useState([]);
  const [isSavingReport, setIsSavingReport] = useState(false);
  const [systemUsers, setSystemUsers] = useState([]);
  const [newUser, setNewUser] = useState({
    name: "",
    email: "",
    password: "",
    role: "teacher",
    department: "",
    subject: ""
  });

  // Handle logout
  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/login");
  };

  // Dashboard stats
  const [stats, setStats] = useState({
    totalStudents: 0,
    pendingApprovals: 0,
    todayAttendance: 0
  });
  const [allStudents, setAllStudents] = useState([]);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await axios.get("http://127.0.0.1:5000/api/students");
        const students = res.data;
        setAllStudents(students);

        let todayCount = 0;
        try {
          const attendanceRes = await axios.get("http://127.0.0.1:5000/api/students/today-attendance/count");
          todayCount = attendanceRes.data.count;
        } catch (attErr) {
          console.error("Failed to fetch today's attendance count:", attErr);
        }

        setStats(prev => ({
          ...prev,
          totalStudents: students.length,
          pendingApprovals: students.filter(s => s.status === "pending").length,
          todayAttendance: todayCount
        }));
      } catch (err) {
        console.error("Failed to fetch dashboard stats:", err);
      }
    };
    fetchStats();
  }, [activeTab]); // Refresh when switching tabs

  // Feedback data
  const [feedbacks, setFeedbacks] = useState([]);
  const [replyingTo, setReplyingTo] = useState(null);
  const [replyText, setReplyText] = useState("");

  useEffect(() => {
    const fetchFeedbacks = async () => {
      try {
        const res = await axios.get("http://127.0.0.1:5000/api/feedback");
        setFeedbacks(res.data);
      } catch (err) {
        console.error("Failed to fetch feedbacks:", err);
      }
    };
    if (activeTab === "feedback") fetchFeedbacks();
  }, [activeTab]);

  const handleDeleteFeedback = async (id) => {
    if (!window.confirm("Are you sure you want to delete this message?")) return;
    try {
      await axios.delete(`http://127.0.0.1:5000/api/feedback/${id}`);
      setFeedbacks(feedbacks.filter(f => f._id !== id));
    } catch (err) {
      console.error("Failed to delete feedback:", err);
    }
  };

  const handleSendReply = async (id) => {
    if (!replyText.trim()) return alert("Reply cannot be empty");
    try {
      await axios.put(`http://127.0.0.1:5000/api/feedback/${id}/reply`, { reply: replyText });
      setFeedbacks(feedbacks.map(f => f._id === id ? { ...f, adminReply: replyText } : f));
      setReplyingTo(null);
      setReplyText("");
      alert("Reply sent successfully!");
    } catch (err) {
      console.error("Failed to send reply:", err);
      alert("Failed to send reply");
    }
  };

  const handleApproveStudent = async (id) => {
    try {
      await axios.put(`http://127.0.0.1:5000/api/students/${id}/approve`);
      setAllStudents(allStudents.map(s => s._id === id ? { ...s, status: "approved" } : s));
      setStats(prev => ({ ...prev, pendingApprovals: Math.max(0, prev.pendingApprovals - 1) }));
      alert("Student approved successfully!");
    } catch (err) {
      console.error("Failed to approve student:", err);
      alert("Failed to approve student");
    }
  };

  const handleRejectStudent = async (id) => {
    if (!window.confirm("Are you sure you want to reject and delete this student request?")) return;
    try {
      await axios.delete(`http://127.0.0.1:5000/api/students/${id}`);
      setAllStudents(allStudents.filter(s => s._id !== id));
      setStats(prev => ({ ...prev, pendingApprovals: Math.max(0, prev.pendingApprovals - 1) }));
      alert("Student rejected and removed.");
    } catch (err) {
      console.error("Failed to reject student:", err);
      alert("Failed to reject student");
    }
  };

  const handleSyncAttendance = async () => {
    setIsSyncing(true);
    try {
      const res = await axios.post("http://127.0.0.1:5000/api/students/sync-attendance");
      setAllStudents(res.data.students);
    } catch (err) {
      console.error("Failed to sync attendance:", err);
    } finally {
      setIsSyncing(false);
    }
  };

  const fetchSavedReports = async () => {
    try {
      const res = await axios.get("http://127.0.0.1:5000/api/reports");
      setSavedReports(res.data);
    } catch (err) {
      console.error("Failed to fetch saved reports:", err);
    }
  };

  useEffect(() => {
    if (activeTab !== "report") return;
    let active = true;
    const loadReportData = async () => {
      setIsSyncing(true);
      try {
        const [syncRes, reportsRes] = await Promise.all([
          axios.post("http://127.0.0.1:5000/api/students/sync-attendance"),
          axios.get("http://127.0.0.1:5000/api/reports")
        ]);
        if (active) {
          setAllStudents(syncRes.data.students);
          setSavedReports(reportsRes.data);
        }
      } catch (err) {
        console.error("Failed to load report data:", err);
      } finally {
        if (active) setIsSyncing(false);
      }
    };
    loadReportData();
    return () => { active = false; };
  }, [activeTab]);

  useEffect(() => {
    if (activeTab !== "users" && activeTab !== "teachers") return;
    axios.get("http://127.0.0.1:5000/api/auth/users")
      .then((res) => setSystemUsers(res.data))
      .catch((err) => console.error("Failed to fetch system users:", err));
  }, [activeTab]);

  const handleCreateUser = async (event) => {
    event.preventDefault();
    try {
      await axios.post("http://127.0.0.1:5000/api/auth/users", newUser);
      setNewUser({ name: "", email: "", password: "", role: "teacher", department: "", subject: "" });
      const res = await axios.get("http://127.0.0.1:5000/api/auth/users");
      setSystemUsers(res.data);
      alert("User created successfully!");
    } catch (err) {
      alert(err.response?.data?.message || "Failed to create user");
    }
  };

  const handleDeleteUser = async (id) => {
    if (!window.confirm("Delete this system user?")) return;
    try {
      await axios.delete(`http://127.0.0.1:5000/api/auth/users/${id}`);
      setSystemUsers((users) => users.filter((user) => user._id !== id));
    } catch (err) {
      alert(err.response?.data?.message || "Failed to delete user");
    }
  };

  const filteredStudents = allStudents.filter(student => {
    const matchesSearch =
      (student.name || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
      (student.studentId || "").toLowerCase().includes(searchTerm.toLowerCase());

    const matchesCourse = filterCourse ? student.course === filterCourse : true;
    const matchesSemester = filterSemester ? student.semester === filterSemester : true;

    return matchesSearch && matchesCourse && matchesSemester;
  });

  const handleDownloadPDFOfData = async (title, course, semester, date, studentsList) => {
    try {
      const pdfLib = await loadJsPDF();
      const { jsPDF } = pdfLib;
      const doc = new jsPDF();

      doc.setFont("helvetica", "bold");
      doc.setFontSize(18);
      doc.text(title || "CCE Student Attendance Report", 14, 20);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.text(`Generated on: ${new Date(date).toLocaleString()}`, 14, 27);
      if (course && course !== "All Courses") doc.text(`Course Filter: ${course}`, 14, 33);
      if (semester && semester !== "All Semesters") doc.text(`Semester Filter: ${semester}`, 80, 33);

      doc.autoTable({
        head: [['ID', 'Name', 'Course', 'Semester', 'Attendance %', 'Marks']],
        body: studentsList.map(s => [
          s.studentId,
          s.name,
          s.course,
          s.semester,
          s.attendance || '0%',
          s.marks !== undefined ? s.marks : calculateMarks(s.attendance)
        ]),
        startY: (course && course !== "All Courses") || (semester && semester !== "All Semesters") ? 38 : 32,
        styles: { fontSize: 9 },
        headStyles: { fillColor: [79, 70, 229] },
        alternateRowStyles: { fillColor: [248, 250, 252] }
      });

      const fileSafeTitle = (title || "Attendance_Report").replace(/[^a-zA-Z0-9_]/g, "_");
      doc.save(`${fileSafeTitle}.pdf`);
    } catch (err) {
      console.error("PDF generation failed:", err);
      alert("Failed to generate PDF. Please try again.");
    }
  };

  const handleDownloadPDF = () => {
    const defaultTitle = `CCE Attendance Report - ${new Date().toISOString().slice(0, 10)}`;
    handleDownloadPDFOfData(
      defaultTitle,
      filterCourse || "All Courses",
      filterSemester || "All Semesters",
      new Date(),
      filteredStudents
    );
  };

  const handleSaveReportToMongoDB = async () => {
    if (filteredStudents.length === 0) {
      return alert("No student records found to save in the report.");
    }

    const defaultTitle = `Attendance Report - ${filterCourse || "All Courses"} - ${filterSemester || "All Semesters"} (${new Date().toLocaleDateString()})`;
    const title = window.prompt("Enter Report Title:", defaultTitle);

    if (title === null) return; // User cancelled
    if (!title.trim()) return alert("Report title cannot be empty");

    setIsSavingReport(true);
    try {
      const payload = {
        title: title.trim(),
        course: filterCourse || "All Courses",
        semester: filterSemester || "All Semesters",
        students: filteredStudents.map(s => ({
          studentId: s.studentId,
          name: s.name,
          course: s.course,
          semester: s.semester,
          attendance: s.attendance || "0%",
          marks: calculateMarks(s.attendance)
        }))
      };

      await axios.post("http://127.0.0.1:5000/api/reports", payload);
      alert("✅ Report saved to MongoDB successfully!");
      fetchSavedReports();
    } catch (err) {
      console.error("Failed to save report:", err);
      alert("Failed to save report to database.");
    } finally {
      setIsSavingReport(false);
    }
  };

  const handleDeleteSavedReport = async (id) => {
    if (!window.confirm("Are you sure you want to delete this saved report from MongoDB?")) return;
    try {
      await axios.delete(`http://127.0.0.1:5000/api/reports/${id}`);
      setSavedReports(savedReports.filter(r => r._id !== id));
      alert("✅ Saved report deleted successfully!");
    } catch (err) {
      console.error("Failed to delete report:", err);
      alert("Failed to delete saved report.");
    }
  };

  return (
    <div className="admin-container">

      {/* 🔹 Header */}
      <header className="admin-header">
        <h1 className="admin-logo">CCE - Admin Dashboard</h1>
        <button onClick={handleLogout} className="logout-btn">
          Logout
        </button>
      </header>

      <div className="admin-wrapper">

        {/* 🔹 Sidebar */}
        <aside className="admin-sidebar">
          <nav className="sidebar-nav">
            <button
              className={`nav-item ${activeTab === "dashboard" ? "active" : ""}`}
              onClick={() => setActiveTab("dashboard")}
            >
              📊 Dashboard
            </button>
            <button
              className={`nav-item ${activeTab === "approval" ? "active" : ""}`}
              onClick={() => setActiveTab("approval")}
            >
              ✅ View Student Approvals
            </button>
            <button
              className={`nav-item ${activeTab === "students" ? "active" : ""}`}
              onClick={() => setActiveTab("students")}
            >
              👥 Manage Students
            </button>
            <button
              className={`nav-item ${activeTab === "teachers" ? "active" : ""}`}
              onClick={() => setActiveTab("teachers")}
            >
              👨‍🏫 Manage Teachers
            </button>
            <button
              className={`nav-item ${activeTab === "users" ? "active" : ""}`}
              onClick={() => setActiveTab("users")}
            >
              🔐 System Users
            </button>
            <button
              className={`nav-item ${activeTab === "attendance" ? "active" : ""}`}
              onClick={() => setActiveTab("attendance")}
            >
              📅 Student Attendance
            </button>
            <button
              className={`nav-item ${activeTab === "report" ? "active" : ""}`}
              onClick={() => setActiveTab("report")}
            >
              📄 Report
            </button>


            <button
              className={`nav-item ${activeTab === "feedback" ? "active" : ""}`}
              onClick={() => setActiveTab("feedback")}
            >
              💬 Check Feedback
            </button>
          </nav>
        </aside>

        {/* 🔹 Main Content */}
        <main className="admin-main">

          {activeTab === "feedback" && (
            <div className="feedback-container-tab">
              <div className="feedback-header">
                <h2>💬 User Feedback & Messages</h2>
                <p>Review messages sent by students and visitors via the contact form.</p>
              </div>

              <div className="feedback-list">
                {feedbacks.length > 0 ? (
                  feedbacks.map((msg) => (
                    <div key={msg._id} className="feedback-card">
                      <div className="feedback-card-header">
                        <div className="user-info">
                          <strong>{msg.name}</strong>
                          <span>{msg.email}</span>
                        </div>
                        <span className="msg-date">{new Date(msg.date).toLocaleDateString()}</span>
                      </div>
                      <div className="feedback-card-body">
                        <h4>Subject: {msg.subject}</h4>
                        <p>{msg.message}</p>
                      </div>
                      <div className="feedback-card-footer" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        {replyingTo === msg._id ? (
                          <div style={{ width: '100%' }}>
                            <textarea
                              value={replyText}
                              onChange={(e) => setReplyText(e.target.value)}
                              placeholder="Type your reply here..."
                              style={{ width: '100%', minHeight: '60px', padding: '10px', borderRadius: '5px', border: '1px solid #ccc', marginBottom: '10px', color: 'black', backgroundColor: 'white' }}
                            />
                            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                              <button className="action-btn primary" onClick={() => handleSendReply(msg._id)} style={{ padding: '8px 16px', background: '#4CAF50', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer' }}>Send Reply</button>
                              <button className="action-btn secondary" onClick={() => { setReplyingTo(null); setReplyText(""); }} style={{ padding: '8px 16px', background: '#f44336', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer' }}>Cancel</button>
                            </div>
                          </div>
                        ) : (
                          <>
                            {msg.adminReply && (
                              <div style={{ width: '100%', background: '#f5f5f5', padding: '10px', borderRadius: '5px', borderLeft: '4px solid #4CAF50' }}>
                                <strong>Your Reply:</strong>
                                <p style={{ margin: '5px 0 0', color: '#333' }}>{msg.adminReply}</p>
                              </div>
                            )}
                            <div style={{ display: 'flex', gap: '10px' }}>
                              <button onClick={() => { setReplyingTo(msg._id); setReplyText(msg.adminReply || ""); }} className="reply-btn" style={{ padding: '8px 16px', background: '#2196F3', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer' }}>{msg.adminReply ? 'Edit Reply' : 'Reply'}</button>
                              <button className="delete-btn" onClick={() => handleDeleteFeedback(msg._id)} style={{ padding: '8px 16px', background: '#f44336', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer' }}>Delete</button>
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  ))
                ) : (
                  <div style={{ textAlign: 'center', padding: '40px', color: '#888' }}>
                    <p>No messages found.</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === "students" && (
            <div className="approval-content">
              <h2>Manage Students</h2>
              <p>View and remove student records maintained by the system.</p>
              <div className="report-table-wrapper" style={{ background: "#fff", padding: "20px", borderRadius: "12px", overflowX: "auto" }}>
                <table className="report-table" style={{ width: "100%", borderCollapse: "collapse", minWidth: "700px" }}>
                  <thead>
                    <tr style={{ background: "#f5f5f5" }}>
                      {["ID", "Name", "Course", "Semester", "Email", "Status", "Action"].map((heading) => (
                        <th key={heading} style={{ padding: "12px", textAlign: "left" }}>{heading}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {allStudents.map((student) => (
                      <tr key={student._id} style={{ borderBottom: "1px solid #eee" }}>
                        <td style={{ padding: "12px" }}>{student.studentId}</td>
                        <td style={{ padding: "12px" }}>{student.name}</td>
                        <td style={{ padding: "12px" }}>{student.course}</td>
                        <td style={{ padding: "12px" }}>{student.semester}</td>
                        <td style={{ padding: "12px" }}>{student.email}</td>
                        <td style={{ padding: "12px" }}>{student.status}</td>
                        <td style={{ padding: "12px" }}>
                          <button
                            className="action-btn secondary"
                            onClick={() => handleRejectStudent(student._id)}
                            style={{ padding: "8px 12px", background: "#dc2626", color: "white", border: "none", borderRadius: "6px" }}
                          >
                            Remove
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {(activeTab === "teachers" || activeTab === "users") && (
            <div className="approval-content">
              <h2>{activeTab === "teachers" ? "Manage Teachers" : "Manage System Users"}</h2>
              <p>{activeTab === "teachers" ? "Create and maintain teacher accounts and assignments." : "Create and maintain administrator, teacher and student accounts."}</p>

              <form onSubmit={handleCreateUser} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "12px", background: "#fff", padding: "20px", borderRadius: "12px", marginBottom: "20px" }}>
                <input required placeholder="Full name" value={newUser.name} onChange={(e) => setNewUser({ ...newUser, name: e.target.value })} style={{ padding: "10px", borderRadius: "8px", border: "1px solid #ddd" }} />
                <input required type="email" placeholder="Email" value={newUser.email} onChange={(e) => setNewUser({ ...newUser, email: e.target.value })} style={{ padding: "10px", borderRadius: "8px", border: "1px solid #ddd" }} />
                <input required type="password" placeholder="Temporary password" value={newUser.password} onChange={(e) => setNewUser({ ...newUser, password: e.target.value })} style={{ padding: "10px", borderRadius: "8px", border: "1px solid #ddd" }} />
                <select value={newUser.role} onChange={(e) => setNewUser({ ...newUser, role: e.target.value })} style={{ padding: "10px", borderRadius: "8px", border: "1px solid #ddd" }}>
                  {activeTab === "teachers" ? (
                    <option value="teacher">Teacher</option>
                  ) : (
                    <>
                      <option value="student">Student</option>
                      <option value="teacher">Teacher</option>
                      <option value="admin">Admin</option>
                    </>
                  )}
                </select>
                <input placeholder="Department" value={newUser.department} onChange={(e) => setNewUser({ ...newUser, department: e.target.value })} style={{ padding: "10px", borderRadius: "8px", border: "1px solid #ddd" }} />
                <input placeholder="Subject" value={newUser.subject} onChange={(e) => setNewUser({ ...newUser, subject: e.target.value })} style={{ padding: "10px", borderRadius: "8px", border: "1px solid #ddd" }} />
                <button type="submit" className="action-btn primary" style={{ padding: "10px", background: "#2563eb", color: "white", border: "none", borderRadius: "8px" }}>Add User</button>
              </form>

              <div className="report-table-wrapper" style={{ background: "#fff", padding: "20px", borderRadius: "12px", overflowX: "auto" }}>
                <table className="report-table" style={{ width: "100%", borderCollapse: "collapse", minWidth: "700px" }}>
                  <thead>
                    <tr style={{ background: "#f5f5f5" }}>
                      {["Name", "Email", "Role", "Department", "Subject", "Action"].map((heading) => (
                        <th key={heading} style={{ padding: "12px", textAlign: "left" }}>{heading}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {systemUsers
                      .filter((user) => activeTab === "users" || user.role === "teacher")
                      .map((user) => (
                        <tr key={user._id} style={{ borderBottom: "1px solid #eee" }}>
                          <td style={{ padding: "12px" }}>{user.name}</td>
                          <td style={{ padding: "12px" }}>{user.email}</td>
                          <td style={{ padding: "12px" }}>{user.role}</td>
                          <td style={{ padding: "12px" }}>{user.department || "-"}</td>
                          <td style={{ padding: "12px" }}>{user.subject || "-"}</td>
                          <td style={{ padding: "12px" }}>
                            <button onClick={() => handleDeleteUser(user._id)} style={{ padding: "8px 12px", background: "#dc2626", color: "white", border: "none", borderRadius: "6px" }}>Delete</button>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === "dashboard" && (
            <div className="dashboard-content">

              {/* Welcome Section */}
              <div className="welcome-section">
                <h2>Welcome Admin 👋</h2>
                <p>Manage students, attendance, and courses from one place</p>
              </div>

              {/* Stats Grid */}
              <div className="stats-grid">
                <div className="stat-card">
                  <div className="stat-icon">👥</div>
                  <div className="stat-info">
                    <h3>{stats.totalStudents}</h3>
                    <p>Total Students</p>
                  </div>
                </div>

                <div className="stat-card pending">
                  <div className="stat-icon">⏳</div>
                  <div className="stat-info">
                    <h3>{stats.pendingApprovals}</h3>
                    <p>Pending Approvals</p>
                  </div>
                </div>

                <div className="stat-card success">
                  <div className="stat-icon">✅</div>
                  <div className="stat-info">
                    <h3>{stats.todayAttendance}</h3>
                    <p>Today's Attendance</p>
                  </div>
                </div>
              </div>

              {/* Quick Actions */}
              <div className="quick-actions">
                <h3>Quick Actions</h3>
                <div className="action-buttons">
                  <button
                    className="action-btn primary"
                    onClick={() => setActiveTab("approval")}
                  >
                    ✓ Approve Students
                  </button>
                  <button
                    className="action-btn secondary"
                    onClick={() => setActiveTab("attendance")}
                  >
                    📅 View Attendance
                  </button>


                </div>
              </div>


            </div>
          )}

          {activeTab === "approval" && (
            <div className="approval-content">
              <h2>Student Approval Requests</h2>
              <p>Review and approve new student registrations and profile updates</p>

              <div className="approval-list">
                {allStudents.filter(s => s.status === "pending").length > 0 ? (
                  allStudents.filter(s => s.status === "pending").map(student => (
                    <div key={student._id} className="approval-card" style={{ background: '#fff', padding: '20px', borderRadius: '12px', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', marginBottom: '15px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div className="student-info" style={{ color: 'black' }}>
                        <h3 style={{ margin: '0 0 10px 0' }}>{student.name} <span style={{ fontSize: '14px', color: '#666' }}>({student.studentId})</span></h3>
                        <p style={{ margin: '5px 0' }}><strong>Course:</strong> {student.course} | <strong>Semester:</strong> {student.semester}</p>
                        <p style={{ margin: '5px 0' }}><strong>Email:</strong> {student.email} | <strong>Mobile:</strong> {student.mobile}</p>
                      </div>
                      <div className="approval-actions" style={{ display: 'flex', gap: '10px' }}>
                        <button onClick={() => handleApproveStudent(student._id)} className="action-btn primary" style={{ padding: '8px 16px', background: '#4CAF50', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer' }}>✓ Approve</button>
                        <button onClick={() => handleRejectStudent(student._id)} className="action-btn secondary" style={{ padding: '8px 16px', background: '#f44336', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer' }}>✗ Reject</button>
                      </div>
                    </div>
                  ))
                ) : (
                  <div style={{ textAlign: 'center', padding: '40px', color: '#888', background: '#fff', borderRadius: '12px' }}>
                    <p>No pending approvals at the moment.</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === "attendance" && (
            <div className="attendance-content" style={{ color: 'black' }}>
              <h2>Student Attendance Management</h2>
              <p>View attendance sheets for each course.</p>

              <div className="attendance-selection" style={{ marginTop: '30px', background: '#fff', padding: '20px', borderRadius: '12px', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}>
                <h3 style={{ marginBottom: '15px' }}>Select Course to View Attendance</h3>
                <div style={{ display: 'flex', gap: '15px', alignItems: 'center' }}>
                  <select
                    value={selectedAttendanceCourse}
                    onChange={(e) => setSelectedAttendanceCourse(e.target.value)}
                    style={{ padding: '10px', borderRadius: '8px', border: '1px solid #ddd', flex: '1', maxWidth: '300px', color: 'black' }}
                  >
                    <option value="" style={{ color: 'black' }}>-- Select Course --</option>
                    {COURSES.map(({ code }) => (
                      <option key={code} value={code}>{code}</option>
                    ))}
                  </select>

                  <button
                    className="action-btn secondary"
                    disabled={!selectedAttendanceCourse}
                    onClick={() => {
                      const sheetUrl = getCourseSheetUrl(selectedAttendanceCourse);
                      if (sheetUrl) {
                        window.open(sheetUrl, "_blank", "noopener,noreferrer");
                      }
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      opacity: !selectedAttendanceCourse ? 0.5 : 1,
                      cursor: !selectedAttendanceCourse ? 'not-allowed' : 'pointer'
                    }}
                  >
                    📊 View Spreadsheet
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === "report" && (
            <div className="report-container-tab" style={{ color: 'black' }}>
              <div className="report-header" style={{ marginBottom: '20px' }}>
                <h2 style={{ color: 'var(--admin-gray)' }}>📄 Student Attendance Reports</h2>
                <p style={{ color: '#666' }}>Search, filter, and download comprehensive student attendance reports.</p>
              </div>

              {/* Filters Bar */}
              <div className="filters-bar" style={{ display: 'flex', gap: '15px', flexWrap: 'wrap', background: '#fff', padding: '20px', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.05)', marginBottom: '20px' }}>
                <div style={{ flex: '1', minWidth: '200px' }}>
                  <label style={{ display: 'block', fontWeight: '600', marginBottom: '8px', color: '#555' }}>Search Student</label>
                  <input
                    type="text"
                    placeholder="Search by Name or ID..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #ddd', fontSize: '14px', color: 'black' }}
                  />
                </div>

                <div style={{ width: '200px' }}>
                  <label style={{ display: 'block', fontWeight: '600', marginBottom: '8px', color: '#555' }}>Course</label>
                  <select
                    value={filterCourse}
                    onChange={(e) => setFilterCourse(e.target.value)}
                    style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #ddd', fontSize: '14px', color: 'black' }}
                  >
                    <option value="">All Courses</option>
                    {COURSES.map(({ code }) => (
                      <option key={code} value={code}>{code}</option>
                    ))}
                  </select>
                </div>

                <div style={{ width: '200px' }}>
                  <label style={{ display: 'block', fontWeight: '600', marginBottom: '8px', color: '#555' }}>Semester</label>
                  <select
                    value={filterSemester}
                    onChange={(e) => setFilterSemester(e.target.value)}
                    style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #ddd', fontSize: '14px', color: 'black' }}
                  >
                    <option value="">All Semesters</option>
                    {["1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th", "9th", "10th"].map(sem => (
                      <option key={sem} value={sem}>{sem}</option>
                    ))}
                  </select>
                </div>

                <div style={{ display: 'flex', alignItems: 'flex-end', gap: '10px' }}>
                  <button
                    onClick={handleSyncAttendance}
                    disabled={isSyncing}
                    className="action-btn secondary"
                    style={{
                      padding: '10px 20px',
                      background: '#555',
                      color: '#fff',
                      border: 'none',
                      borderRadius: '8px',
                      fontWeight: '600',
                      cursor: isSyncing ? 'not-allowed' : 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      opacity: isSyncing ? 0.7 : 1
                    }}
                  >
                    {isSyncing ? "🔄 Syncing..." : "🔄 Sync Spreadsheet"}
                  </button>

                  <button
                    onClick={handleSaveReportToMongoDB}
                    disabled={isSyncing || isSavingReport}
                    className="action-btn primary"
                    style={{
                      padding: '10px 20px',
                      background: '#0ea5e9',
                      color: '#fff',
                      border: 'none',
                      borderRadius: '8px',
                      fontWeight: '600',
                      cursor: (isSyncing || isSavingReport) ? 'not-allowed' : 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      opacity: (isSyncing || isSavingReport) ? 0.7 : 1
                    }}
                  >
                    {isSavingReport ? "💾 Saving..." : "💾 Save to DB"}
                  </button>

                  <button
                    onClick={handleDownloadPDF}
                    disabled={isSyncing}
                    className="action-btn primary"
                    style={{
                      padding: '10px 20px',
                      background: 'var(--admin-primary, #4f46e5)',
                      color: '#fff',
                      border: 'none',
                      borderRadius: '8px',
                      fontWeight: '600',
                      cursor: isSyncing ? 'not-allowed' : 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      opacity: isSyncing ? 0.7 : 1
                    }}
                  >
                    📥 Download PDF
                  </button>
                </div>
              </div>

              {/* Table */}
              <div className="report-table-wrapper" style={{ background: '#fff', padding: '20px', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.05)', overflowX: 'auto' }}>
                <table className="report-table" style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '600px' }}>
                  <thead>
                    <tr style={{ background: '#f5f5f5', borderBottom: '2px solid #ddd' }}>
                      <th style={{ padding: '12px 15px', fontWeight: '600', color: '#555' }}>ID</th>
                      <th style={{ padding: '12px 15px', fontWeight: '600', color: '#555' }}>Name</th>
                      <th style={{ padding: '12px 15px', fontWeight: '600', color: '#555' }}>Course</th>
                      <th style={{ padding: '12px 15px', fontWeight: '600', color: '#555' }}>Semester</th>
                      <th style={{ padding: '12px 15px', fontWeight: '600', color: '#555' }}>Attendance Percentage</th>
                      <th style={{ padding: '12px 15px', fontWeight: '600', color: '#555' }}>Marks</th>
                    </tr>
                  </thead>
                  <tbody>
                    {isSyncing ? (
                      <tr>
                        <td colSpan="6" style={{ textAlign: 'center', padding: '30px', color: 'var(--admin-primary)', fontWeight: '600' }}>
                          <span style={{ display: 'inline-block', animation: 'spin 1s linear infinite', marginRight: '10px' }}>🔄</span>
                          Syncing student attendance percentage with Google Sheets...
                        </td>
                      </tr>
                    ) : filteredStudents.length > 0 ? (
                      filteredStudents.map((student, idx) => {
                        const pctStr = student.attendance || "0%";
                        const pctNum = getAttendancePercentage(pctStr);
                        const isBelow75 = pctNum < 75;
                        const marks = calculateMarks(pctStr);

                        return (
                          <tr key={student._id || idx} style={{ borderBottom: '1px solid #eee' }} className="report-table-row">
                            <td style={{ padding: '12px 15px', color: '#333' }}>{student.studentId}</td>
                            <td style={{ padding: '12px 15px', fontWeight: '600', color: '#333' }}>{student.name}</td>
                            <td style={{ padding: '12px 15px', color: '#555' }}>{student.course}</td>
                            <td style={{ padding: '12px 15px', color: '#555' }}>{student.semester}</td>
                            <td style={{
                              padding: '12px 15px',
                              fontWeight: 'bold',
                              color: isBelow75 ? '#dc2626' : '#16a34a'
                            }}>
                              {pctStr}
                            </td>
                            <td style={{ padding: '12px 15px', fontWeight: 'bold', color: 'var(--admin-primary, #4f46e5)' }}>{marks}</td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan="6" style={{ textAlign: 'center', padding: '30px', color: '#888' }}>
                          No students match the criteria.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Saved Reports Section */}
              <div className="saved-reports-section" style={{ marginTop: '40px', background: '#fff', padding: '24px', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
                <h3 style={{ fontSize: '20px', color: 'var(--admin-gray)', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  📁 Saved Reports History (MongoDB)
                </h3>
                <p style={{ color: '#666', fontSize: '14px', marginBottom: '20px' }}>
                  Below are the historical attendance reports saved in the database. You can download their PDF copies directly.
                </p>

                {savedReports.length > 0 ? (
                  <div className="saved-reports-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '20px' }}>
                    {savedReports.map((report) => (
                      <div key={report._id} className="saved-report-card" style={{ border: '1px solid #eee', borderRadius: '8px', padding: '16px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', background: '#fafafa', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
                        <div>
                          <h4 style={{ margin: '0 0 8px 0', fontSize: '16px', color: '#333' }}>{report.title}</h4>
                          <div style={{ fontSize: '13px', color: '#666', marginBottom: '12px' }}>
                            <p style={{ margin: '4px 0' }}><strong>Course:</strong> {report.course}</p>
                            <p style={{ margin: '4px 0' }}><strong>Semester:</strong> {report.semester}</p>
                            <p style={{ margin: '4px 0' }}><strong>Students:</strong> {report.students ? report.students.length : 0}</p>
                            <p style={{ margin: '4px 0' }}><strong>Saved on:</strong> {new Date(report.createdAt).toLocaleString()}</p>
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: '8px', borderTop: '1px solid #eee', paddingTop: '12px', marginTop: '8px' }}>
                          <button
                            onClick={() => handleDownloadPDFOfData(report.title, report.course, report.semester, report.createdAt, report.students)}
                            className="action-btn primary"
                            style={{
                              padding: '6px 12px',
                              background: 'var(--admin-primary, #4f46e5)',
                              color: '#fff',
                              border: 'none',
                              borderRadius: '6px',
                              fontSize: '12px',
                              fontWeight: '600',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '4px'
                            }}
                          >
                            📥 Download PDF
                          </button>
                          <button
                            onClick={() => handleDeleteSavedReport(report._id)}
                            className="action-btn secondary"
                            style={{
                              padding: '6px 12px',
                              background: '#ef4444',
                              color: '#fff',
                              border: 'none',
                              borderRadius: '6px',
                              fontSize: '12px',
                              fontWeight: '600',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '4px'
                            }}
                          >
                            🗑️ Delete
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div style={{ textAlign: 'center', padding: '30px', color: '#888', background: '#f9f9f9', borderRadius: '8px', border: '1px dashed #ddd' }}>
                    No saved reports found in MongoDB.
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

export default Admin_dashboard;