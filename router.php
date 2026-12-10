<?php

declare(strict_types=1);

// Router cho PHP built-in server:  php -S 0.0.0.0:8080 router.php
// ALLOWLIST: chỉ phục vụ đúng các file của app; mọi thứ khác (config/, api/lib/, tools/, .git, file .bak...) -> 404.

const PUBLIC_FILES = ['/index.html', '/sw.js', '/manifest.webmanifest', '/config.json'];
const PUBLIC_DIRS = ['/css/' => ['css'], '/js/' => ['js'], '/icons/' => ['svg', 'png'], '/data/' => ['json']];
const MIME = [
    'html' => 'text/html; charset=utf-8', 'js' => 'text/javascript; charset=utf-8', 'css' => 'text/css; charset=utf-8',
    'json' => 'application/json; charset=utf-8', 'webmanifest' => 'application/manifest+json', 'svg' => 'image/svg+xml',
    'png' => 'image/png',
];

function notFound(): bool
{
    http_response_code(404);
    header('Content-Type: text/plain; charset=utf-8');
    echo 'Not found';
    return true;
}

function isAllowed(string $path): bool
{
    if (in_array($path, PUBLIC_FILES, true)) {
        return true;
    }
    $ext = strtolower(pathinfo($path, PATHINFO_EXTENSION));
    foreach (PUBLIC_DIRS as $dir => $extensions) {
        if (str_starts_with($path, $dir) && in_array($ext, $extensions, true)) {
            return true;
        }
    }
    return false;
}

$path = rawurldecode((string) parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH));
if ($path === '/' || $path === '') {
    $path = '/index.html';
}

if ($path === '/api/send_result.php') {
    require __DIR__ . '/api/send_result.php';
    return true;
}

// Exact, case-sensitive match only; reject anything with dot segments, backslashes, NUL or doubled slashes.
if (!preg_match('#^(/[A-Za-z0-9_-][A-Za-z0-9._-]*)+$#', $path) || str_contains($path, '..') || !isAllowed($path)) {
    return notFound();
}

$root = realpath(__DIR__);
$file = realpath(__DIR__ . $path);
// realpath() on Windows is case-insensitive: compare the resolved path exactly to defeat "/Config/x" style tricks.
if ($file === false || !is_file($file) || str_replace('\\', '/', $file) !== str_replace('\\', '/', $root . $path)) {
    return notFound();
}

$ext = strtolower(pathinfo($file, PATHINFO_EXTENSION));
header('Content-Type: ' . (MIME[$ext] ?? 'application/octet-stream'));
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-cache');
readfile($file);
return true;
