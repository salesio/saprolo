<?php
declare(strict_types=1);

if (!defined('SAPROLO_APP')) {
    http_response_code(403);
    exit;
}

function mail_log(string $message): void
{
    $dir = rtrim((string) config_get('data_dir', sys_get_temp_dir()), '/\\');
    if (!is_dir($dir)) {
        @mkdir($dir, 0755, true);
    }
    $line = '[' . gmdate('Y-m-d H:i:s') . '] ' . $message . "\n";
    @file_put_contents($dir . '/mail.log', $line, FILE_APPEND | LOCK_EX);
    error_log('[mail] ' . $message);
}

function parse_mail_address(string $value): array
{
    $value = trim(str_replace(["\r", "\n"], '', $value));
    if (preg_match('/^\s*(.*?)\s*<([^>]+)>\s*$/', $value, $m)) {
        return [$m[2], trim($m[1], " \t\"'")];
    }
    return [$value, ''];
}

function encode_mime_header(string $value): string
{
    $value = str_replace(["\r", "\n"], '', $value);
    if (preg_match('/^[\x20-\x7E]*$/', $value)) {
        return $value;
    }
    return '=?UTF-8?B?' . base64_encode($value) . '?=';
}

function format_mail_address(string $email, string $name): string
{
    $email = str_replace(["\r", "\n"], '', trim($email));
    $name = str_replace(["\r", "\n"], '', trim($name));
    if ($name === '') {
        return $email;
    }
    if (preg_match('/^[\x20-\x7E]*$/', $name)) {
        return '"' . addcslashes($name, '"\\') . '" <' . $email . '>';
    }
    return encode_mime_header($name) . ' <' . $email . '>';
}

function smtp_read($socket): string
{
    $response = '';
    while (($line = fgets($socket, 515)) !== false) {
        $response .= $line;
        if (strlen($line) < 4 || $line[3] === ' ') {
            break;
        }
    }
    if ($response === '') {
        $meta = stream_get_meta_data($socket);
        throw new RuntimeException('SMTP connection closed' . (!empty($meta['timed_out']) ? ' (timeout)' : '') . '.');
    }
    return $response;
}

function smtp_expect($socket, string $command, array $expectedCodes): string
{
    if ($command !== '') {
        if (@fwrite($socket, $command . "\r\n") === false) {
            throw new RuntimeException('Unable to write to SMTP server.');
        }
    }
    $response = smtp_read($socket);
    $code = (int) substr(trim($response), 0, 3);
    if (!in_array($code, $expectedCodes, true)) {
        throw new RuntimeException('SMTP error: ' . trim(str_replace(["\r", "\n"], ' ', $response)));
    }
    return $response;
}

function smtp_send(string $to, string $subject, string $text, ?string $replyTo, array $attachments): void
{
    $smtp = config_get('smtp', []);
    $host = trim((string) ($smtp['host'] ?? ''));
    if ($host === '') {
        $reason = 'SMTP not configured; printed to server log.';
        mail_log("To: {$to}\nSubject: {$subject}\n{$text}" . ($attachments ? "\nAttachments: " . implode(', ', array_column($attachments, 'filename')) : ''));
        return;
    }
    $port = (int) ($smtp['port'] ?? 587);
    $secure = strtolower((string) ($smtp['secure'] ?? 'tls'));
    $timeout = (int) ($smtp['timeout'] ?? 15);
    $username = (string) ($smtp['user'] ?? '');
    $password = (string) ($smtp['pass'] ?? '');
    $fromHeader = (string) ($smtp['from'] ?? config_get('mail.from', ''));
    if ($fromHeader === '') {
        $company = get_setting('company');
        $fromHeader = 'SAPROLO <' . (string) ($company['email'] ?? 'info@saprolo.co.za') . '>';
    }
    [$fromEmail, $fromName] = parse_mail_address($fromHeader);
    [$toEmail, $toName] = parse_mail_address($to);
    if (!email_ok($toEmail)) {
        throw new RuntimeException('Invalid recipient email address.');
    }

    $remote = ($secure === 'ssl' ? 'ssl://' : 'tcp://') . $host . ':' . $port;
    $context = stream_context_create([
        'ssl' => [
            'SNI_enabled' => true,
            'peer_name' => $host,
            'verify_peer' => true,
            'verify_peer_name' => true,
        ],
    ]);
    $errno = 0;
    $errstr = '';
    $socket = @stream_socket_client($remote, $errno, $errstr, $timeout, STREAM_CLIENT_CONNECT, $context);
    if (!$socket) {
        throw new RuntimeException("SMTP connection failed: {$errstr} ({$errno})");
    }
    stream_set_timeout($socket, $timeout);

    try {
        smtp_expect($socket, '', [220]);
        $ehloHost = gethostname() ?: 'localhost';
        smtp_expect($socket, 'EHLO ' . $ehloHost, [250]);
        if ($secure === 'tls') {
            smtp_expect($socket, 'STARTTLS', [220]);
            if (!@stream_socket_enable_crypto($socket, true, STREAM_CRYPTO_METHOD_TLS_CLIENT)) {
                throw new RuntimeException('Unable to start TLS with SMTP server.');
            }
            smtp_expect($socket, 'EHLO ' . $ehloHost, [250]);
        }
        if ($username !== '') {
            smtp_expect($socket, 'AUTH LOGIN', [334]);
            smtp_expect($socket, base64_encode($username), [334]);
            smtp_expect($socket, base64_encode($password), [235]);
        }
        $body = build_mime_message($fromEmail, $fromName, $toEmail, $toName, $subject, $text, $replyTo, $attachments);
        smtp_expect($socket, 'MAIL FROM:<' . $fromEmail . '>', [250]);
        smtp_expect($socket, 'RCPT TO:<' . $toEmail . '>', [250, 251]);
        smtp_expect($socket, 'DATA', [354]);
        $stuffed = preg_replace('/^\./m', '..', $body);
        if (@fwrite($socket, $stuffed . "\r\n.\r\n") === false) {
            throw new RuntimeException('Unable to send SMTP message body.');
        }
        smtp_expect($socket, '', [250]);
        @fwrite($socket, "QUIT\r\n");
    } finally {
        @fclose($socket);
    }
}

