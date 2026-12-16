
<?php

// =====================================
// CORS CONFIGURATION
// =====================================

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
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json; charset=UTF-8");

// Handle preflight request
if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(200);
    exit;
}

// =====================================
// SESSION CONFIGURATION
// =====================================

$isProduction = ($origin === "https://parttimehub-deploy.vercel.app");

session_set_cookie_params([
    "lifetime" => 0,
    "path" => "/",
    "secure" => $isProduction,
    "httponly" => true,
    "samesite" => $isProduction ? "None" : "Lax"
]);

session_start();

// =====================================
// DATABASE CONNECTION
// =====================================

require_once __DIR__ . "/../db.php";

// =====================================
// CHECK LOGIN
// =====================================

if (!isset($_SESSION["user"]["id"])) {
    http_response_code(401);

    echo json_encode([
        "success" => false,
        "message" => "Please log in first"
    ]);

    exit;
}

$userId = $_SESSION["user"]["id"];

// =====================================
// GET: FETCH PROFILE
// =====================================

if ($_SERVER["REQUEST_METHOD"] === "GET") {

    $stmt = $pdo->prepare("
        SELECT
            id,
            name,
            email,
            phone,
            role,
            location,
            skills,
            availability,
            preferred_location,
            available_days,
            available_hours,
            preferred_salary_min,
            preferred_salary_max,
            preferred_salary_type,
            replacement_available
        FROM users
        WHERE id = ?
    ");

    $stmt->execute([$userId]);

    $profile = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$profile) {
        http_response_code(404);

        echo json_encode([
            "success" => false,
            "message" => "Profile not found"
        ]);

        exit;
    }

    // Return replacement setting as a boolean
    $profile["replacement_available"] =
        (bool)$profile["replacement_available"];

    echo json_encode([
        "success" => true,
        "profile" => $profile
    ]);

    exit;
}

// =====================================
// POST: UPDATE PROFILE
// =====================================

