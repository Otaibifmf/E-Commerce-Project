-- Reset-password links (Forgot password page). Each row is one link that works
-- for 30 minutes and is deleted once the password has been changed.
-- Run once with: mysql -u root -p < db/migrations/A_002_add_password_resets.sql
USE bookstore;

CREATE TABLE password_resets (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  token VARCHAR(64) NOT NULL UNIQUE,         -- random code in the /reset/:token link
  expires_at DATETIME NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
