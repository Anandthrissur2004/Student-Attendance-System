import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import "./Approval.css";

const Approval = () => {
  const [students, setStudents] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    fetchStudents();
  }, []);

  const fetchStudents = async () => {
    try {
      const res = await axios.get("http://localhost:5000/api/students");
      setStudents(res.data.filter(s => s.status === "pending"));
    } catch (err) {
      console.error("Failed to fetch students", err);
    }
  };

  const handleAction = async (id, action) => {
    try {
      if (action === "approved") {
        await axios.put(`http://localhost:5000/api/students/${id}/approve`);
      } else if (action === "rejected") {
        await axios.delete(`http://localhost:5000/api/students/${id}`);
      }
      fetchStudents();
    } catch (err) {
      console.error("Action failed", err);
      alert("Failed to process request");
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/login");
  };

  return (
    <div className="approval-page">
      {/* 🔹 Header */}
      <header className="approval-header-nav">
        <h1 className="approval-logo">NISH - Admin Dashboard</h1>
        <button onClick={handleLogout} className="admin-logout-icon">
          Logout
        </button>
      </header>

      <div className="approval-wrapper">
        {/* 🔹 Sidebar */}
        <aside className="approval-sidebar">
          <div className="sidebar-menu">
            <button className="menu-item" onClick={() => navigate("/admin")}>
              📊 Dashboard
            </button>
            <button className="menu-item active">
              ✅ Student Approvals
            </button>
          </div>
        </aside>

        {/* 🔹 Main Content */}
        <main className="approval-content">
          <h2>Pending Student Approvals</h2>
          <p>Review and manage new student registration requests.</p>

          <div className="table-container">
            <table className="approval-table">
              <thead>
                <tr>
                  <th>Student ID</th>
                  <th>Student Name</th>
                  <th>Course</th>
                  <th>Semester</th>
                  <th>Photo</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {students.length > 0 ? (
                  students.map((student) => (
                    <tr key={student._id}>
                      <td>{student.studentId}</td>
                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                          <span style={{ fontWeight: '600', color: '#333' }}>{student.name}</span>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <span style={{ fontSize: '12px', padding: '2px 8px', borderRadius: '4px', background: student.course === 'B.Com' ? '#eef2ff' : '#f0fdf4', color: student.course === 'B.Com' ? '#4f46e5' : '#16a34a', fontWeight: '500' }}>
                              {student.course}
                            </span>
                          </div>
                          <a 
                            href={
                              student.course === "BSc Computer Science" ? "https://docs.google.com/spreadsheets/d/1UR0Zw643YRMOd8VvXUx8pgrYtcpFI6Y3ycvGNApLUrs/edit" :
                              student.course === "B.Com" ? "https://docs.google.com/spreadsheets/d/1v7BF_57vWOMl-FVd1Jqky5k20IyzEBWddOGnTOMofko/edit" :
                              student.course === "BFA" ? "https://docs.google.com/spreadsheets/d/1O_G1mSjX0nUP6mUnbeodyj4-KQRFnMePWLsUn1SGt94/edit" : "#"
                            }
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{ fontSize: '11px', color: '#6b4a3a', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '4px' }}
                          >
                            🔗 <u>Open {student.course} Sheet</u>
                          </a>
                        </div>
                      </td>

                      <td>{student.course}</td>
                      <td>{student.semester}</td>
                      <td>
                        {student.photo ? (
                          <img 
                            src={`http://localhost:5000/uploads/${student.photo}`} 
                            alt="Student" 
                            className="table-photo" 
                          />
                        ) : (
                          "No Photo"
                        )}
                      </td>
                      <td>
                        <div className="status-btns">
                          <button 
                            className="btn-decline" 
                            onClick={() => handleAction(student._id, "rejected")}
                          >
                            Decline
                          </button>
                          <button 
                            className="btn-accept" 
                            onClick={() => handleAction(student._id, "approved")}
                          >
                            Accept
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="6" className="no-data">No pending requests</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </main>
      </div>
    </div>
  );
};

export default Approval;