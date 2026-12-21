<?php
declare(strict_types=1);

if (!defined('SAPROLO_APP')) {
    http_response_code(403);
    exit;
}

/** @var Router $router */

function public_config(): array
{
    $company = get_setting('company');
    $destinations = array_values(array_filter(get_setting('destinations') ?: [], static fn ($d) => ($d['active'] ?? true) !== false));
    $zones = array_values(array_filter(get_setting('collectionZones') ?: [], static fn ($z) => ($z['active'] ?? true) !== false));
    $pricing = get_setting('pricing') ?: [];
    $mappedZones = array_map(static function (array $z): array {
        $city = (string) ($z['city'] ?? '');
        $mapped = [
            'city' => $city,
            'label' => !empty($z['label']) ? $z['label'] : str_replace(', SA', '', $city),
        ];
        if (isset($z['lat'])) {
            $mapped['lat'] = $z['lat'];
            $mapped['lng'] = $z['lng'] ?? null;
        }
        return $mapped;
    }, $zones);

    return [
        'company' => $company,
        'destinations' => $destinations,
        'collectionZones' => $mappedZones,
        'warehouse' => [
            'city' => WAREHOUSE,
            'label' => $company['warehouseCity'] ?? '',
            'name' => $company['warehouse'] ?? '',
            'address' => $company['warehouseAddress'] ?? '',
        ],
        'statuses' => get_setting('statuses'),
        'rules' => ['volumetricDivisor' => $pricing['volumetricDivisor'] ?? 5000],
    ];
}

$router->get('/api/health', static function (): void {
    db_get('SELECT 1 AS ok');
    json_response(['ok' => true, 'now' => now_iso()]);
});

$router->get('/api/config', static function (): void {
    json_response(public_config());
});

