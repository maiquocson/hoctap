// Tìm từ vựng trong đoạn văn tiếng Anh (dùng cho phần Dịch văn và cho tools/validate.mjs).
const escapeRegExp = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Từ viết thường khớp cả khi đứng đầu câu ("hat" ~ "Hat"); từ viết hoa (IT, May) phải khớp đúng. */
function wordPattern(word) {
  const first = word[0];
  const upper = first.toUpperCase();
  return first === upper ? escapeRegExp(word) : `[${first}${upper}]${escapeRegExp(word.slice(1))}`;
}

/**
 * Cắt đoạn văn thành các mảnh, đánh dấu mảnh nào là từ vựng.
 * Phân biệt hoa/thường để "IT" (Tin học) không trùng "it"; chấp nhận đuôi số nhiều -s/-es.
 * @param {string} text
 * @param {string[]} words
 * @returns {{text: string, word: string|null}[]} word khác null nếu mảnh đó là từ vựng
 */
export function splitByWords(text, words) {
  if (!words.length) return [{ text, word: null }];
  const longestFirst = [...words].sort((a, b) => b.length - a.length);
  const pattern = new RegExp(`(^|[^A-Za-z])(${longestFirst.map(wordPattern).join('|')})(?:es|s)?(?![A-Za-z])`, 'g');
  const parts = [];
  let last = 0;
  for (const match of text.matchAll(pattern)) {
    const [whole, before, word] = match; // không dùng lookbehind: Safari trước 16.4 không hỗ trợ
    const start = match.index + before.length;
    const end = match.index + whole.length;
    if (start > last) parts.push({ text: text.slice(last, start), word: null });
    parts.push({ text: text.slice(start, end), word });
    last = end;
  }
  if (last < text.length) parts.push({ text: text.slice(last), word: null });
  return parts;
}
