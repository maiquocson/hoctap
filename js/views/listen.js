// Nút nghe tiếng Anh: thanh "Nghe / Nghe chậm" cho bài đọc và thẻ từ vựng bấm vào là đọc.
import { el } from '../dom.js';
import { getSpeaker, RATE_NORMAL, RATE_SLOW } from '../speech.js';

const NO_SUPPORT = 'Trình duyệt này không đọc được tiếng Anh. Bố mẹ mở app bằng Chrome hoặc Safari để nghe nhé.';
const NO_VOICE = 'Máy chưa có giọng tiếng Anh. Bố mẹ vào Cài đặt của máy, tìm "Chuyển văn bản thành giọng nói" rồi tải giọng tiếng Anh nhé.';
const FAILED = 'Chưa đọc được. Con kiểm tra mạng rồi bấm lại nhé.';

const STOP_LABEL = '⏹ Dừng';

function errorMessage(error) {
  return error === 'no-english-voice' || error === 'language-unavailable' || error === 'voice-unavailable' ? NO_VOICE : FAILED;
}

const statusLine = () => el('p', { class: 'muted listen-status', role: 'status' });

/** Đọc lần lượt các mục, tô nền mục đang đọc. */
function playItems(items, { rate, status, onDone = () => {} }) {
  const mark = (active) => items.forEach(({ node }, i) => node.classList.toggle('speaking', i === active));
  status.textContent = '';
  getSpeaker().play(items.map((item) => item.text), {
    rate,
    onItem: mark,
    onDone: (error) => {
      mark(-1);
      if (error) {
        status.textContent = errorMessage(error);
        status.scrollIntoView({ block: 'nearest' }); // danh sách từ dài, dòng báo lỗi có thể nằm ngoài màn hình
      }
      onDone();
    },
  });
}

function playButton(label, items, rate, status) {
  let playing = false;
  const button = el('button', {
    class: 'btn btn-ghost btn-small',
    type: 'button',
    onclick: () => {
      if (playing) {
        getSpeaker().stop();
        return;
      }
      playItems(items, {
        rate,
        status,
        onDone: () => {
          playing = false;
          button.textContent = label;
        },
      });
      // play() báo lỗi ngay thì status đã có chữ, nút giữ nguyên
      if (status.textContent) return;
      playing = true;
      button.textContent = STOP_LABEL;
    },
  }, [label]);
  return button;
}

function playButtons(items, status, label) {
  return el('div', { class: 'listen-bar' }, [
    playButton(label, items, RATE_NORMAL, status),
    playButton('🐢 Nghe chậm', items, RATE_SLOW, status),
  ]);
}

/** @param {{text: string, node: HTMLElement}[]} items các đoạn của bài đọc và phần tử đang hiện đoạn đó */
export function listenBar(items) {
  if (!getSpeaker()) return el('p', { class: 'muted' }, [NO_SUPPORT]);
  const status = statusLine();
  return el('div', {}, [playButtons(items, status, '🔊 Nghe cả bài'), status]);
}

/**
 * Danh sách từ, bấm vào từ nào nghe từ đó.
 * @param {[string, string][]} words cặp [tiếng Anh, nghĩa]
 * @param {{playAll?: boolean}} options
 */
export function wordList(words, { playAll = false } = {}) {
  const supported = Boolean(getSpeaker());
  const status = statusLine();
  const items = words.map(([en, vi]) => {
    const content = [
      el('span', { class: 'word-icon', 'aria-hidden': 'true' }, [supported ? '🔊' : '•']),
      el('span', {}, [el('strong', { lang: 'en' }, [en]), el('span', { class: 'word-vi' }, [vi])]),
    ];
    const node = supported
      ? el('button', {
          class: 'word',
          type: 'button',
          onclick: () => playItems([item], { rate: RATE_NORMAL, status }),
        }, content)
      : el('div', { class: 'word' }, content);
    const item = { text: en, node };
    return item;
  });
  return el('div', {}, [
    supported ? null : el('p', { class: 'muted' }, [NO_SUPPORT]),
    supported && playAll ? playButtons(items, status, '🔊 Nghe tất cả') : null,
    status,
    el('ul', { class: 'words' }, items.map(({ node }) => el('li', {}, [node]))),
  ]);
}
