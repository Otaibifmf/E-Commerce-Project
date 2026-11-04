// Ecom Bookstore - main server file.
// Start with: npm run dev  (reads settings from .env)
const express = require("express");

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

app.listen(PORT, function () {
  console.log("Listening on port " + PORT + "...");
});
