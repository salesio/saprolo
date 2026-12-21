<?php
declare(strict_types=1);

if (!defined('SAPROLO_APP')) {
    http_response_code(403);
    exit;
}

class ApiError extends RuntimeException
{
    public int $statusCode;

    public function __construct(string $message, int $statusCode = 500)
    {
        parent::__construct($message);
        $this->statusCode = $statusCode;
    }
}

function now_iso(): string
{
    return gmdate('Y-m-d\TH:i:s') . '.' . sprintf('%03d', (int) floor(fmod(microtime(true), 1) * 1000)) . 'Z';
}

function now_ms(): int
{
    return (int) floor(microtime(true) * 1000);
}

function text(mixed $value, int $max = 500): string
{
    if ($value === null) {
        return '';
    }
    if (is_bool($value)) {
        $value = $value ? 'true' : 'false';
    } elseif (is_array($value) || is_object($value)) {
        $value = '';
    } else {
        $value = (string) $value;
    }
    $value = trim($value);
    if (function_exists('mb_substr')) {
        return mb_substr($value, 0, $max, 'UTF-8');
    }
    return substr($value, 0, $max);
}

function bool_val(mixed $value): int
{
    return ($value === true || $value === 'true' || $value === 1 || $value === '1') ? 1 : 0;
}

function js_truthy(mixed $value): bool
{
    if ($value === null || $value === false || $value === 0 || $value === 0.0 || $value === '') {
        return false;
    }
    if (is_float($value) && is_nan($value)) {
        return false;
    }
    return true;
}

function js_number(mixed $value): float
{
    if ($value === null) {
        return 0.0;
    }
    if (is_bool($value)) {
        return $value ? 1.0 : 0.0;
    }
    if (is_int($value) || is_float($value)) {
        return (float) $value;
    }
    if (is_string($value)) {
        $trimmed = trim($value);
        if ($trimmed === '') {
            return 0.0;
        }
        if (is_numeric($trimmed)) {
            return (float) $trimmed;
        }
        return NAN;
    }
    return NAN;
}

function num(mixed $value, float $fallback = 0.0): float
{
    $n = js_number($value);
    return is_finite($n) ? $n : $fallback;
}

// Mimics JS `Number(value) || fallback`.
function js_num_or(mixed $value, float $fallback): float
{
    $n = js_number($value);
    if (!is_finite($n) || $n == 0.0) {
        return $fallback;
    }
    return $n;
}

// Mimics JS `Number(value) || 0` when the result is stored numerically.
function js_num_zero(mixed $value): float
{
    $n = js_number($value);
    return is_finite($n) ? $n : 0.0;
}

function null_if_empty(string $value): ?string
{
    return $value === '' ? null : $value;
}

function arr_get(array $array, string $key, mixed $default = null): mixed
{
    return array_key_exists($key, $array) ? $array[$key] : $default;
}

function js_round(float $n): float
{
    return floor($n + 0.5);
}

function round2(mixed $n): float
{
    $value = js_number($n);
    if (!is_finite($value)) {
        $value = 0.0;
    }
    return js_round($value * 100) / 100;
}

function money(mixed $n): string
{
    return 'R ' . number_format((float) ($n ?: 0), 2, ',', "\u{00A0}");
}

function en_za_number(mixed $n): string
{
    $s = number_format((float) $n, 3, ',', "\u{00A0}");
    $s = rtrim(rtrim($s, '0'), ',');
    if ($s === '' || $s === '-') {
        return '0';
    }
    return $s;
}

// Matches JavaScript Number.prototype.toLocaleString() with the default
// (en-US style) locale: comma grouping and up to three fraction digits.
function comma_number(mixed $n): string
{
    $s = number_format((float) $n, 3, '.', ',');
    $s = rtrim(rtrim($s, '0'), '.');
    if ($s === '' || $s === '-') {
        return '0';
    }
    return $s;
}

function email_ok(mixed $value): bool
{
    return (bool) preg_match('/^[^\s@]+@[^\s@]+\.[^\s@]+$/', (string) ($value ?? ''));
}

function parse_lines(mixed $value): ?array
{
    if (!$value) {
        return null;
    }
    $decoded = json_decode((string) $value, true);
    return is_array($decoded) ? $decoded : null;
}

