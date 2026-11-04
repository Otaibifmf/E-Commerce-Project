// Middleware that protects routes. Use them like:
//   router.get("/cart", requireLogin, function (req, res) { ... });
//   router.get("/admin", requireAdmin, function (req, res) { ... });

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
function requireAdmin(req, res, next) {
  if (!req.session.user) {
    return requireLogin(req, res, next);
  }
  if (req.session.user.role !== "admin") {
    return res.status(403).render("403");
  }
  next();
}

module.exports = { requireLogin, requireAdmin };
