
<?php

// CORS configuration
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

// Handle preflight request
if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(200);
    exit;
}

// Session configuration
$isProduction = ($origin === "https://parttimehub-deploy.vercel.app");

session_set_cookie_params([
    "lifetime" => 0,
    "path" => "/",
    "secure" => $isProduction,
    "httponly" => true,
    "samesite" => $isProduction ? "None" : "Lax"
]);

session_start();

// Accept only POST
if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);
    echo json_encode([
        "success" => false,
        "message" => "Invalid request method."
    ]);
    exit;
}

// Check login
if (!isset($_SESSION["user"]["id"])) {
    http_response_code(401);
    echo json_encode([
        "success" => false,
        "message" => "Please log in first."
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
        "message" => "Invalid request data."
    ]);
    exit;
}

// Get password fields
$currentPassword = $data["current_password"] ?? "";
$newPassword = $data["new_password"] ?? "";
$confirmPassword = $data["confirm_password"] ?? "";

// Validate fields
if (
    $currentPassword === "" ||
    $newPassword === "" ||
    $confirmPassword === ""
) {
    http_response_code(400);
    echo json_encode([
        "success" => false,
        "message" => "All password fields are required."
    ]);
    exit;
}

// Validate new password length
if (strlen($newPassword) < 8) {
    http_response_code(400);
    echo json_encode([
        "success" => false,
        "message" => "New password must contain at least 8 characters."
    ]);
    exit;
}

// Check confirmation
if ($newPassword !== $confirmPassword) {
    http_response_code(400);
    echo json_encode([
        "success" => false,
        "message" => "New password and confirmation do not match."
    ]);
    exit;
}

// Prevent reusing the current password
if ($currentPassword === $newPassword) {
    http_response_code(400);
    echo json_encode([
        "success" => false,
        "message" => "Your new password must be different from your current password."
    ]);
    exit;
}

try {

    $userId = $_SESSION["user"]["id"];

    // Get current password hash
    $stmt = $pdo->prepare(
        "SELECT password FROM users WHERE id = :id LIMIT 1"
    );

    $stmt->execute([
        ":id" => $userId
    ]);

    $user = $stmt->fetch();

    if (!$user || !password_verify($currentPassword, $user["password"])) {
        http_response_code(401);
        echo json_encode([
            "success" => false,
            "message" => "Your current password is incorrect."
        ]);
        exit;
    }

    // Hash the new password
    $hashedPassword = password_hash($newPassword, PASSWORD_DEFAULT);

    // Update password
    $stmt = $pdo->prepare(
        "UPDATE users SET password = :password WHERE id = :id"
    );

    $stmt->execute([
        ":password" => $hashedPassword,
        ":id" => $userId
    ]);

    echo json_encode([
        "success" => true,
        "message" => "Password changed successfully."
    ]);

} catch (PDOException $e) {

    error_log("Change password error: " . $e->getMessage());

    http_response_code(500);
    echo json_encode([
        "success" => false,
        "message" => "Unable to change password. Please try again."
    ]);
}

?>
