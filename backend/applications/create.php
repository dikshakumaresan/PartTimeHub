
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
    respond(401, "Please log in as a job seeker to apply.");
}

require_once __DIR__ . "/../db.php";

$data = json_decode(file_get_contents("php://input"), true);

if (!is_array($data)) {
    respond(400, "Invalid application data.");
}

$jobId = filter_var(
    $data["job_id"] ?? null,
    FILTER_VALIDATE_INT
);

$location = trim($data["location"] ?? "");
$skills = trim($data["skills"] ?? "");
$availability = trim($data["availability"] ?? "");

if (!$jobId || $jobId <= 0) {
    respond(400, "Invalid job selected.");
}

if ($location === "" || $skills === "" || $availability === "") {
    respond(400, "Please fill in all application fields.");
}

if (
    strlen($location) > 150 ||
    strlen($availability) > 150
) {
    respond(400, "Location or availability is too long.");
}

$userId = (int)$_SESSION["user"]["id"];

try {

    // Check whether the job exists and is active.
    $jobStmt = $pdo->prepare(
        "SELECT id, opening_version
         FROM jobs
         WHERE id = :job_id
         AND status = 'active'
         LIMIT 1"
    );

    $jobStmt->execute([
        ":job_id" => $jobId
    ]);

    $job = $jobStmt->fetch(PDO::FETCH_ASSOC);

    if (!$job) {
        respond(404, "This job is no longer available.");
    }

    // Generate a unique ID using the TiDB sequence.
    $idStmt = $pdo->query(
        "SELECT NEXTVAL(applications_id_seq) AS new_id"
    );

    $newId = $idStmt->fetch(PDO::FETCH_ASSOC)["new_id"];

    // Insert application with explicit ID.
    $insertStmt = $pdo->prepare(
        "INSERT INTO applications
        (
            id,
            job_id,
            user_id,
            job_opening_version,
            applicant_location,
            skills,
            availability
        )
        VALUES
        (
            :id,
            :job_id,
            :user_id,
            :opening_version,
            :location,
            :skills,
            :availability
        )"
    );

    $insertStmt->execute([
        ":id" => $newId,
        ":job_id" => $jobId,
        ":user_id" => $userId,
        ":opening_version" => $job["opening_version"],
        ":location" => $location,
        ":skills" => $skills,
        ":availability" => $availability
    ]);

    echo json_encode([
        "success" => true,
        "message" => "Your application has been submitted successfully!"
    ]);

} catch (PDOException $e) {

    if ($e->getCode() === "23000") {
        respond(409, "You have already applied for this job.");
    }

    error_log("Application error: " . $e->getMessage());

    respond(500, "Unable to submit your application. Please try again.");
}

?>
