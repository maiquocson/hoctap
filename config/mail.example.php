<?php

// Copy file này thành config/mail.php rồi điền thông tin.
// File config/mail.php KHÔNG được đưa lên git (đã có trong .gitignore).
//
// Cách lấy App Password Gmail (bắt buộc, KHÔNG dùng mật khẩu Gmail thường):
//   1. Bật Xác minh 2 bước: https://myaccount.google.com/security
//   2. Tạo mật khẩu ứng dụng: https://myaccount.google.com/apppasswords  -> được 16 ký tự
//   3. Dán vào 'app_password' bên dưới, HOẶC đặt biến môi trường GMAIL_APP_PASSWORD (ưu tiên).

return [
    // true = gửi mail mỗi khi bé nộp bài; false = tắt
    'enabled' => true,

    // Người gửi: tài khoản Gmail dùng để gửi
    'username' => 'nguoigui@gmail.com',
    'app_password' => '',            // 16 ký tự App Password (có thể để trống nếu dùng biến môi trường)
    'from_name' => 'Bé Học Giỏi',

    // Người nhận: một hoặc nhiều email
    'to' => [
        'bo.me@gmail.com',
    ],

    'subject_prefix' => '[Bé Học Giỏi]',
    'max_mails_per_hour' => 20,
    // Giống "key" trong config.json của app (để trống = không kiểm tra)
    'shared_key' => '',

    // Thường không cần đổi
    'smtp_host' => 'smtp.gmail.com',
    'smtp_port' => 465,
];
