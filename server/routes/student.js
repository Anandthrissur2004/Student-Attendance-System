  const express = require("express");
  const router = express.Router();
  const Student = require("../models/Student");
  const multer = require("multer");
  const path = require("path");
  const fs = require("fs");
  const { COURSE_CODES, COURSE_SHEETS } = require("../config/courses");

  const FILE_PHOTOS_DIR = path.join(__dirname, "../../File_Photos");
  const FACE_IMAGES_DIR = path.join(__dirname, "../../Face/images");
  const VALID_SEMESTERS = ["1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th", "9th", "10th"];

  const removeFileIfExists = (filePath) => {
    if (filePath && fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  };

  // ✅ Shared Student Field Validator (Frontend & Backend parity)
  const validateStudentFields = async (payload, { requireEmail = true, currentEmail = null, checkDuplicates = true } = {}) => {
    const errors = {};
    const name = String(payload.name || "").trim();
    const email = String(payload.email || "").trim().toLowerCase();
    const admissionNo = String(payload.admissionNo || "").trim().toUpperCase();
    const course = String(payload.course || "").trim();
    const semester = String(payload.semester || "").trim();
    const mobile = String(payload.mobile || "").trim();
    const parentPhone = String(payload.parentPhone || "").trim();

    if (!name) {
      errors.name = "Full name is required.";
    } else if (!/^[A-Za-z][A-Za-z\s.'-]{2,99}$/.test(name)) {
      errors.name = "Full name must be 3-100 characters and start with a letter.";
    }

    if (requireEmail || email) {
      if (!email) {
        errors.email = "Email is required.";
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        errors.email = "Please enter a valid email address.";
      }
    }

    if (!admissionNo) {
      errors.rollNumber = "Roll number is required.";
    } else if (!/^[A-Za-z0-9/-]{2,30}$/.test(admissionNo)) {
      errors.rollNumber = "Roll number must be 2-30 alphanumeric characters (letters, numbers, -, /).";
    }

    if (!COURSE_CODES.includes(course)) {
      errors.course = `Please select a valid course (${COURSE_CODES.join(", ")}).`;
    }

    if (!VALID_SEMESTERS.includes(semester)) {
      errors.semester = "Please select a valid semester (1st - 10th).";
    }

    if (!/^\d{10}$/.test(mobile)) {
      errors.studentPhone = "Phone number must be exactly 10 digits.";
    }

    if (!/^\d{10}$/.test(parentPhone)) {
      errors.parentPhone = "Parent phone number must be exactly 10 digits.";
    }

    if (checkDuplicates) {
      if (!errors.rollNumber && admissionNo) {
        const existingRoll = await Student.findOne({ admissionNo });
        if (existingRoll && (!currentEmail || existingRoll.email.toLowerCase() !== currentEmail.toLowerCase())) {
          errors.rollNumber = "This roll number is already registered.";
        }
      }
      if (requireEmail && !errors.email && email) {
        const existingEmail = await Student.findOne({ email });
        if (existingEmail && (!currentEmail || existingEmail.email.toLowerCase() !== currentEmail.toLowerCase())) {
          errors.email = "A student profile already exists for this email.";
        }
      }
    }

    return {
      valid: Object.keys(errors).length === 0,
      errors,
      normalized: { name, email, admissionNo, course, semester, mobile, parentPhone }
    };
  };

  // 📁 PRIMARY STORAGE: File_Photos
  const storage = multer.diskStorage({
    destination: (req, file, cb) => {
      if (!fs.existsSync(FILE_PHOTOS_DIR)) {
        fs.mkdirSync(FILE_PHOTOS_DIR, { recursive: true });
      }
      cb(null, FILE_PHOTOS_DIR);
    },
    filename: (req, file, cb) => {
      // Use student name from form if available, fallback to original filename
      const studentName = req.body.name || path.parse(file.originalname).name;
      const extension = path.extname(file.originalname);
      
      // Clean name: remove characters that are invalid in filenames
      const cleanName = studentName.replace(/[\\/:*?"<>|]/g, "").trim();
      
      cb(null, `${cleanName}${extension}`);
    }
  });

  const upload = multer({  
    storage,
    limits: { fileSize: 2 * 1024 * 1024 }, // 2MB
    fileFilter: (req, file, cb) => {
      if (file.mimetype.startsWith('image/')) {
        cb(null, true);
      } else {
        cb(new Error('Only image files are allowed!'), false);
      }
    }
  });

  // 🔄 Copy file to Face/images folder
  const copyToFaceImages = (sourcePath, filename) => {
    try {
      const faceImagesPath = path.join(FACE_IMAGES_DIR, filename);
      
      // Create directory if doesn't exist
      const faceDir = path.dirname(faceImagesPath);
      if (!fs.existsSync(faceDir)) {
        fs.mkdirSync(faceDir, { recursive: true });
      }
      
      fs.copyFileSync(sourcePath, faceImagesPath);
      console.log(`✅ Copied: File_Photos/${filename} → Face/images/${filename}`);
      return true;
    } catch (error) {
      console.error("❌ Copy failed:", error.message);
      return false;
    }
  };

  // ✅ POST - Validate Student Input Fields (returns valid: true/false)
  router.post("/validate", async (req, res) => {
    try {
      const {
        field,
        name,
        email,
        admissionNo,
        course,
        semester,
        mobile,
        parentPhone,
        isEdit = false,
        currentEmail = null
      } = req.body;

      const result = await validateStudentFields(
        { name, email, admissionNo, course, semester, mobile, parentPhone },
        {
          requireEmail: !isEdit,
          currentEmail: isEdit ? currentEmail : null,
          checkDuplicates: true
        }
      );

      if (field) {
        const fieldError = result.errors[field] || null;
        return res.json({
          valid: !fieldError,
          error: fieldError,
          errors: fieldError ? { [field]: fieldError } : {}
        });
      }

      return res.json({
        valid: result.valid,
        errors: result.errors
      });
    } catch (err) {
      console.error("Validation error:", err);
      res.status(500).json({ valid: false, error: "Validation service failed" });
    }
  });

  // ✅ GET - Next Student ID
  router.get("/next-id", async (req, res) => {
    try {
      const lastStudent = await Student.findOne().sort({ studentNumber: -1 });
      const nextNumber = lastStudent ? lastStudent.studentNumber + 1 : 1;
      const nextId = "B" + nextNumber.toString().padStart(3, "0");
      res.json({ studentId: nextId, nextNumber });
    } catch (err) {
      res.status(500).json({ error: "Failed to generate next ID" });
    }
  });

  // ✅ POST - Register New Student
  router.post("/", upload.single("photo"), async (req, res) => {
    try {
      const validation = await validateStudentFields(req.body, {
        requireEmail: true,
        checkDuplicates: true
      });

      if (!validation.valid) {
        removeFileIfExists(req.file?.path);
        const firstError = Object.values(validation.errors)[0];
        return res.status(400).json({ error: firstError, fieldErrors: validation.errors });
      }

      const lastStudent = await Student.findOne().sort({ studentNumber: -1 });
      const nextNumber = lastStudent ? lastStudent.studentNumber + 1 : 1;
      const nextId = "B" + nextNumber.toString().padStart(3, "0");

      const newStudent = new Student({
        studentId: nextId,
        studentNumber: nextNumber,
        name: validation.normalized.name,
        admissionNo: validation.normalized.admissionNo,
        course: validation.normalized.course,
        semester: validation.normalized.semester,
        mobile: validation.normalized.mobile,
        email: validation.normalized.email,
        parentPhone: validation.normalized.parentPhone,
        photo: req.file ? req.file.filename : null,
        status: "pending"
      });

      await newStudent.save();

      // ✅ COPY TO FACE/IMAGES
      let copySuccess = true;
      if (req.file) {
        copySuccess = copyToFaceImages(req.file.path, req.file.filename);
      }

      const photoUrl = req.file ? `http://localhost:5000/uploads/${req.file.filename}` : null;
      const fullPath = req.file ? path.join(FILE_PHOTOS_DIR, req.file.filename) : null;

      res.status(201).json({
        message: "✅ Student registered successfully!",
        studentId: nextId,
        student: newStudent,
        photoUrl,
        fullPath,
        copyToFace: copySuccess ? "✅ Success" : "❌ Failed"
      });

    } catch (err) {
      removeFileIfExists(req.file?.path);
      console.error("Registration error:", err);
      if (err.code === 11000) {
        return res.status(400).json({ error: "Roll number or student ID is already registered." });
      }
      res.status(500).json({ error: err.message });
    }
  });

  // ✅ PUT - Update Student Profile
  router.put("/email/:email", upload.single("photo"), async (req, res) => {
    try {
      const existingStudent = await Student.findOne({ email: req.params.email.toLowerCase() });
      if (!existingStudent) {
        removeFileIfExists(req.file?.path);
        return res.status(404).json({ error: "Student not found" });
      }

      const validation = await validateStudentFields(req.body, {
        requireEmail: false,
        currentEmail: existingStudent.email,
        checkDuplicates: true
      });

      if (!validation.valid) {
        removeFileIfExists(req.file?.path);
        const firstError = Object.values(validation.errors)[0];
        return res.status(400).json({ error: firstError, fieldErrors: validation.errors });
      }

      const updateData = {
        name: validation.normalized.name,
        admissionNo: validation.normalized.admissionNo,
        course: validation.normalized.course,
        semester: validation.normalized.semester,
        mobile: validation.normalized.mobile,
        parentPhone: validation.normalized.parentPhone
      };

      // If semester changed, mark as pending for admin approval
      if (existingStudent.semester !== validation.normalized.semester) {
        updateData.status = "pending";
      }

      if (req.file) {
        updateData.photo = req.file.filename;
        copyToFaceImages(req.file.path, req.file.filename);
      }

      const student = await Student.findOneAndUpdate(
        { email: existingStudent.email },
        { $set: updateData },
        { new: true, runValidators: true }
      );

      res.json({
        message: "✅ Profile updated successfully!",
        student: student
      });

    } catch (err) {
      removeFileIfExists(req.file?.path);
      console.error("Update error:", err);
      if (err.code === 11000) {
        return res.status(400).json({ error: "This roll number is already registered." });
      }
      res.status(500).json({ error: err.message });
    }
  });

  // ✅ GET - All students
  router.get("/", async (req, res) => {
    try {
      const students = await Student.find().sort({ studentNumber: -1 });
      res.json(students);
    } catch (err) {
      res.status(500).json({ error: "Failed to fetch students" });
    }
  });

  // ✅ GET - Student by email
  router.get("/email/:email", async (req, res) => {
    try {
      const student = await Student.findOne({ email: req.params.email });
      if (!student) return res.status(404).json({ error: "Student not found" });
      res.json(student);
    } catch (err) {
      res.status(500).json({ error: "Failed to fetch student" });
    }
  });

  // ✅ PUT - Approve Student
  router.put("/:id/approve", async (req, res) => {
    try {
      const student = await Student.findByIdAndUpdate(
        req.params.id,
        { status: "approved" },
        { new: true }
      );
      if (!student) return res.status(404).json({ error: "Student not found" });

      res.json({ message: "✅ Student approved successfully!", student });
    } catch (err) {
      console.error("Approval error:", err);
      res.status(500).json({ error: "Failed to approve student" });
    }
  });


  // 🤖 Helper to get valid Google Access Token
  const getGoogleAccessToken = async () => {
    const tokenPath = path.join(__dirname, "../../Face/token.json");
    if (!fs.existsSync(tokenPath)) {
      throw new Error("token.json not found");
    }

    const tokenData = JSON.parse(fs.readFileSync(tokenPath, "utf-8"));
    let accessToken = tokenData.token;

    const now = new Date();
    const expiry = new Date(tokenData.expiry);
    if (now >= expiry) {
      console.log("🔄 Refreshing Google access token...");
      const refreshResponse = await fetch("https://oauth2.googleapis.com/token", {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          client_id: tokenData.client_id,
          client_secret: tokenData.client_secret,
          refresh_token: tokenData.refresh_token,
          grant_type: "refresh_token"
        })
      });
      const refreshData = await refreshResponse.json();
      if (!refreshData.access_token) throw new Error("Failed to refresh token");
      
      accessToken = refreshData.access_token;
      tokenData.token = accessToken;
      tokenData.expiry = new Date(Date.now() + refreshData.expires_in * 1000).toISOString();
      fs.writeFileSync(tokenPath, JSON.stringify(tokenData, null, 2));
    }
    return accessToken;
  };

  // 📊 Get Attendance from Google Sheet
  const getAttendanceFromSheet = async (student) => {
    try {
      const accessToken = await getGoogleAccessToken();
      const spreadsheetId = COURSE_SHEETS[student.course];
      if (!spreadsheetId) {
        throw new Error(`No attendance spreadsheet configured for course: ${student.course}`);
      }

      // 1. Get Spreadsheet Metadata to find the correct sheet title
      const metaResponse = await fetch(
        `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}?fields=sheets.properties`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      const metaData = await metaResponse.json();
      if (!metaResponse.ok || !Array.isArray(metaData.sheets)) {
        throw new Error(metaData.error?.message || "Failed to read attendance spreadsheet metadata");
      }
      
      // Search across all sheets dynamically
      const ranges = metaData.sheets.map(sheet => `'${sheet.properties.title}'!A3:J100`);
      if (ranges.length === 0) {
        throw new Error(`No attendance tabs found for course: ${student.course}`);
      }
      const rangesQuery = ranges.map(r => `ranges=${encodeURIComponent(r)}`).join('&');

      console.log(`🔍 Fetching attendance for ${student.name} across ${ranges.length} sheets`);

      // 2. Fetch values from all resolved sheets
      const sheetResponse = await fetch(
        `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchGet?${rangesQuery}`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );

      const sheetData = await sheetResponse.json();
      if (!sheetResponse.ok) {
        throw new Error(sheetData.error?.message || "Failed to read attendance spreadsheet values");
      }
      const studentName = student.name.trim().toLowerCase();
      
      if (sheetData.valueRanges) {
        for (const valueRange of sheetData.valueRanges) {
          const rows = valueRange.values || [];
          for (const row of rows) {
            if (row[0] && row[0].trim().toLowerCase() === studentName) {
              const percentage = row[9]; // Column J is index 9
              console.log(`✅ Found student ${student.name} in sheet ${valueRange.range}. Percentage: ${percentage}`);
              if (percentage) {
                return percentage;
              }
            }
          }
        }
      }

      console.log(`❌ Student "${studentName}" not found in any sheet rows`);
      return student.attendance || "0%";
    } catch (err) {
      console.error("❌ Failed to fetch attendance from sheet:", err.message);
      throw err;
    }
  };

  // ✅ GET - Fetch and sync attendance
  router.get("/attendance/:email", async (req, res) => {
    try {
      const student = await Student.findOne({ email: req.params.email });
      if (!student) return res.status(404).json({ error: "Student not found" });

      const newAttendance = await getAttendanceFromSheet(student);
      
      if (newAttendance !== student.attendance) {
        student.attendance = newAttendance;
        await student.save();
      }

      res.json({ attendance: student.attendance });
    } catch (err) {
      console.error("Attendance fetch error:", err);
      res.status(500).json({ error: "Failed to refresh attendance from Google Sheets" });
    }
  });

  // Helper to sync all students attendance
  const syncAllStudentsAttendance = async () => {
    try {
      const accessToken = await getGoogleAccessToken();
      const students = await Student.find();
      const attendanceMap = new Map();

      await Promise.all(Object.entries(COURSE_SHEETS).map(async ([course, spreadsheetId]) => {
        try {
          const metaResponse = await fetch(
            `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}?fields=sheets.properties`,
            { headers: { Authorization: `Bearer ${accessToken}` } }
          );
          const metaData = await metaResponse.json();
          if (!metaData.sheets) return;

          const ranges = metaData.sheets.map(sheet => `'${sheet.properties.title}'!A3:J100`);
          const rangesQuery = ranges.map(r => `ranges=${encodeURIComponent(r)}`).join('&');

          const sheetResponse = await fetch(
            `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchGet?${rangesQuery}`,
            { headers: { Authorization: `Bearer ${accessToken}` } }
          );
          const sheetData = await sheetResponse.json();
          if (!sheetData.valueRanges) return;

          for (const valueRange of sheetData.valueRanges) {
            const rows = valueRange.values || [];
            for (const row of rows) {
              if (row[0] && row[0].trim()) {
                const nameKey = `${course}|${row[0].trim().toLowerCase()}`;
                const percentage = row[9] || "0%";
                attendanceMap.set(nameKey, percentage);
              }
            }
          }
        } catch (innerErr) {
          console.error(`Error batch syncing course ${course}:`, innerErr.message);
        }
      }));

      const bulkOps = [];
      const updatedStudents = [];

      for (const student of students) {
        const nameKey = `${student.course}|${student.name.trim().toLowerCase()}`;
        const sheetAttendance = attendanceMap.get(nameKey);
        
        let finalAttendance = student.attendance || "0%";
        if (sheetAttendance && sheetAttendance !== student.attendance) {
          finalAttendance = sheetAttendance;
          bulkOps.push({
            updateOne: {
              filter: { _id: student._id },
              update: { $set: { attendance: sheetAttendance } }
            }
          });
        }
        
        const updatedStudent = student.toObject();
        updatedStudent.attendance = finalAttendance;
        updatedStudents.push(updatedStudent);
      }

      if (bulkOps.length > 0) {
        await Student.bulkWrite(bulkOps);
        console.log(`✅ Bulk synced ${bulkOps.length} students attendance updates in MongoDB.`);
      }

      return updatedStudents;
    } catch (err) {
      console.error("❌ Failed to sync all students attendance:", err.message);
      throw err;
    }
  };

  // ✅ POST - Sync all students attendance with Google Sheets
  router.post("/sync-attendance", async (req, res) => {
    try {
      const updatedStudents = await syncAllStudentsAttendance();
      res.json({ message: "✅ Attendance sync complete", students: updatedStudents });
    } catch (err) {
      res.status(500).json({ error: "Failed to sync attendance from spreadsheet" });
    }
  });

  // ✅ DELETE - Remove/Reject Student
  router.delete("/:id", async (req, res) => {
    try {
      const student = await Student.findByIdAndDelete(req.params.id);
      if (!student) return res.status(404).json({ error: "Student not found" });
      
      // Optional: Delete photo files
      if (student.photo) {
        const paths = [
          path.join(FILE_PHOTOS_DIR, student.photo),
          path.join(FACE_IMAGES_DIR, student.photo)
        ];
        paths.forEach(p => {
          if (fs.existsSync(p)) fs.unlinkSync(p);
        });
      }

      res.json({ message: "✅ Student removed successfully!" });
    } catch (err) {
      res.status(500).json({ error: "Failed to delete student" });
    }
  });

  // ✅ GET - Today's Attendance count across all spreadsheets
  router.get("/today-attendance/count", async (req, res) => {
    try {
      const accessToken = await getGoogleAccessToken();
      
      const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      const today = new Date();
      const dd = String(today.getDate()).padStart(2, '0');
      const mmm = months[today.getMonth()];
      const yyyy = today.getFullYear();
      const todayDateStr = `${dd}-${mmm}-${yyyy}`;

      let totalPresentToday = 0;

      // Run spreadsheet fetching in parallel
      await Promise.all(Object.entries(COURSE_SHEETS).map(async ([course, spreadsheetId]) => {
        try {
          // 1. Get sheet titles
          const metaResponse = await fetch(
            `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}?fields=sheets.properties`,
            { headers: { Authorization: `Bearer ${accessToken}` } }
          );
          const metaData = await metaResponse.json();
          if (!metaData.sheets) return;

          const sheetTitles = metaData.sheets.map(s => s.properties.title);
          
          // 2. Batch get data for all sheets (headers + student rows: A2:Z100)
          const ranges = sheetTitles.map(title => `'${title}'!A2:Z100`);
          const rangesQuery = ranges.map(r => `ranges=${encodeURIComponent(r)}`).join('&');

          const sheetResponse = await fetch(
            `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchGet?${rangesQuery}`,
            { headers: { Authorization: `Bearer ${accessToken}` } }
          );
          const sheetData = await sheetResponse.json();
          if (!sheetData.valueRanges) return;

          // 3. For each sheet, find the column index for today's date
          for (const valueRange of sheetData.valueRanges) {
            const rows = valueRange.values || [];
            if (rows.length < 2) continue; // Needs at least header row (row 2) + student rows

            const headerRow = rows[0]; // Row 2 of sheet
            let todayColIdx = -1;
            for (let i = 1; i < headerRow.length; i++) {
              if (String(headerRow[i]).trim().toLowerCase() === todayDateStr.toLowerCase()) {
                todayColIdx = i;
                break;
              }
            }

            if (todayColIdx !== -1) {
              // Count present / late students in today's column (skip header row)
              for (let r = 1; r < rows.length; r++) {
                const row = rows[r];
                if (row[0] && row[0].trim()) { // Must be a valid student name row
                  const status = row[todayColIdx] ? String(row[todayColIdx]).trim().toLowerCase() : "";
                  if (status.startsWith("present") || status.startsWith("late")) {
                    totalPresentToday++;
                  }
                }
              }
            }
          }
        } catch (innerErr) {
          console.error(`Error fetching today's attendance for course ${course}:`, innerErr.message);
        }
      }));

      res.json({ count: totalPresentToday });
    } catch (err) {
      console.error("Failed to get today's attendance count:", err.message);
      res.status(500).json({ error: "Failed to fetch today's attendance" });
    }
  });

  module.exports = router;
