const express = require("express");
const pool = require("../config/db");
const { requireLogin } = require("../middleware/auth");

const router = express.Router();

router.get("/orders", requireLogin, async function (req, res) {
  try {
    const [orders] = await pool.query(
      "SELECT orders.id, orders.total, orders.status, orders.created_at, SUM(order_items.quantity) AS books FROM orders JOIN order_items ON order_items.order_id = orders.id WHERE orders.user_id = ? GROUP BY orders.id ORDER BY orders.created_at DESC, orders.id DESC",
      [req.session.user.id]
    );

    res.render("orders/index", { title: "My orders", orders: orders });
  } catch (err) {
    console.log(err);
    res.status(500).render("500");
  }
});

router.get("/orders/:id", requireLogin, async function (req, res) {
  try {
    const orderId = parseInt(req.params.id);
    if (isNaN(orderId)) {
      return res.status(404).render("404");
    }

    const [orders] = await pool.query(
      "SELECT orders.id, orders.subtotal, orders.discount, orders.total, orders.shipping_address, orders.payment_method, orders.status, orders.created_at, coupons.code AS coupon_code FROM orders LEFT JOIN coupons ON coupons.id = orders.coupon_id WHERE orders.id = ? AND orders.user_id = ?",
      [orderId, req.session.user.id]
    );
    if (orders.length === 0) {
      return res.status(404).render("404");
    }

    const [items] = await pool.query(
      "SELECT order_items.product_id, order_items.quantity, order_items.unit_price, products.title, products.author FROM order_items JOIN products ON products.id = order_items.product_id WHERE order_items.order_id = ? ORDER BY products.title",
      [orderId]
    );
    for (let item of items) {
      item.lineTotal = Number(item.unit_price) * item.quantity;
    }

    res.render("orders/details", {
      title: "Order #" + orders[0].id,
      order: orders[0],
      items: items,
    });
  } catch (err) {
    console.log(err);
    res.status(500).render("500");
  }
});

module.exports = router;
