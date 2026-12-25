// Nút ẩn/hiện một khối nội dung (bản dịch, gợi ý, lời giải).
import { el } from '../dom.js';

/**
 * @param {HTMLElement} target khối có thuộc tính id, đang ẩn (hidden)
 * @param {{show: string, hide: string}} labels chữ trên nút khi khối đang ẩn / đang hiện
 */
export function revealButton(target, { show, hide }) {
  const button = el('button', {
    class: 'btn btn-ghost',
    type: 'button',
    'aria-expanded': String(!target.hidden),
    'aria-controls': target.id,
    onclick: () => {
      target.hidden = !target.hidden;
      button.setAttribute('aria-expanded', String(!target.hidden));
      button.textContent = target.hidden ? show : hide;
    },
  }, [target.hidden ? show : hide]);
  return button;
}
