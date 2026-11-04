// MySQL connection pool (Ch 12.3).
// A pool keeps a few connections open and reuses them, so every route
// can simply call pool.query(sql, [values]).
const mysql = require("mysql2/promise");

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
});

module.exports = pool;
