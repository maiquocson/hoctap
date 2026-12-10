<?php

declare(strict_types=1);

/**
 * Minimal SMTP client (implicit TLS, AUTH LOGIN) for Gmail.
 * Gmail: smtp.gmail.com:465, username = Gmail address, password = 16-char App Password.
 */
final class SmtpMailer
{
    private const TIMEOUT_SECONDS = 20;

    /** @var resource|null */
    private $socket = null;

    public function __construct(
        private readonly string $host,
        private readonly int $port,
        private readonly string $username,
        private readonly string $password,
    ) {
    }

    /**
     * @param string[] $recipients
     * @throws RuntimeException on any SMTP failure
     */
    public function send(string $fromEmail, string $fromName, array $recipients, string $subject, string $textBody, string $htmlBody): void
    {
        if ($recipients === []) {
            throw new RuntimeException('Chưa cấu hình người nhận.');
        }
        $message = $this->buildMessage($fromEmail, $fromName, $recipients, $subject, $textBody, $htmlBody);

        $this->connect();
        try {
            $this->expect(220);
            $this->command('EHLO ' . $this->clientName(), 250);
            $this->command('AUTH LOGIN', 334);
            $this->command(base64_encode($this->username), 334);
            $this->command(base64_encode($this->password), 235, 'Sai tài khoản hoặc App Password Gmail.');
            $this->command('MAIL FROM:<' . $fromEmail . '>', 250);
            foreach ($recipients as $rcpt) {
                $this->command('RCPT TO:<' . $rcpt . '>', 250);
            }
            $this->command('DATA', 354);
            $this->write($this->dotStuff($message) . "\r\n.");
            $this->expect(250);
            // Message accepted: a failing QUIT must not turn into an error (client would retry -> duplicate mail).
            @fwrite($this->socket, "QUIT\r\n");
        } finally {
            $this->disconnect();
        }
    }

    private function connect(): void
    {
        $context = stream_context_create(['ssl' => ['verify_peer' => true, 'verify_peer_name' => true]]);
        $errno = 0;
        $errstr = '';
        $socket = @stream_socket_client(
            'ssl://' . $this->host . ':' . $this->port,
            $errno,
            $errstr,
            self::TIMEOUT_SECONDS,
            STREAM_CLIENT_CONNECT,
            $context,
        );
        if ($socket === false) {
            throw new RuntimeException("Không kết nối được máy chủ mail ({$errno}): {$errstr}");
        }
        stream_set_timeout($socket, self::TIMEOUT_SECONDS);
        $this->socket = $socket;
    }

    private function disconnect(): void
    {
        if (is_resource($this->socket)) {
            fclose($this->socket);
        }
        $this->socket = null;
    }

    private function command(string $line, int $expectedCode, ?string $friendlyError = null): string
    {
        $this->write($line);
        return $this->expect($expectedCode, $friendlyError);
    }

    private function write(string $data): void
    {
        $line = $data . "\r\n";
        if (fwrite($this->socket, $line) !== strlen($line)) {
            throw new RuntimeException('Lỗi khi gửi dữ liệu tới máy chủ mail.');
        }
    }

    /** Reads a (possibly multi-line) reply and checks its status code. */
    private function expect(int $expectedCode, ?string $friendlyError = null): string
    {
        $reply = '';
        while (($line = fgets($this->socket, 515)) !== false) {
            $reply .= $line;
            if (strlen($line) < 4 || $line[3] !== '-') {
                break;
            }
        }
        if ($reply === '' && (stream_get_meta_data($this->socket)['timed_out'] ?? false)) {
            throw new RuntimeException('Máy chủ mail không phản hồi (hết thời gian chờ).');
        }
        $code = (int) substr($reply, 0, 3);
        if ($code !== $expectedCode) {
            // Never include the raw reply in the user-facing message beyond the code.
            error_log('SMTP unexpected reply: ' . trim($reply));
            throw new RuntimeException($friendlyError ?? "Máy chủ mail từ chối (mã {$code}).");
        }
        return $reply;
    }

    private function clientName(): string
    {
        $host = gethostname();
        return ($host !== false && preg_match('/^[A-Za-z0-9.-]+$/', $host)) ? $host : 'localhost';
    }

    private function dotStuff(string $message): string
    {
        return preg_replace('/^\./m', '..', $message) ?? $message;
    }

    /** @param string[] $recipients */
    private function buildMessage(string $fromEmail, string $fromName, array $recipients, string $subject, string $textBody, string $htmlBody): string
    {
        $boundary = 'b_' . bin2hex(random_bytes(12));
        $domain = substr(strrchr($fromEmail, '@') ?: '@localhost', 1);
        $headers = [
            'Date: ' . date(DATE_RFC2822),
            'From: ' . $this->encodeHeader($fromName) . ' <' . $fromEmail . '>',
            'To: ' . implode(', ', $recipients),
            'Subject: ' . $this->encodeHeader($subject),
            'Message-ID: <' . bin2hex(random_bytes(16)) . '@' . $domain . '>',
            'MIME-Version: 1.0',
            'Content-Type: multipart/alternative; boundary="' . $boundary . '"',
        ];
        $part = static fn (string $type, string $body): string => "--{$boundary}\r\n"
            . "Content-Type: {$type}; charset=UTF-8\r\n"
            . "Content-Transfer-Encoding: base64\r\n\r\n"
            . rtrim(chunk_split(base64_encode($body), 76, "\r\n")) . "\r\n";

        return implode("\r\n", $headers) . "\r\n\r\n"
            . $part('text/plain', $textBody)
            . $part('text/html', $htmlBody)
            . "--{$boundary}--";
    }

    private function encodeHeader(string $value): string
    {
        $clean = mb_substr(str_replace(["\r", "\n"], ' ', $value), 0, 200);
        // Splits into several RFC 2047 encoded-words (<= 75 chars each) with folded lines.
        return mb_encode_mimeheader($clean, 'UTF-8', 'B', "\r\n");
    }
}
