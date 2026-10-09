const express = require("express");
const router = express.Router();
const Report = require("../models/Report");

// @route   POST api/reports
// @desc    Save a new attendance report
router.post("/", async (req, res) => {
  try {
    const { title, course, semester, students } = req.body;
    
    if (!title || !students || students.length === 0) {
      return res.status(400).json({ error: "Title and students list are required" });
    }

    const newReport = new Report({
      title,
      course: course || "All Courses",
      semester: semester || "All Semesters",
      students
    });

    await newReport.save();
    res.status(201).json({ message: "✅ Report saved to MongoDB successfully!", report: newReport });
  } catch (err) {
    console.error("Save report error:", err);
    res.status(500).json({ error: "Failed to save report to database" });
  }
});

// @route   GET api/reports
// @desc    Get all saved reports
router.get("/", async (req, res) => {
  try {
    const reports = await Report.find().sort({ createdAt: -1 });
    res.json(reports);
  } catch (err) {
    console.error("Fetch reports error:", err);
    res.status(500).json({ error: "Failed to fetch saved reports" });
  }
});

// @route   GET api/reports/:id
// @desc    Get a single report by ID
router.get("/:id", async (req, res) => {
  try {
    const report = await Report.findById(req.params.id);
    if (!report) {
      return res.status(404).json({ error: "Report not found" });
    }
    res.json(report);
  } catch (err) {
    console.error("Fetch report detail error:", err);
    res.status(500).json({ error: "Failed to fetch report details" });
  }
});

// @route   DELETE api/reports/:id
// @desc    Delete a saved report
router.delete("/:id", async (req, res) => {
  try {
    const report = await Report.findByIdAndDelete(req.params.id);
    if (!report) {
      return res.status(404).json({ error: "Report not found" });
    }
    res.json({ message: "✅ Report deleted successfully!" });
  } catch (err) {
    console.error("Delete report error:", err);
    res.status(500).json({ error: "Failed to delete report" });
  }
});

module.exports = router;
