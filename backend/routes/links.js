const express = require("express");
const Link = require("../models/Link");
const auth = require("../middleware/authMiddleware");

const router = express.Router();

// GET all links for logged-in user
router.get("/", auth, async (req, res) => {
  try {
    const links = await Link.find({ userId: req.user.id })
      .sort({ createdAt: -1 });
    res.json(links);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

// ADD new link
router.post("/", auth, async (req, res) => {
  try {
    const { url, title, note, tags } = req.body;

    if (!url) {
      return res.status(400).json({ message: "URL is required" });
    }

    const newLink = await Link.create({
      userId: req.user.id,
      url,
      title,
      note,
      tags
    });

    res.json(newLink);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

// DELETE link
router.delete("/:id", auth, async (req, res) => {
  try {
    await Link.deleteOne({
      _id: req.params.id,
      userId: req.user.id
    });

    res.json({ message: "Link deleted" });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;
