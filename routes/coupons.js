const express = require("express");
const pool = require("../config/db");
const { requireAdmin } = require("../middleware/auth");

const router = express.Router();

async function showPage(res, errors, old) {
  const [coupons] = await pool.query(
    "SELECT coupons.id, coupons.code, coupons.discount_percent, coupons.min_order, coupons.expires_at, coupons.active, COUNT(orders.id) AS used FROM coupons LEFT JOIN orders ON orders.coupon_id = coupons.id GROUP BY coupons.id ORDER BY coupons.code"
  );

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  for (let coupon of coupons) {
    coupon.expired = coupon.expires_at !== null && coupon.expires_at < today;
  }

  res.render("coupons/index", { title: "Manage coupons", coupons: coupons, errors: errors, old: old });
}

router.get("/admin/coupons", requireAdmin, async function (req, res) {
  try {
    await showPage(res, [], { code: "", discount_percent: "", min_order: "0", expires_at: "" });
  } catch (err) {
    console.log(err);
    res.status(500).render("500");
  }
});

router.post("/admin/coupons", requireAdmin, async function (req, res) {
  try {
    const old = {
      code: String(req.body.code || "").trim().toUpperCase(),
      discount_percent: String(req.body.discount_percent || "").trim(),
      min_order: String(req.body.min_order || "0").trim(),
      expires_at: String(req.body.expires_at || "").trim(),
    };
    const errors = [];

    if (!/^[A-Z0-9]{3,30}$/.test(old.code)) {
      errors.push("Code must be 3 to 30 letters or numbers, with no spaces.");
    }

    const percent = Number(old.discount_percent);
    if (!Number.isInteger(percent) || percent < 1 || percent > 90) {
      errors.push("Discount must be a whole number from 1 to 90.");
    }

    const minOrder = Number(old.min_order === "" ? "0" : old.min_order);
    if (isNaN(minOrder) || minOrder < 0 || minOrder > 99999999) {
      errors.push("Minimum order must be 0 or more.");
    }

    let expiresAt = null;
    if (old.expires_at !== "") {
      const date = new Date(old.expires_at + "T00:00:00Z");
      if (isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== old.expires_at) {
        errors.push("Expiry date is not a valid date.");
      } else {
        expiresAt = old.expires_at;
      }
    }

    if (errors.length === 0) {
      const [same] = await pool.query("SELECT id FROM coupons WHERE code = ?", [old.code]);
      if (same.length > 0) {
        errors.push("A coupon with the code " + old.code + " already exists.");
      }
    }

    if (errors.length > 0) {
      res.status(400);
      return await showPage(res, errors, old);
    }

    await pool.query(
      "INSERT INTO coupons (code, discount_percent, min_order, expires_at, active) VALUES (?, ?, ?, ?, TRUE)",
      [old.code, percent, minOrder, expiresAt]
    );
    req.session.flash = { type: "success", text: "Coupon " + old.code + " created" };
    res.redirect("/admin/coupons");
  } catch (err) {
    console.log(err);
    res.status(500).render("500");
  }
});

router.post("/admin/coupons/:id/toggle", requireAdmin, async function (req, res) {
  try {
    const couponId = parseInt(req.params.id);
    if (isNaN(couponId)) {
      return res.status(404).render("404");
    }

    const [result] = await pool.query("UPDATE coupons SET active = NOT active WHERE id = ?", [couponId]);
    if (result.affectedRows === 0) {
      return res.status(404).render("404");
    }
    req.session.flash = { type: "success", text: "Coupon updated" };
    res.redirect("/admin/coupons");
  } catch (err) {
    console.log(err);
    res.status(500).render("500");
  }
});

router.post("/admin/coupons/:id/delete", requireAdmin, async function (req, res) {
  try {
    const couponId = parseInt(req.params.id);
    if (isNaN(couponId)) {
      return res.status(404).render("404");
    }

    const [coupons] = await pool.query("SELECT code FROM coupons WHERE id = ?", [couponId]);
    if (coupons.length === 0) {
      return res.status(404).render("404");
    }

    const [used] = await pool.query("SELECT COUNT(*) AS total FROM orders WHERE coupon_id = ?", [couponId]);
    if (used[0].total > 0) {
      req.session.flash = {
        type: "error",
        text: "Coupon " + coupons[0].code + " is used by past orders, so it can't be deleted. Deactivate it instead.",
      };
      return res.redirect("/admin/coupons");
    }

    await pool.query("DELETE FROM coupons WHERE id = ?", [couponId]);
    req.session.flash = { type: "success", text: "Coupon " + coupons[0].code + " deleted" };
    res.redirect("/admin/coupons");
  } catch (err) {
    console.log(err);
    res.status(500).render("500");
  }
});

module.exports = router;
