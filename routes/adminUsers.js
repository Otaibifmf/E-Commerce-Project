// Admin: list users and change their role
const express = require("express");
const pool = require("../config/db");
const { requireAdmin } = require("../middleware/auth");

const router = express.Router();

// GET /admin/users - every user, without the password hash
router.get("/admin/users", requireAdmin, async function (req, res) {
  try {
    const [users] = await pool.query(
      "SELECT id, name, email, phone, role FROM users ORDER BY name"
    );
    res.render("admin/users", { title: "Manage users", users: users });
  } catch (err) {
    console.log(err);
    res.status(500).render("500");
  }
});

module.exports = router;
