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

// GET /admin/orders/:id - one order with its customer and books
router.get("/admin/orders/:id", requireAdmin, async function (req, res) {
  try {
    const [rows] = await pool.query(
      "SELECT orders.*, users.name, users.email, users.phone FROM orders " +
        "JOIN users ON orders.user_id = users.id WHERE orders.id = ?",
      [req.params.id]
    );
    if (rows.length === 0) {
      return res.status(404).render("404");
    }

    // unit_price is the price when the order was placed
    const [items] = await pool.query(
      "SELECT products.title, order_items.quantity, order_items.unit_price FROM order_items " +
        "JOIN products ON order_items.product_id = products.id WHERE order_items.order_id = ?",
      [req.params.id]
    );

    res.render("admin/order-details", {
      title: "Order #" + rows[0].id,
      order: rows[0],
      items: items,
    });
  } catch (err) {
    console.log(err);
    res.status(500).render("500");
  }
});

module.exports = router;
