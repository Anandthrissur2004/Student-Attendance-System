const express = require("express");
const router = express.Router();
const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

//Register
router.post("/register", async (req, res) => {
  try {
    const { name, email, password, faceData } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        message: "Please fill all required fields"
      });
    }

    const lowerEmail = email.toLowerCase();

    const userExists = await User.findOne({ email: lowerEmail });

    if (userExists) {
      return res.status(400).json({
        message: "Email already registered"
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const isAdmin = lowerEmail === "admin@gmail.com";

    const user = new User({
      name,
      email: lowerEmail,
      password: hashedPassword,
      role: isAdmin ? "admin" : "student",
      faceData: faceData || []
    });

    await user.save();

    res.status(201).json({
      message: "Registration successful"
    });

  } catch (err) {
    console.log(err); // VERY IMPORTANT
    res.status(500).json({
      message: err.message
    });
  }
});

router.post("/reset-password", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "Email and new password are required"
      });
    }

    const user = await User.findOne({
      email: email.toLowerCase()
    });

    if (!user) {
      return res.status(404).json({
        message: "User not found"
      });
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Update password
    user.password = hashedPassword;
    await user.save();

    res.json({
      message: "Password reset successful"
    });

  } catch (err) {
    res.status(500).json({
      message: err.message
    });
  }
});

// 🔹 LOGIN
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    // ✅ lowercase email
    const user = await User.findOne({ email: email.toLowerCase() });

    if (!user) {
      return res.status(400).json({ message: "Invalid email or password" });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: "Invalid password" });
    }

    const token = jwt.sign(
      { id: user._id, role: user.role },
      "secret123", // ⚠️ later move to .env
      { expiresIn: "1d" }
    );

    res.json({
      message: "Login successful",
      token,
      user: {
        name: user.name,
        email: user.email,
        role: user.role 
      }
    });

    // Manage system users
    router.get("/users", async (req, res) => {
      try {
        const users = await User.find().select("-password").sort({ createdAt: -1 });
        res.json(users);
      } catch (err) {
        res.status(500).json({ message: err.message });
      }
    });

    router.post("/users", async (req, res) => {
      try {
        const { name, email, password, role = "student", department = "", subject = "" } = req.body;
        if (!name || !email || !password) {
          return res.status(400).json({ message: "Name, email and password are required" });
        }
        if (!["admin", "teacher", "student"].includes(role)) {
          return res.status(400).json({ message: "Invalid role" });
        }

        const lowerEmail = email.toLowerCase();
        if (await User.findOne({ email: lowerEmail })) {
          return res.status(400).json({ message: "Email already registered" });
        }

        const user = await User.create({
          name,
          email: lowerEmail,
          password: await bcrypt.hash(password, 10),
          role,
          department,
          subject
        });
        const safeUser = user.toObject();
        delete safeUser.password;
        res.status(201).json(safeUser);
      } catch (err) {
        res.status(500).json({ message: err.message });
      }
    });

    router.put("/users/:id", async (req, res) => {
      try {
        const { name, email, role, department, subject, password } = req.body;
        const updates = {};
        if (name !== undefined) updates.name = name;
        if (email !== undefined) updates.email = email.toLowerCase();
        if (role !== undefined) {
          if (!["admin", "teacher", "student"].includes(role)) {
            return res.status(400).json({ message: "Invalid role" });
          }
          updates.role = role;
        }
        if (department !== undefined) updates.department = department;
        if (subject !== undefined) updates.subject = subject;
        if (password) updates.password = await bcrypt.hash(password, 10);

        const user = await User.findByIdAndUpdate(req.params.id, updates, {
          new: true,
          runValidators: true
        }).select("-password");
        if (!user) return res.status(404).json({ message: "User not found" });
        res.json(user);
      } catch (err) {
        res.status(500).json({ message: err.message });
      }
    });

    router.delete("/users/:id", async (req, res) => {
      try {
        const user = await User.findByIdAndDelete(req.params.id);
        if (!user) return res.status(404).json({ message: "User not found" });
        res.json({ message: "User deleted successfully" });
      } catch (err) {
        res.status(500).json({ message: err.message });
      }
    });

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Check if email exists
router.get("/check-email/:email", async (req, res) => {
  try {
    const user = await User.findOne({ email: req.params.email.toLowerCase() });
    res.json({ exists: !!user });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;