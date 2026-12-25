// Toán đố: đề kể thành tình huống ở trên; gợi ý và lời giải ẩn, bấm nút mới hiện.
import { el } from '../dom.js';
import { figure } from './figure.js';
import { revealButton } from './reveal.js';

function puzzleCard(puzzle, heading) {
  const hint = el('div', { class: 'puzzle-hint', id: `goi-y-${puzzle.id}`, hidden: true }, [`💡 ${puzzle.hint}`]);
  const solution = el('div', { class: 'trans-answer', id: `loi-giai-${puzzle.id}`, hidden: true }, [
    el('h4', {}, ['Lời giải']),
    ...puzzle.solution.map((line) => el('p', {}, [line])),
    figure(puzzle.solutionFigure),
    el('p', { class: 'puzzle-result' }, [`Đáp số: ${puzzle.answer}`]),
  ]);
  return el('article', { class: 'card puzzle' }, [
    el('h3', {}, [heading]),
    el('p', { class: 'puzzle-problem' }, [puzzle.problem]),
    figure(puzzle.figure),
    el('div', { class: 'puzzle-actions' }, [
      revealButton(hint, { show: '💡 Gợi ý', hide: '🙈 Ẩn gợi ý' }),
      revealButton(solution, { show: '👀 Xem lời giải', hide: '🙈 Ẩn lời giải' }),
    ]),
    hint,
    solution,
  ]);
}

const introLine = (doc) => (doc.intro ? el('p', { class: 'muted writing-intro' }, [doc.intro]) : null);

/** Các bài toán đố của một bài học (tab "Toán đố" trong bài). */
export function lessonPuzzleView(doc, lessonId) {
  const puzzles = doc.puzzles.filter((p) => p.lesson === lessonId);
  return el('div', {}, [
    introLine(doc),
    ...(puzzles.length
      ? puzzles.map((p, i) => puzzleCard(p, `${i + 1}. ${p.title}`))
      : [el('p', { class: 'muted' }, ['Bài này chưa có toán đố.'])]),
  ]);
}

const pickRandom = (list) => list[Math.floor(Math.random() * list.length)];

/**
 * Toán đố cả học kỳ: mỗi lần 1 bài ngẫu nhiên. Cố ý không ghi tên bài học để bé tự nhận ra cách giải.
 * @param {{doc: object, puzzleId?: string, hashFor: (id: string) => string}} props
 */
export function semesterPuzzleView({ doc, puzzleId, hashFor }) {
  const { puzzles } = doc;
  if (!puzzles.length) return el('p', { class: 'muted' }, ['Chưa có toán đố.']);
  const current = puzzles.find((p) => p.id === puzzleId) || pickRandom(puzzles);
  const next = pickRandom(puzzles.filter((p) => p !== current));
  return el('div', {}, [
    introLine(doc),
    puzzleCard(current, current.title),
    next ? el('a', { class: 'btn btn-wide', href: hashFor(next.id) }, ['🎲 Đố bài khác']) : null,
  ]);
}
