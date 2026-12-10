// Lưu tiến độ vào localStorage (dạng JSON, riêng cho từng trình duyệt/máy).
// Nếu trình duyệt chặn (chế độ ẩn danh), app vẫn chạy, chỉ không lưu.
const PREFIX = 'hoctap:v2:';

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function write(key, value) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch (err) {
    console.warn('Không lưu được tiến độ:', err);
  }
}

export const getLastGrade = () => read('lastGrade', null);
export const setLastGrade = (gradeId) => write('lastGrade', gradeId);

/*
 * poolKey = `${file}:${lessonId}` cho bài tập, `${file}:exam` cho ôn tập.
 * round:<poolKey> = { used: [id câu đã ra đề trong vòng này], tests: số đề đã mở trong vòng, round: vòng thứ mấy }
 */
export function getRound(poolKey) {
  const r = read(`round:${poolKey}`, null);
  const valid = r && Array.isArray(r.used) && r.used.every((id) => typeof id === 'string');
  return valid
    ? { used: r.used, tests: Number.isInteger(r.tests) ? r.tests : 0, round: Number.isInteger(r.round) ? r.round : 1 }
    : { used: [], tests: 0, round: 1 };
}

export const saveRound = (poolKey, round) => write(`round:${poolKey}`, round);

/** best:<poolKey> = { score, date } điểm cao nhất; last:<poolKey> = lần làm gần nhất */
export const getBest = (poolKey) => read(`best:${poolKey}`, null);

export function saveResult(poolKey, score10) {
  const best = getBest(poolKey);
  const entry = { score: score10, date: new Date().toISOString() };
  if (!best || score10 >= best.score) write(`best:${poolKey}`, entry);
  write(`last:${poolKey}`, entry);
}
