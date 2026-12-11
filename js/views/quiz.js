// Màn làm bài: 20 câu trắc nghiệm, gợi ý dưới mỗi câu, nộp bài -> chấm điểm + xem lại + gửi mail.
import { el, paragraphs } from '../dom.js';
import { grade, praise } from '../quiz-engine.js';
import { saveResult } from '../storage.js';
import { sendResultMail } from '../mailer.js';
import { figure } from './figure.js';

const LETTERS = ['A', 'B', 'C', 'D'];

const VOCAB_PREFIX = /^Từ vựng:\s*/u;

/** "Từ vựng: go (v) = đi; school (n) = trường học" -> a row of small word chips. */
function vocabLine(line) {
  const items = line.replace(VOCAB_PREFIX, '').split(';').map((x) => x.trim()).filter(Boolean);
  return el('div', { class: 'vocab' }, [
    el('span', { class: 'vocab-title' }, ['📖 Từ vựng']),
    ...items.map((item) => el('span', { class: 'vocab-item' }, [item])),
  ]);
}

function hintBox(hint, open = false) {
  const lines = String(hint).split('\n').map((l) => l.trim()).filter(Boolean);
  return el('details', { class: 'hint', open }, [
    el('summary', {}, ['💡 Gợi ý']),
    ...lines.map((line) => (VOCAB_PREFIX.test(line) ? vocabLine(line) : el('p', {}, [line]))),
  ]);
}

function questionCard(question, index, total, onPick) {
  const name = `q${index}`;
  const options = question.options.map((text, oi) =>
    el('label', { class: 'option' }, [
      el('input', {
        type: 'radio', name, value: String(oi),
        onchange: (e) => {
          // .selected class: fallback for browsers without CSS :has()
          e.target.closest('.options').querySelectorAll('.option').forEach((o) => o.classList.remove('selected'));
          e.target.closest('.option').classList.add('selected');
          onPick(index, oi);
        },
      }),
      el('span', { class: 'option-letter', 'aria-hidden': 'true' }, [LETTERS[oi]]),
      el('span', { class: 'option-text' }, [text]),
    ]),
  );
  return el('fieldset', { class: 'card question', id: `cau-${index + 1}` }, [
    el('legend', { class: 'q-num' }, [`Câu ${index + 1}/${total}`]),
    ...paragraphs(question.q, 'q-text'),
    figure(question.figure),
    el('div', { class: 'options' }, options),
    question.hint ? hintBox(question.hint) : null,
  ]);
}

function reviewCard(item, index) {
  const { question, picked, ok } = item;
  const options = question.options.map((text, oi) => {
    const isAnswer = oi === question.answerIdx;
    const isPicked = oi === picked;
    const cls = isAnswer ? 'correct' : isPicked ? 'wrong' : '';
    const mark = isAnswer ? '✓' : isPicked ? '✗' : LETTERS[oi];
    return el('div', { class: `option review ${cls}` }, [
      el('span', { class: 'option-letter', 'aria-hidden': 'true' }, [mark]),
      el('span', { class: 'option-text' }, [text]),
      isAnswer ? el('span', { class: 'tag' }, ['Đáp án đúng']) : isPicked ? el('span', { class: 'tag' }, ['Con chọn']) : null,
    ]);
  });
  return el('div', { class: `card question ${ok ? 'is-ok' : 'is-wrong'}` }, [
    el('p', { class: 'q-num' }, [`Câu ${index + 1}: ${ok ? '✅ Đúng' : picked === null ? '⚪ Chưa làm' : '❌ Sai'}`]),
    ...paragraphs(question.q, 'q-text'),
    figure(question.figure),
    el('div', { class: 'options' }, options),
    question.hint ? hintBox(question.hint, !ok) : null,
  ]);
}

