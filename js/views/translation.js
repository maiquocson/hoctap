// Dịch văn: bài đọc tiếng Anh ở trên, bản dịch + nghĩa từ vựng ở dưới (ẩn, bấm nút mới hiện).
import { el } from '../dom.js';
import { splitByWords } from '../vocab.js';

const SHOW_LABEL = '👀 Xem bản dịch';
const HIDE_LABEL = '🙈 Ẩn bản dịch';

function englishParagraph(text, words) {
  return el('p', {}, splitByWords(text, words).map((part) => (part.word ? el('strong', {}, [part.text]) : part.text)));
}

function answerBox(passage, id) {
  return el('div', { class: 'trans-answer', id, hidden: true }, [
    el('h4', {}, [passage.titleVi]),
    ...passage.vi.map((text) => el('p', {}, [text])),
    el('p', { class: 'examples-title' }, ['⭐ Từ vựng cần nhớ']),
    el('ul', { class: 'trans-words' }, passage.words.map(([en, vi]) =>
      el('li', {}, [el('strong', { lang: 'en' }, [en]), `: ${vi}`]))),
  ]);
}

export function passageCard(passage) {
  const answerId = `dich-${passage.id}`;
  const answer = answerBox(passage, answerId);
  const words = passage.words.map(([en]) => en);
  const button = el('button', {
    class: 'btn btn-ghost',
    type: 'button',
    'aria-expanded': 'false',
    'aria-controls': answerId,
    onclick: () => {
      answer.hidden = !answer.hidden;
      button.setAttribute('aria-expanded', String(!answer.hidden));
      button.textContent = answer.hidden ? SHOW_LABEL : HIDE_LABEL;
    },
  }, [SHOW_LABEL]);
  return el('article', { class: 'card trans' }, [
    el('div', { class: 'trans-en', lang: 'en' }, [
      el('h3', {}, [passage.title]),
      ...passage.en.map((text) => englishParagraph(text, words)),
    ]),
    button,
    answer,
  ]);
}

const introLine = (doc) => (doc.intro ? el('p', { class: 'muted writing-intro' }, [doc.intro]) : null);

/** Các bài dịch của một bài học (tab "Dịch văn" trong bài). */
export function lessonTranslationView(doc, lessonId) {
  const passages = doc.passages.filter((p) => p.lesson === lessonId);
  return el('div', {}, [
    introLine(doc),
    ...(passages.length ? passages.map(passageCard) : [el('p', { class: 'muted' }, ['Bài này chưa có bài dịch.'])]),
  ]);
}

/**
 * Tất cả bài dịch của học kỳ: chọn số bài hoặc bấm chọn ngẫu nhiên.
 * @param {{doc: object, passageId?: string, hashFor: (id: string) => string}} props
 */
export function semesterTranslationView({ doc, passageId, hashFor }) {
  const { passages } = doc;
  if (!passages.length) return el('p', { class: 'muted' }, ['Chưa có bài dịch.']);
  const current = passages.find((p) => p.id === passageId) || passages[0];
  const others = passages.filter((p) => p !== current);
  const random = others[Math.floor(Math.random() * others.length)];
  return el('div', {}, [
    introLine(doc),
    el('nav', { class: 'chips trans-nav', 'aria-label': 'Chọn bài dịch' }, passages.map((p, i) => el('a', {
      class: `chip${p === current ? ' active' : ''}`,
      href: hashFor(p.id),
      'aria-current': p === current ? 'true' : null,
      'aria-label': `Bài ${i + 1}: ${p.title}`,
      title: p.title,
    }, [String(i + 1)]))),
    passageCard(current),
    random ? el('a', { class: 'btn btn-wide', href: hashFor(random.id) }, ['🎲 Bài ngẫu nhiên khác']) : null,
  ]);
}
