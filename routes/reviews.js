const express = require("express");
const Sentiment = require("sentiment");
const pool = require("../config/db");

const router = express.Router();
const sentiment = new Sentiment();

router.post("/api/products/:id/reviews", async function (req, res) {
  try {
    if (!req.session.user) {
      req.session.flash = { type: "error", text: "Please log in first" };
      return res.status(401).json({ error: "Please log in first" });
    }
    const userId = req.session.user.id;
    const productId = parseInt(req.params.id);
    const rating = parseInt(req.body.rating);
    const comment = String(req.body.comment || "").trim();

    if (isNaN(productId)) {
      return res.status(404).json({ error: "Book not found." });
    }
    if (isNaN(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({ error: "Please choose a rating from 1 to 5." });
    }
    if (comment.length < 3 || comment.length > 1000) {
      return res.status(400).json({ error: "Your review must be 3 to 1000 characters long." });
    }

    const [products] = await pool.query("SELECT id FROM products WHERE id = ?", [productId]);
    if (products.length === 0) {
      return res.status(404).json({ error: "Book not found." });
    }

    const [existing] = await pool.query("SELECT id FROM reviews WHERE product_id = ? AND user_id = ?", [
      productId,
      userId,
    ]);
    if (existing.length > 0) {
      return res.status(400).json({ error: "You have already reviewed this book." });
    }

    const score = sentiment.analyze(comment).score;

    await pool.query(
      "INSERT INTO reviews (product_id, user_id, rating, comment, sentiment_score) VALUES (?, ?, ?, ?, ?)",
      [productId, userId, rating, comment, score]
    );

    req.session.flash = { type: "success", text: "Thank you! Your review was posted." };
    res.status(201).json({ sentimentScore: score });
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: "Something went wrong. Please try again." });
  }
});

module.exports = router;
