
<?php
header("Access-Control-Allow-Origin: http://localhost:5173");
header("Access-Control-Allow-Methods: GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header("Access-Control-Allow-Credentials: true");
header("Content-Type: application/json; charset=UTF-8");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(200);
    exit;
}

session_set_cookie_params([
    "lifetime" => 0,
    "path" => "/",
    "secure" => false,
    "httponly" => true,
    "samesite" => "Lax"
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
    $userId = (int)$_SESSION["user"]["id"];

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
    $stmt->execute([":user_id" => $userId]);

    $jobs = $stmt->fetchAll(PDO::FETCH_ASSOC);

    echo json_encode([
        "success" => true,
        "jobs" => $jobs
    ]);

} catch (PDOException $e) {
    error_log("Saved jobs list error: " . $e->getMessage());

    http_response_code(500);
    echo json_encode([
        "success" => false,
        "message" => "Unable to load saved jobs."
    ]);
}
?>
