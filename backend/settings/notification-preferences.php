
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

    // GET: Fetch notification preferences
    if ($_SERVER["REQUEST_METHOD"] === "GET") {

        $stmt = $pdo->prepare(
            "SELECT job_alerts_enabled, application_updates_enabled
             FROM users
             WHERE id = :id
             LIMIT 1"
        );

        $stmt->execute([":id" => $userId]);

        $preferences = $stmt->fetch();

        if (!$preferences) {
            http_response_code(404);
            echo json_encode([
                "success" => false,
                "message" => "User not found."
            ]);
            exit;
        }

        echo json_encode([
            "success" => true,
            "preferences" => [
                "job_alerts_enabled" => (bool)$preferences["job_alerts_enabled"],
                "application_updates_enabled" => (bool)$preferences["application_updates_enabled"]
            ]
        ]);

        exit;
    }

    // POST: Save notification preferences
    if ($_SERVER["REQUEST_METHOD"] === "POST") {

        $data = json_decode(file_get_contents("php://input"), true);

        if (!is_array($data)) {
            http_response_code(400);
            echo json_encode([
                "success" => false,
                "message" => "Invalid request data."
            ]);
            exit;
        }

        if (
            !isset($data["job_alerts_enabled"]) ||
            !isset($data["application_updates_enabled"]) ||
            !is_bool($data["job_alerts_enabled"]) ||
            !is_bool($data["application_updates_enabled"])
        ) {
            http_response_code(400);
            echo json_encode([
                "success" => false,
                "message" => "Valid notification preferences are required."
            ]);
            exit;
        }

        $stmt = $pdo->prepare(
            "UPDATE users
             SET job_alerts_enabled = :job_alerts,
                 application_updates_enabled = :application_updates
             WHERE id = :id"
        );

        $stmt->execute([
            ":job_alerts" => (int)$data["job_alerts_enabled"],
            ":application_updates" => (int)$data["application_updates_enabled"],
            ":id" => $userId
        ]);

        echo json_encode([
            "success" => true,
            "message" => "Notification preferences saved successfully."
        ]);

        exit;
    }

    http_response_code(405);
    echo json_encode([
        "success" => false,
        "message" => "Invalid request method."
    ]);

} catch (PDOException $e) {

    error_log("Notification preferences error: " . $e->getMessage());

    http_response_code(500);
    echo json_encode([
        "success" => false,
        "message" => "Unable to update notification preferences."
    ]);
}

?>
