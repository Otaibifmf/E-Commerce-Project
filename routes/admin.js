// Admin panel (admins only)
const express = require("express");
const pool = require("../config/db");
const { requireAdmin } = require("../middleware/auth");

const router = express.Router();

// GET /admin - dashboard with store counts
router.get("/admin", requireAdmin, async function (req, res) {
  try {
    const [users] = await pool.query("SELECT COUNT(*) AS total FROM users");
    const [products] = await pool.query("SELECT COUNT(*) AS total FROM products");
    const [orders] = await pool.query("SELECT COUNT(*) AS total FROM orders");
    // Revenue leaves out cancelled orders
    const [revenue] = await pool.query(
      "SELECT SUM(total) AS total FROM orders WHERE status <> 'cancelled'"
    );

    // SUM gives NULL when there are no orders yet
    let revenueTotal = 0;
    if (revenue[0].total !== null) {
      revenueTotal = Number(revenue[0].total);
    }

    res.render("admin/dashboard", {
      title: "Admin",
      userCount: users[0].total,
      productCount: products[0].total,
      orderCount: orders[0].total,
      revenue: revenueTotal,
    });
  } catch (err) {
    console.log(err);
    res.status(500).render("500");
  }
});

module.exports = router;
