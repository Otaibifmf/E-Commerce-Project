// Register, login and logout pages
const express = require("express");
const { body, validationResult } = require("express-validator");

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
router.post("/register", registerRules, function (req, res) {
  const result = validationResult(req);

  if (result.array().length > 0) {
    // Show the form again with one error per field and what the user typed
    return res.render("auth/register", {
      title: "Create account",
      old: req.body,
      errors: result.mapped(),
    });
  }

  res.send("Form is valid");
});

module.exports = router;
