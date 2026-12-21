<?php
declare(strict_types=1);

if (!defined('SAPROLO_APP')) {
    http_response_code(403);
    exit;
}

/** @var Router $router */

function admin_body(): array
{
    return read_json_body();
}

function admin_has(array $body, string $key): bool
{
    return array_key_exists($key, $body);
}

function admin_non_null(array $body, string $key): bool
{
    return array_key_exists($key, $body) && $body[$key] !== null;
}

function admin_string_input(mixed $value): string
{
    if (is_string($value)) {
        return $value;
    }
    if (is_int($value) || is_float($value)) {
        if ($value == 0) {
            return '';
        }
        return (string) $value;
    }
    if ($value === true) {
        return '1';
    }
    return '';
}

function admin_password_string(mixed $value): string
{
    if ($value === null || $value === false || $value === '' || $value === 0 || $value === 0.0) {
        return '';
    }
    if (is_string($value)) {
        return $value;
    }
    if (is_int($value) || is_float($value)) {
        return (string) $value;
    }
    if ($value === true) {
        return '1';
    }
    if (is_array($value)) {
        return 'Array';
    }
    return '';
}

function admin_strlen(string $value): int
{
    return function_exists('mb_strlen') ? mb_strlen($value, 'UTF-8') : strlen($value);
}

function admin_num_or_null(mixed $value): float|int|null
{
    if ($value === null || $value === '') {
        return null;
    }
    $n = js_number($value);
    return is_finite($n) ? $n : NAN;
}

function admin_bool(mixed $value): int
{
    return bool_val($value);
}

function admin_parse_json_value(?string $value): mixed
{
    if ($value === null || $value === '') {
        return null;
    }
    $decoded = json_decode($value, true);
    return json_last_error() === JSON_ERROR_NONE ? $decoded : null;
}

function admin_cast_row(array $row, array $ints = [], array $floats = []): array
{
    foreach ($ints as $column) {
        if (array_key_exists($column, $row) && $row[$column] !== null) {
            $row[$column] = (int) $row[$column];
        }
    }
    foreach ($floats as $column) {
        if (array_key_exists($column, $row) && $row[$column] !== null) {
            $row[$column] = (float) $row[$column];
        }
    }
    return $row;
}

// ---------------- Session & account ----------------

$router->post('/api/admin/login', static function (): void {
    rate_limit('login', 10, 15 * 60 * 1000);
    $b = admin_body();
    $email = strtolower(text($b['email'] ?? null, 160));
    $password = admin_password_string($b['password'] ?? null);
    $user = db_get('SELECT * FROM users WHERE email = ? AND active = 1', [$email]);
    if (!$user || !verify_password($password, (string) $user['password_hash'])) {
        db_run(
            "INSERT INTO audit_log (actor, action, entity, details, ip) VALUES (?, 'login_failed', 'user', ?, ?)",
            [$email !== '' ? $email : 'unknown', json_encode(['email' => $email], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE), client_ip()]
        );
        json_response(['error' => 'Invalid email or password.'], 401);
    }
    db_run('UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = ?', [(int) $user['id']]);
    set_current_user(['id' => (int) $user['id'], 'email' => $user['email']]);
    audit('login', 'user', (int) $user['id']);
    $session = create_session((int) $user['id']);
    set_session_cookies($session);
    json_response([
        'user' => [
            'id' => (int) $user['id'],
            'email' => $user['email'],
            'name' => $user['name'],
            'role' => $user['role'],
        ],
        'expiresAt' => $session['expiresAt'],
    ]);
});

$router->post('/api/admin/logout', static function (): void {
    destroy_session();
    clear_auth_cookies();
    json_response(['ok' => true]);
});

$router->get('/api/admin/me', static function (): void {
    json_response(['user' => get_user_from_request()]);
});

$router->get('/api/admin/stats', static function (): void {
    require_auth();
    $byStatus = array_map(
        static fn (array $row): array => ['status' => $row['status'], 'count' => (int) $row['count']],
        db_all('SELECT status, COUNT(*) AS `count` FROM quotes GROUP BY status')
    );
    $totals = db_get(
        "SELECT COUNT(*) AS requests,
                COALESCE(SUM(CASE WHEN quoted_amount IS NOT NULL THEN quoted_amount ELSE 0 END), 0) AS quoted_value,
                COALESCE(SUM(estimate_total), 0) AS estimated_value
           FROM quotes"
    ) ?? [];
    $operations = db_get(
        "SELECT COALESCE(SUM(CASE WHEN status = 'collection_scheduled' THEN 1 ELSE 0 END), 0) AS collections_scheduled,
                COALESCE(SUM(CASE WHEN status = 'in_transit' THEN 1 ELSE 0 END), 0) AS in_transit,
                COALESCE(SUM(CASE WHEN status = 'on_hold' THEN 1 ELSE 0 END), 0) AS exceptions,
                COALESCE(SUM(CASE WHEN status = 'delivered' THEN 1 ELSE 0 END), 0) AS delivered
           FROM quotes"
    ) ?? [];
    json_response([
        'byStatus' => $byStatus,
        'requests' => (int) ($totals['requests'] ?? 0),
        'quoted_value' => (float) ($totals['quoted_value'] ?? 0),
        'estimated_value' => (float) ($totals['estimated_value'] ?? 0),
        'operations' => [
            'collections_scheduled' => (int) ($operations['collections_scheduled'] ?? 0),
            'in_transit' => (int) ($operations['in_transit'] ?? 0),
            'exceptions' => (int) ($operations['exceptions'] ?? 0),
            'delivered' => (int) ($operations['delivered'] ?? 0),
        ],
    ]);
});

// ---------------- Quotes ----------------

$router->get('/api/admin/quotes', static function (): void {
    require_auth();
    $status = text($_GET['status'] ?? null, 40);
    $q = text($_GET['q'] ?? null, 120);
    $sql = 'SELECT q.id, q.reference, q.status, q.service_option, q.shipment_type, q.company, q.contact_name, q.contact_phone,
                   q.contact_email, q.collection_city, q.destination, q.estimate_total, q.quoted_amount, q.created_at, q.updated_at,
                   q.assigned_to, q.priority, q.payment_status, u.name AS assigned_name
              FROM quotes q LEFT JOIN users u ON u.id = q.assigned_to';
    $where = [];
    $params = [];
    if ($status !== '') {
        $where[] = 'q.status = ?';
        $params[] = $status;
    }
    if ($q !== '') {
        $where[] = '(q.reference LIKE ? OR q.contact_name LIKE ? OR q.contact_email LIKE ? OR q.company LIKE ?)';
        $like = '%' . $q . '%';
        array_push($params, $like, $like, $like, $like);
    }
    if ($where) {
        $sql .= ' WHERE ' . implode(' AND ', $where);
    }
    $sql .= ' ORDER BY q.id DESC LIMIT 500';
    $quotes = array_map(
        static fn (array $row): array => admin_cast_row($row, ['id', 'assigned_to'], ['estimate_total', 'quoted_amount']),
        db_all($sql, $params)
    );
    json_response(['quotes' => $quotes]);
});

