<?php
// api/cart.php
require_once 'config.php';

$action = isset($_GET['action']) ? $_GET['action'] : '';
$user_id = isset($_GET['user_id']) ? intval($_GET['user_id']) : 0;

if (!$user_id && $_SERVER['REQUEST_METHOD'] !== 'OPTIONS') {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'User ID is required']);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    // Get all cart items for a user
    $stmt = $pdo->prepare('
        SELECT c.id as cart_id, c.quantity, p.* 
        FROM cart c 
        JOIN products p ON c.product_id = p.id 
        WHERE c.user_id = ?
    ');
    $stmt->execute([$user_id]);
    $items = $stmt->fetchAll();
    
    // Calculate subtotal
    $subtotal = 0;
    foreach ($items as $item) {
        $subtotal += ($item['price'] * $item['quantity']);
    }
    
    echo json_encode(['success' => true, 'items' => $items, 'subtotal' => $subtotal]);
} 
else if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $data = json_decode(file_get_contents("php://input"));
    
    if (!$data) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'Invalid JSON input']);
        exit;
    }

    if ($action === 'add') {
        if (empty($data->product_id)) {
            echo json_encode(['success' => false, 'message' => 'Product ID is required']);
            exit;
        }

        $qty = isset($data->quantity) ? intval($data->quantity) : 1;

        // Check if item already in cart
        $stmt = $pdo->prepare('SELECT id, quantity FROM cart WHERE user_id = ? AND product_id = ?');
        $stmt->execute([$user_id, $data->product_id]);
        $existing = $stmt->fetch();

        if ($existing) {
            // Update quantity
            $new_qty = $existing['quantity'] + $qty;
            $update = $pdo->prepare('UPDATE cart SET quantity = ? WHERE id = ?');
            $update->execute([$new_qty, $existing['id']]);
        } else {
            // Insert new cart item
            $insert = $pdo->prepare('INSERT INTO cart (user_id, product_id, quantity) VALUES (?, ?, ?)');
            $insert->execute([$user_id, $data->product_id, $qty]);
        }
        
        echo json_encode(['success' => true, 'message' => 'Item added to cart']);
    }
    else if ($action === 'update') {
        if (empty($data->cart_id) || !isset($data->quantity)) {
            echo json_encode(['success' => false, 'message' => 'Cart ID and quantity are required']);
            exit;
        }
        
        $qty = intval($data->quantity);
        if ($qty <= 0) {
            // Remove item
            $del = $pdo->prepare('DELETE FROM cart WHERE id = ? AND user_id = ?');
            $del->execute([$data->cart_id, $user_id]);
        } else {
            // Update
            $update = $pdo->prepare('UPDATE cart SET quantity = ? WHERE id = ? AND user_id = ?');
            $update->execute([$qty, $data->cart_id, $user_id]);
        }
        
        echo json_encode(['success' => true, 'message' => 'Cart updated']);
    }
    else if ($action === 'remove') {
        if (empty($data->cart_id)) {
            echo json_encode(['success' => false, 'message' => 'Cart ID is required']);
            exit;
        }
        
        $del = $pdo->prepare('DELETE FROM cart WHERE id = ? AND user_id = ?');
        $del->execute([$data->cart_id, $user_id]);
        
        echo json_encode(['success' => true, 'message' => 'Item removed from cart']);
    }
    else if ($action === 'clear') {
        $del = $pdo->prepare('DELETE FROM cart WHERE user_id = ?');
        $del->execute([$user_id]);
        
        echo json_encode(['success' => true, 'message' => 'Cart cleared']);
    }
    else {
        echo json_encode(['success' => false, 'message' => 'Invalid action']);
    }
} else {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method Not Allowed']);
}
?>
