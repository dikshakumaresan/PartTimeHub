
<?php

header("Content-Type: application/json; charset=UTF-8");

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
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");

// Handle preflight
if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(200);
    exit;
}

// Allow only POST
if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);
    echo json_encode([
        "success" => false,
        "message" => "Method not allowed."
    ]);
    exit;
}

// Start session
session_start();

// Verify logged-in job seeker
if (
    !isset($_SESSION["user"]["id"]) ||
    ($_SESSION["user"]["role"] ?? "") !== "job_seeker"
) {
    http_response_code(401);
    echo json_encode([
        "success" => false,
        "message" => "Please log in as a job seeker."
    ]);
    exit;
}

// Database connection
require_once "../db.php";

// Read JSON request
$data = json_decode(file_get_contents("php://input"), true);

if (!is_array($data)) {
    http_response_code(400);
    echo json_encode([
        "success" => false,
        "message" => "Invalid request data."
    ]);
    exit;
}

// Get invitation code and user ID
$inviteCode = strtoupper(trim($data["invite_code"] ?? ""));
$userId = (int) $_SESSION["user"]["id"];

if ($inviteCode === "") {
    http_response_code(400);
    echo json_encode([
        "success" => false,
        "message" => "Invitation code is required."
    ]);
    exit;
}

try {

    // Find group using invitation code
    $groupStmt = $pdo->prepare(
        "SELECT
            ga.id,
            ga.job_id,
            ga.group_name,
            ga.status,
            j.title AS job_title,
            j.status AS job_status
         FROM group_applications ga
         INNER JOIN jobs j ON j.id = ga.job_id
         WHERE ga.invite_code = ?
         LIMIT 1"
    );

    $groupStmt->execute([$inviteCode]);
    $group = $groupStmt->fetch(PDO::FETCH_ASSOC);

    // Check invitation code
    if (!$group) {
        http_response_code(404);
        echo json_encode([
            "success" => false,
            "message" => "Invalid invitation code."
        ]);
        exit;
    }

    // Check group and job status
    if (
        $group["status"] !== "pending" ||
        $group["job_status"] !== "active"
    ) {
        http_response_code(400);
        echo json_encode([
            "success" => false,
            "message" => "This group is no longer accepting members."
        ]);
        exit;
    }

    $groupId = (int) $group["id"];
    $jobId = (int) $group["job_id"];

    // Check whether user already applied individually
    $applicationStmt = $pdo->prepare(
        "SELECT id
         FROM applications
         WHERE user_id = ? AND job_id = ?
         LIMIT 1"
    );

    $applicationStmt->execute([$userId, $jobId]);

    if ($applicationStmt->fetch()) {
        http_response_code(409);
        echo json_encode([
            "success" => false,
            "message" => "You have already applied individually for this job."
        ]);
        exit;
    }

    // Prevent joining multiple groups for the same job
    $existingStmt = $pdo->prepare(
        "SELECT gm.id
         FROM group_application_members gm
         INNER JOIN group_applications ga
             ON ga.id = gm.group_application_id
         WHERE gm.user_id = ? AND ga.job_id = ?
         LIMIT 1"
    );

    $existingStmt->execute([$userId, $jobId]);

    if ($existingStmt->fetch()) {
        http_response_code(409);
        echo json_encode([
            "success" => false,
            "message" => "You already belong to a group for this job."
        ]);
        exit;
    }

    // Generate unique member ID using existing TiDB sequence
    $idStmt = $pdo->query(
        "SELECT NEXTVAL(group_application_members_id_seq)"
    );

    $memberId = (int) $idStmt->fetchColumn();

    if ($memberId <= 0) {
        throw new RuntimeException(
            "Failed to generate group application member ID."
        );
    }

    // Insert new group member
    $memberStmt = $pdo->prepare(
        "INSERT INTO group_application_members
         (id, group_application_id, user_id)
         VALUES (?, ?, ?)"
    );

    $memberStmt->execute([
        $memberId,
        $groupId,
        $userId
    ]);

    // Get updated group member count
    $countStmt = $pdo->prepare(
        "SELECT COUNT(*)
         FROM group_application_members
         WHERE group_application_id = ?"
    );

    $countStmt->execute([$groupId]);

    $memberCount = (int) $countStmt->fetchColumn();

    // Successful response
    http_response_code(200);

    echo json_encode([
        "success" => true,
        "message" => "You joined the group successfully!",
        "group" => [
            "id" => $groupId,
            "job_id" => $jobId,
            "job_title" => $group["job_title"],
            "group_name" => $group["group_name"],
            "member_count" => $memberCount
        ]
    ]);

} catch (PDOException $e) {

    // Log actual database error in Render
    error_log(
        "Join group application database error: " . $e->getMessage()
    );

    // Duplicate entry
    if ($e->getCode() === "23000") {
        http_response_code(409);

        echo json_encode([
            "success" => false,
            "message" => "You have already joined this group."
        ]);

        exit;
    }

    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => "Unable to join the group. Please try again."
    ]);

} catch (Throwable $e) {

    // Log unexpected errors
    error_log(
        "Join group application unexpected error: " . $e->getMessage()
    );

    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => "Unable to join the group. Please try again."
    ]);
}

?>
