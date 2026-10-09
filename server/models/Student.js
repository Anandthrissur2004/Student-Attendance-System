const mongoose = require("mongoose");

const studentSchema = new mongoose.Schema({
  studentId: {
    type: String,
    required: [true, "Student ID is required"],
    unique: true,
    trim: true,
    uppercase: true
  },
  
  studentNumber: {
    type: Number,
    required: [true, "Student number is required"],
    unique: true,
    min: 1
  },
  
  name: {
    type: String,
    required: [true, "Student name is required"],
    trim: true,
    maxlength: [100, "Name cannot exceed 100 characters"]
  },
  
  admissionNo: {
    type: String,
    required: [true, "Admission number is required"],
    unique: true,
    trim: true,
    uppercase: true
  },
  
  course: {
    type: String,
    required: [true, "Course is required"],
    enum: {
      values: ["BSc Computer Science", "B.Com", "BFA"],
      message: "Please select a valid course"
    }
  },
  
  semester: {
    type: String,
    required: [true, "Semester is required"],
    enum: {
      values: ["1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th", "9th", "10th"],
      message: "Please select a valid semester"
    }
  },
  
  mobile: {
    type: String,
    required: [true, "Mobile number is required"],
    match: [/^\d{10}$/, "Please enter valid 10-digit mobile number"]
  },
  
  email: {
    type: String,
    required: [true, "Email is required"],
    match: [
      /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
      "Please enter valid email"
    ]
  },
  
  parentPhone: {
    type: String,
    required: [true, "Parent phone is required"],
    match: [/^\d{10}$/, "Please enter valid 10-digit phone number"]
  },
  
  parentEmail: {
    type: String,
    required: false,
    default: ""
  },
  
  photo: { type: String, default: null },
  attendance: { type: String, default: "0%" },
  status: { 
    type: String, 
    enum: ['pending', 'approved', 'rejected'], 
    default: 'pending' 
  }
}, {
  timestamps: true
});

// ✅ SINGLE indexes (REMOVED duplicates)
studentSchema.index({ email: 1 });
studentSchema.index({ status: 1 });

// ✅ Virtual for photo URL
studentSchema.virtual('photoUrl').get(function() {
  return this.photo ? `/uploads/${this.photo}` : null;
});

// ✅ Pre-save auto-generate ID
studentSchema.pre('save', async function() {
  if (!this.studentId || !this.studentNumber) {
    const lastStudent = await this.constructor.findOne().sort({ studentNumber: -1 });
    const nextNumber = lastStudent ? lastStudent.studentNumber + 1 : 1;
    this.studentNumber = nextNumber;
    this.studentId = `S${nextNumber.toString().padStart(3, '0')}`;
  }
});

module.exports = mongoose.model("Student", studentSchema);