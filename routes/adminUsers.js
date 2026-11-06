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

// POST /admin/users/:id/role - make a user an admin, or an admin a normal user
router.post("/admin/users/:id/role", requireAdmin, async function (req, res) {
  try {
    // An admin can't change their own role, so the store always keeps an admin
    if (Number(req.params.id) === req.session.user.id) {
      req.session.flash = { type: "error", text: "You can't change your own role" };
      return res.redirect("/admin/users");
    }

    // Only the two roles in the users table are allowed
    if (req.body.role !== "user" && req.body.role !== "admin") {
      req.session.flash = { type: "error", text: "Unknown role" };
      return res.redirect("/admin/users");
    }

    const [saved] = await pool.query("UPDATE users SET role = ? WHERE id = ?", [
      req.body.role,
      req.params.id,
    ]);
    // No row changed means there is no user with this id
    if (saved.affectedRows === 0) {
      return res.status(404).render("404");
    }

    req.session.flash = { type: "success", text: "Role changed" };
    res.redirect("/admin/users");
  } catch (err) {
    console.log(err);
    res.status(500).render("500");
  }
});

module.exports = router;
