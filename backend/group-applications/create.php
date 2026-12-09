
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
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json; charset=UTF-8");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(200);
    exit;
}

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);
    echo json_encode(["success" => false, "message" => "Method not allowed."]);
    exit;
}

session_start();

if (!isset($_SESSION["user"]["id"]) || $_SESSION["user"]["role"] !== "job_seeker") {
    http_response_code(401);
    echo json_encode(["success" => false, "message" => "Please log in as a job seeker."]);
    exit;
}

require_once "../db.php";

$data = json_decode(file_get_contents("php://input"), true);

$jobId = isset($data["job_id"]) ? (int)$data["job_id"] : 0;
$groupName = trim($data["group_name"] ?? "");
$userId = (int)$_SESSION["user"]["id"];

if ($jobId <= 0 || $groupName === "") {
    http_response_code(400);
    echo json_encode(["success" => false, "message" => "Job and group name are required."]);
    exit;
}

if (strlen($groupName) > 100) {
    http_response_code(400);
    echo json_encode(["success" => false, "message" => "Group name must be 100 characters or fewer."]);
    exit;
}

try {
    $jobStmt = $pdo->prepare(
        "SELECT id, title FROM jobs WHERE id = ? AND status = 'active'"
    );
    $jobStmt->execute([$jobId]);
    $job = $jobStmt->fetch(PDO::FETCH_ASSOC);

    if (!$job) {
        http_response_code(404);
        echo json_encode(["success" => false, "message" => "This job is not available."]);
        exit;
    }

    // Do not allow a user who already applied individually to create a group.
    $applicationStmt = $pdo->prepare(
        "SELECT id FROM applications WHERE user_id = ? AND job_id = ? LIMIT 1"
    );
    $applicationStmt->execute([$userId, $jobId]);

    if ($applicationStmt->fetch()) {
        http_response_code(409);
        echo json_encode(["success" => false, "message" => "You have already applied individually for this job."]);
        exit;
    }

    // A user can belong to only one group for the same job.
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
        echo json_encode(["success" => false, "message" => "You already belong to a group for this job."]);
        exit;
    }

    $pdo->beginTransaction();

    $inviteCode = strtoupper(bin2hex(random_bytes(4)));

    $createStmt = $pdo->prepare(
        "INSERT INTO group_applications
         (job_id, leader_user_id, group_name, invite_code)
         VALUES (?, ?, ?, ?)"
    );
    $createStmt->execute([$jobId, $userId, $groupName, $inviteCode]);

    $groupId = (int)$pdo->lastInsertId();

    // Automatically add the creator as the first group member.
    $memberStmt = $pdo->prepare(
        "INSERT INTO group_application_members
         (group_application_id, user_id)
         VALUES (?, ?)"
    );
    $memberStmt->execute([$groupId, $userId]);

    $pdo->commit();

    echo json_encode([
        "success" => true,
        "message" => "Group created successfully!",
        "group" => [
            "id" => $groupId,
            "job_id" => $jobId,
            "job_title" => $job["title"],
            "group_name" => $groupName,
            "invite_code" => $inviteCode,
            "member_count" => 1
        ]
    ]);

} catch (Exception $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }

    error_log("Create group application error: " . $e->getMessage());

    http_response_code(500);
    echo json_encode(["success" => false, "message" => "Unable to create the group. Please try again."]);
}
