// Hình minh hoạ cho câu hỏi / lý thuyết, vẽ từ trường "figure" trong JSON (emoji + SVG, không dùng ảnh).
// Mọi chữ đều qua textContent -> an toàn. Dấu "?" dùng cho đại lượng cần tìm (không lộ đáp án).
//
// Các loại (xem docs/FIGURES.md):
//   story      : nhiều cảnh   {type:'story', scenes:[{who:'👩', to:'👧', items:[{icon:'🍬', count:5}], caption:'...'}]}
//   groups     : chia nhóm    {type:'groups', count:4, each:3, icon:'🍎', caption:'...'}
//   bar        : sơ đồ đoạn thẳng {type:'bar', rows:[{label:'Lan', segments:[{size:12, text:'12'}], total:'?'}]}
//   shape      : hình học     {type:'shape', shape:'rect', labels:['7 cm','4 cm'], caption:'...'}
//   clock      : đồng hồ      {type:'clock', hour:3, minute:15}
//   fraction   : phân số      {type:'fraction', parts:4, shaded:1, style:'circle'|'bar'}
//   numberline : tia số       {type:'numberline', from:0, to:10, step:1, marks:[{at:7, text:'?'}]}
//   scene      : tranh tự do  {type:'scene', w:360, h:120, items:[...]} (vẽ trong scene.js)
import { el } from '../dom.js';
import { sceneSvg } from './scene.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const MAX_ICONS = 30;

function svg(tag, attrs = {}, children = []) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v !== undefined && v !== null) node.setAttribute(k, String(v));
  }
  for (const c of [].concat(children)) {
    if (c === null || c === undefined) continue;
    node.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return node;
}

const svgRoot = (w, h, children, label) =>
  svg('svg', { viewBox: `0 0 ${w} ${h}`, class: 'fig-svg', role: 'img', 'aria-label': label || 'Hình minh hoạ' }, children);

const text = (x, y, value, cls = 'fig-text', anchor = 'middle') =>
  svg('text', { x, y, 'text-anchor': anchor, 'dominant-baseline': 'middle', class: cls }, [String(value)]);

/* ---------- story & groups (emoji) ---------- */
function iconRow(items) {
  return el('div', { class: 'fig-items' }, (items || []).flatMap((it) => {
    if (it.count === '?' || it.count === undefined) return [el('span', { class: 'fig-q' }, ['?'])];
    const n = Number(it.count);
    if (n > MAX_ICONS) return [el('span', { class: 'fig-icon' }, [it.icon]), el('span', { class: 'fig-times' }, [`× ${n}`])];
    return Array.from({ length: n }, () => el('span', { class: 'fig-icon' }, [it.icon]));
  }));
}

function story(fig) {
  const scenes = fig.scenes.map((sc, i) => el('div', { class: 'fig-scene' }, [
    el('span', { class: 'fig-step' }, [String(i + 1)]),
    el('div', { class: 'fig-who' }, [
      sc.who ? el('span', { class: 'fig-person' }, [sc.who]) : null,
      sc.to ? el('span', { class: 'fig-arrow', 'aria-hidden': 'true' }, ['➜']) : null,
      sc.to ? el('span', { class: 'fig-person' }, [sc.to]) : null,
    ]),
    iconRow(sc.items),
    sc.caption ? el('p', { class: 'fig-caption' }, [sc.caption]) : null,
  ]));
  return el('div', { class: 'fig fig-story' }, scenes);
}

function groups(fig) {
  const count = fig.count === '?' ? 1 : Math.min(Number(fig.count), 12);
  const boxes = Array.from({ length: count }, () =>
    el('div', { class: 'fig-group' }, [iconRow([{ icon: fig.icon, count: fig.each }])]));
  return el('div', { class: 'fig' }, [
    el('div', { class: 'fig-groups' }, fig.count === '?' ? [...boxes, el('span', { class: 'fig-q' }, ['? nhóm'])] : boxes),
    fig.caption ? el('p', { class: 'fig-caption' }, [fig.caption]) : null,
  ]);
}

