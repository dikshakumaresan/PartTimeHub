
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
header("Access-Control-Allow-Methods: POST, OPTIONS");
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

function respond($status, $message) {
    http_response_code($status);
    echo json_encode([
        "success" => false,
        "message" => $message
    ]);
    exit;
}

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    respond(405, "Invalid request method.");
}

if (
    !isset($_SESSION["user"]) ||
    $_SESSION["user"]["role"] !== "job_seeker"
) {
    respond(401, "Please log in as a job seeker.");
}

require_once __DIR__ . "/../db.php";

$data = json_decode(file_get_contents("php://input"), true);

$jobId = isset($data["job_id"]) ? (int)$data["job_id"] : 0;
$userId = (int)$_SESSION["user"]["id"];

if ($jobId <= 0) {
    respond(400, "Invalid job ID.");
}

try {

    // Check whether the job exists and is active.
    $check = $pdo->prepare(
        "SELECT id
         FROM jobs
         WHERE id = :job_id
         AND status = 'active'"
    );

    $check->execute([
        ":job_id" => $jobId
    ]);

    if (!$check->fetch()) {
        respond(404, "Job not found or no longer active.");
    }

    // Generate a unique ID using the TiDB sequence.
    $idStmt = $pdo->query(
        "SELECT NEXTVAL(saved_jobs_id_seq) AS new_id"
    );

    $newId = $idStmt->fetch(PDO::FETCH_ASSOC)["new_id"];

    // Insert the saved job with an explicit ID.
    $stmt = $pdo->prepare(
        "INSERT INTO saved_jobs
        (id, user_id, job_id)
        VALUES
        (:id, :user_id, :job_id)"
    );

    $stmt->execute([
        ":id" => $newId,
        ":user_id" => $userId,
        ":job_id" => $jobId
    ]);

    echo json_encode([
        "success" => true,
        "message" => "Job saved successfully."
    ]);

} catch (PDOException $e) {

    if ($e->getCode() === "23000") {
        respond(409, "You have already saved this job.");
    }

    error_log("Save job error: " . $e->getMessage());

    respond(500, "Unable to save job.");
}

?>
