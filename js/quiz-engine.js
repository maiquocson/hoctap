// Engine tạo đề và chấm điểm. Toàn bộ là hàm thuần, không đụng DOM hay storage.
//
// Mỗi lần mở trang sẽ tạo 1 đề ngẫu nhiên mới. Câu đã ra đề được ghi vào "used" và bị loại khỏi
// lần random sau. Khi kho không còn đủ câu chưa ra -> bắt đầu vòng mới (reset danh sách).
import { rngFrom, shuffle } from './rng.js';

/** Build a question for display: options shuffled, answer index remapped. */
export function prepareQuestion(question, rng, lessonTitle = '') {
  const order = shuffle(question.options.map((_, i) => i), rng);
  return {
    id: question.id,
    q: question.q,
    hint: question.recall === true ? null : question.hint, // câu học thuộc: không hiện gợi ý
    figure: question.figure || null,
    lessonTitle,
    options: order.map((i) => question.options[i]),
    answerIdx: order.indexOf(question.answer),
  };
}

export const randomRng = () => rngFrom(`${Date.now()}|${Math.random()}`);

/**
 * Lesson test from questions not used yet in this round.
 * @param {{title:string, questions:Array}} lesson
 * @param {string[]} used question ids already given in the current round
 * @returns {{test:Array, used:string[], newRound:boolean}}
 */
export function buildLessonTest(lesson, used, size, rng = randomRng()) {
  const usedSet = new Set(used);
  const fresh = shuffle(lesson.questions.filter((q) => !usedSet.has(q.id)), rng);
  let picked;
  let nextUsed;
  let newRound = false;
  if (fresh.length >= size) {
    picked = fresh.slice(0, size);
    nextUsed = [...used, ...picked.map((q) => q.id)];
  } else {
    // Not enough fresh questions: finish this round with what is left, fill from the rest,
    // and start a new round that already contains the filler questions.
    const filler = shuffle(lesson.questions.filter((q) => usedSet.has(q.id)), rng).slice(0, size - fresh.length);
    picked = shuffle([...fresh, ...filler], rng);
    nextUsed = filler.map((q) => q.id);
    newRound = true;
  }
  return { test: picked.map((q) => prepareQuestion(q, rng, lesson.title)), used: nextUsed, newRound };
}

/**
 * Exam test: questions spread evenly across all lessons, only from questions not used yet.
 * Each lesson gets floor(size/L) slots; leftover slots go round-robin (random order) to lessons
 * that still have questions. Lessons that run out hand their slots to the others.
 * @returns {{test:Array, used:string[], newRound:boolean}}
 */
export function buildExam(lessons, used, size, rng = randomRng()) {
  let usedSet = new Set(used);
  const freshCount = lessons.reduce((n, l) => n + l.questions.filter((q) => !usedSet.has(q.id)).length, 0);
  const newRound = freshCount < size;
  if (newRound) usedSet = new Set();

  const pools = lessons
    .map((l) => ({ lesson: l, queue: shuffle(l.questions.filter((q) => !usedSet.has(q.id)), rng) }))
    .filter((p) => p.queue.length > 0);
  if (pools.length === 0) return { test: [], used: [], newRound };

  const quota = new Map(pools.map((p) => [p, Math.min(Math.floor(size / pools.length), p.queue.length)]));
  let remaining = size - [...quota.values()].reduce((a, b) => a + b, 0);
  while (remaining > 0) {
    const open = shuffle(pools.filter((p) => quota.get(p) < p.queue.length), rng);
    if (open.length === 0) break;
    for (const p of open.slice(0, remaining)) quota.set(p, quota.get(p) + 1);
    remaining -= Math.min(open.length, remaining);
  }

  const chosen = shuffle(
    pools.flatMap((p) => p.queue.slice(0, quota.get(p)).map((q) => ({ q, title: p.lesson.title }))),
    rng,
  );
  return {
    test: chosen.map(({ q, title }) => prepareQuestion(q, rng, title)),
    used: [...usedSet, ...chosen.map(({ q }) => q.id)],
    newRound,
  };
}

/** Grade picks (array of option index or null) against a prepared test. */
export function grade(test, picks) {
  const items = test.map((question, i) => {
    const picked = Number.isInteger(picks[i]) ? picks[i] : null;
    return { question, picked, ok: picked === question.answerIdx };
  });
  const correct = items.filter((it) => it.ok).length;
  const total = test.length;
  const score10 = total === 0 ? 0 : Math.round((correct / total) * 100) / 10;
  return { correct, total, score10, items };
}

export function praise(score10) {
  if (score10 >= 9) return { stars: 3, text: 'Xuất sắc! Con giỏi quá! 🎉' };
  if (score10 >= 7) return { stars: 2, text: 'Rất tốt! Cố thêm chút nữa nhé! 👍' };
  if (score10 >= 5) return { stars: 1, text: 'Khá rồi! Xem lại gợi ý các câu sai nhé! 💪' };
  return { stars: 0, text: 'Không sao cả! Đọc lại lý thuyết rồi làm lại nhé! 🌱' };
}