/* ---------- bar diagram (sơ đồ đoạn thẳng) ---------- */
function bar(fig) {
  const W = 340;
  const LABEL_W = 58;
  const ROW_H = 42;
  const maxSize = Math.max(...fig.rows.map((r) => r.segments.reduce((a, s) => a + Number(s.size), 0)));
  const scale = (W - LABEL_W - 84) / maxSize;
  const nodes = [];
  fig.rows.forEach((row, ri) => {
    const y = 26 + ri * ROW_H;
    nodes.push(text(4, y, row.label, 'fig-text fig-label', 'start'));
    let x = LABEL_W;
    row.segments.forEach((seg) => {
      const w = Number(seg.size) * scale;
      nodes.push(svg('line', { x1: x, y1: y, x2: x + w, y2: y, class: seg.dashed ? 'fig-line dashed' : 'fig-line' }));
      nodes.push(svg('line', { x1: x, y1: y - 6, x2: x, y2: y + 6, class: 'fig-line' }));
      nodes.push(svg('line', { x1: x + w, y1: y - 6, x2: x + w, y2: y + 6, class: 'fig-line' }));
      if (seg.text) nodes.push(text(x + w / 2, y - 12, seg.text, seg.text === '?' ? 'fig-text fig-ask' : 'fig-text'));
      x += w;
    });
    if (row.total) nodes.push(text(x + 6, y, row.total, String(row.total).includes('?') ? 'fig-text fig-ask' : 'fig-text', 'start'));
  });
  return el('div', { class: 'fig' }, [
    svgRoot(W, 12 + fig.rows.length * ROW_H, nodes, 'Sơ đồ đoạn thẳng'),
    fig.caption ? el('p', { class: 'fig-caption' }, [fig.caption]) : null,
  ]);
}

/* ---------- shapes ---------- */
const SHAPES = {
  // points + label positions (one per side, in order)
  rect: { pts: [[30, 20], [190, 20], [190, 110], [30, 110]], sides: [[2, 3], [1, 2], [0, 1], [3, 0]] },
  square: { pts: [[60, 15], [160, 15], [160, 115], [60, 115]], sides: [[2, 3], [1, 2], [0, 1], [3, 0]] },
  triangle: { pts: [[110, 12], [195, 118], [25, 118]], sides: [[2, 1], [0, 1], [0, 2]] },
  rhombus: { pts: [[110, 8], [175, 65], [110, 122], [45, 65]], sides: [[0, 1], [1, 2], [2, 3], [3, 0]] },
  parallelogram: { pts: [[60, 20], [200, 20], [160, 110], [20, 110]], sides: [[3, 2], [1, 2], [0, 1], [0, 3]] },
  trapezoid: { pts: [[70, 20], [150, 20], [200, 110], [20, 110]], sides: [[3, 2], [1, 2], [0, 1], [0, 3]] },
  hexagon: {
    pts: Array.from({ length: 6 }, (_, i) => [110 + 58 * Math.cos((Math.PI / 3) * i), 65 + 58 * Math.sin((Math.PI / 3) * i)]),
    sides: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0]],
  },
};

function sideLabel(a, b, value, cx, cy) {
  const mx = (a[0] + b[0]) / 2;
  const my = (a[1] + b[1]) / 2;
  const dx = mx - cx;
  const dy = my - cy;
  const len = Math.hypot(dx, dy) || 1;
  return text(mx + (dx / len) * 24, my + (dy / len) * 14, value, value === '?' ? 'fig-text fig-ask' : 'fig-text');
}

function shape(fig) {
  const labels = fig.labels || [];
  let nodes;
  if (fig.shape === 'circle') {
    nodes = [
      svg('circle', { cx: 110, cy: 65, r: 52, class: 'fig-shape' }),
      svg('circle', { cx: 110, cy: 65, r: 2.5, class: 'fig-dot' }),
      labels[0] ? svg('line', { x1: 110, y1: 65, x2: 162, y2: 65, class: 'fig-line' }) : null,
      labels[0] ? text(136, 55, labels[0]) : null,
    ];
  } else {
    const def = SHAPES[fig.shape];
    const cx = def.pts.reduce((a, p) => a + p[0], 0) / def.pts.length;
    const cy = def.pts.reduce((a, p) => a + p[1], 0) / def.pts.length;
    nodes = [svg('polygon', { points: def.pts.map((p) => p.join(',')).join(' '), class: 'fig-shape' })];
    labels.forEach((value, i) => {
      if (value && def.sides[i]) nodes.push(sideLabel(def.pts[def.sides[i][0]], def.pts[def.sides[i][1]], value, cx, cy));
    });
  }
  return el('div', { class: 'fig' }, [
    svgRoot(220, 142, nodes, fig.caption),
    fig.caption ? el('p', { class: 'fig-caption' }, [fig.caption]) : null,
  ]);
}

/* ---------- clock ---------- */
function clock(fig) {
  const C = 60;
  const nodes = [svg('circle', { cx: C, cy: C, r: 55, class: 'fig-shape' })];
  for (let h = 1; h <= 12; h++) {
    const a = (h * Math.PI) / 6;
    nodes.push(text(C + 44 * Math.sin(a), C - 44 * Math.cos(a), h, 'fig-text fig-small'));
  }
  const hand = (angleDeg, len, cls) => {
    const a = (angleDeg * Math.PI) / 180;
    return svg('line', { x1: C, y1: C, x2: C + len * Math.sin(a), y2: C - len * Math.cos(a), class: cls });
  };
  const hour = Number(fig.hour) % 12;
  const minute = Number(fig.minute) || 0;
  nodes.push(hand(hour * 30 + minute * 0.5, 26, 'fig-hand hour'), hand(minute * 6, 40, 'fig-hand'));
  nodes.push(svg('circle', { cx: C, cy: C, r: 3, class: 'fig-dot' }));
  return el('div', { class: 'fig' }, [svgRoot(120, 120, nodes, 'Đồng hồ'), fig.caption ? el('p', { class: 'fig-caption' }, [fig.caption]) : null]);
}

