<?php
declare(strict_types=1);

if (!defined('SAPROLO_APP')) {
    http_response_code(403);
    exit;
}

/**
 * Very small dependency-free PDF writer (A4, core Helvetica fonts, WinAnsi).
 * Enough for branded quotations without requiring Composer/TCPDF on shared hosting.
 */
final class SaproloPdf
{
    public const WIDTH = 595.28;
    public const HEIGHT = 841.89;

    private array $pages = [''];
    private int $pageIndex = 0;

    private const REGULAR = [
        32 => 278, 33 => 278, 34 => 355, 35 => 556, 36 => 556, 37 => 889, 38 => 667, 39 => 191,
        40 => 333, 41 => 333, 42 => 389, 43 => 584, 44 => 278, 45 => 333, 46 => 278, 47 => 278,
        48 => 556, 49 => 556, 50 => 556, 51 => 556, 52 => 556, 53 => 556, 54 => 556, 55 => 556,
        56 => 556, 57 => 556, 58 => 278, 59 => 278, 60 => 584, 61 => 584, 62 => 584, 63 => 556,
        64 => 1015, 65 => 667, 66 => 667, 67 => 722, 68 => 722, 69 => 667, 70 => 611, 71 => 778,
        72 => 722, 73 => 278, 74 => 500, 75 => 667, 76 => 556, 77 => 833, 78 => 722, 79 => 778,
        80 => 667, 81 => 778, 82 => 722, 83 => 667, 84 => 611, 85 => 722, 86 => 667, 87 => 944,
        88 => 667, 89 => 667, 90 => 611, 91 => 278, 92 => 278, 93 => 278, 94 => 469, 95 => 556,
        96 => 333, 97 => 556, 98 => 556, 99 => 500, 100 => 556, 101 => 556, 102 => 278, 103 => 556,
        104 => 556, 105 => 222, 106 => 222, 107 => 500, 108 => 222, 109 => 833, 110 => 556, 111 => 556,
        112 => 556, 113 => 556, 114 => 333, 115 => 500, 116 => 278, 117 => 556, 118 => 500, 119 => 722,
        120 => 500, 121 => 500, 122 => 500, 123 => 334, 124 => 260, 125 => 334, 126 => 584,
    ];

    private const BOLD = [
        32 => 278, 33 => 333, 34 => 474, 35 => 556, 36 => 556, 37 => 889, 38 => 722, 39 => 238,
        40 => 333, 41 => 333, 42 => 389, 43 => 584, 44 => 278, 45 => 333, 46 => 278, 47 => 278,
        48 => 556, 49 => 556, 50 => 556, 51 => 556, 52 => 556, 53 => 556, 54 => 556, 55 => 556,
        56 => 556, 57 => 556, 58 => 333, 59 => 333, 60 => 584, 61 => 584, 62 => 584, 63 => 611,
        64 => 975, 65 => 722, 66 => 722, 67 => 722, 68 => 722, 69 => 667, 70 => 611, 71 => 778,
        72 => 722, 73 => 278, 74 => 556, 75 => 722, 76 => 611, 77 => 833, 78 => 722, 79 => 778,
        80 => 667, 81 => 778, 82 => 722, 83 => 667, 84 => 611, 85 => 722, 86 => 667, 87 => 944,
        88 => 667, 89 => 667, 90 => 611, 91 => 333, 92 => 278, 93 => 333, 94 => 584, 95 => 556,
        96 => 333, 97 => 556, 98 => 611, 99 => 556, 100 => 611, 101 => 556, 102 => 333, 103 => 611,
        104 => 611, 105 => 278, 106 => 278, 107 => 556, 108 => 278, 109 => 889, 110 => 611, 111 => 611,
        112 => 611, 113 => 611, 114 => 389, 115 => 556, 116 => 333, 117 => 611, 118 => 556, 119 => 778,
        120 => 556, 121 => 556, 122 => 500, 123 => 389, 124 => 280, 125 => 389, 126 => 584,
    ];

    private function out(string $chunk): void
    {
        $this->pages[$this->pageIndex] .= $chunk . "\n";
    }

    public function addPage(): void
    {
        $this->pages[] = '';
        $this->pageIndex = count($this->pages) - 1;
    }

    public function pageCount(): int
    {
        return count($this->pages);
    }

    private static function rgb(string $hex): array
    {
        $hex = ltrim($hex, '#');
        return [
            hexdec(substr($hex, 0, 2)) / 255,
            hexdec(substr($hex, 2, 2)) / 255,
            hexdec(substr($hex, 4, 2)) / 255,
        ];
    }

    private static function encode(string $text): string
    {
        $text = str_replace(["\r\n", "\r"], "\n", $text);
        if (function_exists('iconv')) {
            $converted = @iconv('UTF-8', 'Windows-1252//TRANSLIT//IGNORE', $text);
            if ($converted !== false) {
                return $converted;
            }
        }
        return preg_replace('/[^\x20-\x7E\n]/', '?', $text) ?? $text;
    }

