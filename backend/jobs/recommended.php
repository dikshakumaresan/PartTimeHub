
<?php

$allowedOrigins = [
    "http://localhost:5173",
    "https://parttimehub-deploy.vercel.app"
];

$origin = $_SERVER["HTTP_ORIGIN"] ?? "";

if (in_array($origin, $allowedOrigins, true)) {
    header("Access-Control-Allow-Origin: " . $origin);
    header("Vary: Origin");
}

header("Access-Control-Allow-Credentials: true");
header("Access-Control-Allow-Methods: GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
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

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    http_response_code(405);
    echo json_encode([
        "success" => false,
        "message" => "Method not allowed."
    ]);
    exit;
}

if (!isset($_SESSION["user"]["id"])) {
    http_response_code(401);
    echo json_encode([
        "success" => false,
        "message" => "Please log in first."
    ]);
    exit;
}

if ($_SESSION["user"]["role"] !== "job_seeker") {
    http_response_code(403);
    echo json_encode([
        "success" => false,
        "message" => "Only job seekers can view recommended jobs."
    ]);
    exit;
}

require_once __DIR__ . "/../db.php";

function normalizeText($value) {
    return strtolower(trim((string)($value ?? "")));
}

function splitValues($value) {
    if (empty($value)) {
        return [];
    }

    $values = preg_split('/[,;|]+/', strtolower($value));

    return array_values(array_filter(array_map("trim", $values)));
}

// Identify common time periods.
function getTimePeriods($value) {

    $value = normalizeText($value);
    $periods = [];

    if (strpos($value, "morning") !== false) {
        $periods[] = "morning";
    }

    if (
        strpos($value, "afternoon") !== false ||
        strpos($value, "midday") !== false
    ) {
        $periods[] = "afternoon";
    }

    if (
        strpos($value, "evening") !== false ||
        strpos($value, "night") !== false
    ) {
        $periods[] = "evening";
    }

    return array_unique($periods);
}

// Convert a time such as 5 PM or 17:00 into minutes.
function convertToMinutes($time) {

    $time = strtoupper(trim($time));

    if (preg_match('/^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)$/', $time, $m)) {

        $hour = (int)$m[1];
        $minute = isset($m[2]) ? (int)$m[2] : 0;

        if ($hour === 12) {
            $hour = 0;
        }

        if ($m[3] === "PM") {
            $hour += 12;
        }

        return ($hour * 60) + $minute;
    }

    if (preg_match('/^(\d{1,2}):(\d{2})$/', $time, $m)) {
        return ((int)$m[1] * 60) + (int)$m[2];
    }

    return null;
}

// Extract time ranges from text.
function extractTimeRanges($value) {

    $value = strtoupper($value);
    $ranges = [];

    preg_match_all(
        '/(\d{1,2}(?::\d{2})?\s*(?:AM|PM)?|\d{1,2}:\d{2})\s*(?:-|TO|–|UNTIL)\s*(\d{1,2}(?::\d{2})?\s*(?:AM|PM)?)/',
        $value,
        $matches,
        PREG_SET_ORDER
    );

    foreach ($matches as $match) {

        $start = convertToMinutes(trim($match[1]));
        $end = convertToMinutes(trim($match[2]));

        if ($start !== null && $end !== null) {

            // Handle overnight schedules.
            if ($end <= $start) {
                $end += 1440;
            }

            $ranges[] = [
                "start" => $start,
                "end" => $end
            ];
        }
    }

    return $ranges;
}

// Compare user availability with job working hours.
function compareWorkingHours($userHours, $jobHours) {

    $userHours = normalizeText($userHours);
    $jobHours = normalizeText($jobHours);

    if ($userHours === "" || $jobHours === "") {
        return 0;
    }

    if (
        strpos($userHours, "anytime") !== false ||
        strpos($userHours, "flexible") !== false
    ) {
        return 1;
    }

    $userRanges = extractTimeRanges($userHours);
    $jobRanges = extractTimeRanges($jobHours);

    // Compare actual time ranges when both are provided.
    if (!empty($userRanges) && !empty($jobRanges)) {

        foreach ($userRanges as $userRange) {
            foreach ($jobRanges as $jobRange) {

                if (
                    $userRange["start"] < $jobRange["end"] &&
                    $jobRange["start"] < $userRange["end"]
                ) {
                    return 1;
                }
            }
        }

        return 0;
    }

    // Otherwise compare common time periods.
    $userPeriods = getTimePeriods($userHours);
    $jobPeriods = getTimePeriods($jobHours);

    if (!empty($userPeriods) && !empty($jobPeriods)) {

        if (!empty(array_intersect($userPeriods, $jobPeriods))) {
            return 1;
        }

        return 0;
    }

    // Compare text when the formats are similar.
    if (
        strpos($jobHours, $userHours) !== false ||
        strpos($userHours, $jobHours) !== false
    ) {
        return 1;
    }

    return 0;
}

