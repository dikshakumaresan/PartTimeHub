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

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(204);
    exit;
}

$sessionHandlerPath = __DIR__ . "/../session-handler.php";

if (file_exists($sessionHandlerPath)) {
    require_once $sessionHandlerPath;
}

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);
    echo json_encode([
        "success" => false,
        "message" => "Invalid request method."
    ]);
    exit;
}

try {

    require_once __DIR__ . "/../db.php";

    $data = json_decode(file_get_contents("php://input"), true);

    if (!is_array($data)) {
        http_response_code(400);
        echo json_encode([
            "success" => false,
            "message" => "Invalid JSON data."
        ]);
        exit;
    }

    $email = strtolower(trim($data["email"] ?? ""));
    $password = $data["password"] ?? "";

    if ($email === "" || !is_string($password) || $password === "") {
        http_response_code(400);
        echo json_encode([
            "success" => false,
            "message" => "Email and password are required."
        ]);
        exit;
    }

    // Use LOWER(email) and ORDER BY id DESC to match the newest account
    $sql = "SELECT id, name, email, password, role
            FROM users
            WHERE LOWER(email) = :email
            ORDER BY id DESC
            LIMIT 1";

    $stmt = $conn->prepare($sql);
    $stmt->execute([":email" => $email]);

    $user = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$user) {
        http_response_code(401);
        echo json_encode([
            "success" => false,
            "message" => "DEBUG: No user found for email=" . $email
        ]);
        exit;
    }

    $storedHash = $user["password"];

    if (!is_string($storedHash) ||
    !password_verify($password, $storedHash)) {

    http_response_code(401);
    echo json_encode([
        "success" => false,
        "message" => "DEBUG: id=" . $user["id"] .
                     ", pass_len=" . strlen($password) .
                     ", hash_start=" . substr($storedHash, 0, 7) .
                     ", hex_pass=" . bin2hex($password)
    ]);
    exit;
    }

    session_regenerate_id(true);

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

    error_log("Login error: " . $e->getMessage());

    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => "Login failed. Please try again."
    ]);

    exit;
}

?>