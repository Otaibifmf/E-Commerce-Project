// Admin: see all orders and change their status
const express = require("express");
const pool = require("../config/db");
const { requireAdmin } = require("../middleware/auth");

const router = express.Router();

// GET /admin/orders - every order, newest first
router.get("/admin/orders", requireAdmin, async function (req, res) {
  try {
    const [orders] = await pool.query(
      "SELECT orders.id, orders.total, orders.status, users.name AS customer FROM orders " +
        "JOIN users ON orders.user_id = users.id ORDER BY orders.id DESC"
    );
    res.render("admin/orders", { title: "Manage orders", orders: orders });
  } catch (err) {
    console.log(err);
    res.status(500).render("500");
  }
});

module.exports = router;
