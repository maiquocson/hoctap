import { test } from 'node:test';
import assert from 'node:assert/strict';
import { splitByWords } from '../../js/vocab.js';

const found = (text, words) => splitByWords(text, words).filter((p) => p.word).map((p) => p.text);

test('keeps the original text when the parts are joined again', () => {
  const text = 'My school bag has two rulers.';
  assert.equal(splitByWords(text, ['ruler', 'school bag']).map((p) => p.text).join(''), text);
});

test('marks plural forms of a word', () => {
  assert.deepEqual(found('Two rulers and a compass.', ['ruler', 'compass']), ['rulers', 'compass']);
});

test('does not confuse the subject IT with the pronoun it', () => {
  assert.deepEqual(found('I like IT because it is fun.', ['IT']), ['IT']);
});

test("marks a lower-case word at the start of a sentence", () => {
  assert.deepEqual(found("Birds sing.", ["bird"]), ["Birds"]);
});

test('does not mark a word inside a longer word', () => {
  assert.deepEqual(found('We start the party.', ['art']), []);
});

test('prefers the longer phrase when words overlap', () => {
  assert.deepEqual(found('A plastic bag here.', ['bag', 'plastic bag']), ['plastic bag']);
});

test('returns the whole text when there are no words', () => {
  assert.deepEqual(splitByWords('Hello.', []), [{ text: 'Hello.', word: null }]);
});
