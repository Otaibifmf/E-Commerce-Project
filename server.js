// Ecom Bookstore - main server file.
// Start with: npm run dev  (reads settings from .env)
const express = require("express");
const session = require("express-session");
const locals = require("./middleware/locals");

const app = express();
const PORT = process.env.PORT || 3000;

// EJS views live in the "views" folder (Ch 11.5)
app.set("views", "views");
app.set("view engine", "ejs");

// Serve CSS, browser JS and images from the "public" folder
app.use(express.static("public"));

// Read form posts (req.body) and JSON bodies (fetch)
app.use(express.urlencoded({ extended: false }));
app.use(express.json());

// Session-based login (Ch 11.3). The cookie only holds a session id;
// the user data stays on the server in req.session.
app.use(
  session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false, // no cookie until something is stored
    cookie: {
      httpOnly: true, // browser JavaScript can't read the cookie
      maxAge: 2 * 60 * 60 * 1000, // session expires after 2 hours
    },
  })
);

// Values every view needs: user, cart count, categories, flash
app.use(locals);

// Routes
app.use(require("./routes/auth"));
app.use(require("./routes/account"));
app.use(require("./routes/admin"));
app.use(require("./routes/adminProducts"));
app.use(require("./routes/adminCategories"));
app.use(require("./routes/adminUsers"));
app.use(require("./routes/adminOrders"));
app.use(require("./routes/adminMessages"));
app.use(require("./routes/pages"));
app.use(require("./routes/shop"));
app.use(require("./routes/cart"));
app.use(require("./routes/checkout"));
app.use(require("./routes/orders"));
app.use(require("./routes/coupons"));
app.use(require("./routes/reviews"));

// 404: no route above matched this URL
app.use(function (req, res) {
  res.status(404).render("404");
});

app.listen(PORT, function () {
  console.log("Listening on port " + PORT + "...");
});
