// Information pages: About, FAQ, Contact
const express = require("express");
const { body, validationResult } = require("express-validator");
const pool = require("../config/db");

const router = express.Router();

// GET /about - who we are
router.get("/about", function (req, res) {
  res.render("pages/about", { title: "About us" });
});

// GET /faq - common questions
router.get("/faq", function (req, res) {
  res.render("pages/faq", { title: "FAQ" });
});

// GET /contact - message form (name and email filled in when logged in)
router.get("/contact", function (req, res) {
  const old = { name: "", email: "", message: "" };
  if (req.session.user) {
    old.name = req.session.user.name;
    old.email = req.session.user.email;
  }
  res.render("pages/contact", { title: "Contact us", old: old, errors: {} });
});

// Server-side rules for the contact form
const contactRules = [
  body("name").trim().notEmpty().withMessage("Name is required"),
  body("email").trim().isEmail().withMessage("Enter a valid email"),
  body("message").trim().notEmpty().withMessage("Message is required"),
];

// POST /contact - save the message for the admins
router.post("/contact", contactRules, async function (req, res) {
  try {
    const result = validationResult(req);

    if (result.array().length > 0) {
      // Show the form again with the errors and what the user typed
      return res.render("pages/contact", {
        title: "Contact us",
        old: req.body,
        errors: result.mapped(),
      });
    }

    await pool.query("INSERT INTO contact_messages (name, email, message) VALUES (?, ?, ?)", [
      req.body.name,
      req.body.email,
      req.body.message,
    ]);

    req.session.flash = { type: "success", text: "Thanks, your message was received" };
    res.redirect("/contact");
  } catch (err) {
    console.log(err);
    res.status(500).render("500");
  }
});

module.exports = router;
