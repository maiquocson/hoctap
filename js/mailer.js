// Gửi kết quả làm bài để phụ huynh nhận qua Gmail.
// Kênh gửi đọc từ config.json:
//   "provider": "apps-script" -> Google Apps Script (chạy với GitHub Pages / Netlify / Cloudflare / Vercel)
//   "provider": "php"         -> api/send_result.php (khi tự chạy server PHP)
//   "provider": "none"        -> không gửi
// Người gửi / người nhận nằm phía server (Apps Script hoặc config/mail.php), trình duyệt không đổi được.
const TIMEOUT_MS = 25000;
const PHP_ENDPOINT = 'api/send_result.php';
let configPromise = null;

function loadMailConfig() {
  if (!configPromise) {
    configPromise = fetch('config.json', { cache: 'no-cache' })
      .then((res) => {
        if (!res.ok) throw new Error(`config.json ${res.status}`);
        return res.json();
      })
      .then((cfg) => (cfg && cfg.mail) || { provider: 'none' })
      .catch(() => {
        configPromise = null;
        return { provider: 'none' };
      });
  }
  return configPromise;
}

function toPayload(result, meta, key) {
  return {
    key,
    student: meta.student,
    grade: meta.grade,
    subject: meta.subject,
    semester: meta.semester,
    lesson: meta.lesson,
    testName: meta.testName,
    finishedAt: new Date().toISOString(),
    items: result.items.map(({ question, picked }) => ({
      q: question.q,
      lesson: question.lessonTitle,
      options: question.options,
      picked,
      answer: question.answerIdx,
    })),
  };
}

function requestFor(mail, payload) {
  const body = JSON.stringify(payload);
  if (mail.provider === 'apps-script') {
    if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(mail.endpoint || '')) return null;
    // text/plain = "simple request": không bị CORS preflight, Apps Script đọc được body.
    return [mail.endpoint, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body, redirect: 'follow' }];
  }
  if (mail.provider === 'php') {
    return [PHP_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body }];
  }
  return null;
}

/** @returns {Promise<{ok: boolean, skipped?: boolean, error?: string}>} never rejects */
export async function sendResultMail(result, meta) {
  const mail = await loadMailConfig();
  const request = requestFor(mail, toPayload(result, meta, mail.key || ''));
  if (!request) return { ok: false, skipped: true };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const [url, init] = request;
    const res = await fetch(url, { ...init, signal: controller.signal });
    if (mail.provider === 'php' && (res.status === 404 || res.status === 503)) return { ok: false, skipped: true };
    const body = await res.json().catch(() => ({}));
    return res.ok && body.ok ? { ok: true } : { ok: false, error: body.error || `lỗi ${res.status}` };
  } catch {
    const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
    return { ok: false, error: offline ? 'đang mất mạng' : 'không kết nối được máy chủ gửi mail' };
  } finally {
    clearTimeout(timer);
  }
}
