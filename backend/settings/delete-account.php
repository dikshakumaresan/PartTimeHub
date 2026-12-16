
<?php

// CORS configuration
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

// Session configuration
$isProduction = ($origin === "https://parttimehub-deploy.vercel.app");

session_set_cookie_params([
    "lifetime" => 0,
    "path" => "/",
    "secure" => $isProduction,
    "httponly" => true,
    "samesite" => $isProduction ? "None" : "Lax"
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

if (!isset($_SESSION["user"]["id"])) {
    http_response_code(401);
    echo json_encode([
        "success" => false,
        "message" => "Please log in first."
    ]);
    exit;
}

require_once __DIR__ . "/../db.php";

$data = json_decode(file_get_contents("php://input"), true);

if (!is_array($data) || empty($data["password"])) {
    http_response_code(400);
    echo json_encode([
        "success" => false,
        "message" => "Please enter your password to confirm account deletion."
    ]);
    exit;
}

$userId = (int) $_SESSION["user"]["id"];
$password = $data["password"];

try {

    $pdo->beginTransaction();

    // Verify user and password
    $stmt = $pdo->prepare(
        "SELECT id, password, role
         FROM users
         WHERE id = :id
         FOR UPDATE"
    );

    $stmt->execute([":id" => $userId]);
    $user = $stmt->fetch();

    if (!$user || !password_verify($password, $user["password"])) {
        $pdo->rollBack();

        http_response_code(401);
        echo json_encode([
            "success" => false,
            "message" => "Incorrect password. Account was not deleted."
        ]);
        exit;
    }

    // Employers must handle their posted jobs first
    if ($user["role"] === "employer") {

        $stmt = $pdo->prepare(
            "SELECT COUNT(*) FROM jobs WHERE employer_id = :id"
        );

        $stmt->execute([":id" => $userId]);

        if ((int) $stmt->fetchColumn() > 0) {
            $pdo->rollBack();

            http_response_code(409);
            echo json_encode([
                "success" => false,
                "message" => "You still have posted jobs. Please close or transfer them before deleting your account."
            ]);
            exit;
        }
    }

    // Delete user's saved jobs
    $stmt = $pdo->prepare(
        "DELETE FROM saved_jobs WHERE user_id = :id"
    );
    $stmt->execute([":id" => $userId]);

    // Delete user's group memberships
    // Group applications led by this user are removed by
    // the existing CASCADE foreign-key relationship.
    $stmt = $pdo->prepare(
        "DELETE FROM group_application_members WHERE user_id = :id"
    );
    $stmt->execute([":id" => $userId]);

    // Delete user's individual applications
    $stmt = $pdo->prepare(
        "DELETE FROM applications WHERE user_id = :id"
    );
    $stmt->execute([":id" => $userId]);

    // Delete user
    // Other foreign-key dependencies will prevent unsafe deletion.
    $stmt = $pdo->prepare(
        "DELETE FROM users WHERE id = :id"
    );
    $stmt->execute([":id" => $userId]);

    $pdo->commit();

    // Destroy login session
    $_SESSION = [];

    if (ini_get("session.use_cookies")) {
        $params = session_get_cookie_params();

        setcookie(
            session_name(),
            "",
            time() - 42000,
            $params["path"],
            $params["domain"],
            $params["secure"],
            $params["httponly"]
        );
    }

    session_destroy();

    echo json_encode([
        "success" => true,
        "message" => "Your account has been permanently deleted."
    ]);

    exit;

} catch (PDOException $e) {

    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }

    error_log("Delete account error: " . $e->getMessage());

    http_response_code(409);

    echo json_encode([
        "success" => false,
        "message" => "Account could not be deleted because related records still exist. Please handle your posted jobs or group responsibilities first."
    ]);

    exit;
}

?>
