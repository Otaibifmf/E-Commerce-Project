// Admin: read the messages sent from the Contact page
const express = require("express");
const pool = require("../config/db");
const { requireAdmin } = require("../middleware/auth");

const router = express.Router();

// GET /admin/messages - every message, newest first
router.get("/admin/messages", requireAdmin, async function (req, res) {
  try {
    const [messages] = await pool.query(
      "SELECT id, name, email, message FROM contact_messages ORDER BY id DESC"
    );
    res.render("admin/messages", { title: "Messages", messages: messages });
  } catch (err) {
    console.log(err);
    res.status(500).render("500");
  }
});

module.exports = router;
