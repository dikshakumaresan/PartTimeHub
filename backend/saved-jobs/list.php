
<?php

$allowedOrigins = [
    "http://localhost:5173",
    "https://parttimehub-deploy.vercel.app"
];

$origin = $_SERVER["HTTP_ORIGIN"] ?? "";

if (in_array($origin, $allowedOrigins, true)) {
    header("Access-Control-Allow-Origin: " . $origin);
    header("Vary: Origin");
}

header("Access-Control-Allow-Methods: GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header("Access-Control-Allow-Credentials: true");
header("Content-Type: application/json; charset=UTF-8");

// Handle CORS preflight request.
if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(200);
    exit;
}

// Configure session cookies for local and deployed websites.
$isProduction = ($origin === "https://parttimehub-deploy.vercel.app");

session_set_cookie_params([
    "lifetime" => 0,
    "path" => "/",
    "secure" => $isProduction,
    "httponly" => true,
    "samesite" => $isProduction ? "None" : "Lax"
]);

session_start();

// Allow only GET requests.
if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    http_response_code(405);
    echo json_encode([
        "success" => false,
        "message" => "Invalid request method."
    ]);
    exit;
}

// Check job seeker login.
if (
    !isset($_SESSION["user"]) ||
    !isset($_SESSION["user"]["id"]) ||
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

// Connect to database.
require_once __DIR__ . "/../db.php";

try {

    $userId = (int)$_SESSION["user"]["id"];

    // Retrieve saved jobs belonging to the logged-in job seeker.
    $sql = "SELECT
                s.id AS saved_id,
                s.saved_at,
                j.id,
                j.employer_id,
                j.title,
                j.description,
                j.location,
                j.salary,
                j.work_type,
                j.working_hours,
                j.status,
                j.work_mode,
                j.job_category,
                j.interview_required,
                j.resume_required
            FROM saved_jobs s
            INNER JOIN jobs j ON s.job_id = j.id
            WHERE s.user_id = :user_id
            ORDER BY s.saved_at DESC";

    $stmt = $pdo->prepare($sql);

    $stmt->execute([
        ":user_id" => $userId
    ]);

    $jobs = $stmt->fetchAll(PDO::FETCH_ASSOC);

    echo json_encode([
        "success" => true,
        "jobs" => $jobs
    ]);

    exit;

} catch (PDOException $e) {

    error_log("Saved jobs list error: " . $e->getMessage());

    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => "Unable to load saved jobs."
    ]);

    exit;
}

?>