function json_response(mixed $data, int $status = 200): never
{
    if (!headers_sent()) {
        http_response_code($status);
        header('Content-Type: application/json; charset=utf-8');
    }
    echo json_encode($data, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    exit;
}

function apply_security_headers(): void
{
    header('X-Content-Type-Options: nosniff');
    header('Referrer-Policy: strict-origin-when-cross-origin');
    header('X-Frame-Options: DENY');
    header('Permissions-Policy: camera=(), microphone=(), geolocation=()');
    header("Content-Security-Policy: default-src 'self'; img-src 'self' data: https://images.unsplash.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; script-src 'self' 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'");
}

function read_json_body(): array
{
    static $cached = null;
    if ($cached !== null) {
        return $cached;
    }
    $raw = file_get_contents('php://input');
    if ($raw === false || trim($raw) === '') {
        return $cached = [];
    }
    $decoded = json_decode($raw, true);
    if (!is_array($decoded)) {
        return $cached = [];
    }
    return $cached = $decoded;
}

function client_ip(): string
{
    return (string) ($_SERVER['REMOTE_ADDR'] ?? '0.0.0.0');
}

function request_method(): string
{
    return strtoupper((string) ($_SERVER['REQUEST_METHOD'] ?? 'GET'));
}

function request_path(): string
{
    $path = parse_url((string) ($_SERVER['REQUEST_URI'] ?? '/'), PHP_URL_PATH) ?: '/';
    if ($path !== '/' && str_ends_with($path, '/')) {
        $path = rtrim($path, '/');
    }
    return $path;
}

function request_host(): string
{
    return (string) ($_SERVER['HTTP_HOST'] ?? 'localhost');
}

function is_https_request(): bool
{
    if (!empty($_SERVER['HTTPS']) && strtolower((string) $_SERVER['HTTPS']) !== 'off') {
        return true;
    }
    if (strtolower((string) ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '')) === 'https') {
        return true;
    }
    return false;
}

function base_url(array $config): string
{
    $configured = trim((string) ($config['public_url'] ?? ''));
    if ($configured !== '') {
        return rtrim($configured, '/');
    }
    $scheme = is_https_request() ? 'https' : 'http';
    return $scheme . '://' . request_host();
}

function random_hex(int $bytes): string
{
    return bin2hex(random_bytes($bytes));
}

function new_reference(): string
{
    $prefix = 'SAP-' . gmdate('Ymd') . '-';
    do {
        $reference = $prefix . strtoupper(bin2hex(random_bytes(3)));
        $exists = db_get('SELECT 1 FROM quotes WHERE reference = ?', [$reference]);
    } while ($exists);
    return $reference;
}

function rate_limit(string $bucket, int $max, int $windowMs): void
{
    $pdo = db();
    $ip = client_ip();
    $now = now_ms();
    $row = db_get('SELECT `count`, window_start FROM rate_limits WHERE bucket = ? AND ip = ?', [$bucket, $ip]);
    if (!$row || $now >= ((int) $row['window_start'] + $windowMs)) {
        db_run(
            'INSERT INTO rate_limits (bucket, ip, `count`, window_start) VALUES (?, ?, 1, ?)
             ON DUPLICATE KEY UPDATE `count` = 1, window_start = VALUES(window_start)',
            [$bucket, $ip, $now]
        );
        $count = 1;
    } else {
        db_run('UPDATE rate_limits SET `count` = `count` + 1 WHERE bucket = ? AND ip = ?', [$bucket, $ip]);
        $count = (int) $row['count'] + 1;
    }
    if ($count > $max) {
        json_response(['error' => 'Too many requests. Please try again later.'], 429);
    }
}

function ensure_shipment(int $quoteId): array
{
    $shipment = db_get('SELECT * FROM shipments WHERE quote_id = ?', [$quoteId]);
    if (!$shipment) {
        $id = db_insert('INSERT INTO shipments (quote_id) VALUES (?)', [$quoteId]);
        $shipment = db_get('SELECT * FROM shipments WHERE id = ?', [$id]);
    }
    return $shipment;
}

