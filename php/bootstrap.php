<?php
declare(strict_types=1);

if (!defined('SAPROLO_APP')) {
    http_response_code(403);
    exit;
}

date_default_timezone_set('UTC');

require_once __DIR__ . '/lib/helpers.php';
require_once __DIR__ . '/lib/defaults.php';
require_once __DIR__ . '/config.php';
require_once __DIR__ . '/lib/db.php';
require_once __DIR__ . '/lib/auth.php';
require_once __DIR__ . '/lib/customers.php';
require_once __DIR__ . '/lib/mailer.php';
require_once __DIR__ . '/lib/notifications.php';
require_once __DIR__ . '/lib/locations.php';
require_once __DIR__ . '/lib/pricing.php';
require_once __DIR__ . '/lib/quote_lines.php';
require_once __DIR__ . '/lib/shipment.php';
require_once __DIR__ . '/lib/quote_pdf.php';
require_once __DIR__ . '/lib/router.php';
