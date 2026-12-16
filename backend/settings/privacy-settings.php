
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
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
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

// Check login
if (!isset($_SESSION["user"]["id"])) {
    http_response_code(401);
    echo json_encode([
        "success" => false,
        "message" => "Please log in first."
    ]);
    exit;
}

require_once __DIR__ . "/../db.php";

$userId = $_SESSION["user"]["id"];

try {

    // GET: Fetch privacy setting
    if ($_SERVER["REQUEST_METHOD"] === "GET") {

        $stmt = $pdo->prepare(
            "SELECT profile_visible_to_employers
             FROM users
             WHERE id = :id
             LIMIT 1"
        );

        $stmt->execute([
            ":id" => $userId
        ]);

        $privacy = $stmt->fetch();

        if (!$privacy) {
            http_response_code(404);
            echo json_encode([
                "success" => false,
                "message" => "User not found."
            ]);
            exit;
        }

        echo json_encode([
            "success" => true,
            "profile_visible_to_employers" =>
                (bool)$privacy["profile_visible_to_employers"]
        ]);

        exit;
    }

    // POST: Update privacy setting
    if ($_SERVER["REQUEST_METHOD"] === "POST") {

        $data = json_decode(file_get_contents("php://input"), true);

        if (
            !is_array($data) ||
            !isset($data["profile_visible_to_employers"]) ||
            !is_bool($data["profile_visible_to_employers"])
        ) {
            http_response_code(400);
            echo json_encode([
                "success" => false,
                "message" => "A valid privacy setting is required."
            ]);
            exit;
        }

        $stmt = $pdo->prepare(
            "UPDATE users
             SET profile_visible_to_employers = :visible
             WHERE id = :id"
        );

        $stmt->execute([
            ":visible" => (int)$data["profile_visible_to_employers"],
            ":id" => $userId
        ]);

        echo json_encode([
            "success" => true,
            "message" => "Privacy settings saved successfully."
        ]);

        exit;
    }

    http_response_code(405);
    echo json_encode([
        "success" => false,
        "message" => "Invalid request method."
    ]);

} catch (PDOException $e) {

    error_log("Privacy settings error: " . $e->getMessage());

    http_response_code(500);
    echo json_encode([
        "success" => false,
        "message" => "Unable to update privacy settings."
    ]);
}

?>
