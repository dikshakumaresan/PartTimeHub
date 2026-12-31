<?php

header("Content-Type: application/json; charset=UTF-8");

$allowedOrigins = [
    "http://localhost:5173",
    "https://parttimehub-deploy.vercel.app"
];

$origin = $_SERVER["HTTP_ORIGIN"] ?? "";

if (in_array($origin, $allowedOrigins, true)) {
    header("Access-Control-Allow-Origin: " . $origin);
}

header("Vary: Origin");
header("Access-Control-Allow-Credentials: true");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");

// Handle preflight
if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(204);
    exit;
}

// Allow only POST
if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);
    echo json_encode([
        "success" => false,
        "message" => "Only POST requests are allowed"
    ]);
    exit;
}

// Read JSON
$data = json_decode(file_get_contents("php://input"), true);

if (!is_array($data)) {
    http_response_code(400);
    echo json_encode([
        "success" => false,
        "message" => "Invalid request data"
    ]);
    exit;
}

// Get registration details
$name = trim($data["name"] ?? "");
$email = trim($data["email"] ?? "");
$password = $data["password"] ?? "";
$phone = trim($data["phone"] ?? "");
$role = $data["role"] ?? "job_seeker";

// Validate required fields
if ($name === "" || $email === "" || $password === "") {
    http_response_code(400);
    echo json_encode([
        "success" => false,
        "message" => "Name, email and password are required"
    ]);
    exit;
}

// Validate email
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    http_response_code(400);
    echo json_encode([
        "success" => false,
        "message" => "Enter a valid email address"
    ]);
    exit;
}

// Validate password
if (!is_string($password) || strlen($password) < 8) {
    http_response_code(400);
    echo json_encode([
        "success" => false,
        "message" => "Password must contain at least 8 characters"
    ]);
    exit;
}

// Validate role
if (!in_array($role, ["job_seeker", "employer"], true)) {
    http_response_code(400);
    echo json_encode([
        "success" => false,
        "message" => "Invalid user role"
    ]);
    exit;
}

try {

    // Database connection
    require_once __DIR__ . "/../db.php";

    // Generate unique user ID from TiDB sequence
    $idStmt = $conn->query("SELECT NEXTVAL(users_id_seq)");
    $userId = (int) $idStmt->fetchColumn();

    if ($userId <= 0) {
        throw new RuntimeException("Failed to generate user ID");
    }

    // Generate password hash
    $hashedPassword = password_hash($password, PASSWORD_DEFAULT);

    if ($hashedPassword === false) {
        throw new RuntimeException("Password hashing failed");
    }

    // Insert user
    $sql = "INSERT INTO users
            (id, name, email, password, phone, role)
            VALUES
            (:id, :name, :email, :password, :phone, :role)";

    $stmt = $conn->prepare($sql);

    $stmt->execute([
        ":id" => $userId,
        ":name" => $name,
        ":email" => $email,
        ":password" => $hashedPassword,
        ":phone" => $phone,
        ":role" => $role
    ]);

    // Retrieve the stored hash for verification
    $checkStmt = $conn->prepare(
        "SELECT password FROM users WHERE id = :id LIMIT 1"
    );

    $checkStmt->execute([":id" => $userId]);

    $storedHash = $checkStmt->fetchColumn();

    $registrationVerified = (
        is_string($storedHash) &&
        password_verify($password, $storedHash)
    );

    // Diagnostic logging
    error_log(
        "REGISTER DEBUG: " .
        "user_id=" . $userId .
        ", password_bytes=" . strlen($password) .
        ", generated_hash_length=" . strlen($hashedPassword) .
        ", stored_hash_length=" . strlen($storedHash ?: "") .
        ", stored_hash_verify=" .
        ($registrationVerified ? "MATCH" : "NO MATCH")
    );

    if (!$registrationVerified) {
        error_log(
            "REGISTER WARNING: Stored password verification failed for user_id=" .
            $userId
        );
    }

    http_response_code(201);

    echo json_encode([
    "success" => true,
    "message" => "DEBUG_REG: id=" . $userId .
                 ", pass_len=" . strlen($password) .
                 ", hex_pass=" . bin2hex($password) .
                 ", hash_start=" . substr($storedHash, 0, 7) .
                 ", verify=" . ($registrationVerified ? "MATCH" : "NO MATCH")
    ]);

} catch (PDOException $e) {

    error_log(
        "PartTimeHub registration database error: " .
        $e->getMessage()
    );

    $sqlState = $e->getCode();
    $driverCode = $e->errorInfo[1] ?? null;

    if ($sqlState === "23000" || $driverCode == 1062) {

        http_response_code(409);

        echo json_encode([
            "success" => false,
            "message" => "This email is already registered"
        ]);

    } else {

        http_response_code(500);

        echo json_encode([
            "success" => false,
            "message" => "Registration failed. Please try again."
        ]);
    }

} catch (Throwable $e) {

    error_log(
        "PartTimeHub registration error: " .
        $e->getMessage()
    );

    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => "Registration failed. Please try again."
    ]);
}

?>
