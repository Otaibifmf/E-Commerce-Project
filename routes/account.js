// My Account page: edit profile and change password
const express = require("express");
const pool = require("../config/db");
const { requireLogin } = require("../middleware/auth");

const router = express.Router();

// GET /account - show the logged-in user's details
router.get("/account", requireLogin, async function (req, res) {
  try {
    const [rows] = await pool.query(
      "SELECT name, email, phone, address FROM users WHERE id = ?",
      [req.session.user.id]
    );
    res.render("account/index", { title: "My Account", user: rows[0], errors: {} });
  } catch (err) {
    console.log(err);
    res.status(500).render("500");
  }
});

module.exports = router;
