// Shop pages Home, Category, Search and Product details.
const express = require("express");
const pool = require("../config/db");
const { getAlsoBought } = require("../services/recommend");

const router = express.Router();
const PER_PAGE = 12; // books per page

// Reads ?page=2 from the URL. Anything that is not a number >= 1 becomes page 1.
function getPage(req) {
  const page = parseInt(req.query.page);
  if (isNaN(page) || page < 1) {
    return 1;
  }
  return page;
}

// ---------- Home: all books, newest first, with pagination ----------
router.get("/", async function (req, res) {
  try {
    const page = getPage(req);
    const offset = (page - 1) * PER_PAGE;

    const [countRows] = await pool.query("SELECT COUNT(*) AS total FROM products");
    const totalPages = Math.ceil(countRows[0].total / PER_PAGE);

    const [products] = await pool.query(
      "SELECT p.id, p.title, p.author, p.summary, p.price, p.stock, pi.url AS image FROM products p LEFT JOIN product_images pi ON pi.product_id = p.id AND pi.is_main = TRUE ORDER BY p.created_at DESC, p.id DESC LIMIT ? OFFSET ?",
      [PER_PAGE, offset]
    );

    res.render("shop/list", {
      title: "Home",
      heading: "All books",
      emptyText: "No books yet.",
      products: products,
      page: page,
      totalPages: totalPages,
      pageLink: "/?page=",
    });
  } catch (err) {
    console.log(err);
    res.status(500).render("500");
  }
});

// ---------- Category: books of one category (the slug is in the URL) ----------
router.get("/category/:name", async function (req, res) {
  try {
    const [cats] = await pool.query("SELECT id, name, slug FROM categories WHERE slug = ?", [req.params.name]);
    if (cats.length === 0) {
      return res.status(404).render("404");
    }
    const category = cats[0];

    const page = getPage(req);
    const offset = (page - 1) * PER_PAGE;

    const [countRows] = await pool.query("SELECT COUNT(*) AS total FROM products WHERE category_id = ?", [category.id]);
    const totalPages = Math.ceil(countRows[0].total / PER_PAGE);

    const [products] = await pool.query(
      "SELECT p.id, p.title, p.author, p.summary, p.price, p.stock, pi.url AS image FROM products p LEFT JOIN product_images pi ON pi.product_id = p.id AND pi.is_main = TRUE WHERE p.category_id = ? ORDER BY p.created_at DESC, p.id DESC LIMIT ? OFFSET ?",
      [category.id, PER_PAGE, offset]
    );

    res.render("shop/list", {
      title: category.name,
      heading: category.name,
      emptyText: "There are no books in this category yet.",
      products: products,
      page: page,
      totalPages: totalPages,
      pageLink: "/category/" + category.slug + "?page=",
    });
  } catch (err) {
    console.log(err);
    res.status(500).render("500");
  }
});

// ---------- Search: LIKE on title, author and description ----------
router.get("/search", async function (req, res) {
  try {
    // ?q= could be missing or repeated, so only accept a plain string
    let q = "";
    if (typeof req.query.q === "string") {
      q = req.query.q.trim();
    }

    // Nothing typed: show an empty page instead of every book
    if (q === "") {
      return res.render("shop/list", {
        title: "Search",
        heading: "Search",
        emptyText: "Type a title or an author in the search box.",
        products: [],
        page: 1,
        totalPages: 0,
        pageLink: "/search?q=&page=",
      });
    }

    const page = getPage(req);
    const offset = (page - 1) * PER_PAGE;
    // The % signs are part of the value, not of the SQL, so it stays safe
    const like = "%" + q + "%";

    const [countRows] = await pool.query(
      "SELECT COUNT(*) AS total FROM products WHERE title LIKE ? OR author LIKE ? OR description LIKE ?",
      [like, like, like]
    );
    const totalPages = Math.ceil(countRows[0].total / PER_PAGE);

    const [products] = await pool.query(
      "SELECT p.id, p.title, p.author, p.summary, p.price, p.stock, pi.url AS image FROM products p LEFT JOIN product_images pi ON pi.product_id = p.id AND pi.is_main = TRUE WHERE p.title LIKE ? OR p.author LIKE ? OR p.description LIKE ? ORDER BY p.created_at DESC, p.id DESC LIMIT ? OFFSET ?",
      [like, like, like, PER_PAGE, offset]
    );

    res.render("shop/list", {
      title: "Search: " + q,
      heading: 'Results for "' + q + '"',
      emptyText: "No books match your search.",
      products: products,
      page: page,
      totalPages: totalPages,
      pageLink: "/search?q=" + encodeURIComponent(q) + "&page=",
    });
  } catch (err) {
    console.log(err);
    res.status(500).render("500");
  }
});

// ---------- Product details ----------
router.get("/product/:id", async function (req, res) {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(404).render("404");
    }

    const [products] = await pool.query(
      "SELECT p.id, p.title, p.author, p.summary, p.description, p.price, p.stock, c.name AS category_name, c.slug AS category_slug FROM products p JOIN categories c ON c.id = p.category_id WHERE p.id = ?",
      [id]
    );
    if (products.length === 0) {
      return res.status(404).render("404");
    }

    // Main image first, then the others (for the thumbnail gallery)
    const [images] = await pool.query(
      "SELECT url FROM product_images WHERE product_id = ? ORDER BY is_main DESC, id",
      [id]
    );

    // Reviews with the reviewer's name, newest first
    const [reviews] = await pool.query(
      "SELECT r.user_id, r.rating, r.comment, r.sentiment_score, r.created_at, u.name FROM reviews r JOIN users u ON u.id = r.user_id WHERE r.product_id = ? ORDER BY r.created_at DESC, r.id DESC",
      [id]
    );

    const feeling = sentimentSummary(reviews);

    let hasReviewed = false;
    if (req.session.user) {
      for (let review of reviews) {
        if (review.user_id === req.session.user.id) {
          hasReviewed = true;
        }
      }
    }

    // Average rating: add all ratings, divide by how many there are
    let average = 0;
    if (reviews.length > 0) {
      let sum = 0;
      for (let i = 0; i < reviews.length; i++) {
        sum = sum + reviews[i].rating;
      }
      average = sum / reviews.length;
    }

    // AI: books that were bought in the same orders as this one
    const alsoBought = await getAlsoBought(id);

    res.render("shop/product", {
      title: products[0].title,
      product: products[0],
      images: images,
      reviews: reviews,
      average: average,
      feeling: feeling,
      hasReviewed: hasReviewed,
      alsoBought: alsoBought,
    });
  } catch (err) {
    console.log(err);
    res.status(500).render("500");
  }
});

function sentimentSummary(reviews) {
  let positive = 0;
  let negative = 0;
  let scored = 0;
  for (let review of reviews) {
    if (review.sentiment_score === null) {
      review.mood = "neutral";
      continue;
    }
    scored = scored + 1;
    if (review.sentiment_score > 0) {
      review.mood = "positive";
      positive = positive + 1;
    } else if (review.sentiment_score < 0) {
      review.mood = "negative";
      negative = negative + 1;
    } else {
      review.mood = "neutral";
    }
  }

  if (scored === 0) {
    return null;
  }
  const percent = Math.round((positive / scored) * 100);
  let label = "mixed";
  if (percent >= 60) {
    label = "mostly positive";
  } else if (Math.round((negative / scored) * 100) >= 60) {
    label = "mostly negative";
  }
  return { label: label, percent: percent };
}

module.exports = router;
