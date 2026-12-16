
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
header("Access-Control-Allow-Methods: GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header("Access-Control-Allow-Credentials: true");
header("Content-Type: application/json; charset=UTF-8");

// Handle preflight request
if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(200);
    exit;
}

// Allow only GET requests
if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    http_response_code(405);

    echo json_encode([
        "success" => false,
        "message" => "Invalid request method."
    ]);
    exit;
}

// Session cookie configuration
$isProduction = ($origin === "https://parttimehub-deploy.vercel.app");

session_set_cookie_params([
    "lifetime" => 0,
    "path" => "/",
    "secure" => $isProduction,
    "httponly" => true,
    "samesite" => $isProduction ? "None" : "Lax"
]);

session_start();

// Check employer login
if (
    !isset($_SESSION["user"]) ||
    ($_SESSION["user"]["role"] ?? "") !== "employer"
) {
    http_response_code(401);

    echo json_encode([
        "success" => false,
        "message" => "Employer login required."
    ]);
    exit;
}

// Database connection
require_once __DIR__ . "/../db.php";

try {

    $employerId = $_SESSION["user"]["id"];

    $sql = "SELECT
                a.id,
                a.id AS application_id,
                a.job_id,
                a.user_id,
                a.status,
                a.applied_at,
                a.applicant_location,
                a.skills,
                a.availability,

                u.name AS applicant_name,
                u.name AS name,
                u.email,
                u.phone,

                j.title AS job_title,
                j.title AS title,
                j.location AS job_location,
                j.work_type,
                j.working_hours

            FROM applications a

            INNER JOIN jobs j
                ON a.job_id = j.id

            INNER JOIN users u
                ON a.user_id = u.id

            WHERE j.employer_id = :employer_id

            ORDER BY a.applied_at DESC";

    $stmt = $pdo->prepare($sql);

    $stmt->execute([
        ":employer_id" => $employerId
    ]);

    $applications = $stmt->fetchAll(PDO::FETCH_ASSOC);

    echo json_encode([
        "success" => true,
        "applications" => $applications
    ]);

} catch (PDOException $e) {

    error_log("Employer applications error: " . $e->getMessage());

    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => "Unable to load applications."
    ]);
}
