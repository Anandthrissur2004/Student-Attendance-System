  const express = require("express");
  const router = express.Router();
  const Student = require("../models/Student");
  const multer = require("multer");
  const path = require("path");
  const fs = require("fs");

  // 📁 PRIMARY STORAGE: File_Photos
  const storage = multer.diskStorage({
    destination: "D:\\VS\\SMS with Face\\PROJECT\\File_Photos",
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
      const faceImagesPath = path.join("D:\\VS\\SMS with Face\\PROJECT\\Face\\images", filename);
      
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
      const lastStudent = await Student.findOne().sort({ studentNumber: -1 });
      const nextNumber = lastStudent ? lastStudent.studentNumber + 1 : 1;
      const nextId = "B" + nextNumber.toString().padStart(3, "0");

      const newStudent = new Student({
        studentId: nextId,
        studentNumber: nextNumber,
        name: req.body.name,
        admissionNo: req.body.admissionNo,
        course: req.body.course,
        semester: req.body.semester,
        mobile: req.body.mobile,
        email: req.body.email,
        parentPhone: req.body.parentPhone,
        parentEmail: req.body.parentEmail,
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
      const fullPath = req.file ? `D:\\VS\\SMS with Face\\PROJECT\\File_Photos\\${req.file.filename}` : null;

      res.status(201).json({
        message: "✅ Student registered successfully!",
        studentId: nextId,
        student: newStudent,
        photoUrl,
        fullPath,
        copyToFace: copySuccess ? "✅ Success" : "❌ Failed"
      });

    } catch (err) {
      console.error("Registration error:", err);
      res.status(500).json({ error: err.message });
    }
  });

  // ✅ PUT - Update Student Profile
  router.put("/email/:email", upload.single("photo"), async (req, res) => {
    try {
      const existingStudent = await Student.findOne({ email: req.params.email });
      if (!existingStudent) {
        return res.status(404).json({ error: "Student not found" });
      }

      const updateData = {
        name: req.body.name,
        admissionNo: req.body.admissionNo,
        course: req.body.course,
        semester: req.body.semester,
        mobile: req.body.mobile,
        parentPhone: req.body.parentPhone,
        parentEmail: req.body.parentEmail,
      };

      // If semester changed, mark as pending for admin approval
      if (existingStudent.semester !== req.body.semester) {
        updateData.status = "pending";
      }

      if (req.file) {
        updateData.photo = req.file.filename;
        copyToFaceImages(req.file.path, req.file.filename);
      }

      const student = await Student.findOneAndUpdate(
        { email: req.params.email },
        { $set: updateData },
        { new: true }
      );

      res.json({
        message: "✅ Profile updated successfully!",
        student: student
      });

    } catch (err) {
      console.error("Update error:", err);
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

  // 📊 Google Sheets Mapping
  const SHEET_CONFIG = {
    "BSc Computer Science": "1UR0Zw643YRMOd8VvXUx8pgrYtcpFI6Y3ycvGNApLUrs",
    "B.Com": "1v7BF_57vWOMl-FVd1Jqky5k20IyzEBWddOGnTOMofko",
    "BFA": "1O_G1mSjX0nUP6mUnbeodyj4-KQRFnMePWLsUn1SGt94"
  };

  // 🤖 Helper to notify Google Sheets
  // Note: student names are already managed in the attendance spreadsheet roster,
  // so we do not append names during approval.
  const notifyGoogleSheet = async (student) => {
    try {
      const spreadsheetId = SHEET_CONFIG[student.course];
      if (!spreadsheetId) {
        console.log(`⚠️ No spreadsheet configured for course: ${student.course}`);
        return;
      }

      console.log(`ℹ️ Skipping name copy for ${student.name} to Google Sheet: ${student.course}`);
      return;
    } catch (err) {
      console.error("❌ Failed to skip Google Sheet update:", err.message);
    }
  };

  // ✅ PUT - Approve Student
  router.put("/:id/approve", async (req, res) => {
    try {
      const student = await Student.findByIdAndUpdate(
        req.params.id,
        { status: "approved" },
        { new: true }
      );
      if (!student) return res.status(404).json({ error: "Student not found" });

      // 🚀 Update Google Sheet automatically
      await notifyGoogleSheet(student);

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
      const spreadsheetId = SHEET_CONFIG[student.course];
      if (!spreadsheetId) {
        console.log(`⚠️ No spreadsheet configured for course: ${student.course}`);
        return student.attendance || "0%";
      }

      // 1. Get Spreadsheet Metadata to find the correct sheet title
      const metaResponse = await fetch(
        `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}?fields=sheets.properties`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      const metaData = await metaResponse.json();
      
      // Search across all sheets dynamically
      const ranges = metaData.sheets.map(sheet => `'${sheet.properties.title}'!A3:L100`);
      const rangesQuery = ranges.map(r => `ranges=${encodeURIComponent(r)}`).join('&');

      console.log(`🔍 Fetching attendance for ${student.name} across ${ranges.length} sheets`);

      // 2. Fetch values from all resolved sheets
      const sheetResponse = await fetch(
        `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchGet?${rangesQuery}`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );

      const sheetData = await sheetResponse.json();
      const studentName = student.name.trim().toLowerCase();
      
      if (sheetData.valueRanges) {
        for (const valueRange of sheetData.valueRanges) {
          const rows = valueRange.values || [];
          for (const row of rows) {
            if (row[0] && row[0].trim().toLowerCase() === studentName) {
              const percentage = row[11]; // Column L is index 11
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
      return student.attendance || "0%";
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
      res.status(500).json({ error: "Failed to fetch attendance" });
    }
  });

  // Helper to sync all students attendance
  const syncAllStudentsAttendance = async () => {
    try {
      const accessToken = await getGoogleAccessToken();
      const students = await Student.find();
      const attendanceMap = new Map();

      await Promise.all(Object.entries(SHEET_CONFIG).map(async ([course, spreadsheetId]) => {
        try {
          const metaResponse = await fetch(
            `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}?fields=sheets.properties`,
            { headers: { Authorization: `Bearer ${accessToken}` } }
          );
          const metaData = await metaResponse.json();
          if (!metaData.sheets) return;

          const ranges = metaData.sheets.map(sheet => `'${sheet.properties.title}'!A3:L100`);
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
                const percentage = row[11] || "0%";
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
          path.join("D:\\VS\\SMS with Face\\PROJECT\\File_Photos", student.photo),
          path.join("D:\\VS\\SMS with Face\\PROJECT\\Face\\images", student.photo)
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

  // 🎥 Trigger Face Attendance Camera
  router.post("/mark-attendance", async (req, res) => {
    const { course } = req.body;
    if (!course) return res.status(400).json({ error: "Course is required" });

    const pythonPath = path.join(__dirname, "../../.venv/Scripts/python.exe"); // Adjust if using different venv
    const scriptPath = path.join(__dirname, "../../Face/camera1.py");

    console.log(`🎬 Starting Attendance Camera for: ${course}`);
    
    const { spawn } = require("child_process");
    const pythonProcess = spawn(pythonPath, [scriptPath, course]);

    pythonProcess.stdout.on("data", (data) => {
      console.log(`[Camera] ${data}`);
    });

    pythonProcess.stderr.on("data", (data) => {
      console.error(`[Camera Error] ${data}`);
    });

    pythonProcess.on("close", (code) => {
      console.log(`[Camera] Process exited with code ${code}`);
    });

    res.json({ message: `✅ Camera started for ${course}` });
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
      await Promise.all(Object.entries(SHEET_CONFIG).map(async ([course, spreadsheetId]) => {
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
