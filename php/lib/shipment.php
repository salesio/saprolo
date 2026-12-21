<?php
declare(strict_types=1);

if (!defined('SAPROLO_APP')) {
    http_response_code(403);
    exit;
}

// Operational shipment status rules (pure, unit tested).
const OPERATIONAL_FLOW = [
    'collection_scheduled',
    'collected',
    'received_at_warehouse',
    'ready_for_dispatch',
    'in_transit',
    'at_destination',
    'out_for_delivery',
    'delivered',
];
const EXCEPTION_STATUSES = ['on_hold', 'cancelled'];

function can_transition(?string $from, ?string $to): bool
{
    if (!$to) {
        return false;
    }
    if ($to === $from) {
        return true;
    }
    if (in_array($to, EXCEPTION_STATUSES, true)) {
        return true; // can always hold/cancel
    }
    if (!in_array($to, OPERATIONAL_FLOW, true)) {
        return false;
    }
    if ($from === 'on_hold') {
        return true; // resume anywhere
    }
    // Drop-off shipments skip the collection step and start at the warehouse.
    if ($from === 'pending' || !$from) {
        return $to === OPERATIONAL_FLOW[0] || $to === 'received_at_warehouse';
    }
    $fromIndex = array_search($from, OPERATIONAL_FLOW, true);
    $toIndex = array_search($to, OPERATIONAL_FLOW, true);
    return $fromIndex !== false && $toIndex !== false && $toIndex > $fromIndex;
}

function next_status(?string $current): ?string
{
    $index = array_search($current, OPERATIONAL_FLOW, true);
    if ($index === false) {
        $index = -1;
    }
    return OPERATIONAL_FLOW[$index + 1] ?? null;
}
