# Ecom Bookstore

Online bookstore for ITAP 4371 E-Commerce, built with Node.js, Express, MySQL and EJS.

**Team:** Fahad · Yaseen

## Requirements

- Node.js 20 or newer
- MySQL 8 or newer

## How to run

1. Install the packages:
   ```
   npm install
   ```
2. Create your settings file and fill in your MySQL password:
   ```
   cp .env.example .env
   ```
3. Create the database and tables:
   ```
   mysql -u root -p < db/schema.sql
   ```
4. Start the server:
   ```
   npm run dev
   ```
5. Open http://localhost:3000

## Project structure

```
server.js        app setup, session, error pages
config/db.js     MySQL connection pool
db/schema.sql    database tables
middleware/      requireLogin / requireAdmin, values shared by all views
routes/          one file per feature
views/           EJS pages and partials (header, footer, flash)
public/          CSS, browser JS and images
```
