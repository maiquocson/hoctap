/**
 * Google Apps Script — gửi kết quả làm bài qua Gmail.
 * Chạy được với mọi nơi host app (GitHub Pages, Netlify, Cloudflare Pages, Vercel).
 *
 * CÀI ĐẶT (làm 1 lần, xem chi tiết trong README.md):
 *   1. Mở https://script.google.com bằng tài khoản Gmail sẽ dùng để GỬI -> New project.
 *   2. Dán toàn bộ file này vào Code.gs, sửa phần CONFIG bên dưới, bấm Save.
 *   3. Deploy -> New deployment -> loại "Web app":
 *        Execute as: Me      Who has access: Anyone
 *      -> Authorize -> copy "Web app URL" (dạng https://script.google.com/macros/s/.../exec)
 *   4. Mở config.json của app: "provider": "apps-script", "endpoint": "<URL vừa copy>",
 *      "key": "<giống SHARED_KEY bên dưới>".
 *
 * Người GỬI = tài khoản Google đã deploy script. Người NHẬN = CONFIG.TO.
 * Trình duyệt KHÔNG thể đổi người nhận.
 *
 * CHI PHÍ: miễn phí. Hạn mức Gmail thường ~100 người nhận/ngày
 * (mỗi lần nộp bài = 1 email x số người nhận). Google Workspace ~1.500/ngày.
 * Sau khi SỬA code: Deploy -> Manage deployments -> Edit -> Version: New version (URL giữ nguyên).
 */
const CONFIG = {
  TO: ['bo.me@gmail.com'],          // người nhận (1 hoặc nhiều email)
  CC: [],                           // tuỳ chọn
  SENDER_NAME: 'Bé Học Giỏi',       // tên hiển thị người gửi
  SUBJECT_PREFIX: '[Bé Học Giỏi]',
  // "key" chỉ để chặn người lạ gọi bừa, KHÔNG phải bí mật thật (nó nằm công khai trong config.json).
  SHARED_KEY: 'doi-chuoi-nay-thanh-bi-mat', // BẮT BUỘC đổi; phải giống "key" trong config.json của app
  MAX_MAILS_PER_HOUR: 20,           // chống gửi dồn dập
  MAX_MAILS_PER_DAY: 60,            // giữ dưới hạn mức ~100 người nhận/ngày của Gmail thường
  TIMEZONE: 'Asia/Ho_Chi_Minh',
};

const LIMITS = { MAX_ITEMS: 50, MAX_TEXT: 600, MAX_SHORT: 120, MAX_BODY: 120000 };
const PLACEHOLDER_KEY = 'doi-chuoi-nay-thanh-bi-mat';
const LETTERS = ['A', 'B', 'C', 'D'];

function doPost(e) {
  try {
    const raw = e && e.postData && e.postData.contents;
    if (!raw || raw.length > LIMITS.MAX_BODY) return reply_(false, 'Dữ liệu không hợp lệ.');
    const payload = JSON.parse(raw);
    if (!CONFIG.SHARED_KEY || CONFIG.SHARED_KEY === PLACEHOLDER_KEY) return reply_(false, 'Chưa đổi SHARED_KEY trong script.');
    if (payload.key !== CONFIG.SHARED_KEY) return reply_(false, 'Sai key.');
    const data = clean_(payload);
    if (!checkRateLimit_()) return reply_(false, 'Gửi quá nhiều email trong 1 giờ, thử lại sau.');
    MailApp.sendEmail({
      to: CONFIG.TO.join(','),
      cc: CONFIG.CC.join(','),
      name: CONFIG.SENDER_NAME,
      subject: `${CONFIG.SUBJECT_PREFIX} ${data.student} đạt ${data.score10} điểm – ${data.subject} ${data.grade} – ${data.testName}`.slice(0, 200),
      body: renderText_(data),
      htmlBody: renderHtml_(data),
    });
    return reply_(true);
  } catch (err) {
    console.error(err);
    return reply_(false, err && err.userMessage ? err.userMessage : 'Lỗi khi gửi email.');
  }
}

/** Mở URL web app bằng trình duyệt để kiểm tra đã deploy đúng chưa. */
function doGet() {
  return reply_(true, 'Script gửi mail đang hoạt động.');
}

/** Chạy hàm này trong trình soạn thảo để thử gửi 1 email mẫu (và cấp quyền lần đầu). */
function testSend() {
  const sample = {
    key: CONFIG.SHARED_KEY, student: 'Bé thử', grade: 'Lớp 3', subject: 'Toán', semester: 'Học kỳ 1',
    lesson: 'Bài mẫu', testName: 'Đề 1',
    items: [{ q: '2 + 3 = ?', lesson: 'Bài mẫu', options: ['5', '6', '4', '7'], picked: 0, answer: 0 }],
  };
  const res = doPost({ postData: { contents: JSON.stringify(sample) } });
  console.log(res.getContent());
}

function reply_(ok, message) {
  return ContentService.createTextOutput(JSON.stringify(ok ? { ok: true, message } : { ok: false, error: message }))
    .setMimeType(ContentService.MimeType.JSON);
}

function userError_(message) {
  const err = new Error(message);
  err.userMessage = message;
  return err;
}

function str_(value, max) {
  if (typeof value !== 'string' && typeof value !== 'number') return '';
  return String(value).replace(/[\u0000-\u0009\u000B-\u001F\u007F-\u009F\u200B-\u200F\u2028-\u202E\u2066-\u2069]/g, '').trim().slice(0, max);
}

function isIndex_(v) {
  return Number.isInteger(v) && v >= 0 && v <= 3;
}