if ($_SERVER["REQUEST_METHOD"] === "POST") {

    $data = json_decode(file_get_contents("php://input"), true);

    if (!is_array($data)) {
        http_response_code(400);

        echo json_encode([
            "success" => false,
            "message" => "Invalid request data"
        ]);

        exit;
    }

    // Existing profile fields
    $name = trim($data["name"] ?? "");
    $phone = trim($data["phone"] ?? "");
    $location = trim($data["location"] ?? "");
    $skills = trim($data["skills"] ?? "");
    $availability = trim($data["availability"] ?? "");

    // Validate name
    if ($name === "") {
        http_response_code(400);

        echo json_encode([
            "success" => false,
            "message" => "Name is required"
        ]);

        exit;
    }

    // Validate existing field lengths
    if (
        strlen($name) > 100 ||
        strlen($phone) > 15 ||
        strlen($location) > 150 ||
        strlen($availability) > 255
    ) {
        http_response_code(400);

        echo json_encode([
            "success" => false,
            "message" => "One or more fields are too long"
        ]);

        exit;
    }

    // Fetch current preferences
    // Preserve existing values if older React code
    // does not send the new fields.

    $currentStmt = $pdo->prepare("
        SELECT
            preferred_location,
            available_days,
            available_hours,
            preferred_salary_min,
            preferred_salary_max,
            preferred_salary_type,
            replacement_available
        FROM users
        WHERE id = ?
    ");

    $currentStmt->execute([$userId]);

    $current = $currentStmt->fetch(PDO::FETCH_ASSOC);

    if (!$current) {
        http_response_code(404);

        echo json_encode([
            "success" => false,
            "message" => "Profile not found"
        ]);

        exit;
    }

    // Availability preference fields
    $preferredLocation = array_key_exists("preferred_location", $data)
        ? trim($data["preferred_location"] ?? "")
        : $current["preferred_location"];

    $availableDays = array_key_exists("available_days", $data)
        ? trim($data["available_days"] ?? "")
        : $current["available_days"];

    $availableHours = array_key_exists("available_hours", $data)
        ? trim($data["available_hours"] ?? "")
        : $current["available_hours"];

    $salaryMinInput = array_key_exists("preferred_salary_min", $data)
        ? $data["preferred_salary_min"]
        : $current["preferred_salary_min"];

    $salaryMaxInput = array_key_exists("preferred_salary_max", $data)
        ? $data["preferred_salary_max"]
        : $current["preferred_salary_max"];

    $salaryTypeInput = array_key_exists("preferred_salary_type", $data)
        ? $data["preferred_salary_type"]
        : $current["preferred_salary_type"];

    // Replacement availability
    $replacementAvailable = $current["replacement_available"];

    if (array_key_exists("replacement_available", $data)) {

        $replacementInput = $data["replacement_available"];

        if (
            !in_array(
                $replacementInput,
                [true, false, 1, 0, "1", "0"],
                true
            )
        ) {
            http_response_code(400);

            echo json_encode([
                "success" => false,
                "message" => "Invalid replacement availability value"
            ]);

            exit;
        }

        $replacementAvailable =
            filter_var($replacementInput, FILTER_VALIDATE_BOOLEAN) ? 1 : 0;
    }

    // Convert empty values to NULL
    $preferredLocation =
        $preferredLocation === "" ? null : $preferredLocation;

    $availableDays =
        $availableDays === "" ? null : $availableDays;

    $availableHours =
        $availableHours === "" ? null : $availableHours;

    // Validate preference field lengths
    if (
        ($preferredLocation !== null && strlen($preferredLocation) > 150) ||
        ($availableDays !== null && strlen($availableDays) > 5000) ||
        ($availableHours !== null && strlen($availableHours) > 100)
    ) {
        http_response_code(400);

        echo json_encode([
            "success" => false,
            "message" => "Availability preference fields are too long"
        ]);

        exit;
    }

    // Validate salary values
    $salaryMin = null;
    $salaryMax = null;

    if ($salaryMinInput !== null && $salaryMinInput !== "") {

        if (!is_numeric($salaryMinInput) || $salaryMinInput < 0) {
            http_response_code(400);

            echo json_encode([
                "success" => false,
                "message" => "Enter a valid minimum salary"
            ]);

            exit;
        }

        $salaryMin = $salaryMinInput;
    }

    if ($salaryMaxInput !== null && $salaryMaxInput !== "") {

        if (!is_numeric($salaryMaxInput) || $salaryMaxInput < 0) {
            http_response_code(400);

            echo json_encode([
                "success" => false,
                "message" => "Enter a valid maximum salary"
            ]);

            exit;
        }

        $salaryMax = $salaryMaxInput;
    }

    if (
        $salaryMin !== null &&
        $salaryMax !== null &&
        $salaryMax < $salaryMin
    ) {
        http_response_code(400);

        echo json_encode([
            "success" => false,
            "message" => "Maximum salary must be greater than or equal to minimum salary"
        ]);

        exit;
    }

    // Validate salary type
    $allowedSalaryTypes = [
        "hourly",
        "daily",
        "weekly",
        "monthly"
    ];

    if ($salaryTypeInput === "" || $salaryTypeInput === null) {

        $salaryType = null;

    } elseif (in_array($salaryTypeInput, $allowedSalaryTypes, true)) {

        $salaryType = $salaryTypeInput;

    } else {

        http_response_code(400);

        echo json_encode([
            "success" => false,
            "message" => "Invalid salary type"
        ]);

        exit;
    }

    // =====================================
    // UPDATE COMPLETE PROFILE
    // =====================================

    $stmt = $pdo->prepare("
        UPDATE users
        SET
            name = ?,
            phone = ?,
            location = ?,
            skills = ?,
            availability = ?,
            preferred_location = ?,
            available_days = ?,
            available_hours = ?,
            preferred_salary_min = ?,
            preferred_salary_max = ?,
            preferred_salary_type = ?,
            replacement_available = ?
        WHERE id = ?
    ");

    $stmt->execute([
        $name,
        $phone,
        $location,
        $skills,
        $availability,
        $preferredLocation,
        $availableDays,
        $availableHours,
        $salaryMin,
        $salaryMax,
        $salaryType,
        $replacementAvailable,
        $userId
    ]);

    // Update name in PHP session
    $_SESSION["user"]["name"] = $name;

    echo json_encode([
        "success" => true,
        "message" => "Profile updated successfully"
    ]);

    exit;
}

// =====================================
// INVALID REQUEST METHOD
// =====================================

http_response_code(405);

echo json_encode([
    "success" => false,
    "message" => "Method not allowed"
]);

?>