function record_milestone(array $quote, string $status, ?string $note, bool $notify): array
{
    $shipment = ensure_shipment((int) $quote['id']);
    if (!can_transition((string) $shipment['status'], $status)) {
        throw new ApiError(sprintf('Cannot move the shipment from "%s" to "%s".', $shipment['status'], $status), 400);
    }
    $statuses = get_setting('statuses');
    $statusEntry = null;
    foreach ($statuses as $entry) {
        if (($entry['key'] ?? '') === $status) {
            $statusEntry = $entry;
            break;
        }
    }
    if (!$statusEntry) {
        throw new ApiError('Unknown status.', 400);
    }
    $reason = text(read_json_body()['reason'] ?? null, 500);
    $noteValue = text($note, 1000);
    $label = $statusEntry['label'] ?? $status;
    $eventNote = $noteValue !== '' ? $noteValue : (string) $label;
    $user = current_user();

    db_run(
        "UPDATE shipments SET status = ?,
           dispatched_at = CASE WHEN ? = 'in_transit' AND dispatched_at IS NULL THEN CURRENT_TIMESTAMP ELSE dispatched_at END,
           delivered_at = CASE WHEN ? = 'delivered' AND delivered_at IS NULL THEN CURRENT_TIMESTAMP ELSE delivered_at END,
           exception_reason = CASE WHEN ? = 'on_hold' THEN ? ELSE exception_reason END,
           updated_at = CURRENT_TIMESTAMP WHERE id = ?",
        [$status, $status, $status, $status, $reason !== '' ? $reason : null, (int) $shipment['id']]
    );
    db_run('UPDATE quotes SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [$status, (int) $quote['id']]);
    db_run(
        "INSERT INTO quote_events (quote_id, status, note, created_by, visibility) VALUES (?, ?, ?, ?, 'customer')",
        [(int) $quote['id'], $status, $eventNote, $user['email'] ?? 'system']
    );
    audit('shipment.milestone', 'quote', (int) $quote['id'], [
        'from' => $shipment['status'],
        'to' => $status,
        'note' => text($note, 300) ?: null,
    ]);
    if ($notify) {
        try {
            notify_customer(['quote' => $quote, 'template' => 'milestone', 'status' => $status, 'note' => $note]);
        } catch (Throwable $e) {
            error_log('mail error: ' . $e->getMessage());
        }
    }
    return db_get('SELECT * FROM shipments WHERE id = ?', [(int) $shipment['id']]);
}

function audit(string $action, ?string $entity = null, int|string|null $entityId = null, ?array $details = null): void
{
    $user = current_user();
    $actor = $user['email'] ?? ($details['actor'] ?? 'system');
    db_run(
        'INSERT INTO audit_log (actor_id, actor, action, entity, entity_id, details, ip) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [
            $user['id'] ?? null,
            $actor,
            $action,
            $entity,
            $entityId === null ? null : (string) $entityId,
            $details !== null ? json_encode($details, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE) : null,
            client_ip(),
        ]
    );
}

function file_signature_valid(string $path, string $mimetype): bool
{
    $buffer = @file_get_contents($path, false, null, 0, 16);
    if ($buffer === false) {
        return false;
    }
    $starts = static function (array $bytes) use ($buffer): bool {
        foreach ($bytes as $index => $byte) {
            if (($buffer[$index] ?? null) === null || ord($buffer[$index]) !== $byte) {
                return false;
            }
        }
        return true;
    };
    return match ($mimetype) {
        'application/pdf' => substr($buffer, 0, 5) === '%PDF-',
        'image/png' => $starts([0x89, 0x50, 0x4e, 0x47]),
        'image/jpeg' => $starts([0xff, 0xd8, 0xff]),
        'image/webp' => substr($buffer, 0, 4) === 'RIFF' && substr($buffer, 8, 4) === 'WEBP',
        'application/msword', 'application/vnd.ms-excel' => $starts([0xd0, 0xcf, 0x11, 0xe0]),
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' => $starts([0x50, 0x4b]),
        default => true,
    };
}

function ensure_upload_dir(array $config): string
{
    $dir = rtrim((string) $config['data_dir'], '/\\') . '/uploads';
    if (!is_dir($dir) && !@mkdir($dir, 0755, true) && !is_dir($dir)) {
        throw new RuntimeException('Unable to create upload directory.');
    }
    return $dir;
}
