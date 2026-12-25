import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateTranslationDoc } from '../validate.mjs';

const subject = { lessons: [{ id: 't1', title: 'Unit 1', theory: { intro: 'ruler (thước kẻ)' } }] };
const passage = { id: 'd1', lesson: 't1', title: 'My ruler', titleVi: 'Thước', en: ['I have a ruler.'], vi: ['Tớ có một cái thước.'], words: [['ruler', 'thước kẻ']] };
const check = (change) => validateTranslationDoc({ title: 'Dịch văn', passages: [{ ...passage, ...change }] }, subject, 'x.json');

test('accepts a correct passage', () => {
  assert.deepEqual(check({}), []);
});

test('rejects a vocabulary word missing from the passage', () => {
  assert.equal(check({ en: ['I have a pen.'] }).length, 1);
});

test('rejects a vocabulary word that the lesson does not teach', () => {
  assert.equal(check({ en: ['I have a pen.'], words: [['pen', 'bút']] }).length, 1);
});

test('rejects a translation with a different number of paragraphs', () => {
  assert.equal(check({ vi: ['Một.', 'Hai.'] }).length, 1);
});

test('rejects an unknown lesson and a lesson without passages', () => {
  assert.equal(check({ lesson: 't9' }).length, 2);
});