$router->post('/api/quotes', static function (): void {
    rate_limit('quote', 20, 10 * 60 * 1000);
    $b = read_json_body();
    $errors = [];

    $shipmentType = ($b['shipmentType'] ?? null) === 'bulk' ? 'bulk' : 'parcel';
    $serviceOption = ($b['serviceOption'] ?? null) === 'collect' ? 'collect' : 'dropoff';
    $destination = text($b['destination'] ?? null, 120) ?: 'Maputo, MZ';
    $contactName = text($b['contactName'] ?? null, 120);
    $contactPhone = text($b['contactPhone'] ?? null, 40);
    $contactEmail = strtolower(text($b['contactEmail'] ?? null, 160));
    $goodsDescription = text($b['goodsDescription'] ?? null, 1000);

    if ($contactName === '') {
        $errors['contactName'] = 'Your name is required.';
    }
    if ($contactPhone === '') {
        $errors['contactPhone'] = 'Phone is required.';
    }
    if (!email_ok($contactEmail)) {
        $errors['contactEmail'] = 'A valid email is required.';
    }
    if ($goodsDescription === '') {
        $errors['goodsDescription'] = 'Goods description is required.';
    }

    $collectionAddress = text($b['collectionAddress'] ?? null, 300);
    $collectionCity = text($b['collectionCity'] ?? null, 120);
    $collectionDate = text($b['collectionDate'] ?? null, 20);
    if ($serviceOption === 'collect') {
        if ($collectionAddress === '') {
            $errors['collectionAddress'] = 'Collection address is required when collection is selected.';
        }
        if ($collectionCity === '') {
            $errors['collectionCity'] = 'Collection city is required.';
        }
    }

    $destinationDelivery = text($b['destinationDelivery'] ?? null, 120) ?: 'To be confirmed by SAPROLO';
    $deliveryAddress = text($b['deliveryAddress'] ?? null, 300);
    $deliveryCity = text($b['deliveryCity'] ?? null, 120);
    $deliveryContact = text($b['deliveryContact'] ?? null, 120);
    $deliveryPhone = text($b['deliveryPhone'] ?? null, 40);
    $deliveryNotes = text($b['deliveryNotes'] ?? null, 500);
    $requiresDeliveryAddress = (bool) preg_match('/door/i', $destinationDelivery);
    if ($requiresDeliveryAddress) {
        if ($deliveryAddress === '') {
            $errors['deliveryAddress'] = 'Delivery address is required for door delivery.';
        }
        if ($deliveryCity === '') {
            $errors['deliveryCity'] = 'Delivery city / area is required for door delivery.';
        }
    }

    if ($shipmentType === 'parcel') {
        if (!(js_number($b['qty'] ?? null) > 0)) {
            $errors['qty'] = 'Quantity must be greater than zero.';
        }
        if (!(js_number($b['lengthCm'] ?? null) > 0)) {
            $errors['lengthCm'] = 'Length is required.';
        }
        if (!(js_number($b['widthCm'] ?? null) > 0)) {
            $errors['widthCm'] = 'Width is required.';
        }
        if (!(js_number($b['heightCm'] ?? null) > 0)) {
            $errors['heightCm'] = 'Height is required.';
        }
        if (!(js_number($b['weightKg'] ?? null) > 0)) {
            $errors['weightKg'] = 'Weight is required.';
        }
        $tooBig = js_number($b['qty'] ?? null) > 100000
            || js_number($b['lengthCm'] ?? null) > 100000
            || js_number($b['widthCm'] ?? null) > 100000
            || js_number($b['heightCm'] ?? null) > 100000
            || js_number($b['weightKg'] ?? null) > 10000000;
        if ($tooBig) {
            $errors['size'] = 'Shipment dimensions or weight are outside the supported range.';
        }
    } elseif (!(js_number($b['tons'] ?? null) > 0)) {
        $errors['tons'] = 'Tonnage must be greater than zero.';
    } elseif (js_number($b['tons'] ?? null) > 10000000) {
        $errors['tons'] = 'Tonnage is outside the supported range.';
    }
    if (js_number($b['declaredValue'] ?? null) > 1e12) {
        $errors['declaredValue'] = 'Declared value is outside the supported range.';
    }

    if (count($errors) > 0) {
        json_response(['error' => 'Please check the highlighted fields.', 'errors' => $errors], 400);
    }

    $pricing = get_setting('pricing');
    $normalized = [
        'shipmentType' => $shipmentType,
        'serviceOption' => $serviceOption,
        'destination' => $destination,
        'collectionCity' => $serviceOption === 'collect' ? $collectionCity : WAREHOUSE,
        'qty' => js_num_or($b['qty'] ?? null, 1.0),
        'lengthCm' => js_num_zero($b['lengthCm'] ?? null),
        'widthCm' => js_num_zero($b['widthCm'] ?? null),
        'heightCm' => js_num_zero($b['heightCm'] ?? null),
        'weightKg' => js_num_zero($b['weightKg'] ?? null),
        'declaredValue' => max(0.0, js_num_zero($b['declaredValue'] ?? null)),
        'tons' => js_num_zero($b['tons'] ?? null),
        'loadType' => text($b['loadType'] ?? null, 80),
        'cargoType' => text($b['cargoType'] ?? null, 40),
        'clientSuppliesDiesel' => !array_key_exists('clientSuppliesDiesel', $b) || $b['clientSuppliesDiesel'] !== false,
        'backhaul' => (bool) ($b['backhaul'] ?? false),
        'express' => (bool) ($b['express'] ?? false),
        'fragile' => (bool) ($b['fragile'] ?? false),
        'insurance' => (bool) ($b['insurance'] ?? false),
    ];
    $estimate = estimate_quote($normalized, $pricing);
    $reference = new_reference();

    $quoteId = db_transaction(static function () use (
        $reference, $serviceOption, $shipmentType, $b, $contactName, $contactPhone, $contactEmail,
        $collectionAddress, $collectionCity, $collectionDate, $destination, $destinationDelivery,
        $deliveryAddress, $deliveryCity, $deliveryContact, $deliveryPhone, $deliveryNotes,
        $goodsDescription, $normalized, $estimate
    ): int {
        $quoteId = db_insert(
            "INSERT INTO quotes (
                reference, status, service_option, shipment_type, company, contact_name, contact_phone, contact_email,
                collection_address, collection_city, collection_date, access_instructions, warehouse, destination, destination_delivery,
                delivery_address, delivery_city, delivery_contact, delivery_phone, delivery_notes,
                goods_description, qty, length_cm, width_cm, height_cm, weight_kg, declared_value, tons, load_type,
                loading_required, offloading_required, special_handling, express, fragile, insurance,
                route_km, collection_km, chargeable_weight, estimate_total, estimate_currency, estimate_breakdown
             ) VALUES (
                ?, 'received', ?, ?, ?, ?, ?, ?,
                ?, ?, ?, ?, ?, ?, ?,
                ?, ?, ?, ?, ?,
                ?, ?, ?, ?, ?, ?, ?, ?, ?,
                ?, ?, ?, ?, ?, ?,
                ?, ?, ?, ?, ?, ?
             )",
            [
                $reference, $serviceOption, $shipmentType, text($b['company'] ?? null, 160), $contactName, $contactPhone, $contactEmail,
                null_if_empty($collectionAddress), null_if_empty($collectionCity), null_if_empty($collectionDate),
                text($b['accessInstructions'] ?? null, 500), WAREHOUSE, $destination, $destinationDelivery,
                null_if_empty($deliveryAddress), null_if_empty($deliveryCity), null_if_empty($deliveryContact),
                null_if_empty($deliveryPhone), null_if_empty($deliveryNotes),
                $goodsDescription, (int) $normalized['qty'], $normalized['lengthCm'], $normalized['widthCm'], $normalized['heightCm'],
                $normalized['weightKg'], $normalized['declaredValue'], $normalized['tons'] ?: null, null_if_empty($normalized['loadType']),
                bool_val($b['loadingRequired'] ?? null), bool_val($b['offloadingRequired'] ?? null), text($b['specialHandling'] ?? null, 500),
                bool_val($normalized['express']), bool_val($normalized['fragile']), bool_val($normalized['insurance']),
                $estimate['routeKm'], $estimate['collectionKm'], $estimate['chargeableWeight'],
                $estimate['subtotal'], $estimate['currency'],
                json_encode($estimate, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE),
            ]
        );
        $customerId = upsert_customer([
            'name' => $contactName,
            'company' => text($b['company'] ?? null, 160),
            'email' => $contactEmail,
            'phone' => $contactPhone,
            'address' => $collectionAddress,
            'city' => $collectionCity,
        ]);
        db_run('UPDATE quotes SET customer_id = ? WHERE id = ?', [$customerId, $quoteId]);
        db_run(
            "INSERT INTO quote_events (quote_id, status, note, created_by, visibility) VALUES (?, 'received', ?, 'customer', 'customer')",
            [$quoteId, 'Quote request submitted from the website.']
        );
        return $quoteId;
    });

    $company = get_setting('company');
    $summaryParts = [
        'Reference: ' . $reference,
        'Service: ' . ($serviceOption === 'collect' ? 'Collection from customer' : 'Deliver to SAPROLO warehouse'),
        'Shipment: ' . ($shipmentType === 'bulk'
            ? 'Bulk, ' . $normalized['tons'] . ' t'
            : 'Parcel, ' . $normalized['qty'] . ' pcs, ' . $estimate['chargeableWeight'] . ' kg chargeable'),
        'Route: ' . ($serviceOption === 'collect' ? $collectionCity . ' → ' : '') . WAREHOUSE . ' → ' . $destination,
        $serviceOption === 'collect' ? 'Collection: ' . $estimate['collectionKm'] . ' km to warehouse' : null,
        $requiresDeliveryAddress ? 'Door delivery: ' . $deliveryAddress . ', ' . $deliveryCity : 'Delivery: ' . $destinationDelivery,
        'Indicative estimate: ' . money($estimate['subtotal']) . ' (subject to confirmation)',
    ];
    $summary = implode("\n", array_filter($summaryParts, static fn ($part) => $part !== null));

    notify_customer([
        'quote' => [
            'id' => $quoteId,
            'reference' => $reference,
            'contact_name' => $contactName,
            'contact_email' => $contactEmail,
            'service_option' => $serviceOption,
            'destination' => $destination,
        ],
        'template' => 'request_received',
        'extra' => ['estimate' => $estimate['subtotal']],
    ]);
    try {
        send_mail([
            'to' => $company['email'] ?? 'info@saprolo.co.za',
            'subject' => 'New quote request ' . $reference,
            'text' => $summary . "\n\nCustomer: {$contactName} <{$contactEmail}> {$contactPhone}\n\nOpen the admin dashboard to review it.",
        ]);
    } catch (Throwable $e) {
        error_log('admin mail error: ' . $e->getMessage());
    }

    json_response([
        'reference' => $reference,
        'estimate' => $estimate,
        'message' => 'Request received. SAPROLO will review it and send a formal quotation.',
    ], 201);
});

