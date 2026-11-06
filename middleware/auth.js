// Middleware that protects routes. Use them like:
//   router.get("/cart", requireLogin, function (req, res) { ... });
//   router.get("/admin", requireAdmin, function (req, res) { ... });
const pool = require("../config/db");

// Only logged-in users may continue. Others go to the login page.
function requireLogin(req, res, next) {
  if (req.session.user) {
    return next();
  }
  req.session.flash = { type: "error", text: "Please log in first" };
  res.redirect("/login");
}

// Only admins may continue. Logged-out users go to login,
// logged-in normal users get a 403 page.
async function requireAdmin(req, res, next) {
  if (!req.session.user) {
    return requireLogin(req, res, next);
  }
  try {
    // Read the role from the database, not the session, so an admin who was
    // just made a normal user loses the admin pages on their next click
    const [rows] = await pool.query("SELECT role FROM users WHERE id = ?", [req.session.user.id]);
    if (rows.length === 0 || rows[0].role !== "admin") {
      return res.status(403).render("403");
    }
    next();
  } catch (err) {
    console.log(err);
    res.status(500).render("500");
  }
}

module.exports = { requireLogin, requireAdmin };