    private static function escape(string $bytes): string
    {
        $result = '';
        $length = strlen($bytes);
        for ($i = 0; $i < $length; $i++) {
            $ch = $bytes[$i];
            $ord = ord($ch);
            if ($ch === '\\' || $ch === '(' || $ch === ')') {
                $result .= '\\' . $ch;
            } elseif ($ord < 32 || $ord > 126) {
                if ($ch === "\n") {
                    $result .= ' ';
                } else {
                    $result .= '\\' . sprintf('%03o', $ord);
                }
            } else {
                $result .= $ch;
            }
        }
        return $result;
    }

    public function textWidth(string $text, string $font, float $size): float
    {
        $bytes = self::encode($text);
        $table = $font === 'F2' ? self::BOLD : self::REGULAR;
        $total = 0;
        $length = strlen($bytes);
        for ($i = 0; $i < $length; $i++) {
            $ord = ord($bytes[$i]);
            $total += $table[$ord] ?? 556;
        }
        return ($total / 1000) * $size;
    }

    public function text(
        float $x,
        float $yTop,
        string $text,
        float $size = 9,
        string $font = 'F1',
        string $color = '#0f1b33',
        string $align = 'left',
        float $width = 0
    ): void {
        if ($text === '') {
            return;
        }
        $encoded = self::encode($text);
        [$r, $g, $b] = self::rgb($color);
        $table = $font === 'F2' ? self::BOLD : self::REGULAR;
        $encodedLen = strlen($encoded);
        $textWidth = 0;
        for ($i = 0; $i < $encodedLen; $i++) {
            $textWidth += $table[ord($encoded[$i])] ?? 556;
        }
        $textWidth = ($textWidth / 1000) * $size;
        if ($align === 'right') {
            $x = $x + $width - $textWidth;
        } elseif ($align === 'center') {
            $x = $x + ($width - $textWidth) / 2;
        }
        $baseline = self::HEIGHT - ($yTop + $size * 0.8);
        $this->out(sprintf(
            "BT /%s %.2F Tf %.3F %.3F %.3F rg 1 0 0 1 %.2F %.2F Tm (%s) Tj ET",
            $font,
            $size,
            $r,
            $g,
            $b,
            $x,
            $baseline,
            self::escape($encoded)
        ));
    }

    public function fillRect(float $x, float $yTop, float $w, float $h, string $color): void
    {
        [$r, $g, $b] = self::rgb($color);
        $y = self::HEIGHT - ($yTop + $h);
        $this->out(sprintf('%.3F %.3F %.3F rg %.2F %.2F %.2F %.2F re f', $r, $g, $b, $x, $y, $w, $h));
    }

    public function line(float $x1, float $y1Top, float $x2, float $y2Top, string $color = '#e3e9f2', float $width = 0.5): void
    {
        [$r, $g, $b] = self::rgb($color);
        $this->out(sprintf(
            '%.3F %.3F %.3F RG %.2F w %.2F %.2F m %.2F %.2F l S',
            $r, $g, $b, $width,
            $x1, self::HEIGHT - $y1Top,
            $x2, self::HEIGHT - $y2Top
        ));
    }

    public function wrapText(string $text, string $font, float $size, float $maxWidth): array
    {
        $text = str_replace(["\r\n", "\r"], "\n", $text);
        $paragraphs = explode("\n", $text);
        $lines = [];
        foreach ($paragraphs as $paragraph) {
            $paragraph = trim($paragraph);
            if ($paragraph === '') {
                $lines[] = '';
                continue;
            }
            $words = preg_split('/\s+/u', $paragraph) ?: [];
            $current = '';
            foreach ($words as $word) {
                $candidate = $current === '' ? $word : $current . ' ' . $word;
                if ($this->textWidth($candidate, $font, $size) <= $maxWidth) {
                    $current = $candidate;
                    continue;
                }
                if ($current !== '') {
                    $lines[] = $current;
                }
                // Hard-break words wider than the available width.
                $current = '';
                $chars = preg_split('//u', $word, -1, PREG_SPLIT_NO_EMPTY) ?: [];
                foreach ($chars as $char) {
                    $try = $current . $char;
                    if ($current !== '' && $this->textWidth($try, $font, $size) > $maxWidth) {
                        $lines[] = $current;
                        $current = $char;
                    } else {
                        $current = $try;
                    }
                }
            }
            if ($current !== '') {
                $lines[] = $current;
            }
        }
        return $lines;
    }

