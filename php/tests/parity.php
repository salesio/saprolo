<?php
declare(strict_types=1);

// Pure-logic parity tests for the PHP port (no database or web server needed).
// Run with: php php/tests/parity.php   (or: npm run test:php)

if (!defined('SAPROLO_APP')) {
    define('SAPROLO_APP', true);
}

require_once __DIR__ . '/../lib/helpers.php';
$defaults = require __DIR__ . '/../lib/defaults.php';
require_once __DIR__ . '/../lib/locations.php';
require_once __DIR__ . '/../lib/pricing.php';
require_once __DIR__ . '/../lib/quote_lines.php';
require_once __DIR__ . '/../lib/shipment.php';

$passed = 0;
$failed = 0;

function t(string $name, callable $fn): void
{
    global $passed, $failed;
    try {
        $fn();
        $passed++;
        echo "ok   {$name}\n";
    } catch (Throwable $e) {
        $failed++;
        echo "FAIL {$name}: " . $e->getMessage() . "\n";
    }
}

function eq(mixed $actual, mixed $expected, string $message = ''): void
{
    if ($actual !== $expected) {
        throw new RuntimeException(
            ($message !== '' ? $message . ': ' : '') . 'expected ' . var_export($expected, true) . ', got ' . var_export($actual, true)
        );
    }
}

function approx(mixed $actual, float $expected, float $epsilon = 0.000001, string $message = ''): void
{
    if (!is_int($actual) && !is_float($actual)) {
        throw new RuntimeException(($message !== '' ? $message . ': ' : '') . 'not numeric: ' . var_export($actual, true));
    }
    if (abs((float) $actual - $expected) > $epsilon) {
        throw new RuntimeException(($message !== '' ? $message . ': ' : '') . "expected {$expected}, got {$actual}");
    }
}

function eqn(mixed $actual, int|float $expected, string $message = ''): void
{
    if (!is_int($actual) && !is_float($actual)) {
        throw new RuntimeException(($message !== '' ? $message . ': ' : '') . 'not numeric: ' . var_export($actual, true));
    }
    if (abs((float) $actual - (float) $expected) > 0.0000001) {
        throw new RuntimeException(($message !== '' ? $message . ': ' : '') . "expected {$expected}, got {$actual}");
    }
}

function throws(callable $fn, string $needle): void
{
    try {
        $fn();
    } catch (Throwable $e) {
        if (!str_contains($e->getMessage(), $needle)) {
            throw new RuntimeException("expected error containing '{$needle}', got '{$e->getMessage()}'");
        }
        return;
    }
    throw new RuntimeException("expected an exception containing '{$needle}'");
}

$pricing = $defaults['pricing'];
$base = [
    'shipmentType' => 'parcel',
    'serviceOption' => 'dropoff',
    'destination' => 'Maputo, MZ',
    'collectionCity' => 'Johannesburg, SA',
    'qty' => 1,
    'lengthCm' => 50,
    'widthCm' => 40,
    'heightCm' => 40,
    'weightKg' => 20,
    'declaredValue' => 5000,
    'insurance' => false,
];

function line_by_code(array $estimate, string $code): ?array
{
    foreach ($estimate['lines'] as $line) {
        if (($line['code'] ?? null) === $code) {
            return $line;
        }
    }
    return null;
}

t('corridor distance uses the Matola benchmark', static function (): void {
    eqn(road_km('Matola, MZ', 'Morupule (Palapye), BW'), 825);
    eqn(road_km('Maputo, MZ', 'Morupule (Palapye), BW'), 825);
    eqn(road_km('Johannesburg, SA', 'Maputo, MZ'), 565);
});

t('parcel estimate uses chargeable weight = max(actual, volumetric) x qty', static function () use ($base, $pricing): void {
    $est = estimate_quote(array_merge($base, ['qty' => 2]), $pricing);
    eqn($est['chargeableWeight'], 40);
    $freight = line_by_code($est, 'freight');
    $expectedPerKg = $pricing['parcel']['perKgBase'] + ($est['routeKm'] / $pricing['parcel']['refKm']) * $pricing['parcel']['perKgSlope'];
    $expected = $pricing['parcel']['base'] + $est['routeKm'] * $pricing['parcel']['perKm'] + 40 * $expectedPerKg;
    eqn($freight['amount'], round($expected * 100) / 100);
});

t('collection leg is a separate line only for Option B', static function () use ($base, $pricing): void {
    $dropoff = estimate_quote(array_merge($base, ['serviceOption' => 'dropoff']), $pricing);
    $collect = estimate_quote(array_merge($base, ['serviceOption' => 'collect', 'collectionCity' => 'Pretoria, SA']), $pricing);
    eq(line_by_code($dropoff, 'collection'), null);
    $line = line_by_code($collect, 'collection');
    if (!$line || !($line['amount'] > 0)) {
        throw new RuntimeException('collection line missing or not priced');
    }
    if (!($collect['subtotal'] > $dropoff['subtotal'])) {
        throw new RuntimeException('collect subtotal should exceed dropoff');
    }
    eq(line_by_code($collect, 'freight')['amount'], line_by_code($dropoff, 'freight')['amount']);
});

