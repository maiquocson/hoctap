// Tập làm văn: các dạng đề hay ra thi, dàn ý 3 phần và bài văn mẫu cho từng dạng.
import { el } from '../dom.js';

const POEM_LINE_MAX = 45;

const PARTS = [
  ['moBai', 'Mở bài'],
  ['thanBai', 'Thân bài'],
  ['ketBai', 'Kết bài'],
];
const DOAN_VAN_PARTS = [
  ['moBai', 'Mở đoạn'],
  ['thanBai', 'Thân đoạn'],
  ['ketBai', 'Kết đoạn'],
];

const list = (items) => (Array.isArray(items) ? items.filter((s) => typeof s === 'string' && s.trim()) : []);

/** Dòng bắt đầu bằng "–" / "-" là ý nhỏ: thụt vào trong. */
function outlineItem(text) {
  const sub = /^\s*[–-]\s*/.test(text);
  return el('li', { class: sub ? 'sub' : null }, [sub ? text.replace(/^\s*[–-]\s*/, '') : text]);
}

function outlineCard(type, labels) {
  const blocks = labels.map(([key, label]) => {
    const items = list(type.outline?.[key]);
    return items.length
      ? el('div', { class: 'outline-part' }, [
          el('h4', {}, [label]),
          el('ul', {}, items.map(outlineItem)),
        ])
      : null;
  });
  return el('section', { class: 'card outline' }, [el('h3', {}, ['🧭 Dàn ý']), ...blocks]);
}

/** Đoạn có xuống dòng (bài thơ) thì giữ nguyên từng dòng. */
function essayParagraph(text) {
  if (!text.includes('\n')) return el('p', { class: 'essay-para' }, [text]);
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  // Dòng ngắn (thơ, quốc hiệu) -> căn giữa; dòng dài (biên bản: thời gian, địa điểm...) -> căn trái.
  const isPoem = lines.every((l) => l.length <= POEM_LINE_MAX);
  return el('p', { class: isPoem ? 'essay-poem' : 'essay-lines' }, lines.flatMap((line, i) => (i ? [el('br'), line] : [line])));
}

function sampleCard(type, labels) {
  const sample = type.sample || {};
  const blocks = labels.map(([key, label]) => {
    const paras = list(sample[key]);
    if (!paras.length) return null;
    const heading = type.kind === 'doan-van' ? null : el('p', { class: 'essay-part' }, [label]);
    return el('div', {}, [heading, ...paras.map(essayParagraph)]);
  });
  return el('section', { class: 'card sample' }, [
    el('details', {}, [
      el('summary', {}, ['📄 Bài văn mẫu (con tự viết trước rồi hãy mở xem)']),
      sample.prompt ? el('p', { class: 'essay-prompt' }, ['Đề: ', sample.prompt]) : null,
      sample.title ? el('h4', { class: 'essay-title' }, [sample.title]) : null,
      ...blocks,
    ]),
  ]);
}

function typeDetail(type) {
  const labels = type.kind === 'doan-van' ? DOAN_VAN_PARTS : PARTS;
  const prompts = list(type.prompts);
  const notes = list(type.yeuCau);
  return el('div', { class: 'writing' }, [
    el('section', { class: 'card' }, [
      el('h3', {}, [type.name]),
      type.source ? el('p', { class: 'muted' }, ['📚 ', type.source]) : null,
      prompts.length ? el('div', { class: 'examples' }, [
        el('p', { class: 'examples-title' }, ['Đề thường gặp:']),
        el('ul', {}, prompts.map((p) => el('li', {}, [p]))),
      ]) : null,
    ]),
    notes.length ? el('section', { class: 'card memorize' }, [
      el('h3', {}, ['⭐ Đề yêu cầu gì? Cần nhớ']),
      el('ul', {}, notes.map((n) => el('li', {}, [n]))),
    ]) : null,
    outlineCard(type, labels),
    sampleCard(type, labels),
  ]);
}

/**
 * @param {{doc: {intro?: string, types: Array<object>}, typeId?: string, hashFor: (id: string) => string}} props
 */
export function writingView({ doc, typeId, hashFor }) {
  const types = Array.isArray(doc?.types) ? doc.types.filter((t) => t && typeof t === 'object' && t.id) : [];
  if (!types.length) return el('p', { class: 'muted' }, ['Chưa có dạng đề tập làm văn.']);
  const current = types.find((t) => t.id === typeId) || types[0];
  return el('div', {}, [
    doc.intro ? el('p', { class: 'muted writing-intro' }, [doc.intro]) : null,
    el('nav', { class: 'chips', 'aria-label': 'Chọn dạng đề' }, types.map((t, i) =>
      el('a', {
        class: `chip${t.id === current.id ? ' active' : ''}`,
        href: hashFor(t.id),
        'aria-current': t.id === current.id ? 'true' : null,
        title: t.name || null,
        'aria-label': t.name ? `Dạng ${i + 1}: ${t.name}` : null,
      }, [`Dạng ${i + 1}`]))),
    typeDetail(current),
  ]);
}
