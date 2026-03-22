<?php
// api/products.php
require_once 'config.php';

// Allow GET methodology
if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    // If an ID is provided, fetch a single product
    if (isset($_GET['id'])) {
        $stmt = $pdo->prepare('SELECT * FROM products WHERE id = ?');
        $stmt->execute([$_GET['id']]);
        $product = $stmt->fetch();
        
        if ($product) {
            echo json_encode(['success' => true, 'product' => $product]);
        } else {
            http_response_code(404);
            echo json_encode(['success' => false, 'message' => 'Product not found']);
        }
    } 
    // Else fetch all products
    else {
        // Optional search formatting
        $search = isset($_GET['search']) ? '%' . $_GET['search'] . '%' : null;
        
        if ($search) {
            $stmt = $pdo->prepare('SELECT * FROM products WHERE name LIKE ? OR description LIKE ? ORDER BY created_at DESC');
            $stmt->execute([$search, $search]);
        } else {
            $stmt = $pdo->query('SELECT * FROM products ORDER BY created_at DESC');
        }
        
        $products = $stmt->fetchAll();
        echo json_encode(['success' => true, 'products' => $products]);
    }
} else {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method Not Allowed']);
}
?>
