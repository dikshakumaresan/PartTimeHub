
<?php

// CORS configuration
$allowedOrigins = [
    "http://localhost:5173",
    "https://parttimehub-deploy.vercel.app"
];

$origin = $_SERVER["HTTP_ORIGIN"] ?? "";

if (in_array($origin, $allowedOrigins, true)) {
    header("Access-Control-Allow-Origin: " . $origin);
    header("Vary: Origin");
}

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

// Validate request method
if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);
    echo json_encode([
        "success" => false,
        "message" => "Invalid request method."
    ]);
    exit;
}

// Validate job seeker session
if (
    !isset($_SESSION["user"]) ||
    !isset($_SESSION["user"]["role"]) ||
    $_SESSION["user"]["role"] !== "job_seeker"
) {
    http_response_code(401);
    echo json_encode([
        "success" => false,
        "message" => "Please log in as a job seeker."
    ]);
    exit;
}

// Database connection
require_once __DIR__ . "/../db.php";

// Read JSON request
$data = json_decode(file_get_contents("php://input"), true);

$jobId = isset($data["job_id"]) ? (int)$data["job_id"] : 0;
$userId = (int)$_SESSION["user"]["id"];

// Validate job ID
if ($jobId <= 0) {
    http_response_code(400);
    echo json_encode([
        "success" => false,
        "message" => "Invalid job ID."
    ]);
    exit;
}

try {

    // Delete saved job belonging to the logged-in user
    $stmt = $pdo->prepare(
        "DELETE FROM saved_jobs
         WHERE user_id = :user_id
         AND job_id = :job_id"
    );

    $stmt->execute([
        ":user_id" => $userId,
        ":job_id" => $jobId
    ]);

    // Check whether a saved job was removed
    if ($stmt->rowCount() === 0) {
        http_response_code(404);
        echo json_encode([
            "success" => false,
            "message" => "Saved job not found."
        ]);
        exit;
    }

    // Success response
    echo json_encode([
        "success" => true,
        "message" => "Saved job removed successfully."
    ]);

} catch (PDOException $e) {

    error_log("Remove saved job error: " . $e->getMessage());

    http_response_code(500);
    echo json_encode([
        "success" => false,
        "message" => "Unable to remove saved job."
    ]);
}

?>
