<?php

declare(strict_types=1);

// POST api/send_result.php  — nhận kết quả bài làm (JSON) và gửi Gmail cho phụ huynh.
// Người gửi / người nhận lấy từ config/mail.php, KHÔNG lấy từ request (tránh bị lợi dụng gửi spam).

require __DIR__ . '/lib/SmtpMailer.php';
require __DIR__ . '/lib/ResultMail.php';

const MAX_BODY_BYTES = 120_000;
const GLOBAL_DAILY_CAP = 60;

date_default_timezone_set('Asia/Ho_Chi_Minh');

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');

function respond(int $status, array $body): never
{
    http_response_code($status);
    echo json_encode($body, JSON_UNESCAPED_UNICODE);
    exit;
}

/** @return array<string,mixed> */
function loadConfig(): array
{
    $file = dirname(__DIR__) . '/config/mail.php';
    if (!is_file($file)) {
        respond(503, ['ok' => false, 'error' => 'Chưa cấu hình gửi mail (config/mail.php).']);
    }
    $config = require $file;
    if (!is_array($config) || empty($config['enabled'])) {
        respond(503, ['ok' => false, 'error' => 'Tính năng gửi mail đang tắt.']);
    }
    // Mật khẩu ưu tiên lấy từ biến môi trường để không phải lưu trong file.
    $envPassword = getenv('GMAIL_APP_PASSWORD');
    if (is_string($envPassword) && $envPassword !== '') {
        $config['app_password'] = $envPassword;
    }
    return $config;
}

/** @param array<string,mixed> $config */
function validateConfig(array $config): void
{
    $emails = array_merge([(string) ($config['username'] ?? '')], (array) ($config['to'] ?? []));
    foreach ($emails as $email) {
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            respond(500, ['ok' => false, 'error' => 'Email trong cấu hình không hợp lệ.']);
        }
    }
    if (trim((string) ($config['app_password'] ?? '')) === '') {
        respond(500, ['ok' => false, 'error' => 'Chưa nhập App Password Gmail trong cấu hình.']);
    }
}

/** Reject cross-site posts: Origin (if sent) must match this host. */
function checkSameOrigin(): void
{
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    if ($origin === '') {
        return;
    }
    $originHost = parse_url($origin, PHP_URL_HOST) . (parse_url($origin, PHP_URL_PORT) ? ':' . parse_url($origin, PHP_URL_PORT) : '');
    if (strcasecmp($originHost, (string) ($_SERVER['HTTP_HOST'] ?? '')) !== 0) {
        respond(403, ['ok' => false, 'error' => 'Không được phép.']);
    }
}

/** File-based sliding-window rate limit for one bucket (per IP, or 'global'). */
function checkRateLimit(string $bucket, int $max, int $windowSeconds): void
{
    $file = sys_get_temp_dir() . '/hoctap_mail_' . hash('sha256', $bucket . '|' . $windowSeconds) . '.json';
    $now = time();
    $handle = fopen($file, 'c+');
    if ($handle === false) {
        return; // Cannot track: do not block the kid's result.
    }
    try {
        if (!flock($handle, LOCK_EX)) {
            return;
        }
        $stamps = json_decode((string) stream_get_contents($handle), true);
        $recent = array_values(array_filter(is_array($stamps) ? $stamps : [], static fn ($t): bool => is_int($t) && $t > $now - $windowSeconds));
        if (count($recent) >= $max) {
            flock($handle, LOCK_UN);
            fclose($handle);
            respond(429, ['ok' => false, 'error' => 'Gửi quá nhiều email, thử lại sau.']);
        }
        $recent[] = $now;
        ftruncate($handle, 0);
        rewind($handle);
        fwrite($handle, json_encode($recent));
    } finally {
        flock($handle, LOCK_UN);
        fclose($handle);
    }
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Allow: POST');
    respond(405, ['ok' => false, 'error' => 'Chỉ hỗ trợ POST.']);
}
if (stripos((string) ($_SERVER['CONTENT_TYPE'] ?? ''), 'application/json') !== 0) {
    respond(415, ['ok' => false, 'error' => 'Cần gửi JSON.']);
}
checkSameOrigin();

$config = loadConfig();
validateConfig($config);

$body = file_get_contents('php://input', false, null, 0, MAX_BODY_BYTES + 1);
if ($body === false || strlen($body) > MAX_BODY_BYTES) {
    respond(413, ['ok' => false, 'error' => 'Dữ liệu quá lớn.']);
}

try {
    $payload = json_decode($body, true, 16, JSON_THROW_ON_ERROR);
    $mail = ResultMail::fromPayload($payload);
} catch (JsonException | InvalidArgumentException $e) {
    respond(400, ['ok' => false, 'error' => $e instanceof InvalidArgumentException ? $e->getMessage() : 'JSON không hợp lệ.']);
} catch (Throwable $e) {
    error_log('send_result bad payload: ' . $e->getMessage());
    respond(400, ['ok' => false, 'error' => 'Dữ liệu không hợp lệ.']);
}

// "key" chỉ chặn người lạ gọi bừa (giống config.json công khai), không phải bí mật thật.
$sharedKey = (string) ($config['shared_key'] ?? '');
if ($sharedKey !== '' && !hash_equals($sharedKey, (string) ($payload['key'] ?? ''))) {
    respond(403, ['ok' => false, 'error' => 'Sai key.']);
}

checkRateLimit('ip:' . (string) ($_SERVER['REMOTE_ADDR'] ?? 'unknown'), (int) ($config['max_mails_per_hour'] ?? 20), 3600);
checkRateLimit('global', GLOBAL_DAILY_CAP, 86400);

try {
    $mailer = new SmtpMailer(
        (string) ($config['smtp_host'] ?? 'smtp.gmail.com'),
        (int) ($config['smtp_port'] ?? 465),
        (string) $config['username'],
        str_replace(' ', '', (string) $config['app_password']),
    );
    $mailer->send(
        (string) $config['username'],
        (string) ($config['from_name'] ?? 'Bé Học Giỏi'),
        array_values(array_map('strval', (array) $config['to'])),
        $mail->subject((string) ($config['subject_prefix'] ?? '[Bé Học Giỏi]')),
        $mail->text(),
        $mail->html(),
    );
} catch (Throwable $e) {
    // Detail goes to the server log only; the browser gets a generic message.
    error_log('send_result failed: ' . $e->getMessage());
    respond(502, ['ok' => false, 'error' => 'Gửi email thất bại, bố mẹ kiểm tra cấu hình mail trên máy chủ.']);
}

respond(200, ['ok' => true]);
