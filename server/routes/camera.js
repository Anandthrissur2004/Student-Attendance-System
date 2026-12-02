const express = require("express");
const router = express.Router();
const { spawn, exec } = require("child_process");
const path = require("path");
const { COURSE_CODES, getCourse } = require("../config/courses");

let cameraProcess = null;
let cameraCourse = null;

router.post("/start", (req, res) => {
  if (cameraProcess) {
    return res.status(400).json({ error: "AI camera is already running." });
  }

  const course = req.body && req.body.course;
  if (!getCourse(course)) {
    return res.status(400).json({ error: `Select a valid course (${COURSE_CODES.join(", ")}).` });
  }

  // Dynamic paths based on project root
  const projectRoot = path.join(__dirname, "..", "..");
  const pythonExecutable = path.join(projectRoot, ".venv", "Scripts", "python.exe");
  const scriptPath = path.join(projectRoot, "Face", "camera1.py");
  const cwd = path.join(projectRoot, "Face");

  console.log(`Starting AI camera for course: ${course}`);
  console.log(`Executing: ${pythonExecutable} ${scriptPath} in CWD: ${cwd}`);

  // Spawn the python process
  cameraProcess = spawn(pythonExecutable, [scriptPath, course], {
    cwd: cwd,
    env: {
      ...process.env,
      PYTHONIOENCODING: "utf-8"
    }
  });

  cameraProcess.stdout.on("data", (data) => {
    console.log(`[Python Camera stdout]: ${data.toString()}`);
  });

  cameraProcess.stderr.on("data", (data) => {
    console.error(`[Python Camera stderr]: ${data.toString()}`);
  });

  cameraProcess.on("close", (code) => {
    console.log(`Python Camera process exited with code ${code}`);
    cameraProcess = null;
    cameraCourse = null;
  });

  cameraProcess.on("error", (err) => {
    console.error(`Failed to start camera process: ${err}`);
    cameraProcess = null;
    cameraCourse = null;
  });

  cameraCourse = course;
  return res.json({ message: "AI Camera started successfully", course });
});

router.post("/stop", (req, res) => {
  if (!cameraProcess) {
    return res.status(400).json({ error: "AI camera is not running." });
  }

  console.log("Stopping AI camera...");
  
  try {
    // On Windows, taskkill ensures the process tree is cleanly terminated
    exec(`taskkill /pid ${cameraProcess.pid} /f /t`, (err) => {
      if (err) {
        console.error("Failed to kill process tree with taskkill, trying fallback:", err);
        cameraProcess.kill();
      }
      cameraProcess = null;
      cameraCourse = null;
      return res.json({ message: "AI Camera stopped successfully" });
    });
  } catch (err) {
    console.error("Error in stopping camera:", err);
    return res.status(500).json({ error: `Error stopping camera: ${err.message}` });
  }
});

router.get("/status", (req, res) => {
  return res.json({ running: cameraProcess !== null, course: cameraCourse });
});

module.exports = router;
