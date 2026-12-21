<?php
declare(strict_types=1);

if (!defined('SAPROLO_APP')) {
    http_response_code(403);
    exit;
}

const SESSION_COOKIE = 'sap_session';
const CSRF_COOKIE = 'sap_csrf';
const SESSION_HOURS = 8;
const ROLES = ['admin', 'sales', 'operations', 'warehouse', 'readonly'];

function hash_password(string $password): string
{
    return password_hash($password, PASSWORD_DEFAULT);
}

function verify_password(string $password, string $stored): bool
{
    if ($stored === '') {
        return false;
    }
    return password_verify($password, $stored);
}

function create_session(int $userId): array
{
    $token = bin2hex(random_bytes(32));
    $id = hash('sha256', $token);
    $csrfToken = bin2hex(random_bytes(24));
    $expiresAt = now_ms() + SESSION_HOURS * 60 * 60 * 1000;
    db_run(
        'INSERT INTO sessions (id, user_id, expires_at, csrf_token) VALUES (?, ?, ?, ?)',
        [$id, $userId, $expiresAt, $csrfToken]
    );
    db_run('DELETE FROM sessions WHERE expires_at < ?', [now_ms()]);
    return ['token' => $token, 'csrfToken' => $csrfToken, 'expiresAt' => $expiresAt];
}

function get_user_from_request(): ?array
{
    $raw = (string) ($_COOKIE[SESSION_COOKIE] ?? '');
    if ($raw === '') {
        return null;
    }
    $id = hash('sha256', $raw);
    $row = db_get(
        'SELECT u.id, u.email, u.name, u.role, s.expires_at
           FROM sessions s JOIN users u ON u.id = s.user_id
          WHERE s.id = ? AND s.expires_at > ? AND u.active = 1',
        [$id, now_ms()]
    );
    if (!$row) {
        return null;
    }
    $row['id'] = (int) $row['id'];
    $row['expires_at'] = (int) $row['expires_at'];
    return $row;
}

function current_user(): ?array
{
    if (array_key_exists('SAPROLO_CURRENT_USER', $GLOBALS)) {
        return $GLOBALS['SAPROLO_CURRENT_USER'];
    }
    return $GLOBALS['SAPROLO_CURRENT_USER'] = get_user_from_request();
}

function set_current_user(?array $user): void
{
    $GLOBALS['SAPROLO_CURRENT_USER'] = $user;
}

function destroy_session(): void
{
    $raw = (string) ($_COOKIE[SESSION_COOKIE] ?? '');
    if ($raw === '') {
        return;
    }
    $id = hash('sha256', $raw);
    db_run('DELETE FROM sessions WHERE id = ?', [$id]);
}

function require_auth(): array
{
    $user = get_user_from_request();
    if (!$user) {
        json_response(['error' => 'Authentication required.'], 401);
    }
    set_current_user($user);
    return $user;
}

function require_role(string ...$roles): array
{
    $user = get_user_from_request();
    if (!$user) {
        json_response(['error' => 'Authentication required.'], 401);
    }
    if ($user['role'] !== 'admin' && !in_array($user['role'], $roles, true)) {
        json_response(['error' => 'You do not have permission to do that.'], 403);
    }
    set_current_user($user);
    return $user;
}

function set_session_cookies(array $session): void
{
    $secure = is_https_request();
    $expires = time() + SESSION_HOURS * 3600;
    setcookie(SESSION_COOKIE, $session['token'], [
        'expires' => $expires,
        'path' => '/',
        'secure' => $secure,
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
    setcookie(CSRF_COOKIE, $session['csrfToken'], [
        'expires' => $expires,
        'path' => '/',
        'secure' => $secure,
        'httponly' => false,
        'samesite' => 'Lax',
    ]);
}

function clear_auth_cookies(): void
{
    $secure = is_https_request();
    foreach ([SESSION_COOKIE, CSRF_COOKIE] as $name) {
        setcookie($name, '', [
            'expires' => time() - 3600,
            'path' => '/',
            'secure' => $secure,
            'httponly' => $name === SESSION_COOKIE,
            'samesite' => 'Lax',
        ]);
    }
}

function csrf_verify(string $method, string $path): void
{
    if (in_array($method, ['GET', 'HEAD', 'OPTIONS'], true)) {
        return;
    }
    if ($path === '/api/admin/login') {
        return;
    }
    if (!str_starts_with($path, '/api/admin')) {
        return;
    }
    $cookie = (string) ($_COOKIE[CSRF_COOKIE] ?? '');
    $header = (string) ($_SERVER['HTTP_X_CSRF_TOKEN'] ?? '');
    if ($cookie === '' || $header === '' || !hash_equals($cookie, $header)) {
        json_response(['error' => 'Invalid or missing CSRF token. Refresh the page and try again.'], 403);
    }
}
