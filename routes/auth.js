// Register, login and logout pages
const express = require("express");

const router = express.Router();

// GET /register - show the sign-up form
router.get("/register", function (req, res) {
  // Already logged in? No need to register again.
  if (req.session.user) {
    return res.redirect("/");
  }
  res.render("auth/register", { title: "Create account", old: {}, errors: {} });
});

module.exports = router;
