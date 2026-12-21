<?php
declare(strict_types=1);

if (!defined('SAPROLO_APP')) {
    define('SAPROLO_APP', true);
}

require_once __DIR__ . '/bootstrap.php';

$started = microtime(true);
$method = request_method();
$path = request_path();

register_shutdown_function(static function () use ($started, $method, $path): void {
    if (!str_starts_with($path, '/api')) {
        return;
    }
    $status = http_response_code();
    $ms = (int) round((microtime(true) - $started) * 1000);
    error_log(sprintf('%s %s %d %dms', $method, $_SERVER['REQUEST_URI'] ?? $path, $status ?: 200, $ms));
});

try {
    apply_security_headers();

    $router = new Router();

    // Double-submit CSRF check for every admin write except login. This runs
    // before route resolution so unknown admin writes are also rejected.
    csrf_verify($method, $path);

    require __DIR__ . '/routes/public.php';
    require __DIR__ . '/routes/admin.php';

    $router->dispatch($method, $path);
} catch (ApiError $e) {
    json_response(['error' => $e->getMessage()], $e->statusCode);
} catch (Throwable $e) {
    error_log('SAPROLO API error: ' . $e->getMessage() . ' in ' . $e->getFile() . ':' . $e->getLine());
    if (!headers_sent()) {
        json_response(['error' => 'Server error.'], 500);
    }
    exit;
}
