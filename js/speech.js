// Đọc tiếng Anh bằng giọng có sẵn của máy (Web Speech API): không cần file âm thanh.
// Phần chọn giọng, cắt câu và hàng đợi tách khỏi trình duyệt để test được bằng Node.

/** Sách dùng tiếng Anh kiểu Anh nên ưu tiên en-GB, không có thì lấy giọng tiếng Anh khác. */
const PREFERRED_LANGS = ['en-gb', 'en-us'];
export const RATE_NORMAL = 0.9;
export const RATE_SLOW = 0.6;

/** Bị ngắt từ bên ngoài (có cuộc gọi, tab khác giành loa): coi như dừng, không phải lỗi. */
const INTERRUPTIONS = new Set(['interrupted', 'canceled']);

// Android ghi mã ngôn ngữ dạng "en_GB".
const langOf = (voice) => String(voice.lang).replace('_', '-').toLowerCase();

/** @returns giọng tiếng Anh hợp nhất, hoặc null nếu máy không có giọng tiếng Anh nào */
export function pickEnglishVoice(voices) {
  const allEnglish = voices.filter((v) => /^en\b/.test(langOf(v)));
  const local = allEnglish.filter((v) => v.localService !== false);
  const english = local.length ? local : allEnglish; // giọng trong máy chạy được cả khi mất mạng
  for (const lang of PREFERRED_LANGS) {
    const found = english.find((v) => langOf(v) === lang);
    if (found) return found;
  }
  return english[0] || null;
}

/** Chữ viết -> chữ để đọc: "apartment / flat" ngắt hơi ở giữa, "IT" đọc từng chữ cái chứ không thành "it". */
export function speakable(text) {
  return text
    .replace(/\s*\/\s*/g, ', ')
    .replace(/\b(IT|PE|MC|UFO)\b/g, (acronym) => acronym.split('').join(' '));
}

/**
 * Cắt đoạn văn thành câu: Chrome tự ngắt nếu bắt đọc một đoạn dài quá khoảng 15 giây.
 * Không dùng lookbehind (?<=...): Safari trước 16.4 không hiểu và sẽ hỏng cả app.
 */
export function splitSentences(text) {
  return text
    .replace(/(\S*[.!?]["'”’]?)\s+(?=["'“‘]?[A-Z0-9])/g, (match, word) =>
      (/^["'“‘]?(?:Mr|Mrs|Ms|Dr|St)\.$/.test(word) ? match : `${word}\n`))
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * Hàng đợi đọc: mỗi lúc chỉ có một lượt đọc, bấm lượt mới thì lượt cũ dừng.
 * @param {SpeechSynthesis} synth
 * @param {(text: string) => SpeechSynthesisUtterance} makeUtterance
 */
export function createSpeaker(synth, makeUtterance) {
  let current = null; // giữ tham chiếu utterance, nếu không Chrome có thể dọn mất và không báo "end"

  function finish(session, error) {
    if (current !== session) return;
    current = null;
    session.onDone(error);
  }

  function next(session) {
    if (current !== session) return;
    const { queue, position } = session;
    if (position >= queue.length) {
      finish(session, null);
      return;
    }
    const { text, item } = queue[position];
    const utterance = makeUtterance(text);
    utterance.lang = session.voice ? session.voice.lang.replace('_', '-') : 'en-GB';
    if (session.voice) utterance.voice = session.voice;
    utterance.rate = session.rate;
    utterance.onend = () => {
      session.position += 1;
      next(session);
    };
    utterance.onerror = (event) => finish(session, INTERRUPTIONS.has(event.error) ? null : event.error || 'unknown');
    session.utterance = utterance;
    session.onItem(item);
    synth.speak(utterance);
  }

  function stop() {
    const session = current;
    if (!session) return;
    finish(session, null);
    synth.cancel();
  }

  /**
   * @param {string[]} items các đoạn cần đọc nối tiếp
   * @param {{rate?: number, onItem?: (index: number) => void, onDone?: (error: string|null) => void}} options
   *   onDone chạy đúng một lần: đọc xong, bị dừng (null) hoặc lỗi (mã lỗi)
   */
  function play(items, { rate = RATE_NORMAL, onItem = () => {}, onDone = () => {} } = {}) {
    stop();
    const voices = synth.getVoices();
    const voice = pickEnglishVoice(voices);
    if (voices.length && !voice) { // đọc bằng giọng Việt sẽ dạy sai phát âm nên thà không đọc
      onDone('no-english-voice');
      return;
    }
    const queue = items.flatMap((item, index) => splitSentences(speakable(item)).map((text) => ({ text, item: index })));
    current = { queue, position: 0, voice, rate, onItem, onDone, utterance: null };
    next(current);
  }

  return { play, stop };
}

let shared;
/** Bộ đọc dùng chung cho cả app; null nếu trình duyệt không hỗ trợ (ví dụ trình duyệt bên trong Zalo). */
export function getSpeaker() {
  if (shared !== undefined) return shared;
  if (!('speechSynthesis' in window) || !('SpeechSynthesisUtterance' in window)) {
    shared = null;
    return shared;
  }
  const synth = window.speechSynthesis;
  synth.getVoices(); // Chrome nạp danh sách giọng ngầm: gọi sớm để lúc bé bấm là có sẵn
  shared = createSpeaker(synth, (text) => new SpeechSynthesisUtterance(text));
  window.addEventListener('hashchange', shared.stop); // sang trang khác thì im
  window.addEventListener('pagehide', shared.stop);
  document.addEventListener('visibilitychange', () => { // khoá màn hình, chuyển sang app khác
    if (document.hidden) shared.stop();
  });
  return shared;
}
