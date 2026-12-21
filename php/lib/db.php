<?php
declare(strict_types=1);

if (!defined('SAPROLO_APP')) {
    http_response_code(403);
    exit;
}

function config(): array
{
    return $GLOBALS['SAPROLO_CONFIG'] ?? [];
}

function config_get(string $key, mixed $default = null): mixed
{
    $value = config();
    foreach (explode('.', $key) as $part) {
        if (!is_array($value) || !array_key_exists($part, $value)) {
            return $default;
        }
        $value = $value[$part];
    }
    return $value;
}

function defaults(): array
{
    static $defaults = null;
    if ($defaults === null) {
        $defaults = require __DIR__ . '/defaults.php';
    }
    return $defaults;
}

function db(): PDO
{
    $pdo = $GLOBALS['SAPROLO_PDO'] ?? null;
    if ($pdo instanceof PDO) {
        return $pdo;
    }
    $cfg = config_get('db', []);
    $host = (string) ($cfg['host'] ?? '127.0.0.1');
    $port = (int) ($cfg['port'] ?? 3306);
    $name = (string) ($cfg['name'] ?? '');
    $charset = (string) ($cfg['charset'] ?? 'utf8mb4');
    if ($name === '') {
        throw new RuntimeException('Database name is not configured.');
    }
    $dsn = "mysql:host={$host};port={$port};dbname={$name};charset={$charset}";
    $pdo = new PDO($dsn, (string) ($cfg['user'] ?? ''), (string) ($cfg['pass'] ?? ''), [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
        PDO::ATTR_STRINGIFY_FETCHES => false,
    ]);
    $pdo->exec("SET time_zone = '+00:00'");
    $GLOBALS['SAPROLO_PDO'] = $pdo;
    return $pdo;
}

function db_get(string $sql, array $params = []): ?array
{
    $stmt = db()->prepare($sql);
    $stmt->execute($params);
    $row = $stmt->fetch();
    return $row === false ? null : $row;
}

function db_all(string $sql, array $params = []): array
{
    $stmt = db()->prepare($sql);
    $stmt->execute($params);
    return $stmt->fetchAll();
}

function db_run(string $sql, array $params = []): int
{
    $stmt = db()->prepare($sql);
    $stmt->execute($params);
    return $stmt->rowCount();
}

function db_insert(string $sql, array $params = []): int
{
    db_run($sql, $params);
    return (int) db()->lastInsertId();
}

function db_transaction(callable $callback): mixed
{
    $pdo = db();
    $pdo->beginTransaction();
    try {
        $result = $callback();
        $pdo->commit();
        return $result;
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        throw $e;
    }
}

function get_setting(string $key): mixed
{
    if (!isset($GLOBALS['SAPROLO_SETTINGS_CACHE']) || !is_array($GLOBALS['SAPROLO_SETTINGS_CACHE'])) {
        $GLOBALS['SAPROLO_SETTINGS_CACHE'] = [];
    }
    $cache = &$GLOBALS['SAPROLO_SETTINGS_CACHE'];
    if (array_key_exists($key, $cache)) {
        return $cache[$key];
    }
    $row = db_get('SELECT value FROM settings WHERE `key` = ?', [$key]);
    $defaults = defaults();
    if (!$row) {
        return $cache[$key] = $defaults[$key] ?? null;
    }
    $decoded = json_decode((string) $row['value'], true);
    if (json_last_error() !== JSON_ERROR_NONE) {
        return $cache[$key] = $defaults[$key] ?? null;
    }
    return $cache[$key] = $decoded;
}

function set_setting(string $key, mixed $value): void
{
    $encoded = json_encode($value, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    if ($encoded === false) {
        $encoded = 'null';
    }
    db_run(
        'INSERT INTO settings (`key`, value, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP)
         ON DUPLICATE KEY UPDATE value = VALUES(value), updated_at = CURRENT_TIMESTAMP',
        [$key, $encoded]
    );
    if (isset($GLOBALS['SAPROLO_SETTINGS_CACHE']) && is_array($GLOBALS['SAPROLO_SETTINGS_CACHE'])) {
        unset($GLOBALS['SAPROLO_SETTINGS_CACHE'][$key]);
    }
}

function seed_settings(): void
{
    foreach (defaults() as $key => $value) {
        if (!db_get('SELECT 1 FROM settings WHERE `key` = ?', [$key])) {
            $encoded = json_encode($value, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
            db_run('INSERT INTO settings (`key`, value) VALUES (?, ?)', [$key, $encoded]);
        }
    }
}

function apply_schema(PDO $pdo, string $schemaPath): void
{
    $sql = file_get_contents($schemaPath);
    if ($sql === false) {
        throw new RuntimeException('Unable to read schema file.');
    }
    // Strip full-line comments and split on semicolons at line ends.
    $lines = preg_split('/\R/', $sql) ?: [];
    $buffer = '';
    foreach ($lines as $line) {
        $trimmed = trim($line);
        if ($trimmed === '' || str_starts_with($trimmed, '--')) {
            continue;
        }
        $buffer .= $line . "\n";
        if (str_ends_with($trimmed, ';')) {
            $pdo->exec($buffer);
            $buffer = '';
        }
    }
    if (trim($buffer) !== '') {
        $pdo->exec($buffer);
    }
}