function build_mime_message(
    string $fromEmail,
    string $fromName,
    string $toEmail,
    string $toName,
    string $subject,
    string $text,
    ?string $replyTo,
    array $attachments
): string {
    $headers = [];
    $headers[] = 'Date: ' . date('r');
    $headers[] = 'From: ' . format_mail_address($fromEmail, $fromName);
    $headers[] = 'To: ' . format_mail_address($toEmail, $toName);
    $headers[] = 'Subject: ' . encode_mime_header($subject);
    if ($replyTo) {
        $headers[] = 'Reply-To: ' . str_replace(["\r", "\n"], '', $replyTo);
    }
    $headers[] = 'Message-ID: <' . bin2hex(random_bytes(12)) . '@' . ($fromEmail !== '' && str_contains($fromEmail, '@') ? substr($fromEmail, strpos($fromEmail, '@') + 1) : 'saprolo.co.za') . '>';
    $headers[] = 'MIME-Version: 1.0';

    if (!$attachments) {
        $headers[] = 'Content-Type: text/plain; charset=UTF-8';
        $headers[] = 'Content-Transfer-Encoding: base64';
        return implode("\r\n", $headers) . "\r\n\r\n" . chunk_split(base64_encode($text));
    }

    $boundary = '=_saprolo_' . bin2hex(random_bytes(12));
    $headers[] = 'Content-Type: multipart/mixed; boundary="' . $boundary . '"';
    $parts = [];
    $parts[] = '--' . $boundary;
    $parts[] = 'Content-Type: text/plain; charset=UTF-8';
    $parts[] = 'Content-Transfer-Encoding: base64';
    $parts[] = '';
    $parts[] = chunk_split(base64_encode($text));
    foreach ($attachments as $attachment) {
        $filename = str_replace(["\r", "\n", '"'], '', (string) ($attachment['filename'] ?? 'attachment.bin'));
        $content = (string) ($attachment['content'] ?? '');
        $mime = 'application/octet-stream';
        if (str_ends_with(strtolower($filename), '.pdf')) {
            $mime = 'application/pdf';
        }
        $parts[] = '--' . $boundary;
        $parts[] = 'Content-Type: ' . $mime . '; name="' . $filename . '"';
        $parts[] = 'Content-Disposition: attachment; filename="' . $filename . '"';
        $parts[] = 'Content-Transfer-Encoding: base64';
        $parts[] = '';
        $parts[] = chunk_split(base64_encode($content));
    }
    $parts[] = '--' . $boundary . '--';
    return implode("\r\n", $headers) . "\r\n\r\n" . implode("\r\n", $parts) . "\r\n";
}

function send_mail(array $message): array
{
    $to = (string) ($message['to'] ?? '');
    $subject = (string) ($message['subject'] ?? '');
    $text = (string) ($message['text'] ?? '');
    $replyTo = isset($message['replyTo']) ? (string) $message['replyTo'] : null;
    $attachments = $message['attachments'] ?? [];
    $smtp = config_get('smtp', []);
    if (trim((string) ($smtp['host'] ?? '')) === '') {
        smtp_send($to, $subject, $text, $replyTo, $attachments);
        return ['queued' => false, 'reason' => 'SMTP not configured; printed to server log.'];
    }
    try {
        smtp_send($to, $subject, $text, $replyTo, $attachments);
        return ['queued' => true];
    } catch (Throwable $e) {
        $fallback = (bool) ($smtp['fallback_to_mail'] ?? false);
        if ($fallback) {
            $fromHeader = (string) ($smtp['from'] ?? config_get('mail.from', ''));
            if ($fromHeader === '') {
                $company = get_setting('company');
                $fromHeader = 'SAPROLO <' . (string) ($company['email'] ?? 'info@saprolo.co.za') . '>';
            }
            $headers = ['From: ' . $fromHeader, 'Content-Type: text/plain; charset=UTF-8'];
            if ($replyTo) {
                $headers[] = 'Reply-To: ' . str_replace(["\r", "\n"], '', $replyTo);
            }
            if (@mail($to, $subject, $text, implode("\r\n", $headers))) {
                mail_log("SMTP failed ({$e->getMessage()}); sent via PHP mail() to {$to}");
                return ['queued' => true];
            }
        }
        throw new RuntimeException($e->getMessage());
    }
}
