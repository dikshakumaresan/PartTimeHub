
<?php
header("Access-Control-Allow-Origin: http://localhost:5173");
header("Access-Control-Allow-Methods: POST, OPTIONS");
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

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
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

$data = json_decode(file_get_contents("php://input"), true);

$jobId = isset($data["job_id"]) ? (int)$data["job_id"] : 0;
$userId = (int)$_SESSION["user"]["id"];

if ($jobId <= 0) {
    http_response_code(400);
    echo json_encode([
        "success" => false,
        "message" => "Invalid job ID."
    ]);
    exit;
}

try {
    $check = $pdo->prepare(
        "SELECT id FROM jobs WHERE id = :job_id AND status = 'active'"
    );
    $check->execute([":job_id" => $jobId]);

    if (!$check->fetch()) {
        http_response_code(404);
        echo json_encode([
            "success" => false,
            "message" => "Job not found or no longer active."
        ]);
        exit;
    }

    $stmt = $pdo->prepare(
        "INSERT INTO saved_jobs (user_id, job_id)
         VALUES (:user_id, :job_id)"
    );

    $stmt->execute([
        ":user_id" => $userId,
        ":job_id" => $jobId
    ]);

    echo json_encode([
        "success" => true,
        "message" => "Job saved successfully."
    ]);

} catch (PDOException $e) {
    if ($e->getCode() === "23000") {
        http_response_code(409);
        echo json_encode([
            "success" => false,
            "message" => "You have already saved this job."
        ]);
    } else {
        error_log("Save job error: " . $e->getMessage());
        http_response_code(500);
        echo json_encode([
            "success" => false,
            "message" => "Unable to save job."
        ]);
    }
}
?>
