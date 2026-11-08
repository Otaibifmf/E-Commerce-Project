-- Messages sent from the Contact page (read by admins on /admin/messages).
-- Run once with: mysql -u root -p < db/migrations/A_001_add_contact_messages.sql
USE bookstore;

CREATE TABLE contact_messages (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
