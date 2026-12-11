// Video YouTube minh hoạ cho bài học. Chỉ tải trình phát khi bé bấm "Xem" (nhẹ máy, không tự chạy).
// Dữ liệu: lesson.videos = [{ id: "<11 ký tự YouTube>", title, channel?, note? }]
import { el } from '../dom.js';

const YT_ID = /^[A-Za-z0-9_-]{11}$/;

function youtubeLink(id) {
  // el() chỉ cho link nội bộ, nên tự tạo link ngoài từ id đã kiểm tra.
  const a = document.createElement('a');
  a.href = `https://www.youtube.com/watch?v=${id}`;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  a.className = 'video-open';
  a.textContent = 'Mở trên YouTube ↗';
  return a;
}

function player(id, title) {
  const frame = document.createElement('iframe');
  frame.src = `https://www.youtube-nocookie.com/embed/${id}?rel=0&autoplay=1`;
  frame.title = title;
  frame.allow = 'accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen';
  frame.allowFullscreen = true;
  frame.referrerPolicy = 'strict-origin-when-cross-origin';
  return el('div', { class: 'video-frame' }, [frame]);
}

function videoItem(video) {
  const slot = el('div', {});
  const play = el('button', {
    type: 'button',
    class: 'btn btn-small',
    onclick: () => {
      const box = player(video.id, video.title);
      slot.replaceChildren(box);
      box.firstChild.focus();
    },
  }, ['▶ Xem']);
  slot.append(play);
  return el('li', { class: 'video-item' }, [
    el('p', { class: 'video-title' }, [video.title]),
    typeof video.channel === 'string' && video.channel ? el('p', { class: 'muted' }, ['Kênh: ', video.channel]) : null,
    typeof video.note === 'string' && video.note ? el('p', { class: 'muted' }, [video.note]) : null,
    el('div', { class: 'video-actions' }, [slot, youtubeLink(video.id)]),
  ]);
}

/** @param {Array<{id:string,title:string,channel?:string,note?:string}>|undefined} videos */
export function videoBlock(videos) {
  const list = Array.isArray(videos)
    ? videos.filter((v) => v && typeof v.id === 'string' && YT_ID.test(v.id) && typeof v.title === 'string' && v.title.trim())
    : [];
  if (!list.length) return null;
  return el('section', { class: 'card videos' }, [
    el('h3', {}, ['🎬 Xem video về bài này']),
    el('ul', { class: 'video-list' }, list.map(videoItem)),
  ]);
}
