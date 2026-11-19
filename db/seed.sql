-- db/seed.sql (B1) - test data for the bookstore
-- Load AFTER schema.sql. Both users have the password: Password123!
USE bookstore;

-- 1. Users (same bcrypt hash, 12 rounds)
INSERT INTO users (id, name, email, password_hash, phone, address, role) VALUES
(1, 'Admin', 'admin@books.test', '$2b$12$H/vmMYhBoRDDp4qn2xpX8.s0hweZAeVLwk.xVNE.NNm6oDmLT/3Fm', '0500000001', 'Dammam, Saudi Arabia', 'admin'),
(2, 'Test User', 'user@books.test', '$2b$12$H/vmMYhBoRDDp4qn2xpX8.s0hweZAeVLwk.xVNE.NNm6oDmLT/3Fm', '0500000002', 'Khobar, Saudi Arabia', 'user');

-- 2. Categories
INSERT INTO categories (id, name, slug) VALUES
(1, 'Fiction', 'fiction'),
(2, 'Science', 'science'),
(3, 'History', 'history'),
(4, 'Self-Help', 'self-help'),
(5, 'Children', 'children'),
(6, 'Technology', 'technology');

-- 3. Products (24 books, 4 per category)
INSERT INTO products (id, category_id, title, author, summary, description, price, stock) VALUES
(1, 1, 'The Alchemist', 'Paulo Coelho', 'A shepherd boy follows his dream across the desert.', 'Santiago, a young Andalusian shepherd, travels from Spain to Egypt in search of treasure and learns to listen to his heart along the way.', 39.00, 15),
(2, 1, 'Animal Farm', 'George Orwell', 'A farm revolt slowly turns into tyranny.', 'The animals of Manor Farm overthrow their owner, but the pigs who lead the revolution soon become as bad as the humans they replaced.', 29.00, 12),
(3, 1, 'To Kill a Mockingbird', 'Harper Lee', 'A lawyer defends an innocent man in the American South.', 'Seen through the eyes of young Scout Finch, this novel explores racism and justice in a small Alabama town.', 45.00, 10),
(4, 1, 'The Great Gatsby', 'F. Scott Fitzgerald', 'Wealth, love and illusion in the Jazz Age.', 'Nick Carraway watches his mysterious neighbour Jay Gatsby chase a dream that can never come true.', 35.00, 14),
(5, 2, 'Cosmos', 'Carl Sagan', 'A journey through the universe and our place in it.', 'Carl Sagan traces the history of astronomy and explains how science helps us understand space, time and life.', 55.00, 9),
(6, 2, 'A Brief History of Time', 'Stephen Hawking', 'Black holes, the Big Bang and the nature of time.', 'Hawking explains the biggest questions in physics in language ordinary readers can follow.', 49.00, 11),
(7, 2, 'The Selfish Gene', 'Richard Dawkins', 'Evolution seen from the point of view of genes.', 'Dawkins argues that genes, not individuals, are the main units of natural selection.', 52.00, 8),
(8, 2, 'The Origin of Species', 'Charles Darwin', 'The foundation of evolutionary biology.', 'Darwin presents the evidence for evolution by natural selection after years of travel and study.', 60.00, 7),
(9, 3, 'Sapiens', 'Yuval Noah Harari', 'A brief history of humankind.', 'Harari follows humans from the Stone Age to the modern day and asks how we came to rule the planet.', 65.00, 20),
(10, 3, 'Guns, Germs, and Steel', 'Jared Diamond', 'Why some societies came to dominate others.', 'Diamond looks at geography and environment to explain the different paths taken by human societies.', 58.00, 9),
(11, 3, 'SPQR', 'Mary Beard', 'A new history of ancient Rome.', 'Mary Beard retells the story of Rome from its origins to the early empire with fresh eyes.', 62.00, 6),
(12, 3, 'The Silk Roads', 'Peter Frankopan', 'World history seen from the East.', 'Frankopan shows how trade routes linking East and West shaped the course of history.', 70.00, 8),
(13, 4, 'Atomic Habits', 'James Clear', 'Small changes that lead to remarkable results.', 'A practical guide to building good habits and breaking bad ones using tiny daily improvements.', 50.00, 25),
(14, 4, 'Deep Work', 'Cal Newport', 'Rules for focused success in a distracted world.', 'Newport explains why deep, focused work is rare and valuable and how to train yourself to do it.', 45.00, 13),
(15, 4, 'Man''s Search for Meaning', 'Viktor E. Frankl', 'Finding purpose in the hardest of circumstances.', 'Frankl describes his time in Nazi camps and the lessons he drew about meaning and resilience.', 38.00, 16),
(16, 4, 'The Power of Habit', 'Charles Duhigg', 'Why we do what we do and how to change it.', 'Duhigg explores the science of habit formation in people, companies and societies.', 42.00, 12),
(17, 5, 'Charlotte''s Web', 'E. B. White', 'A pig, a spider and a very special friendship.', 'Wilbur the pig is saved from the butcher by his clever friend Charlotte, who weaves words into her web.', 30.00, 18),
(18, 5, 'Matilda', 'Roald Dahl', 'A gifted girl stands up to cruel adults.', 'Matilda uses her brilliant mind and a touch of magic to deal with her awful parents and the terrifying headmistress.', 28.00, 17),
(19, 5, 'The Little Prince', 'Antoine de Saint-Exupery', 'A prince travels from planet to planet.', 'A pilot stranded in the desert meets a little prince who teaches him about love, loss and what really matters.', 25.00, 22),
(20, 5, 'Where the Wild Things Are', 'Maurice Sendak', 'Max sails away to a land of wild creatures.', 'After being sent to bed without supper, Max imagines a journey to where the wild things are and becomes their king.', 32.00, 10),
(21, 6, 'Clean Code', 'Robert C. Martin', 'A handbook of agile software craftsmanship.', 'Martin shows how to write code that is easy to read, test and maintain, with many practical examples.', 85.00, 10),
(22, 6, 'The Pragmatic Programmer', 'Andrew Hunt and David Thomas', 'Tips and habits of a better developer.', 'A classic collection of practical advice that helps programmers grow from beginners into craftspeople.', 90.00, 9),
(23, 6, 'Eloquent JavaScript', 'Marijn Haverbeke', 'A modern introduction to programming in JavaScript.', 'Teaches the JavaScript language and programming concepts with exercises and small projects.', 75.00, 15),
(24, 6, 'Designing Data-Intensive Applications', 'Martin Kleppmann', 'The big ideas behind reliable, scalable systems.', 'Kleppmann explains how databases, queues and distributed systems really work and how to choose between them.', 110.00, 7);

