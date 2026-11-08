// Register, login and logout pages
const express = require("express");
const { body, validationResult } = require("express-validator");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const rateLimit = require("express-rate-limit");
const pool = require("../config/db");

const router = express.Router();

// GET /register - show the sign-up form
router.get("/register", function (req, res) {
  // Already logged in? No need to register again.
  if (req.session.user) {
    return res.redirect("/");
  }
  res.render("auth/register", { title: "Create account", old: {}, errors: {} });
});

// Server-side rules for the register form (express-validator)
const registerRules = [
  body("name").trim().notEmpty().withMessage("Name is required"),
  body("email").trim().isEmail().withMessage("Enter a valid email"),
  body("password").isLength({ min: 8 }).withMessage("Password must be at least 8 characters"),
  body("confirmPassword")
    .custom(function (value, { req }) {
      return value === req.body.password;
    })
    .withMessage("Passwords do not match"),
  body("phone").trim().matches(/^05[0-9]{8}$/).withMessage("Phone must look like 0512345678"),
  body("address").trim().notEmpty().withMessage("Address is required"),
];

// POST /register - check the form, then create the account
router.post("/register", registerRules, async function (req, res) {
  try {
    const result = validationResult(req);
    const errors = result.mapped();
    let hasErrors = result.array().length > 0;

    // The email must not belong to another account
    const [rows] = await pool.query("SELECT id FROM users WHERE email = ?", [req.body.email]);
    if (rows.length > 0) {
      errors.email = { msg: "This email is already registered" };
      hasErrors = true;
    }

    if (hasErrors) {
      // Show the form again with one error per field and what the user typed
      return res.render("auth/register", {
        title: "Create account",
        old: req.body,
        errors: errors,
      });
    }

    // Never store the plain password, only its bcrypt hash (Ch 12.12)
    const passwordHash = bcrypt.hashSync(req.body.password, 12);

    await pool.query(
      "INSERT INTO users (name, email, password_hash, phone, address) VALUES (?, ?, ?, ?, ?)",
      [req.body.name, req.body.email, passwordHash, req.body.phone, req.body.address]
    );

    req.session.flash = { type: "success", text: "Account created, please log in" };
    res.redirect("/login");
  } catch (err) {
    console.log(err);
    res.status(500).render("500");
  }
});

// GET /login - show the login form
router.get("/login", function (req, res) {
  if (req.session.user) {
    return res.redirect("/");
  }
  res.render("auth/login", { title: "Log in", email: "" });
});

// Rate limit: max 5 login attempts per 15 minutes from the same computer,
// so nobody can guess passwords over and over (brute force)
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  handler: function (req, res) {
    res.status(429).render("auth/login", {
      title: "Log in",
      email: req.body.email,
      error: ["Too many login attempts, try again in 15 minutes"],
    });
  },
});

// POST /login - check the email and password
router.post("/login", loginLimiter, async function (req, res) {
  try {
    const [rows] = await pool.query(
      "SELECT id, name, email, role, password_hash FROM users WHERE email = ?",
      [req.body.email]
    );

    // Same message for a wrong email or a wrong password,
    // so nobody can find out which emails have accounts
    if (rows.length === 0 || !bcrypt.compareSync(req.body.password, rows[0].password_hash)) {
      return res.render("auth/login", {
        title: "Log in",
        email: req.body.email,
        error: ["Invalid email or password"],
      });
    }

    // Save the user in the session (never the password hash)
    const user = rows[0];
    req.session.user = { id: user.id, name: user.name, email: user.email, role: user.role };
    req.session.flash = { type: "success", text: "Welcome back, " + user.name };
    res.redirect("/");
  } catch (err) {
    console.log(err);
    res.status(500).render("500");
  }
});

// POST /logout - remove the user from the session
router.post("/logout", function (req, res) {
  delete req.session.user;
  req.session.flash = { type: "success", text: "You have logged out" };
  res.redirect("/");
});

