const express = require("express");
const dotenv = require("dotenv");
const cors = require("cors");
const multer = require("multer");
const connectDB = require("./db/db");
const studentRoutes = require("./routes/student");


dotenv.config();
connectDB();

const app = express();

app.use(cors());
app.use(express.json());

// Routes
app.use("/api/auth", require("./routes/auth"));
app.use("/api/students", studentRoutes);
app.use("/api/reports", require("./routes/report"));
app.use("/api/camera", require("./routes/camera"));

console.log("Initializing Feedback Route...");
app.use("/api/feedback", require("./routes/feedback"));

// Static files
app.use("/uploads", express.static("D:\\VS\\SMS with Face\\PROJECT\\Face\\images"));

// Multer error handler for file uploads
app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") {
      return res.status(400).json({ error: "Passport photo must be 2MB or smaller." });
    }
    return res.status(400).json({ error: err.message });
  }
  if (err) {
    return res.status(500).json({ error: err.message || "Server error" });
  }
  next();
});

app.get("/", (req, res) => {
  res.send("API Running...");
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});