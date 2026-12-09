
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
header("Access-Control-Allow-Methods: GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header("Access-Control-Allow-Credentials: true");
header("Content-Type: application/json; charset=UTF-8");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(200);
    exit;
}

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    http_response_code(405);

    echo json_encode([
        "success" => false,
        "message" => "Invalid request method."
    ]);
    exit;
}

require_once __DIR__ . "/../db.php";

try {

    $sql = "SELECT
                jobs.id,
                jobs.title,
                jobs.description,
                jobs.location,
                jobs.salary,
                jobs.salary_type,
                jobs.work_type,
                jobs.working_hours,
                jobs.working_days,
                jobs.work_mode,
                jobs.job_category,
                jobs.interview_required,
                users.name AS employer_name
            FROM jobs
            INNER JOIN users
                ON jobs.employer_id = users.id
            WHERE jobs.status = 'active'
            ORDER BY jobs.created_at DESC";

    $stmt = $pdo->prepare($sql);
    $stmt->execute();

    $jobs = $stmt->fetchAll(PDO::FETCH_ASSOC);

    echo json_encode([
        "success" => true,
        "jobs" => $jobs
    ]);

} catch (PDOException $e) {

    error_log("Fetch jobs error: " . $e->getMessage());

    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => "Unable to fetch jobs."
    ]);
}

?>
