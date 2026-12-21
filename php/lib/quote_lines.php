<?php
declare(strict_types=1);

if (!defined('SAPROLO_APP')) {
    http_response_code(403);
    exit;
}

// Normalises admin-entered quote lines and calculates totals.
function normalize_lines(mixed $input): array
{
    if (!is_array($input) || (count($input) > 0 && !array_is_list($input))) {
        throw new ApiError('Quote lines must be an array.', 400);
    }
    if (count($input) === 0) {
        throw new ApiError('Add at least one line.', 400);
    }
    if (count($input) > 50) {
        throw new ApiError('Too many lines (maximum 50).', 400);
    }

    $lines = [];
    foreach (array_values($input) as $index => $line) {
        $line = is_array($line) ? $line : [];
        $description = text($line['description'] ?? '', 300);
        $qty = js_number($line['qty'] ?? 1);
        $unitPrice = js_number($line['unitPrice'] ?? 0);
        $costRaw = $line['cost'] ?? null;
        $cost = ($costRaw === '' || $costRaw === null) ? null : js_number($costRaw);
        $n = $index + 1;
        if ($description === '') {
            throw new ApiError("Line {$n}: description is required.", 400);
        }
        if (!($qty > 0)) {
            throw new ApiError("Line {$n}: quantity must be greater than zero.", 400);
        }
        if (!($unitPrice >= 0)) {
            throw new ApiError("Line {$n}: unit price must be zero or more.", 400);
        }
        if ($cost !== null && !($cost >= 0)) {
            throw new ApiError("Line {$n}: cost must be zero or more.", 400);
        }
        $lines[] = [
            'description' => $description,
            'qty' => $qty,
            'unitPrice' => round2($unitPrice),
            'cost' => $cost === null ? null : round2($cost),
            'amount' => round2($qty * $unitPrice),
        ];
    }

    $sum = 0.0;
    $costSum = 0.0;
    foreach ($lines as $line) {
        $sum += (float) $line['amount'];
        if ($line['cost'] !== null) {
            $costSum += (float) $line['cost'] * (float) $line['qty'];
        }
    }
    $subtotal = round2($sum);
    $costTotal = round2($costSum);
    $margin = $costTotal > 0 && $subtotal != 0.0 ? round2((($subtotal - $costTotal) / $subtotal) * 100) : null;
    return ['lines' => $lines, 'subtotal' => $subtotal, 'costTotal' => $costTotal, 'margin' => $margin];
}
