<?php

$dbHost = getenv("DB_HOST") ?: "127.0.0.1";
$dbPort = getenv("DB_PORT") ?: "3307";
$dbName = getenv("DB_NAME") ?: "parttimehub";
$dbUsername = getenv("DB_USER") ?: "root";
$dbPassword = getenv("DB_PASSWORD") ?: "";

try {

    $options = [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC
    ];

    $sslCa = getenv("DB_SSL_CA");

    if ($sslCa && defined("PDO::MYSQL_ATTR_SSL_CA")) {
        $options[PDO::MYSQL_ATTR_SSL_CA] = $sslCa;
    }

    $pdo = new PDO(
        "mysql:host=$dbHost;port=$dbPort;dbname=$dbName;charset=utf8mb4",
        $dbUsername,
        $dbPassword,
        $options
    );

    $conn = $pdo;

} catch (PDOException $e) {

    error_log("Database connection error: " . $e->getMessage());

    http_response_code(500);
    header("Content-Type: application/json; charset=UTF-8");

    echo json_encode([
        "success" => false,
        "message" => "Database connection failed."
    ]);

    exit;
}

?>