$router->get('/api/admin/quotes/{id}', static function (array $params): void {
    require_auth();
    $quote = db_get('SELECT * FROM quotes WHERE id = ?', [(int) $params['id']]);
    if (!$quote) {
        json_response(['error' => 'Not found.'], 404);
    }
    $quote['estimate_breakdown'] = $quote['estimate_breakdown'] ? admin_parse_json_value((string) $quote['estimate_breakdown']) : null;
    $quoteId = (int) $quote['id'];
    $quote['id'] = $quoteId;
    $events = db_all('SELECT * FROM quote_events WHERE quote_id = ? ORDER BY id ASC', [$quoteId]);
    $documents = db_all(
        'SELECT id, kind, filename, mime_type, size_bytes, uploaded_by, visibility, created_at
           FROM documents WHERE quote_id = ? ORDER BY id DESC',
        [$quoteId]
    );
    $documents = array_map(static fn (array $d): array => admin_cast_row($d, ['id', 'size_bytes']), $documents);
    $users = array_map(
        static fn (array $u): array => admin_cast_row($u, ['id']),
        db_all('SELECT id, name, email, role FROM users WHERE active = 1 ORDER BY name')
    );
    $customer = $quote['customer_id']
        ? db_get('SELECT id, name, company, email, phone FROM customers WHERE id = ?', [(int) $quote['customer_id']])
        : null;
    if ($customer) {
        $customer = admin_cast_row($customer, ['id']);
    }
    $versions = array_map(
        static fn (array $v): array => admin_cast_row($v, ['id', 'version'], ['subtotal', 'total']),
        db_all(
            'SELECT id, version, subtotal, total, note, created_by, created_at
               FROM quote_versions WHERE quote_id = ? ORDER BY version DESC',
            [$quoteId]
        )
    );
    $quote['quote_lines'] = parse_lines($quote['quote_lines']);
    $shipment = db_get('SELECT * FROM shipments WHERE quote_id = ?', [$quoteId]);
    if ($shipment) {
        $shipment = admin_cast_row($shipment, ['id', 'quote_id', 'vehicle_id', 'driver_id'], ['received_weight_kg']);
    }
    $jobs = array_map(
        static fn (array $j): array => admin_cast_row($j, ['id', 'quote_id', 'shipment_id', 'driver_id', 'vehicle_id']),
        db_all('SELECT * FROM jobs WHERE quote_id = ? ORDER BY id DESC', [$quoteId])
    );
    $vehicles = array_map(
        static fn (array $v): array => admin_cast_row($v, ['id', 'active'], ['capacity_tons']),
        db_all('SELECT * FROM vehicles WHERE active = 1 ORDER BY name')
    );
    $drivers = array_map(
        static fn (array $d): array => admin_cast_row($d, ['id', 'active']),
        db_all('SELECT * FROM drivers WHERE active = 1 ORDER BY name')
    );
    $notifications = array_map(
        static fn (array $n): array => admin_cast_row($n, ['id']),
        db_all(
            'SELECT id, channel, template, recipient, subject, status, error, created_at, sent_at
               FROM notifications WHERE quote_id = ? ORDER BY id DESC',
            [$quoteId]
        )
    );
    $config = config();
    json_response([
        'quote' => $quote,
        'events' => $events,
        'statuses' => get_setting('statuses'),
        'documents' => $documents,
        'users' => $users,
        'customer' => $customer,
        'versions' => $versions,
        'shipment' => $shipment,
        'jobs' => $jobs,
        'vehicles' => $vehicles,
        'drivers' => $drivers,
        'notifications' => $notifications,
        'acceptUrl' => $quote['accept_token']
            ? base_url($config) . '/accept.html?token=' . $quote['accept_token']
            : null,
    ]);
});

$router->patch('/api/admin/quotes/{id}', static function (array $params): void {
    $user = require_role('sales', 'operations');
    $id = (int) $params['id'];
    $quote = db_get('SELECT * FROM quotes WHERE id = ?', [$id]);
    if (!$quote) {
        json_response(['error' => 'Not found.'], 404);
    }
    $statusKeys = array_map(static fn (array $s): string => (string) ($s['key'] ?? ''), get_setting('statuses'));
    $paymentStatuses = ['unpaid', 'deposit_paid', 'paid', 'refunded'];
    $priorities = ['low', 'normal', 'high', 'urgent'];
    $b = admin_body();

    $status = admin_non_null($b, 'status') ? text($b['status'], 40) : (string) $quote['status'];
    if (!in_array($status, $statusKeys, true)) {
        json_response(['error' => 'Unknown status.'], 400);
    }
    $quotedAmount = (!admin_non_null($b, 'quotedAmount') || $b['quotedAmount'] === '')
        ? ($quote['quoted_amount'] !== null ? (float) $quote['quoted_amount'] : null)
        : js_number($b['quotedAmount']);
    if ($quotedAmount !== null && !($quotedAmount >= 0)) {
        json_response(['error' => 'Quoted amount must be a positive number.'], 400);
    }
    $notes = admin_non_null($b, 'adminNotes') ? text($b['adminNotes'], 4000) : $quote['admin_notes'];
    $priority = admin_non_null($b, 'priority') ? text($b['priority'], 20) : (($quote['priority'] ?? '') ?: 'normal');
    if (!in_array($priority, $priorities, true)) {
        json_response(['error' => 'Unknown priority.'], 400);
    }
    $paymentStatus = admin_non_null($b, 'paymentStatus')
        ? text($b['paymentStatus'], 30)
        : (($quote['payment_status'] ?? '') ?: 'unpaid');
    if (!in_array($paymentStatus, $paymentStatuses, true)) {
        json_response(['error' => 'Unknown payment status.'], 400);
    }
    if (!admin_has($b, 'assignedTo')) {
        $assignedTo = $quote['assigned_to'] !== null ? (float) $quote['assigned_to'] : null;
    } elseif ($b['assignedTo'] === '' || $b['assignedTo'] === null) {
        $assignedTo = null;
    } else {
        $assignedTo = js_number($b['assignedTo']);
    }
    if ($assignedTo !== null) {
        if (!is_finite((float) $assignedTo) || !db_get('SELECT 1 FROM users WHERE id = ? AND active = 1', [$assignedTo])) {
            json_response(['error' => 'Assigned user not found.'], 400);
        }
    }
    $dueAt = !admin_has($b, 'dueAt') ? $quote['due_at'] : (text($b['dueAt'], 20) ?: null);
    $validUntil = !admin_has($b, 'validUntil') ? $quote['valid_until'] : (text($b['validUntil'], 20) ?: null);
    if (!admin_has($b, 'depositAmount')) {
        $depositAmount = $quote['deposit_amount'] !== null ? (float) $quote['deposit_amount'] : null;
    } elseif ($b['depositAmount'] === '') {
        $depositAmount = null;
    } else {
        $depositAmount = js_number($b['depositAmount']);
    }
    if ($depositAmount !== null && !($depositAmount >= 0)) {
        json_response(['error' => 'Deposit must be a positive number.'], 400);
    }

    $next = [
        'status' => $status,
        'quotedAmount' => $quotedAmount,
        'notes' => $notes,
        'priority' => $priority,
        'paymentStatus' => $paymentStatus,
        'assignedTo' => $assignedTo,
        'dueAt' => $dueAt,
        'validUntil' => $validUntil,
        'depositAmount' => $depositAmount,
    ];
    $prev = [
        'status' => $quote['status'],
        'quotedAmount' => $quote['quoted_amount'] !== null ? (float) $quote['quoted_amount'] : null,
        'notes' => $quote['admin_notes'],
        'priority' => $quote['priority'],
        'paymentStatus' => $quote['payment_status'],
        'assignedTo' => $quote['assigned_to'] !== null ? (float) $quote['assigned_to'] : null,
        'dueAt' => $quote['due_at'],
        'validUntil' => $quote['valid_until'],
        'depositAmount' => $quote['deposit_amount'] !== null ? (float) $quote['deposit_amount'] : null,
    ];
    $changes = [];
    foreach ($next as $key => $value) {
        $a = $prev[$key];
        $same = ($a === null || $a === '') && ($value === null || $value === '')
            ? true
            : (($a !== null ? (string) $a : '') === ($value !== null ? (string) $value : ''));
        if (!$same) {
            $changes[$key] = [$a, $value];
        }
    }

    $assignedParam = $assignedTo === null ? null : (int) $assignedTo;
    db_run(
        'UPDATE quotes SET status = ?, quoted_amount = ?, admin_notes = ?, assigned_to = ?, priority = ?, due_at = ?,
           payment_status = ?, deposit_amount = ?, valid_until = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [
            $status,
            $quotedAmount,
            $notes,
            $assignedParam,
            $priority,
            $dueAt,
            $paymentStatus,
            $depositAmount,
            $validUntil,
            $id,
        ]
    );
    $eventNoteInput = text($b['note'] ?? null, 1000);
    if (count($changes) > 0 || js_truthy($b['note'] ?? null)) {
        $summaryParts = [];
        foreach ($changes as $k => [$a, $z]) {
            $summaryParts[] = $k . ': ' . ($a === null ? '–' : (string) $a) . ' → ' . ($z === null ? '–' : (string) $z);
        }
        $summary = implode('; ', $summaryParts);
        $eventNote = $eventNoteInput !== '' ? $eventNoteInput : ($summary !== '' ? $summary : null);
        db_run(
            'INSERT INTO quote_events (quote_id, status, note, created_by, visibility) VALUES (?, ?, ?, ?, ?)',
            [$id, $status, $eventNote, $user['email'], js_truthy($b['notify'] ?? null) ? 'customer' : 'internal']
        );
    }
    $auditDetails = ['changes' => count($changes) === 0 ? new stdClass() : $changes];
    if ($eventNoteInput !== '') {
        $auditDetails['note'] = $eventNoteInput;
    }
    audit('quote.update', 'quote', $id, $auditDetails);

    if (js_truthy($b['notify'] ?? null)) {
        try {
            notify_customer([
                'quote' => $quote,
                'template' => 'admin_message',
                'status' => $status,
                'note' => text($b['note'] ?? null, 1000),
                'extra' => ['quotedAmount' => $quotedAmount],
            ]);
        } catch (Throwable $e) {
            error_log('mail error: ' . $e->getMessage());
        }
    }

    json_response(['ok' => true, 'quote' => db_get('SELECT * FROM quotes WHERE id = ?', [$id])]);
});

