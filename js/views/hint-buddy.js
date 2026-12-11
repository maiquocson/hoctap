// Gợi ý kiểu "bạn nhỏ nói chuyện": bấm 💡 Gợi ý -> nhân vật chibi hiện ở góc phải dưới,
// kèm bong bóng lời thoại chứa gợi ý. Chỉ 1 bong bóng mở cùng lúc.
import { el } from '../dom.js';

const VOCAB_PREFIX = /^Từ vựng:\s*/u;
// Nhãn đầu dòng của gợi ý 4 dòng -> in đậm cho dễ đọc.
const LABEL = /^(Đề hỏi gì\?|Dấu hiệu nhận biết:|Cách nghĩ:|Tự kiểm tra:)\s*/u;

let current = null; // { box, trigger, onKey }

/** "Từ vựng: go (v) = đi; school (n) = trường học" -> a row of small word chips. */
function vocabLine(line) {
  const items = line.replace(VOCAB_PREFIX, '').split(';').map((x) => x.trim()).filter(Boolean);
  return el('div', { class: 'vocab' }, [
    el('span', { class: 'vocab-title' }, ['📖 Từ vựng']),
    ...items.map((item) => el('span', { class: 'vocab-item' }, [item])),
  ]);
}

function hintLine(line) {
  if (VOCAB_PREFIX.test(line)) return vocabLine(line);
  const m = line.match(LABEL);
  if (!m) return el('p', {}, [line]);
  return el('p', {}, [el('strong', {}, [m[1]]), ' ', line.slice(m[0].length)]);
}

export function closeHint() {
  if (!current) return;
  const { box, trigger, onKey } = current;
  current = null;
  document.removeEventListener('keydown', onKey);
  window.removeEventListener('hashchange', closeHint);
  trigger?.setAttribute('aria-expanded', 'false');
  box.remove();
  if (trigger?.isConnected) trigger.focus({ preventScroll: true });
}

function openHint(hint, title, trigger) {
  const reopenSame = current && current.trigger === trigger;
  closeHint();
  if (reopenSame) return; // bấm lại đúng nút đang mở = đóng

  const lines = String(hint).split('\n').map((l) => l.trim()).filter(Boolean);
  const closeBtn = el('button', { type: 'button', class: 'buddy-close', 'aria-label': 'Đóng gợi ý', onclick: closeHint }, ['✕']);
  const box = el('aside', { class: 'buddy', role: 'dialog', 'aria-label': `Gợi ý ${title}` }, [
    el('div', { class: 'buddy-bubble' }, [
      el('div', { class: 'buddy-head' }, [el('span', {}, [`💡 Gợi ý ${title}`]), closeBtn]),
      el('div', { class: 'buddy-text' }, lines.map(hintLine)),
    ]),
    el('span', { class: 'buddy-tail', 'aria-hidden': 'true' }),
    el('img', {
      class: 'buddy-img', src: 'icons/buddy.svg', alt: '', width: '120', height: '137',
      title: 'Bấm để đóng', onclick: closeHint,
    }),
  ]);
  const onKey = (e) => { if (e.key === 'Escape') closeHint(); };
  current = { box, trigger, onKey };
  document.addEventListener('keydown', onKey);
  window.addEventListener('hashchange', closeHint);
  trigger.setAttribute('aria-expanded', 'true');
  trigger.after(box); // ngay sau nút trong thứ tự Tab (vẫn hiện ở góc phải nhờ position: fixed)
  closeBtn.focus({ preventScroll: true });
}

/** Nút "💡 Gợi ý" cho một câu hỏi. title: ví dụ "câu 3". */
export function hintButton(hint, title) {
  const btn = el('button', {
    type: 'button', class: 'hint-btn', 'aria-haspopup': 'dialog', 'aria-expanded': 'false',
    onclick: () => openHint(hint, title, btn),
  }, ['💡 Gợi ý']);
  return btn;
}
