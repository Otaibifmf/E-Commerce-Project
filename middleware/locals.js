// Runs on every page request and sets values that all views can use.
const pool = require("../config/db");

async function locals(req, res, next) {
  res.locals.storeName = process.env.STORE_NAME;
  res.locals.currentUser = req.session.user || null;
  res.locals.categories = [];
  res.locals.cartCount = 0;

  // Flash message: saved in the session before a redirect,
  // shown once on the next page, then deleted.
  res.locals.success = [];
  res.locals.error = [];
  if (req.session.flash) {
    if (req.session.flash.type === "success") {
      res.locals.success.push(req.session.flash.text);
    } else {
      res.locals.error.push(req.session.flash.text);
    }
    delete req.session.flash;
  }

  try {
    // Categories for the header
    const [categories] = await pool.query(
      "SELECT id, name, slug FROM categories ORDER BY name"
    );
    res.locals.categories = categories;

    // Number of items in the cart for the header (stays 0 when logged out)
    if (req.session.user) {
      const [rows] = await pool.query(
        "SELECT SUM(quantity) AS total FROM cart_items WHERE user_id = ?",
        [req.session.user.id]
      );
      // SUM gives NULL when the cart is empty
      if (rows[0].total !== null) {
        res.locals.cartCount = Number(rows[0].total);
      }
    }

    next();
  } catch (err) {
    console.log(err);
    res.status(500).send("Something went wrong");
  }
}

module.exports = locals;
