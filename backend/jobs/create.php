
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

session_start();

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);
    echo json_encode([
        "success" => false,
        "message" => "Invalid request method."
    ]);
    exit;
}

// Check employer login
if (
    !isset($_SESSION["user"]) ||
    $_SESSION["user"]["role"] !== "employer"
) {
    http_response_code(401);
    echo json_encode([
        "success" => false,
        "message" => "Please log in as an employer."
    ]);
    exit;
}

require_once __DIR__ . "/../db.php";

$data = json_decode(file_get_contents("php://input"), true);

if (!is_array($data)) {
    http_response_code(400);
    echo json_encode([
        "success" => false,
        "message" => "Invalid request data."
    ]);
    exit;
}

$title = trim($data["title"] ?? "");
$description = trim($data["description"] ?? "");
$location = trim($data["location"] ?? "");
$salary = $data["salary"] ?? null;
$salaryType = $data["salary_type"] ?? "";
$workType = $data["work_type"] ?? "";
$workingHours = trim($data["working_hours"] ?? "");
$workingDays = $data["working_days"] ?? "";
$workMode = $data["work_mode"] ?? "";
$jobCategory = $data["job_category"] ?? "";

// Validate required fields
if (
    $title === "" ||
    $description === "" ||
    $location === "" ||
    $workType === "" ||
    $workingHours === ""
) {
    http_response_code(400);
    echo json_encode([
        "success" => false,
        "message" => "Please fill in all required fields."
    ]);
    exit;
}

// Validate work mode
if (!in_array($workMode, ["remote", "in_person"], true)) {
    http_response_code(400);
    echo json_encode([
        "success" => false,
        "message" => "Invalid work mode."
    ]);
    exit;
}

// Validate category
$allowedCategories = [
    "tech",
    "teaching",
    "support",
    "sales",
    "local_services"
];

if (!in_array($jobCategory, $allowedCategories, true)) {
    http_response_code(400);
    echo json_encode([
        "success" => false,
        "message" => "Invalid job category."
    ]);
    exit;
}

// Validate work type
$allowedWorkTypes = [
    "one_day",
    "part_time",
    "weekend",
    "temporary",
    "recurring"
];

if (!in_array($workType, $allowedWorkTypes, true)) {
    http_response_code(400);
    echo json_encode([
        "success" => false,
        "message" => "Invalid job type."
    ]);
    exit;
}

// Validate salary
if ($salary !== null && $salary !== "") {
    if (!is_numeric($salary) || $salary < 0) {
        http_response_code(400);
        echo json_encode([
            "success" => false,
            "message" => "Please enter a valid salary."
        ]);
        exit;
    }
} else {
    $salary = null;
}

// Validate salary type
$allowedSalaryTypes = [
    "hourly",
    "daily",
    "weekly",
    "monthly"
];

if ($salary === null) {
    $salaryType = null;
} elseif (!in_array($salaryType, $allowedSalaryTypes, true)) {
    http_response_code(400);
    echo json_encode([
        "success" => false,
        "message" => "Please select a valid salary type."
    ]);
    exit;
}

// Validate working days
$allowedDays = [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday"
];

if (is_string($workingDays)) {
    $workingDays = array_filter(
        array_map("trim", explode(",", $workingDays))
    );
} else {
    $workingDays = [];
}

$workingDays = array_values(array_unique($workingDays));

if (count($workingDays) === 0) {
    http_response_code(400);
    echo json_encode([
        "success" => false,
        "message" => "Please select at least one working day."
    ]);
    exit;
}

foreach ($workingDays as $day) {
    if (!in_array($day, $allowedDays, true)) {
        http_response_code(400);
        echo json_encode([
            "success" => false,
            "message" => "Invalid working day selected."
        ]);
        exit;
    }
}

$workingDaysString = implode(",", $workingDays);

// Interview rules
$interviewRequired = $jobCategory === "tech" ? 1 : 0;

// Resume is not mandatory on PartTimeHub
$resumeRequired = 0;

try {

    $sql = "INSERT INTO jobs (
        employer_id,
        title,
        description,
        location,
        salary,
        salary_type,
        work_type,
        working_hours,
        working_days,
        work_mode,
        job_category,
        interview_required,
        resume_required
    ) VALUES (
        :employer_id,
        :title,
        :description,
        :location,
        :salary,
        :salary_type,
        :work_type,
        :working_hours,
        :working_days,
        :work_mode,
        :job_category,
        :interview_required,
        :resume_required
    )";

    $stmt = $pdo->prepare($sql);

    $stmt->execute([
        ":employer_id" => $_SESSION["user"]["id"],
        ":title" => $title,
        ":description" => $description,
        ":location" => $location,
        ":salary" => $salary,
        ":salary_type" => $salaryType,
        ":work_type" => $workType,
        ":working_hours" => $workingHours,
        ":working_days" => $workingDaysString,
        ":work_mode" => $workMode,
        ":job_category" => $jobCategory,
        ":interview_required" => $interviewRequired,
        ":resume_required" => $resumeRequired
    ]);

    echo json_encode([
        "success" => true,
        "message" => "Job posted successfully!",
        "job_id" => $pdo->lastInsertId()
    ]);

} catch (PDOException $e) {

    error_log("Job posting error: " . $e->getMessage());

    http_response_code(500);
    echo json_encode([
        "success" => false,
        "message" => "Unable to post job. Please try again."
    ]);
}

?>
