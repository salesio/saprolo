<?php
declare(strict_types=1);

if (!defined('SAPROLO_APP')) {
    http_response_code(403);
    exit;
}

// City coordinates and road-distance helpers shared by pricing and the UI.
const CITIES = [
    'Johannesburg, SA' => [-26.20, 28.05],
    'Pretoria, SA' => [-25.75, 28.19],
    'Mbombela (Nelspruit), SA' => [-25.47, 30.97],
    'Komatipoort, SA' => [-25.43, 31.95],
    'Polokwane, SA' => [-23.90, 29.45],
    'Durban, SA' => [-29.86, 31.03],
    'Bloemfontein, SA' => [-29.12, 26.21],
    'Gqeberha, SA' => [-33.96, 25.60],
    'Cape Town, SA' => [-33.92, 18.42],
    'Morupule (Palapye), BW' => [-22.55, 27.13],
    'Gaborone, BW' => [-24.63, 25.91],
    'Maputo, MZ' => [-25.97, 32.57],
    'Matola, MZ' => [-25.96, 32.46],
    'Xai-Xai, MZ' => [-25.05, 33.64],
    'Inhambane, MZ' => [-23.86, 35.38],
    'Beira, MZ' => [-19.84, 34.84],
    'Chimoio, MZ' => [-19.12, 33.48],
    'Tete, MZ' => [-16.16, 33.59],
    'Quelimane, MZ' => [-17.88, 36.89],
    'Nampula, MZ' => [-15.12, 39.27],
    'Pemba, MZ' => [-12.97, 40.52],
];

const WAREHOUSE = 'Johannesburg, SA';

// Real corridor benchmarks override the straight-line estimate where we have them.
const BENCHMARKS = [
    'Matola, MZ|Morupule (Palapye), BW' => 825,
    'Maputo, MZ|Morupule (Palapye), BW' => 825,
    'Gaborone, BW|Matola, MZ' => 850,
    'Gaborone, BW|Maputo, MZ' => 850,
];

function road_km(string $a, string $b): int|float
{
    if (!isset(CITIES[$a], CITIES[$b])) {
        return 0;
    }
    $pair = [$a, $b];
    sort($pair, SORT_STRING);
    $key = implode('|', $pair);
    if (isset(BENCHMARKS[$key])) {
        return BENCHMARKS[$key];
    }
    $R = 6371;
    $r = static fn (float $x): float => ($x * M_PI) / 180;
    [$la1, $lo1] = CITIES[$a];
    [$la2, $lo2] = CITIES[$b];
    $d = sin($r($la2 - $la1) / 2) ** 2
        + cos($r($la1)) * cos($r($la2)) * sin($r($lo2 - $lo1) / 2) ** 2;
    return js_round(2 * $R * asin(sqrt($d)) * 1.25);
}
