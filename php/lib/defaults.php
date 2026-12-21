<?php
declare(strict_types=1);

if (!defined('SAPROLO_APP')) {
    http_response_code(403);
    exit;
}

// Default configuration. Everything here is stored in the `settings` table and
// can be changed by an administrator without touching code.
return [
    'company' => [
        'name' => 'SAPROLO Procurement & Logistics',
        'email' => 'info@saprolo.co.za',
        'phone' => '(+27) 71 762 9659',
        'phoneAlt' => '(011) 534 8554',
        'warehouse' => 'SAPROLO Receiving Warehouse',
        'warehouseCity' => 'Johannesburg, South Africa',
        'warehouseAddress' => '128 11th Street, Parkmore, Sandton, Johannesburg, 2196',
        'destinationCity' => 'Maputo, Mozambique',
        'hours' => 'Mon-Sat 07:00-18:00',
        'currency' => 'ZAR',
    ],
    'pricing' => [
        'volumetricDivisor' => 5000,
        'parcel' => [
            'base' => 160,
            'perKm' => 1.45,
            'perKgBase' => 2.6,
            'perKgSlope' => 3.8,
            'refKm' => 825,
            'minCharge' => 250,
        ],
        'bulk' => [
            'outboundPerTonAtRef' => 1050,
            'backhaulPerTonAtRef' => 900,
            'refKm' => 825,
            'distanceFloorFactor' => 0.12,
            'dieselPerKmPerTon' => 0.42,
            'truckTons' => 34,
        ],
        'borderFee' => 650,
        'collection' => [
            'base' => 250,
            'perKm' => 1.1,
            'perKg' => 0.75,
            'bulkBase' => 850,
            'bulkPerKm' => 14,
        ],
        'extras' => ['expressPct' => 0.35, 'fragilePct' => 0.12],
        'insurance' => ['min' => 80, 'pct' => 0.015],
        'warehouseHandling' => ['parcel' => 0, 'bulkPerTon' => 0],
    ],
    'collectionZones' => [
        ['city' => 'Johannesburg, SA', 'label' => 'Johannesburg', 'active' => true],
        ['city' => 'Pretoria, SA', 'label' => 'Pretoria', 'active' => true],
        ['city' => 'Mbombela (Nelspruit), SA', 'label' => 'Mbombela', 'active' => true],
        ['city' => 'Polokwane, SA', 'label' => 'Polokwane', 'active' => true],
        ['city' => 'Durban, SA', 'label' => 'Durban', 'active' => true],
        ['city' => 'Bloemfontein, SA', 'label' => 'Bloemfontein', 'active' => true],
        ['city' => 'Gqeberha, SA', 'label' => 'Gqeberha', 'active' => true],
        ['city' => 'Cape Town, SA', 'label' => 'Cape Town', 'active' => true],
    ],
    'destinations' => [
        [
            'city' => 'Maputo, MZ',
            'label' => 'Maputo, Mozambique',
            'deliveryOptions' => ['Door delivery', 'Collection at SAPROLO point'],
            'active' => true,
        ],
    ],
    'statuses' => [
        ['key' => 'received', 'label' => 'Request received', 'customer' => 'Your request was received.'],
        ['key' => 'under_review', 'label' => 'Under review', 'customer' => 'SAPROLO is reviewing your shipment.'],
        ['key' => 'quote_sent', 'label' => 'Quote sent', 'customer' => 'Your formal quotation has been sent.'],
        ['key' => 'awaiting_confirmation', 'label' => 'Awaiting confirmation / payment', 'customer' => 'Awaiting your confirmation or payment.'],
        ['key' => 'collection_scheduled', 'label' => 'Collection scheduled', 'customer' => 'Your collection has been scheduled.'],
        ['key' => 'collected', 'label' => 'Collected', 'customer' => 'Your goods have been collected.'],
        ['key' => 'received_at_warehouse', 'label' => 'Received at warehouse', 'customer' => 'Your goods are at the Johannesburg warehouse.'],
        ['key' => 'ready_for_dispatch', 'label' => 'Ready for dispatch', 'customer' => 'Your shipment is ready to depart.'],
        ['key' => 'in_transit', 'label' => 'In transit', 'customer' => 'Your shipment is on the way.'],
        ['key' => 'at_destination', 'label' => 'At destination', 'customer' => 'Your shipment has arrived in Maputo.'],
        ['key' => 'out_for_delivery', 'label' => 'Out for delivery', 'customer' => 'Your shipment is out for delivery.'],
        ['key' => 'delivered', 'label' => 'Delivered / collected', 'customer' => 'Your shipment has been delivered.'],
        ['key' => 'on_hold', 'label' => 'On hold / exception', 'customer' => 'Your shipment is on hold. SAPROLO will contact you.'],
        ['key' => 'cancelled', 'label' => 'Cancelled', 'customer' => 'This request was cancelled.'],
    ],
];