    public function paragraph(
        float $x,
        float $y,
        string $text,
        float $size,
        string $font,
        string $color,
        float $width,
        float $lineHeight = 0
    ): float {
        $lineHeight = $lineHeight > 0 ? $lineHeight : $size * 1.2;
        $lines = $this->wrapText($text, $font, $size, $width);
        foreach ($lines as $i => $line) {
            $this->text($x, $y + $i * $lineHeight, $line, $size, $font, $color);
        }
        return $y + count($lines) * $lineHeight;
    }

    public function output(): string
    {
        $objectCount = 4 + count($this->pages) * 2;
        $objects = [];
        $pageIds = [];
        for ($i = 0; $i < count($this->pages); $i++) {
            $pageIds[] = 5 + $i * 2 . ' 0 R';
        }
        $objects[1] = '<< /Type /Catalog /Pages 2 0 R >>';
        $objects[2] = '<< /Type /Pages /Kids [' . implode(' ', $pageIds) . '] /Count ' . count($this->pages) . ' >>';
        $objects[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
        $objects[4] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>';
        foreach ($this->pages as $i => $content) {
            $pageId = 5 + $i * 2;
            $contentId = 6 + $i * 2;
            $objects[$pageId] = sprintf(
                '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 %.2F %.2F] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents %d 0 R >>',
                self::WIDTH,
                self::HEIGHT,
                $contentId
            );
            $objects[$contentId] = "<< /Length " . strlen($content) . " >>\nstream\n" . $content . "endstream";
        }
        $pdf = "%PDF-1.4\n%\xE2\xE3\xCF\xD3\n";
        $offsets = [];
        for ($id = 1; $id <= $objectCount; $id++) {
            $offsets[$id] = strlen($pdf);
            $pdf .= $id . " 0 obj\n" . $objects[$id] . "\nendobj\n";
        }
        $xrefOffset = strlen($pdf);
        $pdf .= 'xref' . "\n0 " . ($objectCount + 1) . "\n";
        $pdf .= "0000000000 65535 f \n";
        for ($id = 1; $id <= $objectCount; $id++) {
            $pdf .= sprintf("%010d 00000 n \n", $offsets[$id]);
        }
        $pdf .= 'trailer' . "\n<< /Size " . ($objectCount + 1) . " /Root 1 0 R >>\n";
        $pdf .= "startxref\n" . $xrefOffset . "\n%%EOF";
        return $pdf;
    }
}

function quote_pdf(array $args): string
{
    $quote = $args['quote'];
    $customer = $args['customer'] ?? null;
    $company = $args['company'];
    $lines = $args['lines'];
    $subtotal = (float) ($args['subtotal'] ?? 0);
    $acceptUrl = $args['acceptUrl'] ?? null;

    $navy = '#0a2a66';
    $green = '#2fae3a';
    $lime = '#7ed321';
    $lightBlue = '#cfe2ff';
    $muted = '#5b6b85';
    $dark = '#0f1b33';
    $tableWidth = SaproloPdf::WIDTH - 100;

    $pdf = new SaproloPdf();

    // Header
    $pdf->fillRect(0, 0, SaproloPdf::WIDTH, 110, $navy);
    $pdf->text(50, 32, 'SAPROLO', 26, 'F2', '#ffffff');
    $pdf->text(50, 66, 'PROCUREMENT & LOGISTICS · SOUTH AFRICA | MOZAMBIQUE', 9, 'F1', $lightBlue);
    $pdf->text(50, 80, 'QUOTATION', 20, 'F2', $lime);
    $pdf->text(400, 40, (string) ($company['email'] ?? ''), 8, 'F1', $lightBlue, 'right', 145);
    $pdf->text(400, 52, (string) ($company['phone'] ?? ''), 8, 'F1', $lightBlue, 'right', 145);
    $pdf->text(400, 64, (string) ($company['warehouseCity'] ?? ''), 8, 'F1', $lightBlue, 'right', 145);

    $y = 135.0;
    $pdf->text(50, $y, 'Quote ' . $quote['reference'], 12, 'F2', $navy);
    $pdf->text(350, $y, 'Date: ' . substr((string) ($quote['created_at'] ?? ''), 0, 10), 9, 'F1', $muted, 'right', 195);
    $pdf->text(350, $y + 12, 'Valid until: ' . (($quote['valid_until'] ?? '') ?: 'To be confirmed'), 9, 'F1', $muted, 'right', 195);

    $y += 32;
    $pdf->text(50, $y, 'Prepared for', 10, 'F2', $navy);
    $preparedName = ($customer['name'] ?? '') ?: ($quote['contact_name'] ?? '');
    $preparedCompany = ($customer['company'] ?? '') ?: ($quote['company'] ?? '');
    $preparedEmail = ($customer['email'] ?? '') ?: ($quote['contact_email'] ?? '');
    $preparedPhone = ($customer['phone'] ?? '') ?: ($quote['contact_phone'] ?? '');
    $pdf->text(50, $y + 14, (string) $preparedName, 9, 'F1', $dark);
    $pdf->text(50, $y + 26, (string) $preparedCompany, 9, 'F1', $dark);
    $pdf->text(50, $y + 38, (string) $preparedEmail, 9, 'F1', $dark);
    $pdf->text(50, $y + 50, (string) $preparedPhone, 9, 'F1', $dark);

    $pdf->text(300, $y, 'Shipment', 10, 'F2', $navy);
    $serviceLine = ($quote['service_option'] ?? '') === 'collect'
        ? 'Collection: ' . (($quote['collection_city'] ?? '') ?: 'customer address')
        : 'Deliver to Johannesburg warehouse';
    $pdf->text(300, $y + 14, $serviceLine, 9, 'F1', $dark, 'left', 245);
    $pdf->text(300, $y + 26, 'Destination: ' . ($quote['destination'] ?? ''), 9, 'F1', $dark, 'left', 245);
    $shipmentSummary = ($quote['shipment_type'] ?? '') === 'bulk'
        ? ($quote['tons'] ?? '') . ' t bulk'
        : ($quote['qty'] ?? '') . ' pcs parcel';
    $pdf->text(300, $y + 38, $shipmentSummary, 9, 'F1', $dark, 'left', 245);

    // Table
    $y += 78;
    $pdf->fillRect(50, $y, $tableWidth, 22, '#eef4fb');
    $pdf->text(56, $y + 7, 'DESCRIPTION', 8, 'F2', $navy);
    $pdf->text(330, $y + 7, 'QTY', 8, 'F2', $navy, 'right', 40);
    $pdf->text(380, $y + 7, 'UNIT', 8, 'F2', $navy, 'right', 70);
    $pdf->text(460, $y + 7, 'AMOUNT', 8, 'F2', $navy, 'right', 85);
    $y += 22;

    foreach ($lines as $line) {
        $description = (string) ($line['description'] ?? '');
        $wrapped = $pdf->wrapText($description, 'F1', 8.5, 260);
        $rowHeight = max(20.0, count($wrapped) * 8.5 * 1.2 + 10);
        if ($y + $rowHeight > 700) {
            $pdf->addPage();
            $y = 50.0;
        }
        foreach ($wrapped as $i => $part) {
            $pdf->text(56, $y + 5 + $i * 8.5 * 1.2, $part, 8.5, 'F1', $dark);
        }
        $pdf->text(330, $y + 5, (string) ($line['qty'] ?? ''), 8.5, 'F1', $dark, 'right', 40);
        $pdf->text(380, $y + 5, money($line['unitPrice'] ?? 0), 8.5, 'F1', $dark, 'right', 70);
        $pdf->text(460, $y + 5, money($line['amount'] ?? 0), 8.5, 'F1', $dark, 'right', 85);
        $pdf->line(50, $y + $rowHeight, 50 + $tableWidth, $y + $rowHeight, '#e3e9f2', 0.5);
        $y += $rowHeight;
    }

    // Total
    $y += 10;
    $pdf->fillRect(300, $y, $tableWidth - 250, 30, $navy);
    $pdf->text(310, $y + 9, 'TOTAL (excl. VAT)', 11, 'F2', '#ffffff');
    $pdf->text(410, $y + 9, money($subtotal), 11, 'F2', '#ffffff', 'right', 130);
    $y += 48;

    $finePrint = 'Indicative quotation. VAT, import duties and customs charges are excluded unless stated. '
        . 'Final charges are confirmed by SAPROLO after review of the shipment and documents.';
    if ($y > 740) {
        $pdf->addPage();
        $y = 50.0;
    }
    $y = $pdf->paragraph(50, $y, $finePrint, 8, 'F1', $muted, $tableWidth);

    if (!empty($quote['admin_notes'])) {
        $y += 8;
        if ($y > 740) {
            $pdf->addPage();
            $y = 50.0;
        }
        $pdf->text(50, $y, 'Notes', 8.5, 'F2', $navy);
        $y += 12;
        $y = $pdf->paragraph(50, $y, (string) $quote['admin_notes'], 8, 'F1', $muted, $tableWidth);
    }
    if ($acceptUrl) {
        $y += 8;
        if ($y > 740) {
            $pdf->addPage();
            $y = 50.0;
        }
        $pdf->text(50, $y, 'Accept or decline online', 8.5, 'F2', $navy);
        $y += 12;
        $pdf->paragraph(50, $y, (string) $acceptUrl, 8, 'F1', $muted, $tableWidth);
    }

    $footer = trim(implode(' · ', array_filter([
        (string) ($company['name'] ?? ''),
        (string) ($company['warehouseAddress'] ?? ''),
        (string) ($company['email'] ?? ''),
    ])));
    $pdf->text(50, 780, $footer, 7, 'F1', '#9fb3d6', 'center', $tableWidth);

    return $pdf->output();
}
