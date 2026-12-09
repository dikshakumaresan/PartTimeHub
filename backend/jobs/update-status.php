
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
header("Access-Control-Allow-Credentials: true");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json; charset=UTF-8");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(200);
    exit;
}

// Start session
session_set_cookie_params([
    "lifetime" => 0,
    "path" => "/",
    "secure" => false,
    "httponly" => true,
    "samesite" => "Lax"
]);

session_start();

// Database connection
require_once __DIR__ . "/../db.php";

// Allow only POST requests
if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);
    echo json_encode([
        "success" => false,
        "message" => "Invalid request method."
    ]);
    exit;
}

// Check employer login
if (
    !isset($_SESSION["user"]) ||
    !isset($_SESSION["user"]["id"]) ||
    !isset($_SESSION["user"]["role"]) ||
    $_SESSION["user"]["role"] !== "employer"
) {
    http_response_code(401);
    echo json_encode([
        "success" => false,
        "message" => "Employer login required."
    ]);
    exit;
}

// Read request data
$data = json_decode(file_get_contents("php://input"), true);

$jobId = $data["job_id"] ?? null;
$status = $data["status"] ?? "";

// Validate input
if (
    !filter_var($jobId, FILTER_VALIDATE_INT) ||
    !in_array($status, ["active", "closed"], true)
) {
    http_response_code(400);
    echo json_encode([
        "success" => false,
        "message" => "Invalid job ID or status."
    ]);
    exit;
}

try {

    $employerId = $_SESSION["user"]["id"];

    // Find the job belonging to this employer
    $stmt = $pdo->prepare("
        SELECT id, status, opening_version
        FROM jobs
        WHERE id = :job_id
        AND employer_id = :employer_id
        LIMIT 1
    ");

    $stmt->execute([
        ":job_id" => $jobId,
        ":employer_id" => $employerId
    ]);

    $job = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$job) {
        http_response_code(404);
        echo json_encode([
            "success" => false,
            "message" => "Job not found."
        ]);
        exit;
    }

    // Update status and increment version only when reopening
    $update = $pdo->prepare("
        UPDATE jobs
        SET
            opening_version = CASE
                WHEN status = 'closed' AND :new_status = 'active'
                THEN opening_version + 1
                ELSE opening_version
            END,
            status = :status
        WHERE id = :job_id
        AND employer_id = :employer_id
    ");

    $update->execute([
        ":new_status" => $status,
        ":status" => $status,
        ":job_id" => $jobId,
        ":employer_id" => $employerId
    ]);

    echo json_encode([
        "success" => true,
        "message" => $status === "closed"
            ? "Job closed successfully."
            : "Job reopened successfully.",
        "status" => $status
    ]);

} catch (PDOException $e) {

    error_log("Job status update error: " . $e->getMessage());

    http_response_code(500);
    echo json_encode([
        "success" => false,
        "message" => "Unable to update job status."
    ]);
}

?>