t('border allowance applies to cross-border routes', static function () use ($base, $pricing): void {
    $est = estimate_quote($base, $pricing);
    eqn(line_by_code($est, 'border')['amount'], $pricing['borderFee']);
});

t('bulk outbound rate is anchored at R 1,050/t on the 825 km benchmark curve', static function () use ($pricing): void {
    $est = estimate_quote([
        'shipmentType' => 'bulk',
        'serviceOption' => 'dropoff',
        'destination' => 'Maputo, MZ',
        'tons' => 34,
        'clientSuppliesDiesel' => true,
        'cargoType' => 'coal',
    ], $pricing);
    $rate = line_by_code($est, 'rate_per_ton')['detail'];
    $factor = 0.12 + 0.88 * ($est['routeKm'] / 825);
    eq($rate, 'R ' . en_za_number(round(1050 * $factor)) . ' / t');
});

t('bulk backhaul is cheaper than outbound', static function () use ($pricing): void {
    $common = [
        'shipmentType' => 'bulk',
        'serviceOption' => 'dropoff',
        'destination' => 'Maputo, MZ',
        'tons' => 34,
        'clientSuppliesDiesel' => true,
    ];
    $out = estimate_quote($common + ['cargoType' => 'coal'], $pricing);
    $back = estimate_quote($common + ['cargoType' => 'agri'], $pricing);
    if (!($back['subtotal'] < $out['subtotal'])) {
        throw new RuntimeException('backhaul should be cheaper');
    }
});

t('insurance respects the configured minimum', static function () use ($base, $pricing): void {
    $small = estimate_quote(array_merge($base, ['insurance' => true, 'declaredValue' => 100]), $pricing);
    eqn(line_by_code($small, 'insurance')['amount'], $pricing['insurance']['min']);
    $big = estimate_quote(array_merge($base, ['insurance' => true, 'declaredValue' => 100000]), $pricing);
    eqn(line_by_code($big, 'insurance')['amount'], 1500);
});

t('destination delivery is pending, never silently priced', static function () use ($base, $pricing): void {
    $est = estimate_quote($base, $pricing);
    $line = line_by_code($est, 'destination_delivery');
    eq($line['amount'], null);
    eq($line['pending'], true);
});

t('quote lines calculate amounts, subtotal and margin', static function (): void {
    $result = normalize_lines([
        ['description' => 'Freight JHB-Maputo', 'qty' => 1, 'unitPrice' => 12500, 'cost' => 9000],
        ['description' => 'Warehouse handling', 'qty' => 3, 'unitPrice' => 250.5, 'cost' => 100],
    ]);
    eq($result['lines'][0]['amount'], 12500.0);
    eq($result['lines'][1]['amount'], 751.5);
    eq($result['subtotal'], 13251.5);
    eq($result['costTotal'], 9300.0);
    eq($result['margin'], round((($result['subtotal'] - $result['costTotal']) / $result['subtotal']) * 10000) / 100);
});

t('quote lines reject empty or invalid input', static function (): void {
    throws(static fn () => normalize_lines([]), 'at least one line');
    throws(static fn () => normalize_lines([['description' => '', 'qty' => 1, 'unitPrice' => 10]]), 'description is required');
    throws(static fn () => normalize_lines([['description' => 'X', 'qty' => 0, 'unitPrice' => 10]]), 'quantity');
    throws(static fn () => normalize_lines([['description' => 'X', 'qty' => 1, 'unitPrice' => -1]]), 'unit price');
});

t('operational status moves forward', static function (): void {
    eq(can_transition('pending', 'collection_scheduled'), true);
    eq(can_transition('pending', 'received_at_warehouse'), true);
    eq(can_transition('collected', 'received_at_warehouse'), true);
    eq(can_transition('in_transit', 'delivered'), true);
    eq(next_status('collected'), 'received_at_warehouse');
    eq(next_status('delivered'), null);
    eq(next_status('pending'), 'collection_scheduled');
});

t('operational status cannot move backwards', static function (): void {
    eq(can_transition('in_transit', 'collected'), false);
    eq(can_transition('delivered', 'in_transit'), false);
});

t('exceptions can always be set and resumed', static function (): void {
    eq(can_transition('in_transit', 'on_hold'), true);
    eq(can_transition('on_hold', 'in_transit'), true);
    eq(can_transition('received_at_warehouse', 'cancelled'), true);
});

t('formatting helpers match the Node implementation', static function (): void {
    eq(money(12345.5), "R 12\u{00A0}345,50");
    eq(en_za_number(1050), "1\u{00A0}050");
    eq(comma_number(1578), '1,578');
    eq(comma_number(34.5), '34.5');
    eq(js_number('12.5'), 12.5);
    eq(js_truthy('0'), true);
    eq(js_truthy(0), false);
    eq(js_truthy(''), false);
    eq(bool_val('1'), 1);
    eq(bool_val(true), 1);
    eq(bool_val('true'), 1);
    eq(bool_val(1), 1);
    eq(bool_val('0'), 0);
});

echo "\n{$passed} passed, {$failed} failed\n";
exit($failed > 0 ? 1 : 0);