// GET /forgot - ask for the email of the account
router.get("/forgot", function (req, res) {
  if (req.session.user) {
    return res.redirect("/");
  }
  res.render("auth/forgot", { title: "Forgot password", email: "", errors: {}, resetLink: "" });
});

// Server-side rule for the forgot form
const forgotRules = [body("email").trim().isEmail().withMessage("Enter a valid email")];

// POST /forgot - make a reset link for this email.
// A real shop would email the link; this project shows it on the page instead.
router.post("/forgot", forgotRules, async function (req, res) {
  try {
    const result = validationResult(req);
    const errors = result.mapped();
    let hasErrors = result.array().length > 0;

    // The email must belong to an account
    const [rows] = await pool.query("SELECT id FROM users WHERE email = ?", [req.body.email]);
    if (!hasErrors && rows.length === 0) {
      errors.email = { msg: "No account uses this email" };
      hasErrors = true;
    }

    if (hasErrors) {
      return res.render("auth/forgot", {
        title: "Forgot password",
        email: req.body.email,
        errors: errors,
        resetLink: "",
      });
    }

    // 64 random characters that nobody can guess (Node's built-in crypto module)
    const token = crypto.randomBytes(32).toString("hex");
    // The link works for 30 minutes
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000);

    await pool.query("INSERT INTO password_resets (user_id, token, expires_at) VALUES (?, ?, ?)", [
      rows[0].id,
      token,
      expiresAt,
    ]);

    res.render("auth/forgot", {
      title: "Forgot password",
      email: req.body.email,
      errors: {},
      resetLink: "/reset/" + token,
    });
  } catch (err) {
    console.log(err);
    res.status(500).render("500");
  }
});

// Finds the reset link with this token. Gives null when there is
// no such link or its 30 minutes are over.
async function findReset(token) {
  const [rows] = await pool.query("SELECT user_id, expires_at FROM password_resets WHERE token = ?", [
    token,
  ]);
  if (rows.length === 0 || rows[0].expires_at < new Date()) {
    return null;
  }
  return rows[0];
}

// GET /reset/:token - form for the new password
router.get("/reset/:token", async function (req, res) {
  try {
    const reset = await findReset(req.params.token);
    if (reset === null) {
      req.session.flash = { type: "error", text: "This link is invalid or expired" };
      return res.redirect("/forgot");
    }
    res.render("auth/reset", { title: "Set a new password", token: req.params.token, errors: {} });
  } catch (err) {
    console.log(err);
    res.status(500).render("500");
  }
});

// Server-side rules for the new password (same as register)
const resetRules = [
  body("password").isLength({ min: 8 }).withMessage("Password must be at least 8 characters"),
  body("confirmPassword")
    .custom(function (value, { req }) {
      return value === req.body.password;
    })
    .withMessage("Passwords do not match"),
];

// POST /reset/:token - save the new password
router.post("/reset/:token", resetRules, async function (req, res) {
  try {
    const reset = await findReset(req.params.token);
    if (reset === null) {
      req.session.flash = { type: "error", text: "This link is invalid or expired" };
      return res.redirect("/forgot");
    }

    const result = validationResult(req);
    if (result.array().length > 0) {
      return res.render("auth/reset", {
        title: "Set a new password",
        token: req.params.token,
        errors: result.mapped(),
      });
    }

    const passwordHash = bcrypt.hashSync(req.body.password, 12);
    await pool.query("UPDATE users SET password_hash = ? WHERE id = ?", [passwordHash, reset.user_id]);

    // The link works only once: remove all of this user's reset links
    await pool.query("DELETE FROM password_resets WHERE user_id = ?", [reset.user_id]);

    req.session.flash = { type: "success", text: "Password changed, please log in" };
    res.redirect("/login");
  } catch (err) {
    console.log(err);
    res.status(500).render("500");
  }
});

module.exports = router;
