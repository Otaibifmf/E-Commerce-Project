// Admin: manage books (list, add, edit, delete)
const express = require("express");
const pool = require("../config/db");
const { requireAdmin } = require("../middleware/auth");

const router = express.Router();

// GET /admin/products - list every book with its category
router.get("/admin/products", requireAdmin, async function (req, res) {
  try {
    const [products] = await pool.query(
      "SELECT products.id, products.title, products.author, products.price, products.stock, " +
        "categories.name AS category FROM products " +
        "JOIN categories ON products.category_id = categories.id ORDER BY products.title"
    );
    res.render("admin/products", { title: "Manage books", products: products });
  } catch (err) {
    console.log(err);
    res.status(500).render("500");
  }
});

module.exports = router;
