import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validatePuzzleDoc } from '../validate.mjs';

const subject = { lessons: [{ id: 't1' }] };
const puzzle = { id: 'd1', lesson: 't1', title: 'Chia nhóm', problem: 'Có 36 học sinh và 8 thầy cô...', hint: 'Nghĩ về số nhóm.', solution: ['ƯCLN(36, 8) = 4.'], answer: '4 nhóm' };
const check = (change) => validatePuzzleDoc({ title: 'Toán đố', puzzles: [{ ...puzzle, ...change }] }, subject, 'x.json');

test('accepts a puzzle that names the technique only in the solution', () => {
  assert.deepEqual(check({}), []);
});

test('rejects a problem that names the technique', () => {
  assert.equal(check({ problem: 'Tìm ƯCLN của 36 và 8.' }).length, 1);
  assert.equal(check({ title: 'Bội chung nhỏ nhất' }).length, 1);
  assert.equal(check({ problem: 'Tìm ước số chung lớn nhất.' }).length, 1);
  assert.equal(check({ problem: 'Viết thành lũy thừa.' }).length, 1);
});

test('rejects a puzzle without a hint or a solution', () => {
  assert.equal(check({ hint: '' }).length, 1);
  assert.equal(check({ solution: [] }).length, 1);
});

test('rejects a puzzle id that is also a lesson id', () => {
  assert.equal(check({ id: 't1' }).length, 1);
});

test('rejects an unknown lesson and a lesson without puzzles', () => {
  assert.equal(check({ lesson: 't9' }).length, 2);
});

test('checks the drawings of the problem and of the solution', () => {
  const scene = (item) => ({ type: 'scene', w: 100, h: 50, items: [item] });
  const good = { k: 'rect', x: 0, y: 0, w: 10, h: 10, c: 'water' };
  assert.deepEqual(check({ figure: scene(good), solutionFigure: scene(good) }), []);
  assert.equal(check({ figure: scene({ ...good, c: 'red;}' }) }).length, 1);
  assert.equal(check({ figure: scene({ k: 'pie', x: 1, y: 1, r: 5, parts: 1 }) }).length, 1);
  assert.equal(check({ solutionFigure: scene({ k: 'circle', x: 1, y: 1 }) }).length, 1);
});