-- 4. Images: every book gets a main image (-front) and a second image (-back)
INSERT INTO product_images (product_id, url, is_main)
SELECT id, CONCAT('/uploads/seed/', id, '-front.jpg'), TRUE FROM products;

INSERT INTO product_images (product_id, url, is_main)
SELECT id, CONCAT('/uploads/seed/', id, '-back.jpg'), FALSE FROM products;

-- 5. Reviews (12, each user reviews a given book at most once)
INSERT INTO reviews (product_id, user_id, rating, comment, sentiment_score) VALUES
(1, 2, 5, 'Absolutely loved this book, a beautiful and inspiring story.', 6),
(1, 1, 4, 'A great read with a wonderful message.', 5),
(2, 2, 5, 'Brilliant and powerful. I could not put it down.', 4),
(3, 2, 5, 'An amazing classic, truly excellent writing.', 5),
(4, 1, 2, 'Boring and slow, I did not enjoy it much.', -3),
(5, 2, 4, 'Fascinating and well written.', 3),
(9, 2, 5, 'Fantastic book, very interesting and easy to read.', 6),
(10, 1, 1, 'Terrible, too long and a waste of money.', -5),
(13, 2, 5, 'Great practical advice that really works.', 5),
(13, 1, 3, 'It is okay, nothing special.', 0),
(21, 2, 4, 'Good book for every developer.', 3),
(22, 1, 1, 'Awful, confusing and disappointing.', -5);

-- 6. Coupons
INSERT INTO coupons (id, code, discount_percent, min_order, expires_at, active) VALUES
(1, 'WELCOME10', 10, 0, NULL, TRUE),
(2, 'BOOKS25', 25, 200, NULL, TRUE);

-- 7. Two past orders for user@books.test (id 2); totals add up: subtotal - discount = total
INSERT INTO orders (id, user_id, coupon_id, subtotal, discount, total, shipping_address, payment_method, status) VALUES
(1, 2, NULL, 68.00, 0.00, 68.00, 'Khobar, Saudi Arabia', 'cod', 'delivered'),
(2, 2, 1, 185.00, 18.50, 166.50, 'Khobar, Saudi Arabia', 'cod', 'pending');

INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES
(1, 1, 1, 39.00),
(1, 2, 1, 29.00),
(2, 13, 2, 50.00),
(2, 21, 1, 85.00);
