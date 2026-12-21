<?php
declare(strict_types=1);

if (!defined('SAPROLO_APP')) {
    http_response_code(403);
    exit;
}

/**
 * Loads configuration from config.local.php (not committed) and/or the file
 * pointed to by the SAPROLO_CONFIG environment variable. Environment
 * variables allow tests and deployments to override individual values.
 */
function saprolo_load_config(): array
{
    $file = getenv('SAPROLO_CONFIG') ?: __DIR__ . '/config.local.php';
    $loaded = [];
    if (is_file($file)) {
        $value = require $file;
        if (is_array($value)) {
            $loaded = $value;
        }
    }

    $defaults = [
        'db' => [
            'host' => getenv('SAPROLO_DB_HOST') ?: '127.0.0.1',
            'port' => (int) (getenv('SAPROLO_DB_PORT') ?: 3306),
            'name' => getenv('SAPROLO_DB_NAME') ?: '',
            'user' => getenv('SAPROLO_DB_USER') ?: '',
            'pass' => getenv('SAPROLO_DB_PASS') ?: '',
            'charset' => 'utf8mb4',
        ],
        'data_dir' => getenv('SAPROLO_DATA_DIR') ?: rtrim(sys_get_temp_dir(), '/\\') . '/saprolo-data',
        'public_url' => getenv('SAPROLO_PUBLIC_URL') ?: '',
        'install_token' => getenv('SAPROLO_INSTALL_TOKEN') ?: '',
        'smtp' => [
            'host' => getenv('SAPROLO_SMTP_HOST') ?: '',
            'port' => (int) (getenv('SAPROLO_SMTP_PORT') ?: 587),
            'secure' => getenv('SAPROLO_SMTP_SECURE') ?: 'tls',
            'user' => getenv('SAPROLO_SMTP_USER') ?: '',
            'pass' => getenv('SAPROLO_SMTP_PASS') ?: '',
            'from' => getenv('SAPROLO_MAIL_FROM') ?: '',
            'timeout' => 15,
            'fallback_to_mail' => false,
        ],
    ];

    $config = array_replace_recursive($defaults, $loaded);
    // Environment overrides always win so scripts/tests can steer a config file.
    foreach (['host' => 'SAPROLO_DB_HOST', 'port' => 'SAPROLO_DB_PORT', 'name' => 'SAPROLO_DB_NAME', 'user' => 'SAPROLO_DB_USER', 'pass' => 'SAPROLO_DB_PASS'] as $key => $env) {
        if (getenv($env) !== false) {
            $config['db'][$key] = $key === 'port' ? (int) getenv($env) : getenv($env);
        }
    }
    if (getenv('SAPROLO_DATA_DIR') !== false) {
        $config['data_dir'] = (string) getenv('SAPROLO_DATA_DIR');
    }
    if (getenv('SAPROLO_PUBLIC_URL') !== false) {
        $config['public_url'] = (string) getenv('SAPROLO_PUBLIC_URL');
    }
    if (getenv('SAPROLO_INSTALL_TOKEN') !== false) {
        $config['install_token'] = (string) getenv('SAPROLO_INSTALL_TOKEN');
    }
    if (getenv('SAPROLO_SMTP_HOST') !== false) {
        $config['smtp']['host'] = (string) getenv('SAPROLO_SMTP_HOST');
    }
    if (getenv('SAPROLO_SMTP_PORT') !== false) {
        $config['smtp']['port'] = (int) getenv('SAPROLO_SMTP_PORT');
    }
    if (getenv('SAPROLO_SMTP_SECURE') !== false) {
        $config['smtp']['secure'] = (string) getenv('SAPROLO_SMTP_SECURE');
    }
    if (getenv('SAPROLO_SMTP_USER') !== false) {
        $config['smtp']['user'] = (string) getenv('SAPROLO_SMTP_USER');
    }
    if (getenv('SAPROLO_SMTP_PASS') !== false) {
        $config['smtp']['pass'] = (string) getenv('SAPROLO_SMTP_PASS');
    }
    if (getenv('SAPROLO_MAIL_FROM') !== false) {
        $config['smtp']['from'] = (string) getenv('SAPROLO_MAIL_FROM');
    }
    return $config;
}

$GLOBALS['SAPROLO_CONFIG'] = saprolo_load_config();
