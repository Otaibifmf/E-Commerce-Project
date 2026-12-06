// AI feature (moderate): "Customers who bought this also bought".
// Looks at every order that contains this book and counts the other
// books in those orders. The books that appear together most often
// are the best suggestions (a co-occurrence query).
const pool = require("../config/db");

// Returns up to 4 books, most often bought together first:
// [{ id, title, author, summary, price, image, times }]
// "mine" = rows of this book, "other" = the other books in the same orders.
// Cancelled orders and out-of-stock books are left out.
async function getAlsoBought(productId) {
  const [books] = await pool.query(
    "SELECT products.id, products.title, products.author, products.summary, products.price, " +
      "product_images.url AS image, COUNT(*) AS times " +
      "FROM order_items AS mine " +
      "JOIN order_items AS other ON other.order_id = mine.order_id " +
      "JOIN orders ON orders.id = mine.order_id " +
      "JOIN products ON products.id = other.product_id " +
      "JOIN product_images ON product_images.product_id = products.id AND product_images.is_main = TRUE " +
      "WHERE mine.product_id = ? AND other.product_id <> ? " +
      "AND orders.status <> 'cancelled' AND products.stock > 0 " +
      "GROUP BY products.id, products.title, products.author, products.summary, products.price, product_images.url " +
      "ORDER BY times DESC, products.title LIMIT 4",
    [productId, productId]
  );
  return books;
}

module.exports = { getAlsoBought };
