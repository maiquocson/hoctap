import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSpeaker, pickEnglishVoice, speakable, splitSentences } from '../../js/speech.js';
import { validateVocab } from '../validate.mjs';

const VI = { lang: 'vi-VN' };
const US = { lang: 'en-US' };
const GB = { lang: 'en_GB' };

/** Máy đọc giả: ghi lại câu được đọc, test tự gọi onend/onerror. */
function setup(voices = [GB]) {
  const spoken = [];
  const synth = { cancelled: 0, getVoices: () => voices, speak: (u) => spoken.push(u), cancel() { this.cancelled += 1; } };
  return { spoken, synth, speaker: createSpeaker(synth, (text) => ({ text })) };
}

test('prefers a British voice, accepts any English voice, never a Vietnamese one', () => {
  assert.equal(pickEnglishVoice([VI, US, GB]), GB);
  assert.equal(pickEnglishVoice([VI, { lang: 'en-AU' }]).lang, 'en-AU');
  assert.equal(pickEnglishVoice([VI]), null);
});

test('prefers a voice stored on the device over a network voice', () => {
  const remoteGb = { lang: 'en-GB', localService: false };
  assert.equal(pickEnglishVoice([remoteGb, US]), US);
  assert.equal(pickEnglishVoice([remoteGb, VI]), remoteGb);
});

test('treats an outside interruption as a stop, not an error', () => {
  const { spoken, speaker } = setup();
  const done = [];
  speaker.play(['Hello'], { onDone: (e) => done.push(e) });
  spoken[0].onerror({ error: 'interrupted' });
  assert.deepEqual(done, [null]);
});

test('splits sentences but keeps titles and times together', () => {
  assert.deepEqual(splitSentences('I get up at 6.30. Mr. Nam said, "Run fast!" We won.'),
    ['I get up at 6.30.', 'Mr. Nam said, "Run fast!"', 'We won.']);
});

test('spells acronyms and pauses at slashes', () => {
  assert.equal(speakable('IT'), 'I T');
  assert.equal(speakable('apartment / flat'), 'apartment, flat');
  assert.equal(speakable('it is'), 'it is');
});

test('reads items one after another and reports the end once', () => {
  const { spoken, speaker } = setup();
  const items = [];
  const done = [];
  speaker.play(['One. Two.', 'Three.'], { onItem: (i) => items.push(i), onDone: (e) => done.push(e) });
  spoken[0].onend();
  spoken[1].onend();
  spoken[2].onend();
  assert.deepEqual(spoken.map((u) => u.text), ['One.', 'Two.', 'Three.']);
  assert.deepEqual(items, [0, 0, 1]);
  assert.deepEqual(done, [null]);
});

test('starting a new reading stops the old one and ignores its late events', () => {
  const { spoken, synth, speaker } = setup();
  let firstDone = 0;
  speaker.play(['One. Two.'], { onDone: () => { firstDone += 1; } });
  speaker.play(['Three.']);
  spoken[0].onerror({ error: 'interrupted' });
  spoken[0].onend();
  assert.equal(firstDone, 1);
  assert.equal(synth.cancelled, 1);
  assert.deepEqual(spoken.map((u) => u.text), ['One.', 'Three.']);
});

test('reports a missing English voice instead of reading with a Vietnamese one', () => {
  const { spoken, speaker } = setup([VI]);
  const done = [];
  speaker.play(['Hello'], { onDone: (e) => done.push(e) });
  assert.deepEqual(done, ['no-english-voice']);
  assert.equal(spoken.length, 0);
});

test('still reads when the browser has not listed its voices yet', () => {
  const { spoken, speaker } = setup([]);
  speaker.play(['Hello']);
  assert.equal(spoken[0].lang, 'en-GB');
});

test('reports a playback error', () => {
  const { spoken, speaker } = setup();
  const done = [];
  speaker.play(['Hello'], { onDone: (e) => done.push(e) });
  spoken[0].onerror({ error: 'network' });
  assert.deepEqual(done, ['network']);
});

test('validateVocab rejects Vietnamese text and duplicates', () => {
  const check = (vocab) => { const errors = []; validateVocab(vocab, 'x', errors); return errors.length; };
  assert.equal(check([['pencil', 'bút chì'], ["What's this?", 'Đây là gì?']]), 0);
  assert.equal(check([['bút chì', 'pencil']]), 1);
  assert.equal(check([['pen', 'bút'], ['Pen', 'bút']]), 1);
  assert.equal(check([]), 1);
});
