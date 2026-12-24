<?php

$allowedOrigins = [
    "http://localhost:5173",
    "https://parttimehub-deploy.vercel.app"
];

$origin = $_SERVER["HTTP_ORIGIN"] ?? "";

if (in_array($origin, $allowedOrigins, true)) {
    header("Access-Control-Allow-Origin: " . $origin);
}

header("Vary: Origin");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header("Access-Control-Allow-Credentials: true");
header("Content-Type: application/json; charset=UTF-8");

// Handle preflight
if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(200);
    exit;
}

// Load custom session handler
$sessionHandlerPath = __DIR__ . "/../session-handler.php";

if (file_exists($sessionHandlerPath)) {
    require_once $sessionHandlerPath;
}

// Start session
if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

// Allow only POST
if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);

    echo json_encode([
        "success" => false,
        "message" => "Invalid request method."
    ]);

    exit;
}

// Database connection
require_once __DIR__ . "/../db.php";

// Read JSON
$data = json_decode(file_get_contents("php://input"), true);

if (!is_array($data)) {
    http_response_code(400);

    echo json_encode([
        "success" => false,
        "message" => "Invalid JSON data."
    ]);

    exit;
}

// Get login details
$email = trim($data["email"] ?? "");
$password = $data["password"] ?? "";

// Input diagnostic
error_log(
    "LOGIN INPUT DEBUG: " .
    "password_type=" . gettype($password) .
    ", password_bytes=" .
    (is_string($password) ? strlen($password) : -1)
);

// Validate required fields
if ($email === "" || !is_string($password) || $password === "") {
    http_response_code(400);

    echo json_encode([
        "success" => false,
        "message" => "Email and password are required."
    ]);

    exit;
}

try {

    // Find user by email
    $sql = "SELECT id, name, email, password, role
            FROM users
            WHERE email = :email
            LIMIT 1";

    $stmt = $pdo->prepare($sql);

    $stmt->execute([
        ":email" => $email
    ]);

    $user = $stmt->fetch(PDO::FETCH_ASSOC);

    // User not found
    if (!$user) {

        error_log(
            "LOGIN DEBUG: User not found."
        );

        http_response_code(401);

        echo json_encode([
            "success" => false,
            "message" => "Invalid email or password."
        ]);

        exit;
    }

    // Verify password
    $passwordVerified = password_verify(
        $password,
        $user["password"]
    );

    // Detailed diagnostic without exposing password/hash
    error_log(
        "LOGIN DEBUG: " .
        "user_id=" . $user["id"] .
        ", password_bytes=" . strlen($password) .
        ", stored_hash_length=" . strlen($user["password"]) .
        ", verification=" .
        ($passwordVerified ? "MATCH" : "NO MATCH")
    );

    // Reject invalid password
    if (!$passwordVerified) {

        http_response_code(401);

        echo json_encode([
            "success" => false,
            "message" => "Invalid email or password."
        ]);

        exit;
    }

    // Regenerate session ID after successful authentication
    session_regenerate_id(true);

    // Store authenticated user
    $_SESSION["user"] = [
        "id" => $user["id"],
        "name" => $user["name"],
        "email" => $user["email"],
        "role" => $user["role"]
    ];

    http_response_code(200);

    echo json_encode([
        "success" => true,
        "message" => "Login successful!",
        "user" => $_SESSION["user"]
    ]);

    exit;

} catch (Throwable $e) {

    error_log(
        "Login error: " . $e->getMessage()
    );

    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => "Login failed. Please try again."
    ]);

    exit;
}

?>
