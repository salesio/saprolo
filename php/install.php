<?php
declare(strict_types=1);

if (!defined('SAPROLO_APP')) {
    define('SAPROLO_APP', true);
}

require_once __DIR__ . '/bootstrap.php';

$isCli = PHP_SAPI === 'cli';
$token = '';
$adminEmail = getenv('SAPROLO_ADMIN_EMAIL') ?: 'admin@saprolo.co.za';
$adminPassword = getenv('SAPROLO_ADMIN_PASSWORD') ?: '';
$adminName = getenv('SAPROLO_ADMIN_NAME') ?: 'SAPROLO Admin';

if (!$isCli) {
    $configuredToken = (string) (config()['install_token'] ?? '');
    $provided = trim((string) ($_GET['token'] ?? ($_SERVER['HTTP_X_INSTALL_TOKEN'] ?? '')));
    if ($configuredToken === '') {
        http_response_code(403);
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode(['error' => 'Installer disabled.']);
        exit;
    }
    $raw = file_get_contents('php://input');
    $payload = [];
    if ($raw !== false && trim($raw) !== '') {
        $decoded = json_decode($raw, true);
        if (is_array($decoded)) {
            $payload = $decoded;
        }
    }
    if (!$payload && $_POST) {
        $payload = $_POST;
    }
    if ($provided === '') {
        $provided = trim((string) ($payload['token'] ?? ''));
    }
    if ($provided === '' || !hash_equals($configuredToken, $provided)) {
        http_response_code(403);
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode(['error' => 'Invalid install token.']);
        exit;
    }
    if (!empty($payload['adminEmail'])) {
        $adminEmail = (string) $payload['adminEmail'];
    }
    if (!empty($payload['adminPassword'])) {
        $adminPassword = (string) $payload['adminPassword'];
    }
    if (!empty($payload['adminName'])) {
        $adminName = (string) $payload['adminName'];
    }
}

try {
    apply_schema(db(), __DIR__ . '/schema.sql');
    seed_settings();

    $dataDir = rtrim((string) config_get('data_dir', ''), '/\\');
    if ($dataDir === '') {
        throw new RuntimeException('data_dir is not configured.');
    }
    if (!is_dir($dataDir) && !@mkdir($dataDir, 0755, true) && !is_dir($dataDir)) {
        throw new RuntimeException('Unable to create data directory: ' . $dataDir);
    }
    ensure_upload_dir(config());

    $created = false;
    $email = strtolower(trim($adminEmail));
    if ($email !== '' && $adminPassword !== '') {
        if (!email_ok($email)) {
            throw new RuntimeException('Admin email is invalid.');
        }
        $passLength = function_exists('mb_strlen') ? mb_strlen($adminPassword, 'UTF-8') : strlen($adminPassword);
        if ($passLength < 10) {
            throw new RuntimeException('Admin password must be at least 10 characters.');
        }
        $existing = db_get('SELECT id FROM users WHERE email = ?', [$email]);
        if ($existing) {
            if (!$isCli) {
                throw new RuntimeException('An admin with that email already exists.');
            }
            db_run(
                "UPDATE users SET name = ?, password_hash = ?, role = 'admin', active = 1 WHERE id = ?",
                [$adminName, hash_password($adminPassword), (int) $existing['id']]
            );
            $result = ['ok' => true, 'admin' => $email, 'adminCreated' => false, 'adminUpdated' => true];
        } else {
            db_run(
                "INSERT INTO users (email, name, password_hash, role, active) VALUES (?, ?, ?, 'admin', 1)",
                [$email, $adminName, hash_password($adminPassword)]
            );
            $created = true;
            $result = ['ok' => true, 'admin' => $email, 'adminCreated' => true];
        }
    } else {
        $result = ['ok' => true, 'admin' => null, 'adminCreated' => false, 'note' => 'No admin email/password supplied; schema and settings seeded.'];
    }
    $result['tables'] = count(db_all('SHOW TABLES'));
    $result['settings'] = (int) (db_get('SELECT COUNT(*) AS n FROM settings')['n'] ?? 0);
    $result['data_dir'] = $dataDir;
    $result['uploads_writable'] = is_writable($dataDir . '/uploads');
} catch (Throwable $e) {
    $result = ['ok' => false, 'error' => $e->getMessage()];
}

if ($isCli) {
    echo json_encode($result, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES) . "\n";
    exit(empty($result['ok']) ? 1 : 0);
}
header('Content-Type: application/json; charset=utf-8');
http_response_code(empty($result['ok']) ? 500 : 200);
echo json_encode($result, JSON_UNESCAPED_SLASHES);