// Live estimate preview for the booking form. Same engine as submission,
// but nothing is stored and no customer details are required.
$router->post('/api/estimate', static function (): void {
    rate_limit('estimate', 120, 10 * 60 * 1000);
    $b = read_json_body();
    $shipmentType = ($b['shipmentType'] ?? null) === 'bulk' ? 'bulk' : 'parcel';
    $serviceOption = ($b['serviceOption'] ?? null) === 'collect' ? 'collect' : 'dropoff';
    $normalized = [
        'shipmentType' => $shipmentType,
        'serviceOption' => $serviceOption,
        'destination' => text($b['destination'] ?? null, 120) ?: 'Maputo, MZ',
        'collectionCity' => $serviceOption === 'collect'
            ? (text($b['collectionCity'] ?? null, 120) ?: WAREHOUSE)
            : WAREHOUSE,
        'qty' => max(1.0, js_num_or($b['qty'] ?? null, 1.0)),
        'lengthCm' => max(1.0, js_num_or($b['lengthCm'] ?? null, 50.0)),
        'widthCm' => max(1.0, js_num_or($b['widthCm'] ?? null, 40.0)),
        'heightCm' => max(1.0, js_num_or($b['heightCm'] ?? null, 40.0)),
        'weightKg' => max(0.1, js_num_or($b['weightKg'] ?? null, 1.0)),
        'declaredValue' => max(0.0, js_num_zero($b['declaredValue'] ?? null)),
        'tons' => max(0.1, js_num_or($b['tons'] ?? null, 1.0)),
        'cargoType' => text($b['cargoType'] ?? null, 40),
        'clientSuppliesDiesel' => !array_key_exists('clientSuppliesDiesel', $b) || $b['clientSuppliesDiesel'] !== false,
        'backhaul' => (bool) ($b['backhaul'] ?? false),
        'express' => (bool) ($b['express'] ?? false),
        'fragile' => (bool) ($b['fragile'] ?? false),
        'insurance' => (bool) ($b['insurance'] ?? false),
    ];
    json_response(['estimate' => estimate_quote($normalized, get_setting('pricing'))]);
});

