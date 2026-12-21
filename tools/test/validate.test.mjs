import { test } from 'node:test';
import assert from 'node:assert/strict';
import { answerStandsOutByLength } from '../validate.mjs';

test('flags a question whose correct option is far longer than every wrong one', () => {
  const q = { options: ['Vì cây cần nước, ánh sáng và chất dinh dưỡng để lớn', 'Vì cây to', 'Vì cây xanh', 'Vì cây cao'], answer: 0 };
  assert.equal(answerStandsOutByLength(q), true);
});

test('accepts a long correct option when one wrong option is just as long', () => {
  const q = { options: ['Vì cây cần nước và ánh sáng để lớn', 'Vì cây cần bóng tối và gió để lớn', 'Vì cây xanh', 'Vì cây cao'], answer: 0 };
  assert.equal(answerStandsOutByLength(q), false);
});

test('ignores small length differences between short options', () => {
  assert.equal(answerStandsOutByLength({ options: ['1', '2', '3', '1000'], answer: 3 }), false);
});

test('does not flag when the long option is a wrong one', () => {
  const q = { options: ['Vì cây cần nước, ánh sáng và chất dinh dưỡng để lớn', 'Vì cây to', 'Vì cây xanh', 'Vì cây cao'], answer: 1 };
  assert.equal(answerStandsOutByLength(q), false);
});
