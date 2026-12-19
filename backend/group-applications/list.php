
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
        "message" => "Only GET requests are allowed"
    ]);
    exit;
}

session_start();

if (
    !isset($_SESSION["user"]["id"]) ||
    $_SESSION["user"]["role"] !== "job_seeker"
) {
    http_response_code(401);
    echo json_encode([
        "success" => false,
        "message" => "Please login as a job seeker"
    ]);
    exit;
}

require_once "../db.php";

try {

    $userId = (int) $_SESSION["user"]["id"];

    $sql = "
        SELECT
            ga.id AS group_id,
            ga.job_id,
            ga.leader_user_id,
            ga.group_name,
            ga.invite_code,
            ga.status AS group_status,
            ga.created_at,
            j.title AS job_title,
            j.location AS job_location,
            j.salary,
            j.salary_type,
            j.work_type,

            COUNT(DISTINCT gm.id) AS member_count,

            CASE
                WHEN ga.leader_user_id = :leader_user_id
                THEN 1
                ELSE 0
            END AS is_leader

        FROM group_applications ga

        INNER JOIN jobs j
            ON ga.job_id = j.id

        INNER JOIN group_application_members gm
            ON gm.group_application_id = ga.id

        WHERE EXISTS (
            SELECT 1
            FROM group_application_members my_membership
            WHERE my_membership.group_application_id = ga.id
              AND my_membership.user_id = :member_user_id
        )

        GROUP BY
            ga.id,
            ga.job_id,
            ga.leader_user_id,
            ga.group_name,
            ga.invite_code,
            ga.status,
            ga.created_at,
            j.title,
            j.location,
            j.salary,
            j.salary_type,
            j.work_type

        ORDER BY ga.created_at DESC
    ";

    $stmt = $pdo->prepare($sql);

    $stmt->execute([
        ":leader_user_id" => $userId,
        ":member_user_id" => $userId
    ]);

    $groups = $stmt->fetchAll(PDO::FETCH_ASSOC);

    echo json_encode([
        "success" => true,
        "groups" => $groups
    ]);

} catch (PDOException $e) {

    error_log("List group applications error: " . $e->getMessage());

    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => "Failed to load groups"
    ]);
}
?>
