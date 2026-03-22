-- MySQL dump for ShopEase E-commerce platform
CREATE DATABASE IF NOT EXISTS shopease;
USE shopease;

-- Users table
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    role ENUM('customer', 'admin') DEFAULT 'customer',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Products table
CREATE TABLE IF NOT EXISTS products (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    price DECIMAL(10, 2) NOT NULL,
    image_url VARCHAR(255),
    stock INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Cart table (for persistent carts)
CREATE TABLE IF NOT EXISTS cart (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    product_id INT NOT NULL,
    quantity INT DEFAULT 1,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    UNIQUE KEY user_product (user_id, product_id)
);

-- Orders table
CREATE TABLE IF NOT EXISTS orders (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    total_amount DECIMAL(10, 2) NOT NULL,
    status ENUM('pending', 'processing', 'completed', 'cancelled') DEFAULT 'pending',
    shipping_address TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Order Items table
CREATE TABLE IF NOT EXISTS order_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    order_id INT NOT NULL,
    product_id INT NOT NULL,
    quantity INT NOT NULL,
    price DECIMAL(10, 2) NOT NULL,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

-- Seed some initial products
INSERT INTO products (name, description, price, image_url, stock) VALUES
('Premium Wireless Headphones', 'High-quality noise-canceling wireless headphones with 30-hour battery life.', 199.99, 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&q=80', 50),
('Smart Fitness Watch', 'Track your activity, heart rate, and sleep with water-resistant design.', 129.50, 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&q=80', 100),
('Ultra HD 4K Monitor', '27-inch 4K resolution monitor for crystal clear productivity and gaming.', 349.00, 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=800&q=80', 30),
('Mechanical Gaming Keyboard', 'RGB backlit keyboard with tactile switches for satisfying typing.', 89.99, 'https://images.unsplash.com/photo-1595225476474-87563907a212?w=800&q=80', 75),
('Ergonomic Office Chair', 'Breathable mesh chair with lumbar support for long working hours.', 249.99, 'https://images.unsplash.com/photo-1505843490538-5133c6c7d0e1?w=800&q=80', 20),
('Portable SSD 1TB', 'High-speed external solid state drive for reliable storage on the go.', 109.99, 'https://images.unsplash.com/photo-1531492746076-161ca9bcad58?w=800&q=80', 150)
ON DUPLICATE KEY UPDATE name=name;
