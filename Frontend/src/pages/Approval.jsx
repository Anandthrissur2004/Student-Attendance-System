import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import "./Approval.css";
import { getCourseSheetUrl } from "../data/courseCatalog";

const Approval = () => {
  const [students, setStudents] = useState([]);
  const navigate = useNavigate();

  const fetchStudents = async () => {
    try {
      const res = await axios.get("http://localhost:5000/api/students");
      setStudents(res.data.filter(s => s.status === "pending"));
    } catch (err) {
      console.error("Failed to fetch students", err);
    }
  };

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        const res = await axios.get("http://localhost:5000/api/students");
        if (mounted) {
          setStudents(res.data.filter(s => s.status === "pending"));
        }
      } catch (err) {
        console.error("Failed to fetch students", err);
      }
    };
    load();
    return () => { mounted = false; };
  }, []);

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
        <h1 className="approval-logo">CCE - Admin Dashboard</h1>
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
                            <span style={{ fontSize: '12px', padding: '2px 8px', borderRadius: '4px', background: student.course === 'M.Tech' ? '#eef2ff' : '#f0fdf4', color: student.course === 'M.Tech' ? '#4f46e5' : '#16a34a', fontWeight: '500' }}>
                              {student.course}
                            </span>
                          </div>
                          {getCourseSheetUrl(student.course) && (
                            <a
                              href={getCourseSheetUrl(student.course)}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{ fontSize: '11px', color: '#4f46e5', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '4px' }}
                            >
                              🔗 <u>Open {student.course} Sheet</u>
                            </a>
                          )}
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