$router->patch('/api/admin/quotes/{id}/quote', static function (array $params): void {
    $user = require_role('sales', 'operations');
    $id = (int) $params['id'];
    $quote = db_get('SELECT * FROM quotes WHERE id = ?', [$id]);
    if (!$quote) {
        json_response(['error' => 'Not found.'], 404);
    }
    $b = admin_body();
    $normalized = normalize_lines($b['lines'] ?? null);
    $version = (int) ($quote['quote_version'] ?? 0) + 1;
    $note = text($b['note'] ?? null, 1000) ?: null;
    $validUntil = admin_has($b, 'validUntil')
        ? (text($b['validUntil'], 20) ?: null)
        : $quote['valid_until'];
    $linesJson = json_encode($normalized['lines'], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    db_run(
        'UPDATE quotes SET quote_lines = ?, quoted_amount = ?, quote_version = ?, valid_until = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [$linesJson, $normalized['subtotal'], $version, $validUntil, $id]
    );
    db_run(
        'INSERT INTO quote_versions (quote_id, version, `lines`, subtotal, total, note, created_by) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [$id, $version, $linesJson, $normalized['subtotal'], $normalized['subtotal'], $note, $user['email']]
    );
    db_run(
        'INSERT INTO quote_events (quote_id, status, note, created_by) VALUES (?, ?, ?, ?)',
        [$id, $quote['status'], 'Quote version v' . $version . ' saved: ' . money($normalized['subtotal']), $user['email']]
    );
    audit('quote.version', 'quote', $id, [
        'version' => $version,
        'subtotal' => $normalized['subtotal'],
        'margin' => $normalized['margin'],
    ]);
    json_response([
        'ok' => true,
        'version' => $version,
        'subtotal' => $normalized['subtotal'],
        'margin' => $normalized['margin'],
    ]);
});

$router->get('/api/admin/quotes/{id}/quote.pdf', static function (array $params): void {
    require_auth();
    $quote = db_get('SELECT * FROM quotes WHERE id = ?', [(int) $params['id']]);
    if (!$quote) {
        json_response(['error' => 'Not found.'], 404);
    }
    $lines = parse_lines($quote['quote_lines']);
    if (!$lines || count($lines) === 0) {
        json_response(['error' => 'Save a quote version first.'], 400);
    }
    $customer = $quote['customer_id']
        ? db_get('SELECT * FROM customers WHERE id = ?', [(int) $quote['customer_id']])
        : null;
    if ($quote['quoted_amount'] !== null) {
        $subtotal = (float) $quote['quoted_amount'];
    } else {
        $subtotal = 0.0;
        foreach ($lines as $line) {
            $subtotal += (float) ($line['amount'] ?? 0);
        }
    }
    $pdf = quote_pdf([
        'quote' => $quote,
        'customer' => $customer,
        'company' => get_setting('company'),
        'lines' => $lines,
        'subtotal' => $subtotal,
        'acceptUrl' => $quote['accept_token']
            ? base_url(config()) . '/accept.html?token=' . $quote['accept_token']
            : null,
    ]);
    header('Content-Type: application/pdf');
    header('Content-Disposition: attachment; filename="' . str_replace('"', '', (string) $quote['reference']) . '.pdf"');
    header('Content-Length: ' . strlen($pdf));
    echo $pdf;
});

$router->post('/api/admin/quotes/{id}/send-quote', static function (array $params): void {
    $user = require_role('sales', 'operations');
    $id = (int) $params['id'];
    $quote = db_get('SELECT * FROM quotes WHERE id = ?', [$id]);
    if (!$quote) {
        json_response(['error' => 'Not found.'], 404);
    }
    $lines = parse_lines($quote['quote_lines']);
    if (!$lines || count($lines) === 0) {
        json_response(['error' => 'Save a quote version before sending.'], 400);
    }
    $b = admin_body();
    $token = $quote['accept_token'] ?: random_hex(24);
    $validUntil = admin_has($b, 'validUntil')
        ? (text($b['validUntil'], 20) ?: $quote['valid_until'])
        : $quote['valid_until'];
    db_run('UPDATE quotes SET accept_token = ?, valid_until = ? WHERE id = ?', [$token, $validUntil, $id]);
    $acceptUrl = base_url(config()) . '/accept.html?token=' . $token;
    $customer = $quote['customer_id']
        ? db_get('SELECT * FROM customers WHERE id = ?', [(int) $quote['customer_id']])
        : null;
    if ($quote['quoted_amount'] !== null) {
        $subtotal = (float) $quote['quoted_amount'];
    } else {
        $subtotal = 0.0;
        foreach ($lines as $line) {
            $subtotal += (float) ($line['amount'] ?? 0);
        }
    }
    $pdfQuote = $quote;
    $pdfQuote['accept_token'] = $token;
    $pdfQuote['valid_until'] = $validUntil;
    $pdf = quote_pdf([
        'quote' => $pdfQuote,
        'customer' => $customer,
        'company' => get_setting('company'),
        'lines' => $lines,
        'subtotal' => $subtotal,
        'acceptUrl' => $acceptUrl,
    ]);
    $mail = notify_customer([
        'quote' => $quote,
        'template' => 'quote_sent',
        'extra' => ['total' => $subtotal, 'validUntil' => $validUntil, 'acceptUrl' => $acceptUrl],
        'attachments' => [['filename' => $quote['reference'] . '.pdf', 'content' => $pdf]],
    ]) ?? ['queued' => false, 'reason' => null];
    db_run(
        "UPDATE quotes SET status = 'quote_sent', sent_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
        [$id]
    );
    db_run(
        'INSERT INTO quote_events (quote_id, status, note, created_by) VALUES (?, ?, ?, ?)',
        [$id, 'quote_sent', 'Quotation sent to ' . $quote['contact_email'] . '.', $user['email']]
    );
    audit('quote.send', 'quote', $id, [
        'subtotal' => $subtotal,
        'validUntil' => $validUntil,
        'mailQueued' => (bool) ($mail['queued'] ?? false),
    ]);
    json_response([
        'ok' => true,
        'acceptUrl' => $acceptUrl,
        'mailQueued' => (bool) ($mail['queued'] ?? false),
        'mailNote' => $mail['reason'] ?? null,
    ]);
});

// ---------------- Settings & password ----------------

$router->get('/api/admin/settings', static function (): void {
    require_auth();
    $rows = db_all('SELECT `key`, value, updated_at FROM settings ORDER BY `key`');
    $settings = [];
    foreach ($rows as $row) {
        $decoded = json_decode((string) $row['value'], true);
        $settings[$row['key']] = json_last_error() === JSON_ERROR_NONE ? $decoded : null;
    }
    json_response(['settings' => $settings]);
});

$router->put('/api/admin/settings', static function (): void {
    $user = require_role();
    $b = admin_body();
    $updates = $b['settings'] ?? null;
    if (!is_array($updates)) {
        json_response(['error' => 'settings object required.'], 400);
    }
    $allowed = ['company', 'pricing', 'collectionZones', 'destinations', 'statuses'];
    foreach ($updates as $key => $value) {
        if (!in_array((string) $key, $allowed, true)) {
            json_response(['error' => 'Unknown setting: ' . $key], 400);
        }
    }
    foreach ($updates as $key => $value) {
        set_setting((string) $key, $value);
    }
    audit('settings.update', 'settings', null, ['keys' => array_map('strval', array_keys($updates))]);
    json_response(['ok' => true]);
});

$router->patch('/api/admin/password', static function (): void {
    $currentUser = require_auth();
    $b = admin_body();
    $current = admin_password_string($b['currentPassword'] ?? null);
    $next = admin_password_string($b['newPassword'] ?? null);
    if (admin_strlen($next) < 10) {
        json_response(['error' => 'The new password must be at least 10 characters.'], 400);
    }
    $user = db_get('SELECT * FROM users WHERE id = ?', [(int) $currentUser['id']]);
    if (!$user || !verify_password($current, (string) $user['password_hash'])) {
        json_response(['error' => 'Current password is incorrect.'], 400);
    }
    db_run('UPDATE users SET password_hash = ? WHERE id = ?', [hash_password($next), (int) $user['id']]);
    db_run('DELETE FROM sessions WHERE user_id = ?', [(int) $user['id']]);
    clear_auth_cookies();
    json_response(['ok' => true, 'message' => 'Password changed. Please sign in again.']);
});

// ---------------- Shipment operations ----------------

$router->patch('/api/admin/quotes/{id}/shipment', static function (array $params): void {
    require_role('operations', 'warehouse');
    $id = (int) $params['id'];
    $quote = db_get('SELECT * FROM quotes WHERE id = ?', [$id]);
    if (!$quote) {
        json_response(['error' => 'Not found.'], 404);
    }
    $shipment = ensure_shipment($id);
    $b = admin_body();
    $vehicleId = admin_has($b, 'vehicleId')
        ? admin_num_or_null($b['vehicleId'])
        : ($shipment['vehicle_id'] !== null ? (int) $shipment['vehicle_id'] : null);
    $driverId = admin_has($b, 'driverId')
        ? admin_num_or_null($b['driverId'])
        : ($shipment['driver_id'] !== null ? (int) $shipment['driver_id'] : null);
    if ($vehicleId !== null && (!is_finite((float) $vehicleId) || !db_get('SELECT 1 FROM vehicles WHERE id = ?', [$vehicleId]))) {
        json_response(['error' => 'Vehicle not found.'], 400);
    }
    if ($driverId !== null && (!is_finite((float) $driverId) || !db_get('SELECT 1 FROM drivers WHERE id = ?', [$driverId]))) {
        json_response(['error' => 'Driver not found.'], 400);
    }
    $next = [
        'vehicle_id' => $vehicleId === null ? null : (int) $vehicleId,
        'driver_id' => $driverId === null ? null : (int) $driverId,
        'seal_no' => admin_has($b, 'sealNo') ? (text($b['sealNo'], 80) ?: null) : $shipment['seal_no'],
        'storage_location' => admin_has($b, 'storageLocation') ? (text($b['storageLocation'], 120) ?: null) : $shipment['storage_location'],
        'received_weight_kg' => admin_has($b, 'receivedWeightKg')
            ? admin_num_or_null($b['receivedWeightKg'])
            : ($shipment['received_weight_kg'] !== null ? (float) $shipment['received_weight_kg'] : null),
        'received_dimensions' => admin_has($b, 'receivedDimensions') ? (text($b['receivedDimensions'], 120) ?: null) : $shipment['received_dimensions'],
        'discrepancy_note' => admin_has($b, 'discrepancyNote') ? (text($b['discrepancyNote'], 1000) ?: null) : $shipment['discrepancy_note'],
        'pod_receiver' => admin_has($b, 'podReceiver') ? (text($b['podReceiver'], 160) ?: null) : $shipment['pod_receiver'],
        'pod_signature' => admin_has($b, 'podSignature') ? (text($b['podSignature'], 160) ?: null) : $shipment['pod_signature'],
        'pod_notes' => admin_has($b, 'podNotes') ? (text($b['podNotes'], 1000) ?: null) : $shipment['pod_notes'],
        'exception_reason' => admin_has($b, 'exceptionReason') ? (text($b['exceptionReason'], 500) ?: null) : $shipment['exception_reason'],
    ];
    db_run(
        'UPDATE shipments SET vehicle_id = ?, driver_id = ?, seal_no = ?, storage_location = ?, received_weight_kg = ?,
           received_dimensions = ?, discrepancy_note = ?, pod_receiver = ?, pod_signature = ?, pod_notes = ?,
           exception_reason = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [
            $next['vehicle_id'],
            $next['driver_id'],
            $next['seal_no'],
            $next['storage_location'],
            is_finite((float) $next['received_weight_kg']) ? $next['received_weight_kg'] : null,
            $next['received_dimensions'],
            $next['discrepancy_note'],
            $next['pod_receiver'],
            $next['pod_signature'],
            $next['pod_notes'],
            $next['exception_reason'],
            (int) $shipment['id'],
        ]
    );
    audit('shipment.update', 'quote', $id, ['fields' => array_keys($b)]);
    $fresh = db_get('SELECT * FROM shipments WHERE id = ?', [(int) $shipment['id']]);
    json_response([
        'ok' => true,
        'shipment' => $fresh ? admin_cast_row($fresh, ['id', 'quote_id', 'vehicle_id', 'driver_id'], ['received_weight_kg']) : null,
    ]);
});

$router->post('/api/admin/quotes/{id}/collection', static function (array $params): void {
    require_role('operations');
    $id = (int) $params['id'];
    $quote = db_get('SELECT * FROM quotes WHERE id = ?', [$id]);
    if (!$quote) {
        json_response(['error' => 'Not found.'], 404);
    }
    $b = admin_body();
    $scheduledDate = text($b['scheduledDate'] ?? null, 20);
    if ($scheduledDate === '') {
        json_response(['error' => 'A collection date is required.'], 400);
    }
    $shipment = ensure_shipment($id);
    $driverId = js_truthy($b['driverId'] ?? null) ? js_number($b['driverId']) : null;
    $vehicleId = js_truthy($b['vehicleId'] ?? null) ? js_number($b['vehicleId']) : null;
    if ($driverId !== null && (!is_finite($driverId))) {
        $driverId = null;
    }
    if ($vehicleId !== null && (!is_finite($vehicleId))) {
        $vehicleId = null;
    }
    if ($driverId !== null && !db_get('SELECT 1 FROM drivers WHERE id = ?', [$driverId])) {
        json_response(['error' => 'Driver not found.'], 400);
    }
    if ($vehicleId !== null && !db_get('SELECT 1 FROM vehicles WHERE id = ?', [$vehicleId])) {
        json_response(['error' => 'Vehicle not found.'], 400);
    }
    $jobId = db_insert(
        "INSERT INTO jobs (quote_id, shipment_id, type, status, scheduled_date, `window`, address, city, contact, phone, driver_id, vehicle_id, notes)
         VALUES (?, ?, 'collection', 'scheduled', ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        [
            $id,
            (int) $shipment['id'],
            $scheduledDate,
            text($b['window'] ?? null, 60) ?: null,
            text($b['address'] ?? null, 300) ?: ($quote['collection_address'] ?: null),
            text($b['city'] ?? null, 120) ?: ($quote['collection_city'] ?: null),
            $quote['contact_name'],
            $quote['contact_phone'],
            $driverId === null ? null : (int) $driverId,
            $vehicleId === null ? null : (int) $vehicleId,
            text($b['notes'] ?? null, 500) ?: null,
        ]
    );
    try {
        record_milestone(
            $quote,
            'collection_scheduled',
            'Collection scheduled for ' . $scheduledDate . '.',
            js_truthy($b['notify'] ?? null)
        );
    } catch (ApiError $e) {
        db_run('DELETE FROM jobs WHERE id = ?', [$jobId]);
        json_response(['error' => $e->getMessage()], $e->statusCode);
    } catch (Throwable $e) {
        db_run('DELETE FROM jobs WHERE id = ?', [$jobId]);
        throw $e;
    }
    $job = db_get('SELECT * FROM jobs WHERE id = ?', [$jobId]);
    json_response([
        'ok' => true,
        'job' => $job ? admin_cast_row($job, ['id', 'quote_id', 'shipment_id', 'driver_id', 'vehicle_id']) : null,
    ], 201);
});

$router->patch('/api/admin/jobs/{id}', static function (array $params): void {
    $user = require_role('operations', 'warehouse');
    $job = db_get('SELECT * FROM jobs WHERE id = ?', [(int) $params['id']]);
    if (!$job) {
        json_response(['error' => 'Job not found.'], 404);
    }
    $b = admin_body();
    $allowed = ['pending', 'scheduled', 'en_route', 'completed', 'cancelled'];
    $status = admin_non_null($b, 'status') ? text($b['status'], 30) : (string) $job['status'];
    if (!in_array($status, $allowed, true)) {
        json_response(['error' => 'Unknown job status.'], 400);
    }
    $notes = admin_non_null($b, 'notes') ? text($b['notes'], 1000) : $job['notes'];
    $resolveId = static function (array $body, string $key, mixed $current): ?float {
        if (!admin_has($body, $key)) {
            return $current !== null ? (float) $current : null;
        }
        if (js_truthy($body[$key])) {
            $n = js_number($body[$key]);
            return is_finite($n) ? $n : null;
        }
        return null;
    };
    $driverId = $resolveId($b, 'driverId', $job['driver_id']);
    $vehicleId = $resolveId($b, 'vehicleId', $job['vehicle_id']);
    db_run(
        "UPDATE jobs SET status = ?, notes = ?, driver_id = ?, vehicle_id = ?,
           completed_at = CASE WHEN ? = 'completed' THEN CURRENT_TIMESTAMP ELSE completed_at END,
           updated_at = CURRENT_TIMESTAMP WHERE id = ?",
        [
            $status,
            $notes,
            $driverId === null ? null : (int) $driverId,
            $vehicleId === null ? null : (int) $vehicleId,
            $status,
            (int) $job['id'],
        ]
    );
    if ($status === 'completed' && $job['status'] !== 'completed' && $job['type'] === 'collection') {
        $quote = db_get('SELECT * FROM quotes WHERE id = ?', [(int) $job['quote_id']]);
        try {
            record_milestone($quote, 'collected', 'Goods collected from the customer.', js_truthy($b['notify'] ?? null));
        } catch (ApiError $e) {
            json_response(['error' => $e->getMessage()], $e->statusCode);
        }
    }
    audit('job.update', 'job', (int) $job['id'], ['status' => $status, 'quoteId' => (int) $job['quote_id']]);
    $fresh = db_get('SELECT * FROM jobs WHERE id = ?', [(int) $job['id']]);
    json_response([
        'ok' => true,
        'job' => $fresh ? admin_cast_row($fresh, ['id', 'quote_id', 'shipment_id', 'driver_id', 'vehicle_id']) : null,
    ]);
});

$router->post('/api/admin/quotes/{id}/milestone', static function (array $params): void {
    require_role('operations', 'warehouse');
    $quote = db_get('SELECT * FROM quotes WHERE id = ?', [(int) $params['id']]);
    if (!$quote) {
        json_response(['error' => 'Not found.'], 404);
    }
    $b = admin_body();
    $status = text($b['status'] ?? null, 40);
    if ($status === 'delivered') {
        $shipment = ensure_shipment((int) $quote['id']);
        if (!$shipment['pod_receiver']) {
            json_response(['error' => 'Capture proof of delivery before marking delivered.'], 400);
        }
    }
    $shipment = record_milestone($quote, $status, text($b['note'] ?? null, 1000), js_truthy($b['notify'] ?? null));
    $freshQuote = db_get('SELECT id, status FROM quotes WHERE id = ?', [(int) $quote['id']]);
    json_response([
        'ok' => true,
        'shipment' => admin_cast_row($shipment, ['id', 'quote_id', 'vehicle_id', 'driver_id'], ['received_weight_kg']),
        'quote' => $freshQuote ? admin_cast_row($freshQuote, ['id']) : null,
    ]);
});

$router->post('/api/admin/quotes/{id}/deliver', static function (array $params): void {
    require_role('operations');
    $quote = db_get('SELECT * FROM quotes WHERE id = ?', [(int) $params['id']]);
    if (!$quote) {
        json_response(['error' => 'Not found.'], 404);
    }
    $b = admin_body();
    $receiver = text($b['podReceiver'] ?? null, 160);
    if ($receiver === '') {
        json_response(['error' => "The receiver's name is required."], 400);
    }
    $shipment = ensure_shipment((int) $quote['id']);
    db_run(
        'UPDATE shipments SET pod_receiver = ?, pod_signature = ?, pod_notes = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [
            $receiver,
            text($b['podSignature'] ?? null, 160) ?: null,
            text($b['podNotes'] ?? null, 1000) ?: null,
            (int) $shipment['id'],
        ]
    );
    $note = text($b['note'] ?? null, 1000) ?: ('Delivered to ' . $receiver . '.');
    record_milestone($quote, 'delivered', $note, js_truthy($b['notify'] ?? null));
    $fresh = db_get('SELECT * FROM shipments WHERE id = ?', [(int) $shipment['id']]);
    json_response([
        'ok' => true,
        'shipment' => $fresh ? admin_cast_row($fresh, ['id', 'quote_id', 'vehicle_id', 'driver_id'], ['received_weight_kg']) : null,
    ]);
});

$router->post('/api/admin/notifications/{id}/resend', static function (array $params): void {
    require_role('sales', 'operations');
    $id = (int) $params['id'];
    $result = resend_notification($id);
    audit('notification.resend', 'notification', $id, ['status' => $result['status']]);
    json_response(['ok' => true, ...$result]);
});

// ---------------- Fleet ----------------

$router->get('/api/admin/fleet', static function (): void {
    require_auth();
    $vehicles = array_map(
        static fn (array $v): array => admin_cast_row($v, ['id', 'active'], ['capacity_tons']),
        db_all('SELECT * FROM vehicles ORDER BY active DESC, name')
    );
    $drivers = array_map(
        static fn (array $d): array => admin_cast_row($d, ['id', 'active']),
        db_all('SELECT * FROM drivers ORDER BY active DESC, name')
    );
    json_response(['vehicles' => $vehicles, 'drivers' => $drivers]);
});

$router->post('/api/admin/fleet/vehicles', static function (): void {
    require_role();
    $b = admin_body();
    $name = text($b['name'] ?? null, 120);
    if ($name === '') {
        json_response(['error' => 'Vehicle name is required.'], 400);
    }
    $capacity = js_number($b['capacityTons'] ?? null);
    $capacity = is_finite($capacity) && $capacity != 0.0 ? $capacity : null;
    $id = db_insert(
        'INSERT INTO vehicles (name, plate, type, capacity_tons) VALUES (?, ?, ?, ?)',
        [$name, text($b['plate'] ?? null, 30) ?: null, text($b['type'] ?? null, 60) ?: null, $capacity]
    );
    audit('fleet.vehicle.create', 'vehicle', $id, ['name' => $name]);
    json_response(['ok' => true, 'id' => $id], 201);
});

$router->patch('/api/admin/fleet/vehicles/{id}', static function (array $params): void {
    require_role();
    $vehicle = db_get('SELECT * FROM vehicles WHERE id = ?', [(int) $params['id']]);
    if (!$vehicle) {
        json_response(['error' => 'Vehicle not found.'], 404);
    }
    $b = admin_body();
    $capacity = $vehicle['capacity_tons'] !== null ? (float) $vehicle['capacity_tons'] : null;
    if (admin_non_null($b, 'capacityTons')) {
        $n = js_number($b['capacityTons']);
        $capacity = is_finite($n) && $n != 0.0 ? $n : null;
    }
    db_run(
        'UPDATE vehicles SET name = ?, plate = ?, type = ?, capacity_tons = ?, active = ? WHERE id = ?',
        [
            admin_non_null($b, 'name') ? text($b['name'], 120) : $vehicle['name'],
            admin_non_null($b, 'plate') ? (text($b['plate'], 30) ?: null) : $vehicle['plate'],
            admin_non_null($b, 'type') ? (text($b['type'], 60) ?: null) : $vehicle['type'],
            $capacity,
            admin_non_null($b, 'active') ? admin_bool($b['active']) : (int) $vehicle['active'],
            (int) $vehicle['id'],
        ]
    );
    audit('fleet.vehicle.update', 'vehicle', (int) $vehicle['id'], ['fields' => array_keys($b)]);
    json_response(['ok' => true]);
});

$router->post('/api/admin/fleet/drivers', static function (): void {
    require_role();
    $b = admin_body();
    $name = text($b['name'] ?? null, 120);
    if ($name === '') {
        json_response(['error' => 'Driver name is required.'], 400);
    }
    $id = db_insert(
        'INSERT INTO drivers (name, phone, license) VALUES (?, ?, ?)',
        [$name, text($b['phone'] ?? null, 40) ?: null, text($b['license'] ?? null, 60) ?: null]
    );
    audit('fleet.driver.create', 'driver', $id, ['name' => $name]);
    json_response(['ok' => true, 'id' => $id], 201);
});

$router->patch('/api/admin/fleet/drivers/{id}', static function (array $params): void {
    require_role();
    $driver = db_get('SELECT * FROM drivers WHERE id = ?', [(int) $params['id']]);
    if (!$driver) {
        json_response(['error' => 'Driver not found.'], 404);
    }
    $b = admin_body();
    db_run(
        'UPDATE drivers SET name = ?, phone = ?, license = ?, active = ? WHERE id = ?',
        [
            admin_non_null($b, 'name') ? text($b['name'], 120) : $driver['name'],
            admin_non_null($b, 'phone') ? (text($b['phone'], 40) ?: null) : $driver['phone'],
            admin_non_null($b, 'license') ? (text($b['license'], 60) ?: null) : $driver['license'],
            admin_non_null($b, 'active') ? admin_bool($b['active']) : (int) $driver['active'],
            (int) $driver['id'],
        ]
    );
    audit('fleet.driver.update', 'driver', (int) $driver['id'], ['fields' => array_keys($b)]);
    json_response(['ok' => true]);
});

// ---------------- Reports ----------------

function admin_report_range(): array
{
    $dateOk = static fn (mixed $v): bool => (bool) preg_match('/^\d{4}-\d{2}-\d{2}$/', (string) ($v ?? ''));
    $today = gmdate('Y-m-d');
    $defaultFrom = gmdate('Y-m-d', time() - 90 * 86400);
    $from = $dateOk($_GET['from'] ?? null) ? (string) $_GET['from'] : $defaultFrom;
    $to = $dateOk($_GET['to'] ?? null) ? (string) $_GET['to'] : $today;
    return [$from, $to];
}

$router->get('/api/admin/reports', static function (): void {
    require_auth();
    [$from, $to] = admin_report_range();
    $where = 'DATE(created_at) BETWEEN DATE(?) AND DATE(?)';
    $params = [$from, $to];
    $totalsRow = db_get(
        "SELECT COUNT(*) AS requests,
                COALESCE(SUM(CASE WHEN quoted_amount IS NOT NULL THEN 1 ELSE 0 END), 0) AS quoted_count,
                COALESCE(SUM(quoted_amount), 0) AS quoted_value,
                COALESCE(SUM(CASE WHEN accepted_at IS NOT NULL THEN 1 ELSE 0 END), 0) AS accepted_count,
                COALESCE(SUM(CASE WHEN accepted_at IS NOT NULL THEN COALESCE(quoted_amount, 0) ELSE 0 END), 0) AS accepted_value,
                COALESCE(SUM(CASE WHEN status = 'delivered' THEN 1 ELSE 0 END), 0) AS delivered_count,
                COALESCE(SUM(CASE WHEN status = 'on_hold' THEN 1 ELSE 0 END), 0) AS exceptions
           FROM quotes WHERE {$where}",
        $params
    ) ?? [];
    $quotedCount = (int) ($totalsRow['quoted_count'] ?? 0);
    $acceptedCount = (int) ($totalsRow['accepted_count'] ?? 0);
    $conversion = $quotedCount ? js_round(($acceptedCount / $quotedCount) * 1000) / 10 : 0;
    $avgRow = db_get(
        "SELECT AVG(TIMESTAMPDIFF(SECOND, created_at, sent_at) / 3600) AS hours
           FROM quotes WHERE sent_at IS NOT NULL AND {$where}",
        $params
    ) ?? [];
    $avgHours = isset($avgRow['hours']) && $avgRow['hours'] !== null ? (float) $avgRow['hours'] : null;
    $avgResponse = ($avgHours !== null && $avgHours != 0.0) ? js_round($avgHours * 10) / 10 : null;

    $byStatus = array_map(
        static fn (array $r): array => ['status' => $r['status'], 'count' => (int) $r['count']],
        db_all("SELECT status, COUNT(*) AS `count` FROM quotes WHERE {$where} GROUP BY status ORDER BY `count` DESC", $params)
    );
    $byMonth = array_map(
        static fn (array $r): array => [
            'month' => $r['month'],
            'requests' => (int) $r['requests'],
            'quoted' => (float) $r['quoted'],
        ],
        db_all(
            "SELECT DATE_FORMAT(created_at, '%Y-%m') AS month, COUNT(*) AS requests, COALESCE(SUM(quoted_amount), 0) AS quoted
               FROM quotes WHERE {$where} GROUP BY DATE_FORMAT(created_at, '%Y-%m') ORDER BY month",
            $params
        )
    );
    $byRoute = array_map(
        static fn (array $r): array => [
            'destination' => $r['destination'],
            'requests' => (int) $r['requests'],
            'quoted' => (float) $r['quoted'],
        ],
        db_all(
            "SELECT destination, COUNT(*) AS requests, COALESCE(SUM(quoted_amount), 0) AS quoted
               FROM quotes WHERE {$where} GROUP BY destination ORDER BY requests DESC LIMIT 10",
            $params
        )
    );
    $byService = array_map(
        static fn (array $r): array => [
            'service_option' => $r['service_option'],
            'shipment_type' => $r['shipment_type'],
            'requests' => (int) $r['requests'],
        ],
        db_all(
            "SELECT service_option, shipment_type, COUNT(*) AS requests
               FROM quotes WHERE {$where} GROUP BY service_option, shipment_type ORDER BY requests DESC",
            $params
        )
    );

    json_response([
        'range' => ['from' => $from, 'to' => $to],
        'totals' => [
            'requests' => (int) ($totalsRow['requests'] ?? 0),
            'quoted_count' => $quotedCount,
            'quoted_value' => (float) ($totalsRow['quoted_value'] ?? 0),
            'accepted_count' => $acceptedCount,
            'accepted_value' => (float) ($totalsRow['accepted_value'] ?? 0),
            'delivered_count' => (int) ($totalsRow['delivered_count'] ?? 0),
            'exceptions' => (int) ($totalsRow['exceptions'] ?? 0),
            'conversion' => $conversion,
            'avg_response_hours' => $avgResponse,
        ],
        'byStatus' => $byStatus,
        'byMonth' => $byMonth,
        'byRoute' => $byRoute,
        'byService' => $byService,
    ]);
});

$router->get('/api/admin/reports/export.csv', static function (): void {
    require_auth();
    [$from, $to] = admin_report_range();
    $rows = db_all(
        'SELECT reference, created_at, status, service_option, shipment_type, company, contact_name, contact_email, contact_phone,
                collection_city, destination, route_km, collection_km, chargeable_weight, estimate_total, quoted_amount, payment_status
           FROM quotes WHERE DATE(created_at) BETWEEN DATE(?) AND DATE(?) ORDER BY id DESC',
        [$from, $to]
    );
    $columns = [
        'reference', 'created_at', 'status', 'service_option', 'shipment_type', 'company', 'contact_name',
        'contact_email', 'contact_phone', 'collection_city', 'destination', 'route_km', 'collection_km',
        'chargeable_weight', 'estimate_total', 'quoted_amount', 'payment_status',
    ];
    $escape = static function (mixed $value): string {
        $s = $value === null ? '' : (string) $value;
        if (preg_match('/[",\n]/', $s)) {
            return '"' . str_replace('"', '""', $s) . '"';
        }
        return $s;
    };
    $lines = [implode(',', $columns)];
    foreach ($rows as $row) {
        $cells = [];
        foreach ($columns as $column) {
            $cells[] = $escape($row[$column] ?? null);
        }
        $lines[] = implode(',', $cells);
    }
    $csv = implode("\n", $lines);
    header('Content-Type: text/csv; charset=utf-8');
    header('Content-Disposition: attachment; filename="saprolo-quotes-' . $from . '-to-' . $to . '.csv"');
    header('Content-Length: ' . strlen($csv));
    echo $csv;
});

// ---------------- Staff & roles ----------------

$router->get('/api/admin/users', static function (): void {
    require_role();
    $users = array_map(
        static fn (array $u): array => admin_cast_row($u, ['id', 'active']),
        db_all('SELECT id, email, name, role, active, last_login, created_at FROM users ORDER BY name')
    );
    json_response(['users' => $users, 'roles' => ROLES]);
});

$router->post('/api/admin/users', static function (): void {
    require_role();
    $b = admin_body();
    $email = strtolower(text($b['email'] ?? null, 160));
    $name = text($b['name'] ?? null, 120);
    $role = text($b['role'] ?? null, 20) ?: 'sales';
    $password = admin_password_string($b['password'] ?? null);
    if (!email_ok($email)) {
        json_response(['error' => 'A valid email is required.'], 400);
    }
    if ($name === '') {
        json_response(['error' => 'Name is required.'], 400);
    }
    if (!in_array($role, ROLES, true)) {
        json_response(['error' => 'Unknown role.'], 400);
    }
    if (admin_strlen($password) < 10) {
        json_response(['error' => 'Password must be at least 10 characters.'], 400);
    }
    if (db_get('SELECT 1 FROM users WHERE email = ?', [$email])) {
        json_response(['error' => 'A user with that email already exists.'], 409);
    }
    $id = db_insert(
        'INSERT INTO users (email, name, password_hash, role) VALUES (?, ?, ?, ?)',
        [$email, $name, hash_password($password), $role]
    );
    audit('user.create', 'user', $id, ['email' => $email, 'role' => $role]);
    json_response(['ok' => true, 'id' => $id], 201);
});

$router->patch('/api/admin/users/{id}', static function (array $params): void {
    $currentUser = require_role();
    $id = (int) $params['id'];
    $user = db_get('SELECT * FROM users WHERE id = ?', [$id]);
    if (!$user) {
        json_response(['error' => 'User not found.'], 404);
    }
    $b = admin_body();
    $name = admin_non_null($b, 'name') ? text($b['name'], 120) : $user['name'];
    $role = admin_non_null($b, 'role') ? text($b['role'], 20) : $user['role'];
    $active = admin_non_null($b, 'active') ? admin_bool($b['active']) : (int) $user['active'];
    $password = js_truthy($b['password'] ?? null) ? admin_password_string($b['password']) : null;
    if (!in_array($role, ROLES, true)) {
        json_response(['error' => 'Unknown role.'], 400);
    }
    if ($password !== null && admin_strlen($password) < 10) {
        json_response(['error' => 'Password must be at least 10 characters.'], 400);
    }
    if ($id === (int) $currentUser['id'] && !$active) {
        json_response(['error' => 'You cannot deactivate your own account.'], 400);
    }
    if ($user['role'] === 'admin' && ($role !== 'admin' || !$active)) {
        $others = db_get(
            "SELECT COUNT(*) AS n FROM users WHERE role = 'admin' AND active = 1 AND id != ?",
            [$id]
        );
        if (!(int) ($others['n'] ?? 0)) {
            json_response(['error' => 'At least one active admin is required.'], 400);
        }
    }
    db_run('UPDATE users SET name = ?, role = ?, active = ? WHERE id = ?', [$name, $role, $active, $id]);
    if ($password !== null) {
        db_run('UPDATE users SET password_hash = ? WHERE id = ?', [hash_password($password), $id]);
    }
    $details = ['name' => $name, 'role' => $role, 'active' => $active];
    if ($password !== null) {
        $details['password'] = 'changed';
    }
    audit('user.update', 'user', $id, $details);
    json_response(['ok' => true]);
});

// ---------------- Customers ----------------

$router->get('/api/admin/customers', static function (): void {
    require_auth();
    $q = text($_GET['q'] ?? null, 120);
    $like = '%' . $q . '%';
    $sql = 'SELECT c.*, COUNT(q.id) AS quote_count, COALESCE(SUM(q.quoted_amount), 0) AS quoted_value
              FROM customers c LEFT JOIN quotes q ON q.customer_id = c.id';
    $params = [];
    if ($q !== '') {
        $sql .= ' WHERE c.name LIKE ? OR c.company LIKE ? OR c.email LIKE ? OR c.phone LIKE ?';
        $params = [$like, $like, $like, $like];
    }
    $sql .= ' GROUP BY c.id ORDER BY c.updated_at DESC LIMIT 300';
    $customers = array_map(
        static fn (array $c): array => admin_cast_row($c, ['id', 'quote_count'], ['quoted_value']),
        db_all($sql, $params)
    );
    json_response(['customers' => $customers]);
});

$router->get('/api/admin/customers/{id}', static function (array $params): void {
    require_auth();
    $customer = db_get('SELECT * FROM customers WHERE id = ?', [(int) $params['id']]);
    if (!$customer) {
        json_response(['error' => 'Customer not found.'], 404);
    }
    $customer = admin_cast_row($customer, ['id']);
    $quotes = array_map(
        static fn (array $q): array => admin_cast_row($q, ['id'], ['estimate_total', 'quoted_amount']),
        db_all(
            'SELECT id, reference, status, shipment_type, service_option, estimate_total, quoted_amount, created_at
               FROM quotes WHERE customer_id = ? ORDER BY id DESC',
            [(int) $customer['id']]
        )
    );
    json_response(['customer' => $customer, 'quotes' => $quotes]);
});

$router->patch('/api/admin/customers/{id}', static function (array $params): void {
    require_role('sales', 'operations');
    $id = (int) $params['id'];
    $customer = db_get('SELECT * FROM customers WHERE id = ?', [$id]);
    if (!$customer) {
        json_response(['error' => 'Customer not found.'], 404);
    }
    $b = admin_body();
    $next = [
        'name' => admin_non_null($b, 'name') ? text($b['name'], 160) : $customer['name'],
        'company' => admin_non_null($b, 'company') ? text($b['company'], 160) : $customer['company'],
        'email' => admin_non_null($b, 'email') ? strtolower(text($b['email'], 160)) : $customer['email'],
        'phone' => admin_non_null($b, 'phone') ? text($b['phone'], 40) : $customer['phone'],
        'address' => admin_non_null($b, 'address') ? text($b['address'], 300) : $customer['address'],
        'city' => admin_non_null($b, 'city') ? text($b['city'], 120) : $customer['city'],
        'notes' => admin_non_null($b, 'notes') ? text($b['notes'], 4000) : $customer['notes'],
    ];
    if ($next['email'] && !email_ok($next['email'])) {
        json_response(['error' => 'Invalid email.'], 400);
    }
    db_run(
        'UPDATE customers SET name = ?, company = ?, email = ?, phone = ?, address = ?, city = ?, notes = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [$next['name'], $next['company'], $next['email'], $next['phone'], $next['address'], $next['city'], $next['notes'], $id]
    );
    audit('customer.update', 'customer', $id, ['fields' => array_keys($b)]);
    $fresh = db_get('SELECT * FROM customers WHERE id = ?', [$id]);
    json_response(['ok' => true, 'customer' => $fresh ? admin_cast_row($fresh, ['id']) : null]);
});

// ---------------- Audit log ----------------

$router->get('/api/admin/audit', static function (): void {
    require_role();
    $raw = $_GET['limit'] ?? null;
    $limitNum = js_num_or($raw, 100.0);
    $limit = (int) max(1, min(500, $limitNum));
    $entries = db_all('SELECT * FROM audit_log ORDER BY id DESC LIMIT ' . $limit);
    $entries = array_map(
        static fn (array $e): array => admin_cast_row($e, ['id', 'actor_id']),
        $entries
    );
    json_response(['entries' => $entries]);
});

// ---------------- Documents ----------------

$allowedUploads = [
    'application/pdf', 'image/png', 'image/jpeg', 'image/webp',
    'text/plain', 'text/csv',
    'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
];

$router->get('/api/admin/quotes/{id}/documents', static function (array $params): void {
    require_auth();
    $documents = db_all(
        'SELECT id, kind, filename, mime_type, size_bytes, uploaded_by, visibility, created_at
           FROM documents WHERE quote_id = ? ORDER BY id DESC',
        [(int) $params['id']]
    );
    $documents = array_map(static fn (array $d): array => admin_cast_row($d, ['id', 'size_bytes']), $documents);
    json_response(['documents' => $documents]);
});

$router->post('/api/admin/quotes/{id}/documents', static function (array $params) use ($allowedUploads): void {
    $user = require_auth();
    $quoteId = (int) $params['id'];
    $file = $_FILES['file'] ?? null;
    if (is_array($file) && ($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_NO_FILE) {
        $error = (int) ($file['error'] ?? UPLOAD_ERR_OK);
        if ($error === UPLOAD_ERR_INI_SIZE || $error === UPLOAD_ERR_FORM_SIZE) {
            json_response(['error' => 'File too large'], 400);
        }
        if ($error !== UPLOAD_ERR_OK) {
            json_response(['error' => 'File upload failed.'], 400);
        }
        $mime = (string) ($file['type'] ?? '');
        if (!in_array($mime, $allowedUploads, true)) {
            @unlink((string) ($file['tmp_name'] ?? ''));
            json_response(['error' => 'Unsupported file type.'], 400);
        }
        if ((int) ($file['size'] ?? 0) > 10 * 1024 * 1024) {
            @unlink((string) ($file['tmp_name'] ?? ''));
            json_response(['error' => 'File too large'], 400);
        }
    }

    $quote = db_get('SELECT id, reference FROM quotes WHERE id = ?', [$quoteId]);
    if (!$quote) {
        if (is_array($file)) {
            @unlink((string) ($file['tmp_name'] ?? ''));
        }
        json_response(['error' => 'Quote not found.'], 404);
    }
    if (!is_array($file) || ($file['error'] ?? UPLOAD_ERR_NO_FILE) === UPLOAD_ERR_NO_FILE) {
        json_response(['error' => 'A file is required.'], 400);
    }
    $tmp = (string) $file['tmp_name'];
    $mime = (string) $file['type'];
    if (!is_uploaded_file($tmp)) {
        json_response(['error' => 'File upload failed.'], 400);
    }
    if (!file_signature_valid($tmp, $mime)) {
        @unlink($tmp);
        json_response(['error' => 'The file content does not match its type.'], 400);
    }
    $kind = text($_POST['kind'] ?? null, 40) ?: 'other';
    if (!in_array($kind, ['quote', 'invoice', 'customs', 'pod', 'other'], true)) {
        @unlink($tmp);
        json_response(['error' => 'Unknown document kind.'], 400);
    }
    $original = basename(str_replace(["\r", "\n", "\0"], '', (string) ($file['name'] ?? 'upload')));
    $original = text($original, 255) ?: 'upload';
    $stored = random_hex(16);
    $dir = ensure_upload_dir(config());
    if (!@move_uploaded_file($tmp, $dir . '/' . $stored)) {
        @unlink($tmp);
        throw new RuntimeException('Unable to store uploaded file.');
    }
    $size = @filesize($dir . '/' . $stored);
    $visibility = text($_POST['visibility'] ?? null, 20) ?: 'internal';
    $id = db_insert(
        'INSERT INTO documents (quote_id, kind, filename, stored_name, mime_type, size_bytes, uploaded_by, visibility)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [$quoteId, $kind, $original, $stored, $mime, $size === false ? 0 : $size, $user['email'], $visibility]
    );
    audit('document.upload', 'quote', $quoteId, ['documentId' => $id, 'kind' => $kind, 'filename' => $original]);
    json_response(['ok' => true, 'id' => $id], 201);
});

$router->get('/api/admin/documents/{id}/download', static function (array $params): void {
    require_auth();
    $doc = db_get('SELECT * FROM documents WHERE id = ?', [(int) $params['id']]);
    if (!$doc) {
        json_response(['error' => 'Document not found.'], 404);
    }
    $dir = ensure_upload_dir(config());
    $path = $dir . '/' . basename((string) $doc['stored_name']);
    if (!is_file($path)) {
        json_response(['error' => 'The stored file is missing.'], 410);
    }
    $filename = str_replace(["\r", "\n"], '', (string) $doc['filename']);
    $fallback = preg_replace('/[^\x20-\x7E]/', '_', $filename) ?: 'download';
    $fallback = str_replace(['"', '\\'], '_', $fallback);
    header('Content-Type: ' . (($doc['mime_type'] ?? '') ?: 'application/octet-stream'));
    header('Content-Disposition: attachment; filename="' . $fallback . '"; filename*=UTF-8\'\'' . rawurlencode($filename));
    header('Content-Length: ' . (string) filesize($path));
    readfile($path);
});

$router->delete('/api/admin/documents/{id}', static function (array $params): void {
    require_role('sales', 'operations');
    $doc = db_get('SELECT * FROM documents WHERE id = ?', [(int) $params['id']]);
    if (!$doc) {
        json_response(['error' => 'Document not found.'], 404);
    }
    $dir = ensure_upload_dir(config());
    $path = $dir . '/' . basename((string) $doc['stored_name']);
    if (is_file($path)) {
        @unlink($path);
    }
    db_run('DELETE FROM documents WHERE id = ?', [(int) $doc['id']]);
    audit('document.delete', 'quote', (int) $doc['quote_id'], [
        'documentId' => (int) $doc['id'],
        'filename' => $doc['filename'],
    ]);
    json_response(['ok' => true]);
});
