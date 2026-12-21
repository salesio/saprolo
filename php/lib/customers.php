<?php
declare(strict_types=1);

if (!defined('SAPROLO_APP')) {
    http_response_code(403);
    exit;
}

function clean_nullable(mixed $value, int $max): ?string
{
    $clean = text($value, $max);
    return $clean === '' ? null : $clean;
}

// Keep one customer record per email (falling back to phone), updating it with
// the latest contact details from a quote request.
function upsert_customer(array $data): int
{
    $email = clean_nullable($data['email'] ?? null, 160);
    $email = $email !== null ? strtolower($email) : null;
    $phone = clean_nullable($data['phone'] ?? null, 40);
    $name = text($data['name'] ?? null, 160) ?: 'Customer';
    $company = clean_nullable($data['company'] ?? null, 160);
    $address = clean_nullable($data['address'] ?? null, 300);
    $city = clean_nullable($data['city'] ?? null, 120);

    $customer = null;
    if ($email !== null) {
        $customer = db_get('SELECT * FROM customers WHERE LOWER(email) = ?', [$email]);
    }
    if (!$customer && $phone !== null) {
        $customer = db_get('SELECT * FROM customers WHERE phone = ?', [$phone]);
    }

    if ($customer) {
        db_run(
            'UPDATE customers SET name = ?, company = COALESCE(?, company), email = COALESCE(?, email),
               phone = COALESCE(?, phone), address = COALESCE(?, address), city = COALESCE(?, city),
               updated_at = CURRENT_TIMESTAMP WHERE id = ?',
            [$name, $company, $email, $phone, $address, $city, (int) $customer['id']]
        );
        return (int) $customer['id'];
    }
    return db_insert(
        'INSERT INTO customers (name, company, email, phone, address, city) VALUES (?, ?, ?, ?, ?, ?)',
        [$name, $company, $email, $phone, $address, $city]
    );
}
