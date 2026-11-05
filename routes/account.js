// My Account page: edit profile and change password
const express = require("express");
const { body, validationResult } = require("express-validator");
const bcrypt = require("bcryptjs");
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

// Server-side rules for the profile form (same as register)
const profileRules = [
  body("name").trim().notEmpty().withMessage("Name is required"),
  body("phone").trim().matches(/^05[0-9]{8}$/).withMessage("Phone must look like 0512345678"),
  body("address").trim().notEmpty().withMessage("Address is required"),
];

// POST /account/profile - save name, phone and address
router.post("/account/profile", requireLogin, profileRules, async function (req, res) {
  try {
    const result = validationResult(req);

    if (result.array().length > 0) {
      // Show the page again with the errors and what the user typed
      const user = {
        name: req.body.name,
        email: req.session.user.email,
        phone: req.body.phone,
        address: req.body.address,
      };
      return res.render("account/index", { title: "My Account", user: user, errors: result.mapped() });
    }

    await pool.query("UPDATE users SET name = ?, phone = ?, address = ? WHERE id = ?", [
      req.body.name,
      req.body.phone,
      req.body.address,
      req.session.user.id,
    ]);

    // Keep the name in the header up to date
    req.session.user.name = req.body.name;
    req.session.flash = { type: "success", text: "Profile updated" };
    res.redirect("/account");
  } catch (err) {
    console.log(err);
    res.status(500).render("500");
  }
});

// Server-side rules for the change password form
const passwordRules = [
  body("newPassword").isLength({ min: 8 }).withMessage("New password must be at least 8 characters"),
  body("confirmPassword")
    .custom(function (value, { req }) {
      return value === req.body.newPassword;
    })
    .withMessage("Passwords do not match"),
];

// POST /account/password - change the password (needs the current one)
router.post("/account/password", requireLogin, passwordRules, async function (req, res) {
  try {
    const [rows] = await pool.query(
      "SELECT name, email, phone, address, password_hash FROM users WHERE id = ?",
      [req.session.user.id]
    );
    const user = rows[0];

    const result = validationResult(req);
    const errors = result.mapped();
    let hasErrors = result.array().length > 0;

    if (!bcrypt.compareSync(req.body.currentPassword, user.password_hash)) {
      errors.currentPassword = { msg: "Current password is wrong" };
      hasErrors = true;
    }

    if (hasErrors) {
      return res.render("account/index", { title: "My Account", user: user, errors: errors });
    }

    const newHash = bcrypt.hashSync(req.body.newPassword, 12);
    await pool.query("UPDATE users SET password_hash = ? WHERE id = ?", [newHash, req.session.user.id]);

    req.session.flash = { type: "success", text: "Password changed" };
    res.redirect("/account");
  } catch (err) {
    console.log(err);
    res.status(500).render("500");
  }
});

module.exports = router;
