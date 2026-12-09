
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
header("Access-Control-Allow-Methods: GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json; charset=UTF-8");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(200);
    exit;
}

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    http_response_code(405);
    echo json_encode([
        "success" => false,
        "message" => "Method not allowed."
    ]);
    exit;
}

session_start();

if (!isset($_SESSION["user"])) {
    http_response_code(401);
    echo json_encode([
        "success" => false,
        "message" => "Please log in first."
    ]);
    exit;
}

if ($_SESSION["user"]["role"] !== "employer") {
    http_response_code(403);
    echo json_encode([
        "success" => false,
        "message" => "Only employers can view their jobs."
    ]);
    exit;
}

require_once __DIR__ . "/../db.php";

try {

    $employer_id = $_SESSION["user"]["id"];

    $sql = "
        SELECT
            j.id,
            j.title,
            j.description,
            j.location,
            j.salary,
            j.salary_type,
            j.work_type,
            j.working_hours,
            j.working_days,
            j.status,
            j.created_at,
            j.work_mode,
            j.job_category,
            j.interview_required,
            j.resume_required,
            j.opening_version,

            (
                SELECT COUNT(*)
                FROM applications a
                WHERE a.job_id = j.id
            ) AS applicant_count

        FROM jobs j

        WHERE j.employer_id = :employer_id

        ORDER BY j.created_at DESC
    ";

    $stmt = $pdo->prepare($sql);

    $stmt->execute([
        ":employer_id" => $employer_id
    ]);

    $jobs = $stmt->fetchAll(PDO::FETCH_ASSOC);

    echo json_encode([
        "success" => true,
        "jobs" => $jobs
    ]);

} catch (PDOException $e) {

    error_log("Employer jobs error: " . $e->getMessage());

    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => "Unable to fetch employer jobs."
    ]);
}

?>
