# Ecom Bookstore

Online bookstore for ITAP 4371 E-Commerce, built with Node.js, Express, MySQL and EJS.

**Team:** Fahad · Yaseen

## Requirements

- Node.js 20.6 or newer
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
3. Create the database, its tables and the test data. The first line deletes
   any old `bookstore` database, so you can run these steps again to start fresh:
   ```
   mysql -u root -p -e "DROP DATABASE IF EXISTS bookstore"
   mysql -u root -p < db/schema.sql
   mysql -u root -p < db/migrations/A_001_add_contact_messages.sql
   mysql -u root -p < db/migrations/A_002_add_password_resets.sql
   mysql -u root -p < db/seed.sql
   ```
4. Start the server:
   ```
   npm run dev
   ```
5. Open http://localhost:3000

## Demo accounts

| Role  | Email            | Password     |
| ----- | ---------------- | ------------ |
| Admin | admin@books.test | Password123! |
| User  | user@books.test  | Password123! |

Test coupons: `WELCOME10` (10% off) and `BOOKS25` (25% off orders of 200 or more).

## Project structure

```
server.js           app setup, session, error pages
config/db.js        MySQL connection pool
db/schema.sql       database tables
db/ER-Diagram.png   ER diagram of all 11 tables
db/migrations/      tables added after the schema (run after schema.sql)
db/seed.sql         test data: users, categories, books, reviews, coupons, orders
middleware/         requireLogin / requireAdmin, values shared by all views
routes/             one file per feature
services/           shared queries (customers also bought)
views/              EJS pages and partials (header, footer, flash)
public/             CSS, browser JS and images
public/uploads/seed book images used by the test data
```
