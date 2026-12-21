<?php
declare(strict_types=1);

if (!defined('SAPROLO_APP')) {
    http_response_code(403);
    exit;
}

function build_notification_message(string $template, array $context): array
{
    $company = get_setting('company');
    $quote = $context['quote'];
    $status = $context['status'] ?? null;
    $note = $context['note'] ?? null;
    $extra = $context['extra'] ?? [];

    $statusEntry = null;
    if ($status) {
        foreach (get_setting('statuses') as $entry) {
            if (($entry['key'] ?? '') === $status) {
                $statusEntry = $entry;
                break;
            }
        }
    }
    $label = $statusEntry['label'] ?? ($status ?: '');
    $customerMessage = $statusEntry['customer'] ?? '';
    $greeting = 'Hi ' . (($quote['contact_name'] ?? '') ?: 'there') . ',';
    $signature = "\n\nSAPROLO Procurement & Logistics\n" . ($company['phone'] ?? '') . ' · ' . ($company['email'] ?? '');

    switch ($template) {
        case 'request_received':
            $estimateLine = !empty($extra['estimate'])
                ? 'Indicative estimate: ' . money($extra['estimate']) . " (subject to confirmation)\n"
                : '';
            return [
                'subject' => 'SAPROLO request received: ' . $quote['reference'],
                'text' => $greeting . "\n\nThank you for your request. We received it and will review it shortly.\n\nService: "
                    . (($quote['service_option'] ?? '') === 'collect' ? 'Collection from your address' : 'Delivery to the SAPROLO warehouse')
                    . "\nRoute: " . ($quote['destination'] ?? '') . "\n" . $estimateLine
                    . "\nReference: " . $quote['reference'] . $signature,
            ];
        case 'quote_sent':
            return [
                'subject' => 'SAPROLO quotation ' . $quote['reference'],
                'text' => $greeting . "\n\nPlease find your SAPROLO quotation attached.\n\nTotal: " . money($extra['total'] ?? 0)
                    . " (excl. VAT and duties)\nValid until: " . (($extra['validUntil'] ?? '') ?: 'to be confirmed')
                    . "\n\nAccept or decline online:\n" . ($extra['acceptUrl'] ?? '') . $signature,
            ];
        case 'milestone':
            return [
                'subject' => 'SAPROLO update for ' . $quote['reference'] . ': ' . $label,
                'text' => $greeting . "\n\n" . ($customerMessage ?: $label)
                    . ($note ? "\n" . $note . "\n" : '') . "\nReference: " . $quote['reference'] . $signature,
            ];
        case 'customer_accepted':
            return [
                'subject' => 'SAPROLO quotation accepted: ' . $quote['reference'],
                'text' => $greeting . "\n\nThank you – we received your acceptance of quotation " . $quote['reference']
                    . '. Our team will contact you to confirm the next steps.' . $signature,
            ];
        case 'customer_declined':
            return [
                'subject' => 'SAPROLO quotation response: ' . $quote['reference'],
                'text' => $greeting . "\n\nThank you for your response on quotation " . $quote['reference']
                    . '. Our team will contact you if anything can be adjusted.' . $signature,
            ];
        case 'admin_message':
        default:
            return [
                'subject' => 'SAPROLO update for ' . $quote['reference'] . ($label ? ': ' . $label : ''),
                'text' => $greeting . "\n\n" . (($customerMessage ?: $note) ?: 'There is an update on your request.') . "\n"
                    . (!empty($extra['quotedAmount']) ? 'Quoted amount: ' . money($extra['quotedAmount']) . "\n" : '')
                    . ($note ? "\n" . $note . "\n" : '') . "\nReference: " . $quote['reference'] . $signature,
            ];
    }
}

// Builds, sends and records a customer notification. Never throws: a failed
// email should not roll back the operational action that triggered it.
function notify_customer(array $args): ?array
{
    $quote = $args['quote'] ?? null;
    if (!$quote || empty($quote['contact_email'])) {
        return null;
    }
    $template = (string) ($args['template'] ?? 'admin_message');
    $extra = $args['extra'] ?? [];
    $attachments = $args['attachments'] ?? [];
    if (!empty($args['subject']) && !empty($args['text'])) {
        $built = ['subject' => $args['subject'], 'text' => $args['text']];
    } else {
        $built = build_notification_message($template, [
            'quote' => $quote,
            'status' => $args['status'] ?? null,
            'note' => $args['note'] ?? null,
            'extra' => $extra,
        ]);
    }
    $id = db_insert(
        "INSERT INTO notifications (quote_id, channel, template, recipient, subject, body, status)
         VALUES (?, 'email', ?, ?, ?, ?, 'queued')",
        [
            isset($quote['id']) ? (int) $quote['id'] : null,
            $template,
            $quote['contact_email'],
            $built['subject'],
            $built['text'],
        ]
    );
    try {
        $result = send_mail([
            'to' => $quote['contact_email'],
            'subject' => $built['subject'],
            'text' => $built['text'],
            'attachments' => $attachments,
        ]);
        $statusValue = !empty($result['queued']) ? 'sent' : 'logged';
        db_run(
            "UPDATE notifications SET status = ?, error = ?,
               sent_at = CASE WHEN ? = 'sent' THEN CURRENT_TIMESTAMP ELSE sent_at END WHERE id = ?",
            [$statusValue, $result['reason'] ?? null, $statusValue, $id]
        );
        return ['id' => $id, 'queued' => (bool) ($result['queued'] ?? false), 'reason' => $result['reason'] ?? null];
    } catch (Throwable $e) {
        $message = substr($e->getMessage(), 0, 500);
        db_run('UPDATE notifications SET status = \'failed\', error = ? WHERE id = ?', [$message, $id]);
        return ['id' => $id, 'queued' => false, 'error' => $message];
    }
}

function resend_notification(int $id): array
{
    $row = db_get('SELECT * FROM notifications WHERE id = ?', [$id]);
    if (!$row) {
        throw new ApiError('Notification not found.', 404);
    }
    $result = send_mail([
        'to' => $row['recipient'],
        'subject' => $row['subject'],
        'text' => $row['body'],
    ]);
    $status = !empty($result['queued']) ? 'sent' : 'logged';
    db_run(
        "UPDATE notifications SET status = ?, error = ?,
           sent_at = CASE WHEN ? = 'sent' THEN CURRENT_TIMESTAMP ELSE sent_at END WHERE id = ?",
        [$status, $result['reason'] ?? null, $status, $id]
    );
    return ['status' => $status, 'reason' => $result['reason'] ?? null];
}