$router->get('/api/track', static function (): void {
    rate_limit('track', 30, 10 * 60 * 1000);
    $reference = strtoupper(text($_GET['reference'] ?? null, 40));
    $email = strtolower(text($_GET['email'] ?? null, 160));
    if ($reference === '' || $email === '') {
        json_response(['error' => 'Reference and email are required.'], 400);
    }
    $quote = db_get('SELECT * FROM quotes WHERE reference = ?', [$reference]);
    if (!$quote || strtolower((string) $quote['contact_email']) !== $email) {
        json_response(['error' => 'No shipment found for that reference and email.'], 404);
    }
    $events = db_all(
        "SELECT status, note, created_at FROM quote_events
          WHERE quote_id = ? AND COALESCE(visibility, 'customer') = 'customer' ORDER BY id ASC",
        [(int) $quote['id']]
    );
    $statuses = get_setting('statuses');
    $findStatus = static function (string $key) use ($statuses): ?array {
        foreach ($statuses as $entry) {
            if (($entry['key'] ?? '') === $key) {
                return $entry;
            }
        }
        return null;
    };
    $label = static function (string $key) use ($findStatus): string {
        $entry = $findStatus($key);
        return $entry['label'] ?? $key;
    };
    $shipment = db_get('SELECT * FROM shipments WHERE quote_id = ?', [(int) $quote['id']]);
    $statusEntry = $findStatus((string) $quote['status']);
    $estimateTotal = $quote['quoted_amount'] !== null
        ? (float) $quote['quoted_amount']
        : ($quote['estimate_total'] !== null ? (float) $quote['estimate_total'] : null);

    json_response([
        'reference' => $quote['reference'],
        'status' => $quote['status'],
        'statusLabel' => $label((string) $quote['status']),
        'statusMessage' => $statusEntry['customer'] ?? '',
        'serviceOption' => $quote['service_option'],
        'shipmentType' => $quote['shipment_type'],
        'origin' => $quote['warehouse'],
        'collectionCity' => $quote['collection_city'],
        'destination' => $quote['destination'],
        'goods' => $quote['goods_description'],
        'estimateTotal' => $estimateTotal,
        'estimateIsFormal' => $quote['quoted_amount'] !== null,
        'createdAt' => $quote['created_at'],
        'updatedAt' => $quote['updated_at'],
        'shipmentStatus' => $shipment['status'] ?? 'pending',
        'dispatchedAt' => $shipment['dispatched_at'] ?? null,
        'deliveredAt' => $shipment['delivered_at'] ?? null,
        'podReceiver' => $shipment['pod_receiver'] ?? null,
        'stages' => array_map(
            static fn (string $key): array => ['key' => $key, 'label' => $label($key)],
            OPERATIONAL_FLOW
        ),
        'timeline' => array_map(static fn (array $event): array => [
            'status' => $event['status'],
            'label' => $label((string) $event['status']),
            'note' => $event['note'],
            'at' => $event['created_at'],
        ], $events),
    ]);
});

