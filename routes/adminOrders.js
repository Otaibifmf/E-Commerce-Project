// Admin: see all orders and change their status
const express = require("express");
const pool = require("../config/db");
const { requireAdmin } = require("../middleware/auth");

const router = express.Router();

// The four statuses in the orders table (used for the dropdown)
const statuses = ["pending", "shipped", "delivered", "cancelled"];

// GET /admin/orders - every order, newest first
router.get("/admin/orders", requireAdmin, async function (req, res) {
  try {
    const [orders] = await pool.query(
      "SELECT orders.id, orders.total, orders.status, users.name AS customer FROM orders " +
        "JOIN users ON orders.user_id = users.id ORDER BY orders.id DESC"
    );
    res.render("admin/orders", { title: "Manage orders", orders: orders, statuses: statuses });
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
      statuses: statuses,
    });
  } catch (err) {
    console.log(err);
    res.status(500).render("500");
  }
});

// POST /admin/orders/:id/status - change an order's status
router.post("/admin/orders/:id/status", requireAdmin, async function (req, res) {
  try {
    const status = req.body.status;
    if (status !== "pending" && status !== "shipped" && status !== "delivered" && status !== "cancelled") {
      req.session.flash = { type: "error", text: "Unknown status" };
      return res.redirect("/admin/orders");
    }

    const [rows] = await pool.query("SELECT status FROM orders WHERE id = ?", [req.params.id]);
    if (rows.length === 0) {
      return res.status(404).render("404");
    }

    // A cancelled order's books are already back in stock, so it stays cancelled
    if (rows[0].status === "cancelled") {
      req.session.flash = { type: "error", text: "Cancelled orders can't be changed" };
      return res.redirect("/admin/orders");
    }

    await pool.query("UPDATE orders SET status = ? WHERE id = ?", [status, req.params.id]);

    // Cancelling puts the order's books back in stock
    if (status === "cancelled") {
      const [items] = await pool.query(
        "SELECT product_id, quantity FROM order_items WHERE order_id = ?",
        [req.params.id]
      );
      for (let i = 0; i < items.length; i++) {
        await pool.query("UPDATE products SET stock = stock + ? WHERE id = ?", [
          items[i].quantity,
          items[i].product_id,
        ]);
      }
    }

    req.session.flash = { type: "success", text: "Order #" + req.params.id + " is now " + status };
    res.redirect("/admin/orders");
  } catch (err) {
    console.log(err);
    res.status(500).render("500");
  }
});

module.exports = router;