try {

    $user_id = $_SESSION["user"]["id"];

    // Get job seeker's preferences.
    $profileStmt = $pdo->prepare("
        SELECT
            skills,
            preferred_location,
            available_days,
            available_hours,
            preferred_salary_min,
            preferred_salary_max,
            preferred_salary_type
        FROM users
        WHERE id = :user_id
    ");

    $profileStmt->execute([
        ":user_id" => $user_id
    ]);

    $profile = $profileStmt->fetch(PDO::FETCH_ASSOC);

    if (!$profile) {
        http_response_code(404);
        echo json_encode([
            "success" => false,
            "message" => "User profile not found."
        ]);
        exit;
    }

    // Get all active jobs.
    $jobStmt = $pdo->prepare("
        SELECT
            j.id,
            j.title,
            j.description,
            j.location,
            j.salary,
            j.salary_type,
            j.work_type,
            j.working_hours,
            j.working_days,
            j.work_mode,
            j.job_category,
            j.interview_required,
            j.resume_required,
            j.created_at,
            u.name AS employer_name
        FROM jobs j
        INNER JOIN users u ON j.employer_id = u.id
        WHERE j.status = 'active'
        ORDER BY j.created_at DESC
    ");

    $jobStmt->execute();

    $jobs = $jobStmt->fetchAll(PDO::FETCH_ASSOC);

    $preferredLocation = normalizeText($profile["preferred_location"]);
    $availableDays = splitValues($profile["available_days"]);
    $availableHours = normalizeText($profile["available_hours"]);
    $userSkills = splitValues($profile["skills"]);

    $salaryMin = $profile["preferred_salary_min"];
    $salaryMax = $profile["preferred_salary_max"];
    $salaryType = normalizeText($profile["preferred_salary_type"]);

    $recommendedJobs = [];

    foreach ($jobs as $job) {

        $score = 0;
        $possibleScore = 0;
        $reasons = [];

        // 1. Location matching: 20 points.
        if ($preferredLocation !== "") {

            $possibleScore += 20;

            $jobLocation = normalizeText($job["location"]);

            if (
                $jobLocation !== "" &&
                (
                    strpos($jobLocation, $preferredLocation) !== false ||
                    strpos($preferredLocation, $jobLocation) !== false
                )
            ) {
                $score += 20;
                $reasons[] = "Matches your preferred location";
            }
        }

        // 2. Available days: 25 points.
        if (!empty($availableDays)) {

            $possibleScore += 25;

            $jobDays = splitValues($job["working_days"]);

            if (!empty($jobDays)) {

                $matchingDays = array_intersect(
                    $availableDays,
                    $jobDays
                );

                $matchRatio = count($matchingDays) / count($jobDays);

                $score += 25 * $matchRatio;

                if (!empty($matchingDays)) {
                    $reasons[] = "Matches your available days";
                }
            }
        }

        // 3. Available working hours: 20 points.
        if ($availableHours !== "") {

            $possibleScore += 20;

            $hourMatch = compareWorkingHours(
                $availableHours,
                $job["working_hours"]
            );

            if ($hourMatch > 0) {
                $score += 20;
                $reasons[] = "Matches your available working hours";
            }
        }

        // 4. Skills matching: 20 points.
        if (!empty($userSkills)) {

            $possibleScore += 20;

            $jobText = normalizeText(
                $job["title"] . " " .
                $job["description"] . " " .
                $job["job_category"]
            );

            $matchedSkills = [];

            foreach ($userSkills as $skill) {

                if (
                    $skill !== "" &&
                    strpos($jobText, $skill) !== false
                ) {
                    $matchedSkills[] = $skill;
                }
            }

            if (!empty($matchedSkills)) {

                $skillRatio = count($matchedSkills) / count($userSkills);

                $score += 20 * $skillRatio;

                $reasons[] = "Matches your skills";
            }
        }

        // 5. Salary matching: 15 points.
        $hasSalaryPreference =
            $salaryMin !== null ||
            $salaryMax !== null ||
            $salaryType !== "";

        if ($hasSalaryPreference) {

            $possibleScore += 15;

            $jobSalary = $job["salary"];
            $jobSalaryType = normalizeText($job["salary_type"]);

            $salaryTypeMatches =
                $salaryType === "" ||
                $salaryType === $jobSalaryType;

            $salaryMatches = true;

            if ($salaryMin !== null) {
                $salaryMatches =
                    $salaryMatches &&
                    $jobSalary !== null &&
                    (float)$jobSalary >= (float)$salaryMin;
            }

            if ($salaryMax !== null) {
                $salaryMatches =
                    $salaryMatches &&
                    $jobSalary !== null &&
                    (float)$jobSalary <= (float)$salaryMax;
            }

            if (
                $jobSalary !== null &&
                $salaryTypeMatches &&
                $salaryMatches
            ) {
                $score += 15;
                $reasons[] = "Matches your salary preference";
            }
        }

        // Calculate score using only filled preferences.
        $matchPercentage = $possibleScore > 0
            ? round(($score / $possibleScore) * 100)
            : 0;

        $job["match_score"] = (int)$matchPercentage;
        $job["match_reasons"] = $reasons;

        $recommendedJobs[] = $job;
    }

    // Sort highest matching jobs first.
    usort($recommendedJobs, function ($a, $b) {

        if ($a["match_score"] === $b["match_score"]) {
            return strtotime($b["created_at"]) -
                   strtotime($a["created_at"]);
        }

        return $b["match_score"] <=> $a["match_score"];
    });

    echo json_encode([
        "success" => true,
        "jobs" => $recommendedJobs
    ]);

} catch (PDOException $e) {

    error_log("Recommended jobs error: " . $e->getMessage());

    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => "Unable to find recommended jobs."
    ]);
}

?>
