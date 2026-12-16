
<?php

// Allow requests from local development and deployed frontend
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

// Handle preflight request
if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(200);
    exit;
}

// Allow only GET requests
if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    http_response_code(405);

    echo json_encode([
        "success" => false,
        "message" => "Method not allowed."
    ]);
    exit;
}

// Configure session cookie for deployed and local frontend
$isProduction = ($origin === "https://parttimehub-deploy.vercel.app");

session_set_cookie_params([
    "lifetime" => 0,
    "path" => "/",
    "secure" => $isProduction,
    "httponly" => true,
    "samesite" => $isProduction ? "None" : "Lax"
]);

session_start();

// Database connection
require_once __DIR__ . "/../db.php";

// Check login
if (!isset($_SESSION["user"]["id"])) {
    http_response_code(401);

    echo json_encode([
        "success" => false,
        "message" => "Please log in first."
    ]);
    exit;
}

// Check employer role
if (($_SESSION["user"]["role"] ?? "") !== "employer") {
    http_response_code(403);

    echo json_encode([
        "success" => false,
        "message" => "Only employers can view replacement workers."
    ]);
    exit;
}

try {

    // Read search filters
    $location = trim($_GET["location"] ?? "");
    $skills = trim($_GET["skills"] ?? "");
    $availability = trim($_GET["availability"] ?? "");

    // Base SQL query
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

    // Location filter
    if ($location !== "") {

        $sql .= "
            AND (
                location LIKE :location
                OR preferred_location LIKE :location
            )
        ";

        $params[":location"] = "%" . $location . "%";
    }

    // Skills filter
    if ($skills !== "") {

        $sql .= "
            AND skills LIKE :skills
        ";

        $params[":skills"] = "%" . $skills . "%";
    }

    // Availability filter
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

    // Latest workers first
    $sql .= " ORDER BY id DESC";

    // Execute query
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);

    $workers = $stmt->fetchAll(PDO::FETCH_ASSOC);

    // Successful response
    echo json_encode([
        "success" => true,
        "count" => count($workers),
        "workers" => $workers
    ]);

} catch (PDOException $e) {

    error_log("Replacement workers error: " . $e->getMessage());

    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => "Unable to retrieve replacement workers."
    ]);
}
