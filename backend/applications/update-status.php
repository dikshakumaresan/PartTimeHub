
<?php

header("Access-Control-Allow-Origin: http://localhost:5173");
header("Access-Control-Allow-Credentials: true");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json; charset=UTF-8");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(200);
    exit;
}

// Start employer session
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

$applicationId = $data["application_id"] ?? null;
$status = $data["status"] ?? "";

// Validate application ID and status
if (
    !filter_var($applicationId, FILTER_VALIDATE_INT) ||
    !in_array($status, ["accepted", "rejected"], true)
) {
    http_response_code(400);
    echo json_encode([
        "success" => false,
        "message" => "Invalid application ID or status."
    ]);
    exit;
}

try {

    $employerId = $_SESSION["user"]["id"];

    // Update only applications belonging to this employer
    $stmt = $pdo->prepare("
        UPDATE applications a
        INNER JOIN jobs j ON a.job_id = j.id
        SET a.status = :status
        WHERE a.id = :application_id
        AND j.employer_id = :employer_id
    ");

    $stmt->execute([
        ":status" => $status,
        ":application_id" => $applicationId,
        ":employer_id" => $employerId
    ]);

    // Check whether the application exists if no row was changed
    if ($stmt->rowCount() === 0) {

        $check = $pdo->prepare("
            SELECT a.status
            FROM applications a
            INNER JOIN jobs j ON a.job_id = j.id
            WHERE a.id = :application_id
            AND j.employer_id = :employer_id
        ");

        $check->execute([
            ":application_id" => $applicationId,
            ":employer_id" => $employerId
        ]);

        $existing = $check->fetch(PDO::FETCH_ASSOC);

        if (!$existing) {
            http_response_code(404);
            echo json_encode([
                "success" => false,
                "message" => "Application not found."
            ]);
            exit;
        }
    }

    // Successful response
    echo json_encode([
        "success" => true,
        "message" => "Application status updated successfully.",
        "status" => $status
    ]);

} catch (PDOException $e) {

    error_log("Application status update error: " . $e->getMessage());

    http_response_code(500);
    echo json_encode([
        "success" => false,
        "message" => "Unable to update application status."
    ]);
}

?>