function mailStatusLine(result, meta) {
  const line = el('p', { class: 'mail-status muted', 'aria-live': 'polite' }, ['📧 Đang gửi kết quả cho bố mẹ...']);
  const update = (res) => {
    if (res.skipped) line.remove();
    else line.textContent = res.ok ? '📧 Đã gửi kết quả cho bố mẹ.' : `📧 Chưa gửi được email: ${res.error}`;
  };
  sendResultMail(result, meta).then(update).catch(() => update({ ok: false, error: 'lỗi không xác định' }));
  return line;
}

function resultView(result, meta, actions) {
  const { stars, text } = praise(result.score10);
  return el('div', { class: 'result' }, [
    el('div', { class: 'card score-card', 'aria-live': 'polite' }, [
      el('p', { class: 'stars', 'aria-label': `${stars} sao` }, ['⭐'.repeat(stars) + '☆'.repeat(3 - stars)]),
      el('p', { class: 'score' }, [`${result.score10} điểm`]),
      el('p', {}, [`Đúng ${result.correct}/${result.total} câu`]),
      el('p', { class: 'praise' }, [text]),
      mailStatusLine(result, meta),
    ]),
    el('div', { class: 'actions' }, [
      el('button', { class: 'btn btn-ghost', type: 'button', onclick: actions.retry }, ['🔁 Làm lại đề này']),
      el('button', { class: 'btn btn-alt', type: 'button', onclick: actions.newTest }, ['🎲 Làm đề mới']),
    ]),
    el('h2', { class: 'section-title' }, ['Xem lại bài làm']),
    ...result.items.map(reviewCard),
  ]);
}

/**
 * @param {object} opts
 * @param {Array} opts.test prepared questions
 * @param {string} opts.poolKey storage key of the lesson/exam (best score)
 * @param {string} opts.info line shown above the test (đề số mấy, còn bao nhiêu câu mới)
 * @param {object} opts.meta info for the email (student, grade, subject, lesson, testName)
 * @param {Function} opts.newTest build a brand-new random test
 */
export function quizView({ test, poolKey, info, meta, newTest }) {
  if (test.length === 0) return el('div', { class: 'card' }, ['Bài này chưa có câu hỏi. Con quay lại sau nhé!']);

  const root = el('div', { class: 'quiz' });
  let picks = test.map(() => null);

  const progress = el('p', { class: 'progress' });
  const updateProgress = () => {
    progress.textContent = `Đã làm ${picks.filter((p) => p !== null).length}/${test.length} câu`;
  };
  const onPick = (i, oi) => {
    picks = picks.map((p, idx) => (idx === i ? oi : p));
    updateProgress();
  };

  const submit = () => {
    const missing = picks.map((p, i) => (p === null ? i + 1 : null)).filter(Boolean);
    if (missing.length && !window.confirm(`Con còn ${missing.length} câu chưa làm (câu ${missing.join(', ')}). Vẫn nộp bài chứ?`)) {
      document.getElementById(`cau-${missing[0]}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    const result = grade(test, picks);
    saveResult(poolKey, result.score10);
    root.replaceChildren(resultView(result, meta, {
      retry: () => root.replaceWith(quizView({ test, poolKey, info, meta, newTest })),
      newTest,
    }));
    root.scrollIntoView({ block: 'start' });
  };

  const askNewTest = () => {
    if (picks.some((p) => p !== null) && !window.confirm('Bỏ đề đang làm và lấy đề mới?')) return;
    newTest();
  };

  updateProgress();
  root.append(
    el('p', { class: 'muted quiz-info' }, [info]),
    el('div', { class: 'quiz-head' }, [
      progress,
      el('button', { class: 'btn btn-small btn-ghost', type: 'button', onclick: askNewTest }, ['🎲 Đề mới']),
    ]),
    ...test.map((q, i) => questionCard(q, i, test.length, onPick)),
    el('div', { class: 'submit-bar' }, [el('button', { class: 'btn btn-submit', type: 'button', onclick: submit }, ['📤 Nộp bài'])]),
  );
  return root;
}
