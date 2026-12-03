const express = require("express");
const mysql = require("mysql2/promise");
const pool = require("../config/db");
const { requireLogin } = require("../middleware/auth");

const router = express.Router();

function round2(number) {
  return Math.round(number * 100) / 100;
}

async function getCart(db, userId) {
  const [items] = await db.query(
    "SELECT cart_items.product_id, cart_items.quantity, products.title, products.author, products.price, products.stock FROM cart_items JOIN products ON cart_items.product_id = products.id WHERE cart_items.user_id = ? ORDER BY products.title",
    [userId]
  );
  let subtotal = 0;
  for (let item of items) {
    item.lineTotal = round2(Number(item.price) * item.quantity);
    subtotal = subtotal + item.lineTotal;
  }
  return { items: items, subtotal: round2(subtotal) };
}

async function checkCoupon(db, code, subtotal) {
  const [rows] = await db.query(
    "SELECT id, code, discount_percent, min_order, expires_at, active FROM coupons WHERE code = ?",
    [code]
  );
  if (rows.length === 0) {
    return { ok: false, message: "Coupon code not found" };
  }
  const coupon = rows[0];

  if (!coupon.active) {
    return { ok: false, message: "This coupon is not active" };
  }

  if (coupon.expires_at !== null) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (coupon.expires_at < today) {
      return { ok: false, message: "This coupon has expired" };
    }
  }

  if (subtotal < Number(coupon.min_order)) {
    return { ok: false, message: "This coupon needs an order of at least " + Number(coupon.min_order).toFixed(2) + " SAR" };
  }
  return { ok: true, coupon: coupon };
}

router.get("/checkout", requireLogin, async function (req, res) {
  try {
    const cart = await getCart(pool, req.session.user.id);
    if (cart.items.length === 0) {
      req.session.flash = { type: "error", text: "Your cart is empty" };
      return res.redirect("/cart");
    }

    let stockProblem = false;
    for (let item of cart.items) {
      if (item.quantity > item.stock) {
        stockProblem = true;
      }
    }

    let coupon = null;
    let discount = 0;
    let couponMessage = "";
    if (req.session.couponCode) {
      const result = await checkCoupon(pool, req.session.couponCode, cart.subtotal);
      if (result.ok) {
        coupon = result.coupon;
        discount = round2((cart.subtotal * coupon.discount_percent) / 100);
      } else {
        couponMessage = result.message;
        delete req.session.couponCode;
      }
    }

    const [users] = await pool.query("SELECT address FROM users WHERE id = ?", [req.session.user.id]);

    res.render("checkout/index", {
      title: "Checkout",
      items: cart.items,
      subtotal: cart.subtotal,
      coupon: coupon,
      discount: discount,
      total: round2(cart.subtotal - discount),
      couponMessage: couponMessage,
      stockProblem: stockProblem,
      address: users[0].address,
    });
  } catch (err) {
    console.log(err);
    res.status(500).render("500");
  }
});

router.post("/checkout/coupon", requireLogin, async function (req, res) {
  try {
    const code = String(req.body.code || "").trim().toUpperCase();
    if (code === "") {
      req.session.flash = { type: "error", text: "Please enter a coupon code" };
      return res.redirect("/checkout");
    }

    const cart = await getCart(pool, req.session.user.id);
    const result = await checkCoupon(pool, code, cart.subtotal);
    if (result.ok) {
      req.session.couponCode = result.coupon.code;
      req.session.flash = { type: "success", text: "Coupon " + result.coupon.code + " applied" };
    } else {
      req.session.flash = { type: "error", text: result.message };
    }
    res.redirect("/checkout");
  } catch (err) {
    console.log(err);
    res.status(500).render("500");
  }
});

router.post("/checkout/coupon/remove", requireLogin, function (req, res) {
  delete req.session.couponCode;
  req.session.flash = { type: "success", text: "Coupon removed" };
  res.redirect("/checkout");
});

router.post("/checkout/place", requireLogin, async function (req, res) {
  const userId = req.session.user.id;

  let conn = null;
  try {
    const address = String(req.body.shipping_address || "").trim();
    if (address === "" || address.length > 255) {
      req.session.flash = { type: "error", text: "Please enter a shipping address (up to 255 characters)" };
      return res.redirect("/checkout");
    }

    conn = await mysql.createConnection({
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
    });
    await conn.query("START TRANSACTION");

    let problem = null;
    let orderId = null;

    const cart = await getCart(conn, userId);
    if (cart.items.length === 0) {
      problem = "Your cart is empty";
    }

    let couponId = null;
    let discount = 0;
    if (problem === null && req.session.couponCode) {
      const result = await checkCoupon(conn, req.session.couponCode, cart.subtotal);
      if (result.ok) {
        couponId = result.coupon.id;
        discount = round2((cart.subtotal * result.coupon.discount_percent) / 100);
      } else {
        problem = result.message;
        delete req.session.couponCode;
      }
    }

    if (problem === null) {
      const [orderResult] = await conn.query(
        "INSERT INTO orders (user_id, coupon_id, subtotal, discount, total, shipping_address) VALUES (?, ?, ?, ?, ?, ?)",
        [userId, couponId, cart.subtotal, discount, round2(cart.subtotal - discount), address]
      );
      orderId = orderResult.insertId;
    }

    if (problem === null) {
      for (let item of cart.items) {
        const [stockResult] = await conn.query(
          "UPDATE products SET stock = stock - ? WHERE id = ? AND stock >= ?",
          [item.quantity, item.product_id, item.quantity]
        );
        if (stockResult.affectedRows === 0) {
          problem = "Not enough stock for " + item.title;
          break;
        }
        await conn.query("INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES (?, ?, ?, ?)", [
          orderId,
          item.product_id,
          item.quantity,
          item.price,
        ]);
      }
    }

    if (problem === null) {
      await conn.query("DELETE FROM cart_items WHERE user_id = ?", [userId]);
      await conn.query("COMMIT");
    } else {
      await conn.query("ROLLBACK");
    }
    conn.close();

    if (problem !== null) {
      req.session.flash = { type: "error", text: problem };
      return res.redirect("/checkout");
    }
    delete req.session.couponCode;
    res.redirect("/order-success/" + orderId);
  } catch (err) {
    console.log(err);
    if (conn !== null) {
      try {
        await conn.query("ROLLBACK");
      } catch (rollbackErr) {
        console.log(rollbackErr);
      }
      conn.close();
    }
    res.status(500).render("500");
  }
});

router.get("/order-success/:id", requireLogin, async function (req, res) {
  try {
    const orderId = parseInt(req.params.id);
    if (isNaN(orderId)) {
      return res.status(404).render("404");
    }

    const [orders] = await pool.query(
      "SELECT id, subtotal, discount, total, shipping_address, status FROM orders WHERE id = ? AND user_id = ?",
      [orderId, req.session.user.id]
    );
    if (orders.length === 0) {
      return res.status(404).render("404");
    }

    const [items] = await pool.query(
      "SELECT order_items.quantity, order_items.unit_price, order_items.product_id, products.title FROM order_items JOIN products ON order_items.product_id = products.id WHERE order_items.order_id = ? ORDER BY products.title",
      [orders[0].id]
    );

    res.render("checkout/success", {
      title: "Order placed",
      order: orders[0],
      items: items,
    });
  } catch (err) {
    console.log(err);
    res.status(500).render("500");
  }
});

module.exports = router;
