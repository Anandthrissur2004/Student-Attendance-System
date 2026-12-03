import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import "./Teacher_dashboard.css";
import { COURSES, getCourseSheetUrl } from "../data/courseCatalog";

const loadJsPDF = () => new Promise((resolve, reject) => {
  const loadAutoTable = () => {
    if (window.jspdf?.jsPDF?.API?.autoTable) {
      resolve(window.jspdf);
      return;
    }

    const plugin = document.createElement("script");
    plugin.src = "https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.5.28/jspdf.plugin.autotable.min.js";
    plugin.onload = () => resolve(window.jspdf);
    plugin.onerror = reject;
    document.body.appendChild(plugin);
  };

  if (window.jspdf?.jsPDF) {
    loadAutoTable();
    return;
  }

  const script = document.createElement("script");
  script.src = "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js";
  script.onload = loadAutoTable;
  script.onerror = reject;
  document.body.appendChild(script);
});

const Teacher_dashboard = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("students");
  const [students, setStudents] = useState([]);
  const [search, setSearch] = useState("");
  const [course, setCourse] = useState("");
  const [semester, setSemester] = useState("");
  const [attendanceCourse, setAttendanceCourse] = useState("");
  const [loading, setLoading] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  useEffect(() => {
    const loadStudents = async () => {
      setLoading(true);
      try {
        const res = await axios.get("http://127.0.0.1:5000/api/students");
        setStudents(res.data);
      } catch (err) {
        console.error("Failed to load students:", err);
      } finally {
        setLoading(false);
      }
    };
    loadStudents();
  }, []);

  const filtered = students.filter((student) => {
    const term = search.trim().toLowerCase();
    return (!term || student.name?.toLowerCase().includes(term) || student.studentId?.toLowerCase().includes(term))
      && (!course || student.course === course)
      && (!semester || student.semester === semester);
  });
  const filteredAttendance = students.filter((student) =>
    (!course || student.course === course)
    && (!semester || student.semester === semester)
  );

  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/login");
  };

  const handleDownloadAttendancePDF = async () => {
    if (!filteredAttendance.length) {
      alert("There are no attendance records to download.");
      return;
    }

    setIsDownloading(true);
    try {
      const { jsPDF } = await loadJsPDF();
      const doc = new jsPDF();
      doc.setFont("helvetica", "bold");
      doc.setFontSize(18);
      doc.text("Student Attendance Records", 14, 20);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.text(`Generated on: ${new Date().toLocaleString()}`, 14, 27);
      doc.text(`Course: ${course || "All Courses"}`, 14, 33);
      doc.text(`Semester: ${semester || "All Semesters"}`, 100, 33);
      doc.autoTable({
        startY: 40,
        head: [["ID", "Name", "Course", "Semester", "Attendance"]],
        body: filteredAttendance.map((student) => [
          student.studentId || "",
          student.name || "",
          student.course || "",
          student.semester || "",
          student.attendance || "0%"
        ]),
        theme: "grid",
        headStyles: { fillColor: [37, 99, 235] }
      });

      const fileCourse = (course || "all-courses").replace(/[^a-z0-9-]/gi, "_");
      const fileSemester = (semester || "all-semesters").replace(/[^a-z0-9-]/gi, "_");
      doc.save(`attendance-records-${fileCourse}-${fileSemester}.pdf`);
    } catch (err) {
      console.error("Attendance PDF generation failed:", err);
      alert("Failed to generate the attendance PDF. Please try again.");
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className="teacher-dashboard">
      <header className="teacher-header">
        <h1>CCE - Teacher Dashboard</h1>
        <button onClick={handleLogout}>Logout</button>
      </header>
      <div className="teacher-layout">
        <aside>
          <button className={activeTab === "students" ? "active" : ""} onClick={() => setActiveTab("students")}>
            Student Information
          </button>
          <button className={activeTab === "attendance" ? "active" : ""} onClick={() => setActiveTab("attendance")}>
            Monitor Attendance
          </button>
          <button className={activeTab === "records" ? "active" : ""} onClick={() => setActiveTab("records")}>
            Attendance Records
          </button>
        </aside>
        <main>
          {activeTab === "students" && (
            <section>
              <h2>Student Information</h2>
              <div className="teacher-filters">
                <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name or student ID" />
                <select value={course} onChange={(e) => setCourse(e.target.value)}>
                  <option value="">All courses</option>
                  {COURSES.map(({ code }) => <option key={code} value={code}>{code}</option>)}
                </select>
                <select value={semester} onChange={(e) => setSemester(e.target.value)}>
                  <option value="">All semesters</option>
                  {["1st","2nd","3rd","4th","5th","6th","7th","8th","9th","10th"].map((item) => (
                    <option key={item} value={item}>{item}</option>
                  ))}
                </select>
              </div>
              {loading ? <p>Loading students...</p> : (
                <div className="teacher-table-wrap">
                  <table>
                    <thead><tr><th>ID</th><th>Name</th><th>Course</th><th>Semester</th><th>Email</th><th>Status</th></tr></thead>
                    <tbody>
                      {filtered.map((student) => (
                        <tr key={student._id}>
                          <td>{student.studentId}</td><td>{student.name}</td><td>{student.course}</td>
                          <td>{student.semester}</td><td>{student.email}</td><td>{student.status}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {!filtered.length && <p className="teacher-empty">No students match the selected filters.</p>}
                </div>
              )}
            </section>
          )}

          {activeTab === "attendance" && (
            <section>
              <h2>Monitor Attendance</h2>
              <p>Select a course to open its live attendance sheet.</p>
              <div className="teacher-filters">
                <select value={attendanceCourse} onChange={(e) => setAttendanceCourse(e.target.value)}>
                  <option value="">Select course</option>
                  {COURSES.map(({ code }) => <option key={code} value={code}>{code}</option>)}
                </select>
                <button disabled={!attendanceCourse} onClick={() => window.open(getCourseSheetUrl(attendanceCourse), "_blank", "noopener,noreferrer")}>
                  Open Attendance Sheet
                </button>
              </div>
            </section>
          )}

          {activeTab === "records" && (
            <section>
              <h2>Attendance Records</h2>
              <div className="teacher-filters">
                <select aria-label="Filter attendance records by course" value={course} onChange={(e) => setCourse(e.target.value)}>
                  <option value="">All courses</option>
                  {COURSES.map(({ code }) => <option key={code} value={code}>{code}</option>)}
                </select>
                <select aria-label="Filter attendance records by semester" value={semester} onChange={(e) => setSemester(e.target.value)}>
                  <option value="">All semesters</option>
                  {["1st","2nd","3rd","4th","5th","6th","7th","8th","9th","10th"].map((item) => (
                    <option key={item} value={item}>{item}</option>
                  ))}
                </select>
                <button onClick={handleDownloadAttendancePDF} disabled={loading || isDownloading || !filteredAttendance.length}>
                  {isDownloading ? "Generating PDF..." : "Download PDF"}
                </button>
              </div>
              <div className="teacher-table-wrap">
                <table>
                  <thead><tr><th>ID</th><th>Name</th><th>Course</th><th>Semester</th><th>Attendance</th></tr></thead>
                  <tbody>
                    {filteredAttendance.map((student) => (
                      <tr key={student._id}>
                        <td>{student.studentId}</td><td>{student.name}</td><td>{student.course}</td>
                        <td>{student.semester}</td><td>{student.attendance || "0%"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {!filteredAttendance.length && <p className="teacher-empty">No attendance records match the selected filters.</p>}
              </div>
            </section>
          )}
        </main>
      </div>
    </div>
  );
};

export default Teacher_dashboard;
