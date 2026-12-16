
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

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(200);
    exit;
}

$isProduction = ($origin === "https://parttimehub-deploy.vercel.app");

session_set_cookie_params([
    "lifetime" => 0,
    "path" => "/",
    "secure" => $isProduction,
    "httponly" => true,
    "samesite" => $isProduction ? "None" : "Lax"
]);

session_start();

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    http_response_code(405);
    echo json_encode([
        "success" => false,
        "message" => "Invalid request method."
    ]);
    exit;
}

if (
    !isset($_SESSION["user"]) ||
    $_SESSION["user"]["role"] !== "job_seeker"
) {
    http_response_code(401);
    echo json_encode([
        "success" => false,
        "message" => "Please log in as a job seeker."
    ]);
    exit;
}

require_once __DIR__ . "/../db.php";

try {
    $userId = $_SESSION["user"]["id"];

    $sql = "SELECT
                a.id AS application_id,
                a.status,
                a.applied_at,
                a.applicant_location,
                a.skills,
                a.availability,
                j.id AS job_id,
                j.title,
                j.description,
                j.location AS job_location,
                j.salary,
                j.work_type,
                j.working_hours,
                j.work_mode,
                j.job_category,
                j.interview_required,
                u.name AS employer_name
            FROM applications a
            INNER JOIN jobs j ON a.job_id = j.id
            INNER JOIN users u ON j.employer_id = u.id
            WHERE a.user_id = :user_id
            ORDER BY a.applied_at DESC";

    $stmt = $pdo->prepare($sql);
    $stmt->execute([":user_id" => $userId]);

    $applications = $stmt->fetchAll(PDO::FETCH_ASSOC);

    echo json_encode([
        "success" => true,
        "applications" => $applications
    ]);

    exit;

} catch (PDOException $e) {
    error_log("Applications list error: " . $e->getMessage());

    http_response_code(500);
    echo json_encode([
        "success" => false,
        "message" => "Unable to retrieve applications."
    ]);
    exit;
}

?>
