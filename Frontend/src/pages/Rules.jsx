import React from "react";
import "./Rules.css";

const rules = [
  { icon: "🕗", title: "College Timing", text: "8:00 AM – 3:30 PM" },
  { icon: "✅", title: "Before 8:00 AM", text: "Present. Students detected before 8:00 AM will be marked Present." },
  { icon: "⏰", title: "After 8:00 AM", text: "Late. Students detected after 8:00 AM will be marked Late." },
  { icon: "📷", title: "No Face Detected", text: "Attendance Not Recorded. Students whose faces are not detected must report to the concerned faculty for attendance verification." },
  { icon: "📁", title: "AI Face Detection", text: "Attendance is recorded through the AI face detection camera system." },
  { icon: "📊", title: "Attendance Records", text: "Attendance data is stored in Google Sheets." }
];

const assessment = [
  { component: "Attendance", marks: "8" },
  { component: "Assignment / Quiz / Course Project", marks: "12" },
  { component: "Continuous Evaluation Tests", marks: "20" },
  { component: "Total CAE", marks: "40" }
];

export const RulesContent = () => (
  <div className="rules-content">
    <div className="rules-card-main">
      <h2 className="rules-title-main">📋 CCE – Attendance Rules &amp; Guidelines</h2>
      <div className="accent-dot"></div>
      <p className="rules-subtitle">Please follow these attendance rules to ensure your attendance is recorded correctly.</p>

      <div className="rules-grid-view">
        {rules.map((rule) => (
          <div key={rule.title} className="rule-card-item-view">
            <div className="rule-icon-box-view">{rule.icon}</div>
            <div className="rule-text-box-view">
              <strong>{rule.title}</strong>
              <span>{rule.text}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="rules-footer-note">
        <p><strong>Note:</strong> Stand in a well-lit area when the camera is active. Ensure your face is clearly visible for accurate detection.</p>
      </div>

      <section className="attendance-exam-section">
        <h3>⚠️ Semester Examination Eligibility</h3>
        <p>
          According to the CCE MCA 2026 curriculum, students must satisfy the applicable attendance requirements to be eligible for semester-end examinations. The exact minimum and condonation provisions should be followed as specified in the MCA regulations.
        </p>
      </section>

      <section className="attendance-marks-section">
        <h3>📊 Attendance Marks – MCA</h3>
        <p>
          The CCE MCA 2026 curriculum specifies <strong>8 marks for attendance</strong> as part of Continuous Assessment Evaluation (CAE).
        </p>
        <div className="attendance-table" role="table" aria-label="MCA attendance and continuous assessment marks">
          <div className="attendance-table-row attendance-table-header" role="row">
            <span role="columnheader">Assessment Component</span>
            <span role="columnheader">Marks</span>
          </div>
          {assessment.map((item) => (
            <div
              key={item.component}
              className={`attendance-table-row ${item.component === "Total CAE" ? "attendance-table-total" : ""}`}
              role="row"
            >
              <span role="cell">{item.component}</span>
              <span role="cell">{item.marks}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  </div>
);

const Rules = () => {
  return (
    <div className="rules-container">
      {/* 🔹 Header */}
      <header className="rules-header">
        <h1 className="rules-logo">CCE</h1>
      </header>

      <main>
        <RulesContent />
      </main>
    </div>
  );
};

export default Rules;