// Information pages: About, FAQ
const express = require("express");

const router = express.Router();

// GET /about - who we are
router.get("/about", function (req, res) {
  res.render("pages/about", { title: "About us" });
});

// GET /faq - common questions
router.get("/faq", function (req, res) {
  res.render("pages/faq", { title: "FAQ" });
});

module.exports = router;
