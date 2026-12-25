// Tranh minh hoạ tự do (figure type "scene"): ghép từ hình khối màu, emoji, chữ, mũi tên trên một khung vẽ.
// Xem docs/FIGURES.md. Màu chỉ lấy theo tên trong bảng COLORS.
const SVG_NS = 'http://www.w3.org/2000/svg';
const ARROW = 7;
const DEFAULT_TEXT_SIZE = 13;

export const COLORS = {
  none: 'none', white: '#ffffff', dark: '#1f2a44', gray: '#cfd6e6', sky: '#dcefff', water: '#6fbdf2', deep: '#2f7fc1',
  grass: '#bfe3a5', green: '#4fae5b', sand: '#f6dfa8', wood: '#c98d4e', stone: '#aab2c5', red: '#e25555', orange: '#ffa84c',
  yellow: '#ffd84d', pink: '#ffb3c7', purple: '#a58be0', blue: '#4f7cff',
};
const color = (name, fallback) => COLORS[name] || fallback;

function svg(tag, attrs, content) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v !== undefined && v !== null) node.setAttribute(k, String(v));
  }
  if (content !== undefined) node.textContent = String(content);
  return node;
}

const outline = (it) => ({ fill: color(it.c, COLORS.white), stroke: color(it.s, COLORS.dark), 'stroke-width': it.sw ?? 1.5 });

function arrowHead(fromX, fromY, x, y, fill) {
  const a = Math.atan2(y - fromY, x - fromX);
  const corner = (turn) => `${x - ARROW * Math.cos(a + turn)},${y - ARROW * Math.sin(a + turn)}`;
  return svg('polygon', { points: `${x},${y} ${corner(0.45)} ${corner(-0.45)}`, fill });
}

function pie(it) {
  const at = (i) => {
    const a = (2 * Math.PI * i) / it.parts - Math.PI / 2;
    return `${it.x + it.r * Math.cos(a)} ${it.y + it.r * Math.sin(a)}`;
  };
  return Array.from({ length: it.parts }, (_, i) => svg('path', {
    d: `M ${it.x} ${it.y} L ${at(i)} A ${it.r} ${it.r} 0 0 1 ${at(i + 1)} Z`,
    ...outline({ ...it, c: i < (it.shaded || 0) ? it.c || 'orange' : 'white' }),
  }));
}

function line(it) {
  const stroke = color(it.c, COLORS.dark);
  return [
    svg('line', { x1: it.x1, y1: it.y1, x2: it.x2, y2: it.y2, stroke, 'stroke-width': it.sw ?? 2, 'stroke-dasharray': it.dash ? '5 4' : null }),
    it.end ? arrowHead(it.x1, it.y1, it.x2, it.y2, stroke) : null,
    it.start ? arrowHead(it.x2, it.y2, it.x1, it.y1, stroke) : null,
  ];
}

function label(it) {
  const node = svg('text', {
    x: it.x, y: it.y, class: String(it.t).includes('?') && !it.c ? 'fig-text fig-ask' : 'fig-text',
    'text-anchor': it.a || 'middle', 'dominant-baseline': 'central',
    transform: it.rot ? `rotate(${it.rot} ${it.x} ${it.y})` : null,
  }, it.t);
  // CSP của trang chặn thuộc tính style="..." nên phải gán qua node.style.
  node.style.fontSize = `${it.z || DEFAULT_TEXT_SIZE}px`;
  if (it.c) node.style.fill = color(it.c, COLORS.dark);
  return node;
}

const DRAW = {
  rect: (it) => [svg('rect', { x: it.x, y: it.y, width: it.w, height: it.h, rx: it.r, ...outline(it) })],
  circle: (it) => [svg('circle', { cx: it.x, cy: it.y, r: it.r, ...outline(it), 'fill-opacity': it.o })],
  poly: (it) => [svg('polygon', { points: it.p.map((pt) => pt.join(',')).join(' '), ...outline(it), 'stroke-linejoin': 'round' })],
  line,
  pie,
  text: (it) => [label(it)],
};
export const SCENE_KINDS = Object.keys(DRAW);

// role="img" che các chữ bên trong với trình đọc màn hình, nên gom chúng lại thành lời mô tả.
function describe(fig) {
  const labels = new Set(fig.items.filter((it) => it.k === 'text').map((it) => String(it.t)));
  return [fig.caption, ...labels].filter(Boolean).join(', ') || 'Hình minh hoạ';
}

/** @param {{w: number, h: number, items: object[], alt?: string, caption?: string}} fig */
export function sceneSvg(fig) {
  const root = svg('svg', { viewBox: `0 0 ${fig.w} ${fig.h}`, class: 'fig-svg', role: 'img', 'aria-label': fig.alt || describe(fig) });
  root.append(...fig.items.flatMap((it) => DRAW[it.k](it)).filter(Boolean));
  return root;
}
