
<?php

session_set_cookie_params([
    "lifetime" => 0,
    "path" => "/",
    "secure" => false,
    "httponly" => true,
    "samesite" => "Lax"
]);

session_start();

header("Access-Control-Allow-Origin: http://localhost:5173");
header("Access-Control-Allow-Credentials: true");
header("Access-Control-Allow-Methods: GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(200);
    exit;
}

require_once __DIR__ . "/../db.php";

if (!isset($_SESSION["user"]["id"])) {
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
        "message" => "Only employers can view replacement workers."
    ]);
    exit;
}

try {
    $location = trim($_GET["location"] ?? "");
    $skills = trim($_GET["skills"] ?? "");
    $availability = trim($_GET["availability"] ?? "");

    $sql = "
        SELECT
            id,
            name,
            email,
            phone,
            location,
            skills,
            availability,
            preferred_location,
            available_days,
            available_hours,
            preferred_salary_min,
            preferred_salary_max,
            preferred_salary_type
        FROM users
        WHERE role = 'job_seeker'
        AND replacement_available = 1
        AND profile_visible_to_employers = 1
    ";

    $params = [];

    if ($location !== "") {
        $sql .= "
            AND (
                location LIKE :location
                OR preferred_location LIKE :location
            )
        ";
        $params[":location"] = "%" . $location . "%";
    }

    if ($skills !== "") {
        $sql .= " AND skills LIKE :skills";
        $params[":skills"] = "%" . $skills . "%";
    }

    if ($availability !== "") {
        $sql .= "
            AND (
                availability LIKE :availability
                OR available_days LIKE :availability
                OR available_hours LIKE :availability
            )
        ";
        $params[":availability"] = "%" . $availability . "%";
    }

    $sql .= " ORDER BY id DESC";

    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);

    $workers = $stmt->fetchAll(PDO::FETCH_ASSOC);

    echo json_encode([
        "success" => true,
        "count" => count($workers),
        "workers" => $workers
    ]);

} catch (PDOException $e) {
    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => "Unable to retrieve replacement workers."
    ]);
}