$router->post('/api/contact', static function (): void {
    rate_limit('contact', 10, 10 * 60 * 1000);
    $b = read_json_body();
    $name = $b['name'] ?? null;
    $email = $b['email'] ?? null;
    $phone = $b['phone'] ?? null;
    $service = $b['service'] ?? null;
    $message = $b['message'] ?? ($b['msg'] ?? null);
    if (text($name) === '' || !email_ok($email) || text($message) === '') {
        json_response(['error' => 'Name, a valid email and a message are required.'], 400);
    }
    $company = get_setting('company');
    send_mail([
        'to' => $company['email'] ?? 'info@saprolo.co.za',
        'replyTo' => text($email, 160),
        'subject' => 'Website contact: ' . (text($service, 60) ?: 'General'),
        'text' => 'Name: ' . text($name, 120)
            . "\nEmail: " . text($email, 160)
            . "\nPhone: " . text($phone, 40)
            . "\nService: " . text($service, 60)
            . "\n\n" . text($message, 4000),
    ]);
    json_response(['ok' => true]);
});

// ---------------- Public quote acceptance ----------------

$router->get('/api/public/quotes/{token}', static function (array $params): void {
    rate_limit('accept', 40, 10 * 60 * 1000);
    $token = text(rawurldecode($params['token']), 100);
    $quote = db_get('SELECT * FROM quotes WHERE accept_token = ?', [$token]);
    if (!$quote) {
        json_response(['error' => 'Quotation not found.'], 404);
    }
    $customer = $quote['customer_id']
        ? db_get('SELECT name, company FROM customers WHERE id = ?', [(int) $quote['customer_id']])
        : null;
    $lines = parse_lines($quote['quote_lines']) ?? [];
    $sum = 0.0;
    foreach ($lines as $line) {
        $sum += (float) ($line['amount'] ?? 0);
    }
    $subtotal = $quote['quoted_amount'] !== null ? (float) $quote['quoted_amount'] : $sum;
    json_response([
        'quote' => [
            'reference' => $quote['reference'],
            'status' => $quote['status'],
            'quote_version' => $quote['quote_version'],
            'contact_name' => $quote['contact_name'],
            'company' => $quote['company'],
            'destination' => $quote['destination'],
            'valid_until' => $quote['valid_until'],
            'quoted_amount' => $quote['quoted_amount'] !== null ? (float) $quote['quoted_amount'] : null,
            'accepted_at' => $quote['accepted_at'],
            'declined_at' => $quote['declined_at'],
            'sent_at' => $quote['sent_at'],
        ],
        'customer' => $customer,
        'lines' => $lines,
        'subtotal' => $subtotal,
    ]);
});

