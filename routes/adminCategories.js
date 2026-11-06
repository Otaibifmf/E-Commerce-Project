// Admin: manage categories (list, add, rename, delete)
const express = require("express");
const { body, validationResult } = require("express-validator");
const pool = require("../config/db");
const { requireAdmin } = require("../middleware/auth");

const router = express.Router();

// GET /admin/categories - list of categories with the add form on top.
// The list itself is res.locals.categories (loaded in middleware/locals.js).
router.get("/admin/categories", requireAdmin, function (req, res) {
  res.render("admin/categories", {
    title: "Manage categories",
    form: { name: "", slug: "" },
    errors: {},
  });
});

// Server-side rules for the add/rename category forms
const categoryRules = [
  body("name").trim().notEmpty().withMessage("Name is required"),
  // The slug goes in the link /category/<slug>, so only small letters, numbers and dashes
  body("slug")
    .trim()
    .matches(/^[a-z0-9-]+$/)
    .withMessage("Slug can only have small letters, numbers and dashes"),
];

// The name and slug must not belong to another category.
// id is the category being renamed (0 when adding a new one).
async function checkTaken(req, id, errors) {
  let taken = false;
  const [names] = await pool.query("SELECT id FROM categories WHERE name = ? AND id <> ?", [
    req.body.name,
    id,
  ]);
  if (names.length > 0) {
    errors.name = { msg: "This name is already used" };
    taken = true;
  }
  const [slugs] = await pool.query("SELECT id FROM categories WHERE slug = ? AND id <> ?", [
    req.body.slug,
    id,
  ]);
  if (slugs.length > 0) {
    errors.slug = { msg: "This slug is already used" };
    taken = true;
  }
  return taken;
}

// POST /admin/categories - save a new category
router.post("/admin/categories", requireAdmin, categoryRules, async function (req, res) {
  try {
    const result = validationResult(req);
    const errors = result.mapped();
    let hasErrors = result.array().length > 0;

    if (await checkTaken(req, 0, errors)) {
      hasErrors = true;
    }

    if (hasErrors) {
      return res.render("admin/categories", {
        title: "Manage categories",
        form: req.body,
        errors: errors,
      });
    }

    await pool.query("INSERT INTO categories (name, slug) VALUES (?, ?)", [
      req.body.name,
      req.body.slug,
    ]);

    req.session.flash = { type: "success", text: "Category added" };
    res.redirect("/admin/categories");
  } catch (err) {
    console.log(err);
    res.status(500).render("500");
  }
});

// GET /admin/categories/:id/edit - small form to rename a category
router.get("/admin/categories/:id/edit", requireAdmin, async function (req, res) {
  try {
    const [rows] = await pool.query("SELECT * FROM categories WHERE id = ?", [req.params.id]);
    if (rows.length === 0) {
      return res.status(404).render("404");
    }
    res.render("admin/category-form", {
      title: "Edit category",
      id: req.params.id,
      form: rows[0],
      errors: {},
    });
  } catch (err) {
    console.log(err);
    res.status(500).render("500");
  }
});

// POST /admin/categories/:id - save the new name and slug
router.post("/admin/categories/:id", requireAdmin, categoryRules, async function (req, res) {
  try {
    const result = validationResult(req);
    const errors = result.mapped();
    let hasErrors = result.array().length > 0;

    if (await checkTaken(req, req.params.id, errors)) {
      hasErrors = true;
    }

    if (hasErrors) {
      return res.render("admin/category-form", {
        title: "Edit category",
        id: req.params.id,
        form: req.body,
        errors: errors,
      });
    }

    const [saved] = await pool.query("UPDATE categories SET name = ?, slug = ? WHERE id = ?", [
      req.body.name,
      req.body.slug,
      req.params.id,
    ]);
    // No row changed means there is no category with this id
    if (saved.affectedRows === 0) {
      return res.status(404).render("404");
    }

    req.session.flash = { type: "success", text: "Category updated" };
    res.redirect("/admin/categories");
  } catch (err) {
    console.log(err);
    res.status(500).render("500");
  }
});

// POST /admin/categories/:id/delete - delete a category that has no books
router.post("/admin/categories/:id/delete", requireAdmin, async function (req, res) {
  try {
    // Every book needs a category, so MySQL won't delete one that still has books
    const [books] = await pool.query(
      "SELECT COUNT(*) AS total FROM products WHERE category_id = ?",
      [req.params.id]
    );
    if (books[0].total > 0) {
      req.session.flash = {
        type: "error",
        text: "This category still has books. Move or delete its books first.",
      };
      return res.redirect("/admin/categories");
    }

    await pool.query("DELETE FROM categories WHERE id = ?", [req.params.id]);

    req.session.flash = { type: "success", text: "Category deleted" };
    res.redirect("/admin/categories");
  } catch (err) {
    console.log(err);
    res.status(500).render("500");
  }
});

module.exports = router;
