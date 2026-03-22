<?php
// api/orders.php
require_once 'config.php';

$user_id = isset($_GET['user_id']) ? intval($_GET['user_id']) : 0;

if (!$user_id && $_SERVER['REQUEST_METHOD'] !== 'OPTIONS') {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'User ID is required']);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    if (isset($_GET['id'])) {
        // Get specific order details
        $order_id = intval($_GET['id']);
        
        // Fetch order info
        $stmt = $pdo->prepare('SELECT * FROM orders WHERE id = ? AND user_id = ?');
        $stmt->execute([$order_id, $user_id]);
        $order = $stmt->fetch();
        
        if ($order) {
            // Fetch order items
            $itemStmt = $pdo->prepare('
                SELECT oi.*, p.name, p.image_url 
                FROM order_items oi 
                JOIN products p ON oi.product_id = p.id 
                WHERE oi.order_id = ?
            ');
            $itemStmt->execute([$order_id]);
            $items = $itemStmt->fetchAll();
            
            $order['items'] = $items;
            echo json_encode(['success' => true, 'order' => $order]);
        } else {
            http_response_code(404);
            echo json_encode(['success' => false, 'message' => 'Order not found']);
        }
    } else {
        // Get all orders for user
        $stmt = $pdo->prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC');
        $stmt->execute([$user_id]);
        $orders = $stmt->fetchAll();
        
        echo json_encode(['success' => true, 'orders' => $orders]);
    }
} 
else if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $data = json_decode(file_get_contents("php://input"));
    
    if (!$data || empty($data->shipping_address)) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'Shipping address is required']);
        exit;
    }
    
    try {
        // Start transaction
        $pdo->beginTransaction();
        
        // 1. Get cart items 
        $stmt = $pdo->prepare('
            SELECT c.*, p.price, p.stock 
            FROM cart c 
            JOIN products p ON c.product_id = p.id 
            WHERE c.user_id = ?
        ');
        $stmt->execute([$user_id]);
        $cartItems = $stmt->fetchAll();
        
        if (count($cartItems) === 0) {
            throw new Exception('Cart is empty');
        }
        
        $total_amount = 0;
        foreach ($cartItems as $item) {
            $total_amount += ($item['price'] * $item['quantity']);
            
            // Check stock
            if ($item['stock'] < $item['quantity']) {
                throw new Exception("Not enough stock for product ID {$item['product_id']}");
            }
        }
        
        // 2. Create order
        $orderStmt = $pdo->prepare('INSERT INTO orders (user_id, total_amount, shipping_address, status) VALUES (?, ?, ?, "processing")');
        $orderStmt->execute([$user_id, $total_amount, $data->shipping_address]);
        $order_id = $pdo->lastInsertId();
        
        // 3. Add order items & update stock
        $itemInsert = $pdo->prepare('INSERT INTO order_items (order_id, product_id, quantity, price) VALUES (?, ?, ?, ?)');
        $stockUpdate = $pdo->prepare('UPDATE products SET stock = stock - ? WHERE id = ?');
        
        foreach ($cartItems as $item) {
            $itemInsert->execute([$order_id, $item['product_id'], $item['quantity'], $item['price']]);
            $stockUpdate->execute([$item['quantity'], $item['product_id']]);
        }
        
        // 4. Clear cart
        $clearCart = $pdo->prepare('DELETE FROM cart WHERE user_id = ?');
        $clearCart->execute([$user_id]);
        
        // Commit
        $pdo->commit();
        
        echo json_encode([
            'success' => true, 
            'message' => 'Order placed successfully',
            'order_id' => $order_id
        ]);
        
    } catch (Exception $e) {
        $pdo->rollBack();
        echo json_encode(['success' => false, 'message' => 'Checkout failed: ' . $e->getMessage()]);
    }
} else {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method Not Allowed']);
}
?>
