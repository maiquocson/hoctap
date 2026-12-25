// Toàn bộ app là 1 trang. Trạng thái nằm trên URL hash dạng query để F5 / chia sẻ link vẫn giữ nguyên:
//   #g=lop3&s=toan&k=hk1&m=bt&l=t2
//   g = lớp, s = môn, k = học kỳ, m = chế độ (lt = lý thuyết, bt = bài tập, thi = ôn thi, tlv = tập làm văn, dich = dịch văn, do = toán đố), l = bài / dạng đề / bài dịch / bài đố
const KEYS = ['g', 's', 'k', 'm', 'l'];
const VALUE = /^[a-z0-9_-]{1,40}$/;
export const MODES = ['lt', 'bt', 'thi', 'tlv', 'dich', 'do'];

/** @returns {{g?:string,s?:string,k?:string,m?:string,l?:string,d?:string}} only well-formed values */
export function parseState(hash) {
  let params;
  try {
    params = new URLSearchParams(String(hash).replace(/^#\??/, ''));
  } catch {
    return {};
  }
  const state = {};
  for (const key of KEYS) {
    const value = params.get(key);
    if (value !== null && VALUE.test(value)) state[key] = value;
  }
  return state;
}

/** Serialize state (null/undefined values dropped) into a hash. */
export function toHash(state) {
  const params = new URLSearchParams();
  for (const key of KEYS) {
    if (state[key] !== undefined && state[key] !== null && state[key] !== '') params.set(key, String(state[key]));
  }
  return '#' + params.toString();
}

export function startRouter(onState) {
  const run = () => onState(parseState(location.hash));
  window.addEventListener('hashchange', run);
  run();
}
