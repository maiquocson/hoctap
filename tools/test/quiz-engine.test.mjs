import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hashSeed, mulberry32, shuffle, rngFrom } from '../../js/rng.js';
import { prepareQuestion, buildLessonTest, buildExam, grade, praise } from '../../js/quiz-engine.js';
import { parseState, toHash } from '../../js/router.js';

const makeQuestion = (id) => ({ id, q: `Câu ${id}?`, options: ['đúng', 'sai 1', 'sai 2', 'sai 3'], answer: 0, hint: 'gợi ý' });
const makeLesson = (id, count) => ({ id, title: `Bài ${id}`, questions: Array.from({ length: count }, (_, i) => makeQuestion(`${id}-${i}`)) });

test('hashSeed is deterministic and differs for different input', () => {
  assert.equal(hashSeed('abc'), hashSeed('abc'));
  assert.notEqual(hashSeed('abc'), hashSeed('abd'));
});

test('mulberry32 produces values in [0,1) and is reproducible', () => {
  const a = mulberry32(42);
  const b = mulberry32(42);
  for (let i = 0; i < 100; i++) {
    const v = a();
    assert.ok(v >= 0 && v < 1);
    assert.equal(v, b());
  }
});

test('shuffle returns a permutation without mutating input', () => {
  const input = [1, 2, 3, 4, 5, 6];
  const out = shuffle(input, mulberry32(1));
  assert.deepEqual(input, [1, 2, 3, 4, 5, 6]);
  assert.deepEqual([...out].sort(), [...input].sort());
});

test('prepareQuestion keeps the correct option text at answerIdx', () => {
  for (let s = 0; s < 30; s++) {
    const p = prepareQuestion(makeQuestion('x'), rngFrom(`seed${s}`));
    assert.equal(p.options[p.answerIdx], 'đúng');
    assert.equal(p.options.length, 4);
  }
});

test('buildLessonTest: 20 unique questions, never reuses used ids while enough are fresh', () => {
  const lesson = makeLesson('l1', 45);
  const first = buildLessonTest(lesson, [], 20, rngFrom('a'));
  assert.equal(first.test.length, 20);
  assert.equal(new Set(first.test.map((q) => q.id)).size, 20);
  assert.equal(first.newRound, false);
  const second = buildLessonTest(lesson, first.used, 20, rngFrom('b'));
  const overlap = second.test.filter((q) => first.used.includes(q.id));
  assert.equal(overlap.length, 0);
  assert.equal(second.used.length, 40);
});

test('buildLessonTest: when fresh questions run out, uses the rest and starts a new round', () => {
  const lesson = makeLesson('l1', 45);
  const r1 = buildLessonTest(lesson, [], 20, rngFrom('a'));
  const r2 = buildLessonTest(lesson, r1.used, 20, rngFrom('b'));
  const r3 = buildLessonTest(lesson, r2.used, 20, rngFrom('c'));
  assert.equal(r3.newRound, true);
  assert.equal(r3.test.length, 20);
  assert.equal(new Set(r3.test.map((q) => q.id)).size, 20);
  // the 5 questions never shown before are all in the third test
  const seen = new Set(r2.used);
  const neverSeen = lesson.questions.filter((q) => !seen.has(q.id)).map((q) => q.id);
  assert.equal(neverSeen.length, 5);
  neverSeen.forEach((id) => assert.ok(r3.test.some((q) => q.id === id)));
  assert.equal(r3.used.length, 15); // the 15 fillers open the new round
});

test('buildLessonTest: small bank returns all questions', () => {
  assert.equal(buildLessonTest(makeLesson('s', 7), [], 20).test.length, 7);
});

test('buildExam: 20 questions balanced across lessons', () => {
  const lessons = ['a', 'b', 'c', 'd', 'e', 'f', 'g'].map((id) => makeLesson(id, 30));
  const { test: exam, used } = buildExam(lessons, [], 20, rngFrom('x'));
  assert.equal(exam.length, 20);
  assert.equal(used.length, 20);
  assert.equal(new Set(exam.map((q) => q.id)).size, 20);
  const perLesson = {};
  exam.forEach((q) => { const l = q.id.split('-')[0]; perLesson[l] = (perLesson[l] || 0) + 1; });
  assert.equal(Object.keys(perLesson).length, 7);
  Object.values(perLesson).forEach((n) => assert.ok(n === 2 || n === 3, `expected 2-3, got ${n}`));
});

test('buildExam: excludes used questions and resets when the pool is exhausted', () => {
  const lessons = [makeLesson('a', 15), makeLesson('b', 15)];
  const e1 = buildExam(lessons, [], 20, rngFrom('1'));
  const e2 = buildExam(lessons, e1.used, 20, rngFrom('2'));
  assert.equal(e2.newRound, true); // only 10 fresh left -> new round
  const e1b = buildExam(lessons, [], 20, rngFrom('3'));
  const partial = buildExam([makeLesson('a', 30), makeLesson('b', 30)], e1b.used, 20, rngFrom('4'));
  assert.equal(partial.test.filter((q) => e1b.used.includes(q.id)).length, 0);
});

test('buildExam: lessons that run out hand slots to others', () => {
  const { test: exam } = buildExam([makeLesson('a', 2), makeLesson('b', 30)], [], 20, rngFrom('s'));
  assert.equal(exam.length, 20);
  assert.equal(exam.filter((q) => q.id.startsWith('a-')).length, 2);
});

test('buildExam: empty input gives empty test', () => {
  assert.deepEqual(buildExam([], [], 20).test, []);
});

test('grade counts correct answers and computes score out of 10', () => {
  const t = buildLessonTest(makeLesson('g', 25), [], 20, rngFrom('seed')).test;
  const picks = t.map((q, i) => (i < 15 ? q.answerIdx : (q.answerIdx + 1) % 4));
  picks[19] = null;
  const r = grade(t, picks);
  assert.equal(r.correct, 15);
  assert.equal(r.total, 20);
  assert.equal(r.score10, 7.5);
  assert.equal(r.items[19].picked, null);
  assert.equal(r.items[19].ok, false);
});

test('praise gives stars by score band', () => {
  assert.equal(praise(10).stars, 3);
  assert.equal(praise(7.5).stars, 2);
  assert.equal(praise(5).stars, 1);
  assert.equal(praise(2).stars, 0);
});

test('parseState reads well-formed hash values and drops bad ones', () => {
  assert.deepEqual(parseState(''), {});
  assert.deepEqual(parseState('#g=lop3&s=toan&k=hk1&m=bt&l=t2'), { g: 'lop3', s: 'toan', k: 'hk1', m: 'bt', l: 't2' });
  assert.deepEqual(parseState('#g=<script>&s=toan'), { s: 'toan' });
  assert.deepEqual(parseState('#g=%E0%A4%A'), {});
});

test('toHash round-trips and skips empty values', () => {
  const state = { g: 'lop6', s: 'anh', k: 'hk1', m: 'thi', l: null };
  assert.equal(toHash(state), '#g=lop6&s=anh&k=hk1&m=thi');
  assert.deepEqual(parseState(toHash(state)), { g: 'lop6', s: 'anh', k: 'hk1', m: 'thi' });
});

test('prepareQuestion hides the hint of a recall (học thuộc) question', () => {
  const recall = prepareQuestion({ ...makeQuestion('r'), recall: true }, rngFrom('r'));
  const normal = prepareQuestion(makeQuestion('n'), rngFrom('n'));
  assert.equal(recall.hint, null);
  assert.equal(normal.hint, 'gợi ý');
});
