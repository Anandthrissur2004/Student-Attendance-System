const express = require("express");
const router = express.Router();
const Feedback = require("../models/Feedback");

// @route   POST api/feedback
// @desc    Submit a feedback/contact message
router.post("/", async (req, res) => {
  try {
    const { name, email, subject, message } = req.body;
    
    const newFeedback = new Feedback({
      name,
      email,
      subject,
      message
    });

    await newFeedback.save();
    res.status(201).json({ message: "Feedback submitted successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

// @route   GET api/feedback
// @desc    Get all feedback messages (Admin only)
router.get("/", async (req, res) => {
  try {
    const feedbacks = await Feedback.find().sort({ date: -1 });
    res.json(feedbacks);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

// @route   DELETE api/feedback/:id
// @desc    Delete a feedback message
router.delete("/:id", async (req, res) => {
  try {
    await Feedback.findByIdAndDelete(req.params.id);
    res.json({ message: "Feedback deleted successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

// @route   PUT api/feedback/:id/reply
// @desc    Reply to a feedback message
router.put("/:id/reply", async (req, res) => {
  try {
    const feedback = await Feedback.findByIdAndUpdate(
      req.params.id,
      { adminReply: req.body.reply },
      { new: true }
    );
    res.json({ message: "Reply saved successfully", feedback });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

// @route   GET api/feedback/email/:email
// @desc    Get feedbacks for a specific student
router.get("/email/:email", async (req, res) => {
  try {
    const feedbacks = await Feedback.find({ email: req.params.email }).sort({ date: -1 });
    res.json(feedbacks);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

module.exports = router;
