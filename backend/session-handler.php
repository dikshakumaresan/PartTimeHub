
<?php
ob_start();

$handler = new class implements SessionHandlerInterface {

    private function db(): PDO {
        static $pdo = null;

        if ($pdo === null) {
            $host = getenv("DB_HOST");
            $port = getenv("DB_PORT") ?: "4000";
            $name = getenv("DB_NAME") ?: "parttimehub";
            $user = getenv("DB_USER");
            $pass = getenv("DB_PASSWORD");

            $sslCa = getenv("DB_SSL_CA");

            $options = [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC
            ];

            if ($sslCa && defined("PDO::MYSQL_ATTR_SSL_CA")) {
                $options[PDO::MYSQL_ATTR_SSL_CA] = $sslCa;
            }

            $pdo = new PDO(
                "mysql:host=$host;port=$port;dbname=$name;charset=utf8mb4",
                $user,
                $pass,
                $options
            );
        }

        return $pdo;
    }

    public function open(string $path, string $name): bool {
        return true;
    }

    public function close(): bool {
        return true;
    }

    public function read(string $id): string|false {
        $stmt = $this->db()->prepare(
            "SELECT session_data FROM php_sessions
             WHERE session_id = ?"
        );

        $stmt->execute([$id]);
        $row = $stmt->fetch();

        return $row ? $row["session_data"] : "";
    }

    public function write(string $id, string $data): bool {
        $stmt = $this->db()->prepare(
            "INSERT INTO php_sessions
             (session_id, session_data, last_activity)
             VALUES (?, ?, ?)
             ON DUPLICATE KEY UPDATE
             session_data = VALUES(session_data),
             last_activity = VALUES(last_activity)"
        );

        return $stmt->execute([$id, $data, time()]);
    }

    public function destroy(string $id): bool {
        $stmt = $this->db()->prepare(
            "DELETE FROM php_sessions
             WHERE session_id = ?"
        );

        return $stmt->execute([$id]);
    }

    public function gc(int $max_lifetime): int|false {
        $stmt = $this->db()->prepare(
            "DELETE FROM php_sessions
             WHERE last_activity < ?"
        );

        $stmt->execute([time() - $max_lifetime]);

        return $stmt->rowCount();
    }
};

if (session_status() === PHP_SESSION_NONE) {

    session_set_cookie_params([
        "lifetime" => 0,
        "path" => "/",
        "secure" => true,
        "httponly" => true,
        "samesite" => "None"
    ]);

    session_set_save_handler($handler, true);
}