/* ---------- fraction ---------- */
function fraction(fig) {
  const parts = Math.max(1, Math.min(Number(fig.parts), 24));
  const shaded = Math.max(0, Math.min(Number(fig.shaded), parts));
  let nodes;
  let w = 120;
  if (fig.style === 'bar') {
    w = 260;
    const pw = 240 / parts;
    nodes = Array.from({ length: parts }, (_, i) =>
      svg('rect', { x: 10 + i * pw, y: 20, width: pw, height: 40, class: i < shaded ? 'fig-shape shaded' : 'fig-shape' }));
  } else {
    const C = 60;
    const R = 52;
    nodes = Array.from({ length: parts }, (_, i) => {
      const a0 = (2 * Math.PI * i) / parts - Math.PI / 2;
      const a1 = (2 * Math.PI * (i + 1)) / parts - Math.PI / 2;
      const large = a1 - a0 > Math.PI ? 1 : 0;
      const d = parts === 1
        ? `M ${C - R} ${C} a ${R} ${R} 0 1 0 ${2 * R} 0 a ${R} ${R} 0 1 0 ${-2 * R} 0`
        : `M ${C} ${C} L ${C + R * Math.cos(a0)} ${C + R * Math.sin(a0)} A ${R} ${R} 0 ${large} 1 ${C + R * Math.cos(a1)} ${C + R * Math.sin(a1)} Z`;
      return svg('path', { d, class: i < shaded ? 'fig-shape shaded' : 'fig-shape' });
    });
  }
  return el('div', { class: 'fig' }, [
    svgRoot(w, fig.style === 'bar' ? 80 : 120, nodes, 'Phân số'),
    fig.caption ? el('p', { class: 'fig-caption' }, [fig.caption]) : null,
  ]);
}

/* ---------- number line ---------- */
function numberline(fig) {
  const from = Number(fig.from);
  const to = Number(fig.to);
  const step = Number(fig.step) || 1;
  const W = 340;
  const x = (v) => 24 + ((v - from) / (to - from)) * (W - 48);
  const ticks = Math.round((to - from) / step);
  const every = Math.ceil((ticks + 1) / 11); // at most ~11 labels
  const marked = new Set((fig.marks || []).map((m) => Number(m.at)));
  const nodes = [svg('line', { x1: 10, y1: 40, x2: W - 6, y2: 40, class: 'fig-line' }),
    svg('polygon', { points: `${W - 6},35 ${W},40 ${W - 6},45`, class: 'fig-dot' })];
  for (let i = 0; i <= ticks; i++) {
    const v = Math.round((from + i * step) * 1000) / 1000;
    nodes.push(svg('line', { x1: x(v), y1: 34, x2: x(v), y2: 46, class: 'fig-line' }));
    if ((fig.labels !== false && i % every === 0) && !marked.has(v)) nodes.push(text(x(v), 60, v, 'fig-text fig-small'));
  }
  (fig.marks || []).forEach((m) => {
    const v = Number(m.at);
    nodes.push(svg('circle', { cx: x(v), cy: 40, r: 5, class: 'fig-mark' }));
    nodes.push(text(x(v), 18, m.text ?? v, String(m.text).includes('?') ? 'fig-text fig-ask' : 'fig-text'));
  });
  return el('div', { class: 'fig' }, [svgRoot(W, 72, nodes, 'Tia số'), fig.caption ? el('p', { class: 'fig-caption' }, [fig.caption]) : null]);
}

/* ---------- free scene ---------- */
function scene(fig) {
  return el('div', { class: 'fig' }, [sceneSvg(fig), fig.caption ? el('p', { class: 'fig-caption' }, [fig.caption]) : null]);
}

const RENDERERS = { scene, story, groups, bar, shape, clock, fraction, numberline };

/** Render a figure spec, or null if missing/unknown. Never throws (bad data -> no picture). */
export function figure(spec) {
  if (!spec || typeof spec !== 'object' || !RENDERERS[spec.type]) return null;
  try {
    const node = RENDERERS[spec.type](spec);
    node.classList.add(`fig--${spec.type}`);
    return node;
  } catch (err) {
    console.warn('Không vẽ được hình:', err);
    return null;
  }
}
