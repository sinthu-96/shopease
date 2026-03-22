<?php
// api/auth.php
require_once 'config.php';

$action = isset($_GET['action']) ? $_GET['action'] : '';

// Handle POST requests
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $data = json_decode(file_get_contents("php://input"));
    
    if (!$data) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'Invalid JSON input']);
        exit;
    }

    // Register
    if ($action === 'register') {
        if (empty($data->name) || empty($data->email) || empty($data->password)) {
            echo json_encode(['success' => false, 'message' => 'Name, email, and password are required']);
            exit;
        }

        // Check if email exists
        $stmt = $pdo->prepare('SELECT id FROM users WHERE email = ?');
        $stmt->execute([$data->email]);
        if ($stmt->fetch()) {
            echo json_encode(['success' => false, 'message' => 'Email is already registered']);
            exit;
        }

        $hashed_password = password_hash($data->password, PASSWORD_DEFAULT);
        
        $stmt = $pdo->prepare('INSERT INTO users (name, email, password) VALUES (?, ?, ?)');
        if ($stmt->execute([$data->name, $data->email, $hashed_password])) {
            $user_id = $pdo->lastInsertId();
            echo json_encode([
                'success' => true, 
                'message' => 'Registration successful',
                'user' => [
                    'id' => $user_id,
                    'name' => $data->name,
                    'email' => $data->email,
                    'role' => 'customer'
                ]
            ]);
        } else {
            echo json_encode(['success' => false, 'message' => 'Failed to register']);
        }
    } 
    // Login
    else if ($action === 'login') {
        if (empty($data->email) || empty($data->password)) {
            echo json_encode(['success' => false, 'message' => 'Email and password are required']);
            exit;
        }

        $stmt = $pdo->prepare('SELECT * FROM users WHERE email = ?');
        $stmt->execute([$data->email]);
        $user = $stmt->fetch();

        if ($user && password_verify($data->password, $user['password'])) {
            // Remove password from user object
            unset($user['password']);
            
            echo json_encode([
                'success' => true, 
                'message' => 'Login successful',
                'user' => $user
            ]);
        } else {
            echo json_encode(['success' => false, 'message' => 'Invalid email or password']);
        }
    } else {
        echo json_encode(['success' => false, 'message' => 'Invalid action']);
    }
} else {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method Not Allowed']);
}
?>
