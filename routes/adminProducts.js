// Admin: manage books (list, add, edit, delete)
const express = require("express");
const { body, validationResult } = require("express-validator");
const pool = require("../config/db");
const { requireAdmin } = require("../middleware/auth");

const router = express.Router();

// GET /admin/products - list every book with its category
router.get("/admin/products", requireAdmin, async function (req, res) {
  try {
    const [products] = await pool.query(
      "SELECT products.id, products.title, products.author, products.price, products.stock, " +
        "categories.name AS category FROM products " +
        "JOIN categories ON products.category_id = categories.id ORDER BY products.title"
    );
    res.render("admin/products", { title: "Manage books", products: products });
  } catch (err) {
    console.log(err);
    res.status(500).render("500");
  }
});

// Server-side rules for the add/edit book form
const productRules = [
  body("title").trim().notEmpty().withMessage("Title is required"),
  body("author").trim().notEmpty().withMessage("Author is required"),
  body("category_id").isInt().withMessage("Pick a category"),
  body("summary").trim().notEmpty().withMessage("Summary is required"),
  body("description").trim().notEmpty().withMessage("Description is required"),
  body("price").isFloat({ gt: 0 }).withMessage("Price must be a number above 0"),
  body("stock").isInt({ min: 0 }).withMessage("Stock must be 0 or more"),
  body(["image1", "image2", "image3", "image4"]).trim(),
  // The box picked with the radio button must have an image path
  body("mainImage")
    .custom(function (value, { req }) {
      return req.body["image" + value];
    })
    .withMessage("The main image box can't be empty"),
];

// The form is shown again with what the admin typed when there are errors
function formFromBody(req) {
  return {
    book: req.body,
    images: [req.body.image1, req.body.image2, req.body.image3, req.body.image4],
    mainImage: req.body.mainImage,
  };
}

// Save the filled image boxes (1 to 4) for a book
async function saveImages(productId, req) {
  for (let i = 1; i <= 4; i++) {
    const url = req.body["image" + i];
    if (url) {
      const isMain = req.body.mainImage === String(i);
      await pool.query("INSERT INTO product_images (product_id, url, is_main) VALUES (?, ?, ?)", [
        productId,
        url,
        isMain,
      ]);
    }
  }
}

// GET /admin/products/new - empty form for a new book
router.get("/admin/products/new", requireAdmin, function (req, res) {
  const book = { title: "", author: "", category_id: "", summary: "", description: "", price: "", stock: "" };
  res.render("admin/product-form", {
    title: "Add book",
    action: "/admin/products",
    book: book,
    images: ["", "", "", ""],
    mainImage: "1",
    errors: {},
  });
});

// POST /admin/products - save a new book and its images
router.post("/admin/products", requireAdmin, productRules, async function (req, res) {
  try {
    const result = validationResult(req);
    if (result.array().length > 0) {
      const form = formFromBody(req);
      return res.render("admin/product-form", {
        title: "Add book",
        action: "/admin/products",
        book: form.book,
        images: form.images,
        mainImage: form.mainImage,
        errors: result.mapped(),
      });
    }

    const [saved] = await pool.query(
      "INSERT INTO products (category_id, title, author, summary, description, price, stock) " +
        "VALUES (?, ?, ?, ?, ?, ?, ?)",
      [
        req.body.category_id,
        req.body.title,
        req.body.author,
        req.body.summary,
        req.body.description,
        req.body.price,
        req.body.stock,
      ]
    );
    // insertId is the id MySQL gave the new book
    await saveImages(saved.insertId, req);

    req.session.flash = { type: "success", text: "Book added" };
    res.redirect("/admin/products");
  } catch (err) {
    console.log(err);
    res.status(500).render("500");
  }
});

// GET /admin/products/:id/edit - form filled with the book's details
router.get("/admin/products/:id/edit", requireAdmin, async function (req, res) {
  try {
    const [rows] = await pool.query("SELECT * FROM products WHERE id = ?", [req.params.id]);
    if (rows.length === 0) {
      return res.status(404).render("404");
    }

    const [imageRows] = await pool.query(
      "SELECT url, is_main FROM product_images WHERE product_id = ? ORDER BY id",
      [req.params.id]
    );
    const images = ["", "", "", ""];
    let mainImage = "1";
    for (let i = 0; i < imageRows.length && i < 4; i++) {
      images[i] = imageRows[i].url;
      if (imageRows[i].is_main) {
        mainImage = String(i + 1);
      }
    }

    res.render("admin/product-form", {
      title: "Edit book",
      action: "/admin/products/" + req.params.id,
      book: rows[0],
      images: images,
      mainImage: mainImage,
      errors: {},
    });
  } catch (err) {
    console.log(err);
    res.status(500).render("500");
  }
});

// POST /admin/products/:id - save changes to a book
router.post("/admin/products/:id", requireAdmin, productRules, async function (req, res) {
  try {
    const result = validationResult(req);
    if (result.array().length > 0) {
      const form = formFromBody(req);
      return res.render("admin/product-form", {
        title: "Edit book",
        action: "/admin/products/" + req.params.id,
        book: form.book,
        images: form.images,
        mainImage: form.mainImage,
        errors: result.mapped(),
      });
    }

    const [saved] = await pool.query(
      "UPDATE products SET category_id = ?, title = ?, author = ?, summary = ?, description = ?, " +
        "price = ?, stock = ? WHERE id = ?",
      [
        req.body.category_id,
        req.body.title,
        req.body.author,
        req.body.summary,
        req.body.description,
        req.body.price,
        req.body.stock,
        req.params.id,
      ]
    );
    // No row changed means there is no book with this id
    if (saved.affectedRows === 0) {
      return res.status(404).render("404");
    }

    // Simplest way to update the images: delete the old rows, insert the new ones
    await pool.query("DELETE FROM product_images WHERE product_id = ?", [req.params.id]);
    await saveImages(req.params.id, req);

    req.session.flash = { type: "success", text: "Book updated" };
    res.redirect("/admin/products");
  } catch (err) {
    console.log(err);
    res.status(500).render("500");
  }
});

// POST /admin/products/:id/delete - delete a book that was never ordered
router.post("/admin/products/:id/delete", requireAdmin, async function (req, res) {
  try {
    // Old orders must keep their books, so MySQL won't delete an ordered book
    const [ordered] = await pool.query(
      "SELECT COUNT(*) AS total FROM order_items WHERE product_id = ?",
      [req.params.id]
    );
    if (ordered[0].total > 0) {
      req.session.flash = {
        type: "error",
        text: "This book is in past orders, so it can't be deleted. Set its stock to 0 instead.",
      };
      return res.redirect("/admin/products");
    }

    // Its images, reviews and cart rows are deleted with it (ON DELETE CASCADE)
    await pool.query("DELETE FROM products WHERE id = ?", [req.params.id]);

    req.session.flash = { type: "success", text: "Book deleted" };
    res.redirect("/admin/products");
  } catch (err) {
    console.log(err);
    res.status(500).render("500");
  }
});

module.exports = router;
