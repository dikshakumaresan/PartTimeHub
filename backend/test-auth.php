<?php
header("Content-Type: text/plain");

$pw = "Test@1234";
$hash = password_hash($pw, PASSWORD_DEFAULT);

echo "PHP Version: " . phpversion() . "\n";
echo "Generated hash: " . $hash . "\n";
echo "Hash length: " . strlen($hash) . "\n";
echo "Local verify: " . (password_verify($pw, $hash) ? "PASS" : "FAIL") . "\n\n";

require_once __DIR__ . "/db.php";

// Check what is actually inside the users table for your latest user
$stmt = $conn->query("SELECT id, email, password, LENGTH(password) as db_len FROM users ORDER BY id DESC LIMIT 3");
$rows = $stmt->fetchAll(PDO::FETCH_ASSOC);

echo "Latest 3 users in DB:\n";
foreach ($rows as $r) {
    $v = password_verify($pw, $r["password"]) ? "MATCH" : "NO MATCH";
    echo "ID={$r['id']} | Email={$r['email']} | Len={$r['db_len']} | Hash={$r['password']} | Verify($pw)=$v\n";
}

// Check the column definition of users.password
echo "\nColumn definition:\n";
$col = $conn->query("SHOW COLUMNS FROM users LIKE 'password'")->fetch(PDO::FETCH_ASSOC);
print_r($col);
?>