function clean_(p) {
  if (!Array.isArray(p.items) || p.items.length === 0 || p.items.length > LIMITS.MAX_ITEMS) {
    throw userError_('Danh sách câu hỏi không hợp lệ.');
  }
  const items = p.items.map((it) => {
    if (!it || !Array.isArray(it.options) || it.options.length !== 4 || !isIndex_(it.answer)) {
      throw userError_('Câu hỏi không hợp lệ.');
    }
    const picked = it.picked === null || it.picked === undefined ? null : it.picked;
    if (picked !== null && !isIndex_(picked)) throw userError_('Lựa chọn không hợp lệ.');
    return {
      q: str_(it.q, LIMITS.MAX_TEXT),
      lesson: str_(it.lesson, LIMITS.MAX_SHORT * 2),
      options: it.options.map((o) => str_(o, LIMITS.MAX_TEXT)),
      picked,
      answer: it.answer,
      ok: picked === it.answer,
    };
  });
  // Tính lại điểm ở server, không tin số điểm gửi lên.
  const correct = items.filter((i) => i.ok).length;
  return {
    student: str_(p.student, LIMITS.MAX_SHORT) || 'Con',
    grade: str_(p.grade, LIMITS.MAX_SHORT),
    subject: str_(p.subject, LIMITS.MAX_SHORT),
    semester: str_(p.semester, LIMITS.MAX_SHORT),
    lesson: str_(p.lesson, LIMITS.MAX_SHORT * 2),
    testName: str_(p.testName, LIMITS.MAX_SHORT),
    correct,
    total: items.length,
    score10: Math.round((correct / items.length) * 100) / 10,
    items,
  };
}

function checkRateLimit_() {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const props = PropertiesService.getScriptProperties();
    const now = Date.now();
    const stamps = JSON.parse(props.getProperty('sent') || '[]').filter((t) => t > now - 24 * 3600 * 1000);
    const lastHour = stamps.filter((t) => t > now - 3600 * 1000).length;
    if (lastHour >= CONFIG.MAX_MAILS_PER_HOUR || stamps.length >= CONFIG.MAX_MAILS_PER_DAY) return false;
    stamps.push(now);
    props.setProperty('sent', JSON.stringify(stamps));
    return true;
  } finally {
    lock.releaseLock();
  }
}

function esc_(v) {
  return String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function label_(item, idx) {
  return idx === null ? '(chưa làm)' : `${LETTERS[idx]}. ${item.options[idx]}`;
}

function now_() {
  return Utilities.formatDate(new Date(), CONFIG.TIMEZONE, 'dd/MM/yyyy HH:mm');
}

function renderText_(d) {
  const lines = [
    `KẾT QUẢ LÀM BÀI CỦA ${d.student}`,
    `Lớp: ${d.grade} | Môn: ${d.subject} | ${d.semester}`,
    `Bài: ${d.lesson} | ${d.testName}`,
    `Điểm: ${d.score10}/10 (đúng ${d.correct}/${d.total} câu)`,
    `Thời gian: ${now_()}`,
    '----------------------------------------',
  ];
  d.items.forEach((it, n) => {
    lines.push(`Câu ${n + 1} [${it.ok ? 'ĐÚNG' : 'SAI'}] ${it.q}`);
    lines.push(`   Con chọn: ${label_(it, it.picked)}`);
    if (!it.ok) lines.push(`   Đáp án đúng: ${label_(it, it.answer)}`);
  });
  return lines.join('\n');
}

function renderHtml_(d) {
  const color = d.score10 >= 8 ? '#1f9d55' : d.score10 >= 5 ? '#b25e09' : '#d64545';
  const td = 'padding:8px;border:1px solid #dde4f5';
  const rows = d.items.map((it, n) => {
    const status = it.ok ? '✅ Đúng' : it.picked === null ? '⚪ Chưa làm' : '❌ Sai';
    return `<tr style="background:${it.ok ? '#e6f7ee' : '#fdecec'}">`
      + `<td style="${td};text-align:center">${n + 1}</td>`
      + `<td style="${td}">${esc_(it.q).replace(/\n/g, '<br>')}${it.lesson ? `<br><small style="color:#5b6785">${esc_(it.lesson)}</small>` : ''}</td>`
      + `<td style="${td}">${esc_(label_(it, it.picked))}</td>`
      + `<td style="${td}">${esc_(label_(it, it.answer))}</td>`
      + `<td style="${td};white-space:nowrap">${status}</td></tr>`;
  }).join('');
  return `<div style="font-family:Arial,sans-serif;color:#1f2a44">`
    + `<h2 style="margin:0 0 8px">📚 Kết quả làm bài của ${esc_(d.student)}</h2>`
    + `<p>Lớp / Môn: <b>${esc_(d.grade)} – ${esc_(d.subject)} (${esc_(d.semester)})</b><br>`
    + `Bài: <b>${esc_(d.lesson)}</b><br>Đề: <b>${esc_(d.testName)}</b><br>Thời gian: ${esc_(now_())}</p>`
    + `<p style="font-size:22px">Điểm: <b style="color:${color}">${d.score10}/10</b> (đúng ${d.correct}/${d.total} câu)</p>`
    + `<table style="border-collapse:collapse;width:100%;font-size:14px">`
    + `<tr style="background:#4f7cff;color:#fff"><th style="padding:8px">#</th><th style="padding:8px;text-align:left">Câu hỏi</th>`
    + `<th style="padding:8px;text-align:left">Con chọn</th><th style="padding:8px;text-align:left">Đáp án đúng</th><th style="padding:8px">Kết quả</th></tr>`
    + rows + `</table><p style="color:#5b6785;font-size:12px">Email tự động từ ứng dụng Bé Học Giỏi.</p></div>`;
}