$router->post('/api/public/quotes/{token}/respond', static function (array $params): void {
    rate_limit('accept', 40, 10 * 60 * 1000);
    $token = text(rawurldecode($params['token']), 100);
    $quote = db_get('SELECT * FROM quotes WHERE accept_token = ?', [$token]);
    if (!$quote) {
        json_response(['error' => 'Quotation not found.'], 404);
    }
    if ($quote['accepted_at'] || $quote['declined_at']) {
        json_response(['error' => 'This quotation has already been answered.'], 409);
    }
    $b = read_json_body();
    $decision = ($b['decision'] ?? null) === 'decline' ? 'decline' : 'accept';
    $name = text($b['name'] ?? null, 160) ?: (string) $quote['contact_name'];
    $message = text($b['message'] ?? null, 2000);
    if ($decision === 'accept') {
        db_run(
            "UPDATE quotes SET accepted_at = CURRENT_TIMESTAMP, accepted_by = ?, status = 'awaiting_confirmation',
               updated_at = CURRENT_TIMESTAMP WHERE id = ?",
            [$name, (int) $quote['id']]
        );
        db_run(
            "INSERT INTO quote_events (quote_id, status, note, created_by, visibility)
             VALUES (?, 'awaiting_confirmation', ?, 'customer', 'customer')",
            [(int) $quote['id'], 'Quotation accepted by ' . $name . '.' . ($message !== '' ? ' ' . $message : '')]
        );
    } else {
        db_run(
            "UPDATE quotes SET declined_at = CURRENT_TIMESTAMP, decline_reason = ?, status = 'on_hold',
               updated_at = CURRENT_TIMESTAMP WHERE id = ?",
            [$message !== '' ? $message : null, (int) $quote['id']]
        );
        db_run(
            "INSERT INTO quote_events (quote_id, status, note, created_by, visibility)
             VALUES (?, 'on_hold', ?, 'customer', 'customer')",
            [(int) $quote['id'], 'Quotation declined by ' . $name . '.' . ($message !== '' ? ' ' . $message : '')]
        );
    }
    $details = ['actor' => $quote['contact_email'], 'name' => $name];
    if ($message !== '') {
        $details['message'] = $message;
    }
    audit(
        $decision === 'accept' ? 'quote.customer_accept' : 'quote.customer_decline',
        'quote',
        (int) $quote['id'],
        $details
    );
    notify_customer([
        'quote' => $quote,
        'template' => $decision === 'accept' ? 'customer_accepted' : 'customer_declined',
    ]);
    json_response(['ok' => true, 'decision' => $decision]);
});
