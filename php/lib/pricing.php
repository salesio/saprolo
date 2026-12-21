<?php
declare(strict_types=1);

if (!defined('SAPROLO_APP')) {
    http_response_code(403);
    exit;
}

// Pure pricing engine. No database or DOM access so it can be unit tested.
// All rates come from the admin-controlled configuration passed in.
function estimate_quote(array $input, array $p): array
{
    $shipmentType = ($input['shipmentType'] ?? null) === 'bulk' ? 'bulk' : 'parcel';
    $collect = ($input['serviceOption'] ?? null) === 'collect';
    $destination = !empty($input['destination']) ? (string) $input['destination'] : 'Maputo, MZ';
    $collectionCity = !empty($input['collectionCity']) ? (string) $input['collectionCity'] : WAREHOUSE;
    $routeKm = road_km(WAREHOUSE, $destination);
    $collectionKm = $collect ? road_km($collectionCity, WAREHOUSE) : 0;
    $crossBorder = substr($destination, -2) !== substr(WAREHOUSE, -2);
    $lines = [];
    $assumptions = [
        'Indicative estimate only. SAPROLO confirms availability, route and final pricing.',
        'VAT, import duties and customs charges are excluded unless shown.',
        'Border and customs handling is an allowance, not a customs clearance.',
    ];

    $freight = 0.0;
    $collectionLeg = 0.0;
    $chargeableWeight = null;
    $loads = null;

    if ($shipmentType === 'parcel') {
        $qty = max(1, num($input['qty'] ?? null, 1));
        $divisor = max(1, num($p['volumetricDivisor'] ?? null, 5000));
        $volEach = (num($input['lengthCm'] ?? null) * num($input['widthCm'] ?? null) * num($input['heightCm'] ?? null)) / $divisor;
        $actualTotal = num($input['weightKg'] ?? null) * $qty;
        $volumetricTotal = $volEach * $qty;
        $chargeEach = max(num($input['weightKg'] ?? null), $volEach);
        $chargeableWeight = round2($chargeEach * $qty);
        $assumptions[] = "Chargeable weight is the higher of actual weight and volumetric weight (L × W × H ÷ {$divisor}).";
        $cfg = $p['parcel'];
        $perKg = num($cfg['perKgBase'] ?? null) + ($routeKm / max(1, num($cfg['refKm'] ?? null, 825))) * num($cfg['perKgSlope'] ?? null);
        $freight = max(num($cfg['minCharge'] ?? null), num($cfg['base'] ?? null) + $routeKm * num($cfg['perKm'] ?? null) + $chargeableWeight * $perKg);
        if ($collect) {
            $c = $p['collection'];
            $collectionLeg = num($c['base'] ?? null) + $collectionKm * num($c['perKm'] ?? null) + $chargeableWeight * num($c['perKg'] ?? null);
        }
        $lines[] = ['code' => 'freight', 'label' => 'Cross-border freight', 'amount' => round2($freight), 'data' => ['amount' => round2($freight)]];
        $lines[] = [
            'code' => 'chargeable',
            'label' => 'Chargeable weight',
            'amount' => null,
            'detail' => sprintf('%.1f kg (actual %.1f kg · volumetric %.1f kg)', $chargeableWeight, $actualTotal, $volumetricTotal),
            'data' => ['chargeable' => $chargeableWeight, 'actual' => round2($actualTotal), 'volumetric' => round2($volumetricTotal)],
        ];
    } else {
        $tons = max(0.1, num($input['tons'] ?? null, 1));
        $cfg = $p['bulk'];
        $isBackhaul = js_truthy($input['backhaul'] ?? null) || (($input['cargoType'] ?? '') === 'agri');
        $anchor = $isBackhaul ? num($cfg['backhaulPerTonAtRef'] ?? null) : num($cfg['outboundPerTonAtRef'] ?? null);
        $floor = num($cfg['distanceFloorFactor'] ?? null, 0.12);
        $refKm = num($cfg['refKm'] ?? null, 825);
        $factor = $routeKm === $refKm ? 1.0 : $floor + (1 - $floor) * ($routeKm / max(1, $refKm));
        $clientDiesel = ($input['clientSuppliesDiesel'] ?? null) !== false;
        $dieselPerTon = $clientDiesel ? 0.0 : $routeKm * num($cfg['dieselPerKmPerTon'] ?? null);
        $ratePerTon = js_round($anchor * $factor) + $dieselPerTon;
        $freight = $ratePerTon * $tons;
        $truckTons = num($cfg['truckTons'] ?? null, 34);
        $loads = (int) ceil($tons / max(1, $truckTons));
        if ($collect) {
            $c = $p['collection'];
            $collectionLeg = num($c['bulkBase'] ?? null) + $collectionKm * num($c['bulkPerKm'] ?? null);
        }
        $lines[] = ['code' => 'freight', 'label' => 'Cross-border freight', 'amount' => round2($freight), 'data' => ['amount' => round2($freight)]];
        $lines[] = ['code' => 'rate_per_ton', 'label' => 'Rate per ton', 'amount' => null, 'detail' => 'R ' . en_za_number($ratePerTon) . ' / t', 'data' => ['rate' => $ratePerTon]];
        $lines[] = ['code' => 'loads', 'label' => ((string) $truckTons) . 't truck loads', 'amount' => null, 'detail' => $loads . ' load(s) for ' . comma_number($tons) . ' t', 'data' => ['loads' => $loads, 'tons' => $tons, 'truckTons' => $truckTons]];
        if (!$clientDiesel) {
            $lines[] = ['code' => 'diesel', 'label' => 'Diesel (client does not supply)', 'amount' => round2($dieselPerTon * $tons), 'data' => ['amount' => round2($dieselPerTon * $tons)]];
        }
    }

    // Collection is always a separate first-mile line, never folded into freight.
    if ($collect) {
        $cityLabel = str_replace(', SA', '', $collectionCity);
        $lines[] = [
            'code' => 'collection',
            'label' => 'Collection from ' . $cityLabel,
            'amount' => round2($collectionLeg),
            'detail' => comma_number($collectionKm) . ' km to warehouse',
            'data' => ['city' => $cityLabel, 'km' => $collectionKm],
        ];
    }

    $border = $crossBorder ? round2($p['borderFee'] ?? 0) : 0;
    if ($crossBorder) {
        $lines[] = ['code' => 'border', 'label' => 'Border & customs allowance', 'amount' => $border, 'data' => ['amount' => $border]];
    }

    $extras = 0.0;
    if (js_truthy($input['express'] ?? null)) {
        $extras += $freight * num($p['extras']['expressPct'] ?? null);
    }
    if (js_truthy($input['fragile'] ?? null)) {
        $extras += $freight * num($p['extras']['fragilePct'] ?? null);
    }
    if ($extras) {
        $lines[] = ['code' => 'extras', 'label' => 'Express / fragile handling', 'amount' => round2($extras), 'data' => ['amount' => round2($extras)]];
    }

    $insurance = js_truthy($input['insurance'] ?? null)
        ? max(num($p['insurance']['min'] ?? null), num($input['declaredValue'] ?? null) * num($p['insurance']['pct'] ?? null))
        : 0;
    if ($insurance) {
        $lines[] = ['code' => 'insurance', 'label' => 'Insurance allowance', 'amount' => round2($insurance), 'data' => ['amount' => round2($insurance)]];
    }

    $handling = $shipmentType === 'parcel'
        ? num($p['warehouseHandling']['parcel'] ?? null)
        : num($p['warehouseHandling']['bulkPerTon'] ?? null) * num($input['tons'] ?? null);
    if ($handling) {
        $lines[] = ['code' => 'handling', 'label' => 'Warehouse handling', 'amount' => round2($handling), 'data' => ['amount' => round2($handling)]];
    }

    $lines[] = [
        'code' => 'destination_delivery',
        'label' => 'Destination delivery / handling',
        'amount' => null,
        'pending' => true,
        'detail' => 'Subject to confirmation',
    ];

    $sum = 0.0;
    foreach ($lines as $line) {
        $sum += (float) ($line['amount'] ?? 0);
    }
    $subtotal = round2($sum);
    $baseDays = max(1, (int) ceil($routeKm / ($shipmentType === 'bulk' ? 500 : 550))) + ($crossBorder ? 1 : 0);
    $express = js_truthy($input['express'] ?? null);
    $transitDays = [
        'min' => max(1, $baseDays - ($express ? 1 : 0)),
        'max' => max(2, $baseDays + 1),
    ];

    return [
        'currency' => 'ZAR',
        'routeKm' => $routeKm,
        'collectionKm' => $collectionKm,
        'chargeableWeight' => $chargeableWeight,
        'loads' => $loads,
        'lines' => $lines,
        'subtotal' => $subtotal,
        'transitDays' => $transitDays,
        'assumptions' => $assumptions,
    ];
}
