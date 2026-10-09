const mongoose = require("mongoose");

const reportSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  course: {
    type: String,
    default: "All Courses"
  },
  semester: {
    type: String,
    default: "All Semesters"
  },
  generatedAt: {
    type: Date,
    default: Date.now
  },
  students: [
    {
      studentId: String,
      name: String,
      course: String,
      semester: String,
      attendance: String,
      marks: Number
    }
  ]
}, {
  timestamps: true
});

module.exports = mongoose.model("Report", reportSchema);
