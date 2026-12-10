// Tạo DOM an toàn: chỉ dùng textContent, không bao giờ innerHTML với dữ liệu.

/**
 * el('button', { class: 'btn', onclick: fn, 'aria-label': 'x' }, ['text', childNode])
 * Attribute values starting with "on" must be functions (event listeners).
 */
export function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === undefined || value === null || value === false) continue;
    if (key.startsWith('on') && typeof value === 'function') {
      node.addEventListener(key.slice(2), value);
    } else if (key === 'class') {
      node.className = value;
    } else if (key === 'text') {
      node.textContent = value;
    } else if (key === 'href' && !/^#/.test(String(value))) {
      throw new Error('Chỉ cho phép link nội bộ (#...)');
    } else {
      node.setAttribute(key, value === true ? '' : String(value));
    }
  }
  append(node, children);
  return node;
}

function append(node, children) {
  for (const child of [].concat(children)) {
    if (child === null || child === undefined || child === false) continue;
    node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
}

/** Multi-line text -> one <p> per line (empty lines skipped). */
export function paragraphs(text, className) {
  return String(text)
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => el('p', { class: className }, [line]));
}

export function clear(node) {
  node.replaceChildren();
}
