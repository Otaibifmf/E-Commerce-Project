const express = require("express");
const pool = require("../config/db");
const { requireLogin } = require("../middleware/auth");

const router = express.Router();

async function getTotals(userId) {
  const [rows] = await pool.query(
    "SELECT ci.quantity, p.price FROM cart_items ci JOIN products p ON p.id = ci.product_id WHERE ci.user_id = ?",
    [userId]
  );
  let subtotal = 0;
  let count = 0;
  rows.forEach(function (row) {
    subtotal = subtotal + Number(row.price) * row.quantity;
    count = count + row.quantity;
  });
  return { subtotal: subtotal, cartCount: count };
}

router.get("/cart", requireLogin, async function (req, res) {
  try {
    const [items] = await pool.query(
      "SELECT ci.product_id, ci.quantity, p.title, p.author, p.price, p.stock, pi.url AS image FROM cart_items ci JOIN products p ON p.id = ci.product_id LEFT JOIN product_images pi ON pi.product_id = p.id AND pi.is_main = TRUE WHERE ci.user_id = ? ORDER BY p.title",
      [req.session.user.id]
    );

    let subtotal = 0;
    items.forEach(function (item) {
      item.lineTotal = Number(item.price) * item.quantity;
      subtotal = subtotal + item.lineTotal;
    });

    res.render("cart/index", { title: "Your cart", items: items, subtotal: subtotal });
  } catch (err) {
    console.log(err);
    res.status(500).render("500");
  }
});

router.post("/api/cart", async function (req, res) {
  try {
    if (!req.session.user) {
      req.session.flash = { type: "error", text: "Please log in first" };
      return res.status(401).json({ error: "Please log in first" });
    }
    const userId = req.session.user.id;
    const productId = parseInt(req.body.productId);
    const quantity = parseInt(req.body.quantity);

    if (isNaN(productId) || isNaN(quantity) || quantity < 1) {
      return res.status(400).json({ error: "Please choose a valid quantity." });
    }

    const [products] = await pool.query("SELECT title, stock FROM products WHERE id = ?", [productId]);
    if (products.length === 0) {
      return res.status(404).json({ error: "Book not found." });
    }
    const product = products[0];

    const [rows] = await pool.query(
      "SELECT quantity FROM cart_items WHERE user_id = ? AND product_id = ?",
      [userId, productId]
    );
    let inCart = 0;
    if (rows.length > 0) {
      inCart = rows[0].quantity;
    }

    if (inCart + quantity > product.stock) {
      let text = "Sorry, only " + product.stock + " copies are in stock.";
      if (inCart > 0) {
        text = text + " You already have " + inCart + " in your cart.";
      }
      return res.status(400).json({ error: text });
    }

    if (inCart === 0) {
      await pool.query(
        "INSERT INTO cart_items (user_id, product_id, quantity) VALUES (?, ?, ?)",
        [userId, productId, quantity]
      );
    } else {
      await pool.query(
        "UPDATE cart_items SET quantity = ? WHERE user_id = ? AND product_id = ?",
        [inCart + quantity, userId, productId]
      );
    }

    const totals = await getTotals(userId);
    res.status(201).json({
      message: product.title + " was added to your cart.",
      cartCount: totals.cartCount,
    });
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: "Something went wrong. Please try again." });
  }
});

router.put("/api/cart/:productId", async function (req, res) {
  try {
    if (!req.session.user) {
      return res.status(401).json({ error: "Please log in first" });
    }
    const userId = req.session.user.id;
    const productId = parseInt(req.params.productId);
    const quantity = parseInt(req.body.quantity);

    if (isNaN(productId) || isNaN(quantity) || quantity < 1) {
      return res.status(400).json({ error: "Please choose a valid quantity." });
    }

    const [products] = await pool.query("SELECT price, stock FROM products WHERE id = ?", [productId]);
    if (products.length === 0) {
      return res.status(404).json({ error: "Book not found." });
    }
    if (quantity > products[0].stock) {
      return res.status(400).json({ error: "Sorry, only " + products[0].stock + " copies are in stock." });
    }

    const [result] = await pool.query(
      "UPDATE cart_items SET quantity = ? WHERE user_id = ? AND product_id = ?",
      [quantity, userId, productId]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "This book is not in your cart." });
    }

    const totals = await getTotals(userId);
    res.json({
      lineTotal: Number(products[0].price) * quantity,
      subtotal: totals.subtotal,
      cartCount: totals.cartCount,
    });
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: "Something went wrong. Please try again." });
  }
});

router.delete("/api/cart/:productId", async function (req, res) {
  try {
    if (!req.session.user) {
      return res.status(401).json({ error: "Please log in first" });
    }
    const productId = parseInt(req.params.productId);
    if (isNaN(productId)) {
      return res.status(400).json({ error: "Invalid book." });
    }

    const [result] = await pool.query(
      "DELETE FROM cart_items WHERE user_id = ? AND product_id = ?",
      [req.session.user.id, productId]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "This book is not in your cart." });
    }

    const totals = await getTotals(req.session.user.id);
    res.json({ subtotal: totals.subtotal, cartCount: totals.cartCount });
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: "Something went wrong. Please try again." });
  }
});

module.exports = router;
