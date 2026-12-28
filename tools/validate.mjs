#!/usr/bin/env node
// Kiểm tra dữ liệu bài học JSON.
// Dùng: node tools/validate.mjs                 (kiểm tra mọi file trong catalog)
//       node tools/validate.mjs data/lop3/toan_hk1.json   (kiểm tra 1 file)
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { splitByWords } from '../js/vocab.js';
import { COLORS } from '../js/views/scene.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DATA = join(ROOT, 'data');
const MIN_QUESTIONS_PER_LESSON = 25;
const OPTION_COUNT = 4;
const MIN_HINT_LENGTH = 40;
const MIN_MEMORIZE = 3;
// Đáp án đúng dài hơn hẳn mọi lựa chọn sai thì bé đoán được mà không cần hiểu bài.
const GUESSABLE_RATIO = 1.4;
const GUESSABLE_EXTRA_CHARS = 8;
// Đáp án bị xáo trộn khi hiển thị nên không được nhắc tới vị trí/chữ cái.
const POSITIONAL_OPTION = /(đáp án|ý) (trên|dưới)|\bcả [abcd] (và|,) [abcd]\b|^[abcd]\s*(và|,)\s*[abcd]\s*$|all of the above|none of the above|tất cả (các )?(đáp án|ý)/iu;
const ID_PATTERN = /^[a-z0-9_-]+$/;

const isNonEmptyString = (v) => typeof v === 'string' && v.trim().length > 0;

const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;

/** lesson.videos (không bắt buộc): [{ id: YouTube id 11 ký tự, title, channel?, note? }] */
function validateVideos(videos, where, errors) {
  if (videos === undefined) return;
  if (!Array.isArray(videos)) {
    errors.push(`${where}: "videos" phải là mảng`);
    return;
  }
  const seen = new Set();
  videos.forEach((v, i) => {
    const w = `${where} > videos[${i}]`;
    if (!v || typeof v !== 'object') return errors.push(`${w}: phải là object`);
    if (typeof v.id !== 'string' || !YOUTUBE_ID.test(v.id)) errors.push(`${w}: id YouTube sai (cần 11 ký tự)`);
    else if (seen.has(v.id)) errors.push(`${w}: trùng video`);
    seen.add(v.id);
    if (!isNonEmptyString(v.title)) errors.push(`${w}: thiếu title`);
    for (const k of ['channel', 'note']) {
      if (v[k] !== undefined && !isNonEmptyString(v[k])) errors.push(`${w}: ${k} phải là chuỗi`);
    }
  });
}

function validateTheory(theory, where, errors) {
  if (!theory || typeof theory !== 'object') {
    errors.push(`${where}: thiếu "theory"`);
    return;
  }
  if (!isNonEmptyString(theory.intro)) errors.push(`${where}: theory.intro rỗng`);
  if (!Array.isArray(theory.sections) || theory.sections.length === 0) {
    errors.push(`${where}: theory.sections phải có ít nhất 1 mục`);
  } else {
    theory.sections.forEach((s, i) => {
      if (!isNonEmptyString(s.heading)) errors.push(`${where}: sections[${i}].heading rỗng`);
      if (!isNonEmptyString(s.content)) errors.push(`${where}: sections[${i}].content rỗng`);
      validateFigure(s.figure, `${where}: sections[${i}]`, errors);
      if (s.examples !== undefined && !(Array.isArray(s.examples) && s.examples.every(isNonEmptyString))) {
        errors.push(`${where}: sections[${i}].examples phải là mảng chuỗi`);
      }
    });
  }
  validateVocab(theory.vocab, where, errors);
  if (!Array.isArray(theory.memorize) || theory.memorize.length < MIN_MEMORIZE || !theory.memorize.every(isNonEmptyString)) {
    errors.push(`${where}: theory.memorize cần >= ${MIN_MEMORIZE} ý (chuỗi)`);
  }
}

/** Từ vựng bấm để nghe (không bắt buộc): [[en, vi]]; phần en chỉ được là tiếng Anh vì máy đọc nguyên văn. */
export function validateVocab(vocab, where, errors) {
  if (vocab === undefined) return;
  if (!Array.isArray(vocab) || !vocab.length) {
    errors.push(`${where}: theory.vocab phải là mảng có ít nhất 1 từ`);
    return;
  }
  const seen = new Set();
  vocab.forEach((pair, i) => {
    if (!Array.isArray(pair) || pair.length !== 2 || !pair.every(isNonEmptyString)) {
      errors.push(`${where}: vocab[${i}] phải là [tiếng Anh, nghĩa]`);
      return;
    }
    const [en] = pair;
    if (!/^[A-Za-z][A-Za-z' ,.?!/-]*$/.test(en)) errors.push(`${where}: vocab[${i}] "${en}" có ký tự không phải tiếng Anh`);
    if (seen.has(en.toLowerCase())) errors.push(`${where}: vocab trùng từ "${en}"`);
    seen.add(en.toLowerCase());
  });
}

const FIGURE_TYPES = new Set(['story', 'groups', 'bar', 'shape', 'clock', 'fraction', 'numberline', 'scene']);
const SHAPE_NAMES = new Set(['rect', 'square', 'triangle', 'circle', 'rhombus', 'parallelogram', 'trapezoid', 'hexagon']);
const isCount = (v) => v === '?' || (Number.isInteger(v) && v >= 0 && v <= 100);
const isNum = (v) => typeof v === 'number' && Number.isFinite(v);

// Toạ độ/kích thước bắt buộc của từng khối trong hình "scene" (xem js/views/scene.js).
const SCENE_NUMBERS = {
  rect: ['x', 'y', 'w', 'h'], circle: ['x', 'y', 'r'], pie: ['x', 'y', 'r', 'parts'], line: ['x1', 'y1', 'x2', 'y2'], text: ['x', 'y'], poly: [],
};
const isPoint = (p) => Array.isArray(p) && p.length === 2 && p.every(isNum);

function sceneItemError(it) {
  if (!it || !Object.hasOwn(SCENE_NUMBERS, it.k)) return 'k không hợp lệ';
  if (!SCENE_NUMBERS[it.k].every((key) => isNum(it[key]))) return `cần số ${SCENE_NUMBERS[it.k].join(', ')}`;
  if (it.k === 'poly' && !(Array.isArray(it.p) && it.p.length >= 3 && it.p.every(isPoint))) return 'poly cần p là >= 3 điểm [x, y]';
  if (it.k === 'pie' && !(Number.isInteger(it.parts) && it.parts >= 2 && it.parts <= 24
    && Number.isInteger(it.shaded ?? 0) && (it.shaded ?? 0) >= 0 && (it.shaded ?? 0) <= it.parts)) return 'pie cần parts 2-24, shaded 0..parts';
  if (it.k === 'text' && !isNonEmptyString(it.t)) return 'text cần t';
  const wrongColor = [it.c, it.s].find((name) => name !== undefined && !Object.hasOwn(COLORS, name));
  return wrongColor === undefined ? null : `không có màu "${wrongColor}"`;
}

/** Validate the optional "figure" (hình minh hoạ) spec. See docs/FIGURES.md */
export function validateFigure(fig, where, errors) {
  if (fig === undefined) return;
  const bad = (msg) => errors.push(`${where}: figure ${msg}`);
  if (!fig || typeof fig !== 'object' || !FIGURE_TYPES.has(fig.type)) return bad(`type phải là một trong ${[...FIGURE_TYPES].join(', ')}`);
  const items = (list) => Array.isArray(list) && list.every((it) => it && isNonEmptyString(it.icon) && it.icon.length <= 8 && isCount(it.count));
  switch (fig.type) {
    case 'story':
      if (!Array.isArray(fig.scenes) || fig.scenes.length < 1 || fig.scenes.length > 5) return bad('story cần 1-5 scenes');
      fig.scenes.forEach((sc, i) => { if (!sc || (sc.items !== undefined && !items(sc.items))) bad(`scenes[${i}].items sai (icon + count số/"?")`); });
      break;
    case 'groups':
      if (!isCount(fig.count) || !isCount(fig.each) || !isNonEmptyString(fig.icon)) bad('groups cần count, each (số hoặc "?") và icon');
      break;
    case 'bar':
      if (!Array.isArray(fig.rows) || fig.rows.length === 0) return bad('bar cần rows');
      fig.rows.forEach((r, i) => {
        if (!isNonEmptyString(r.label) || !Array.isArray(r.segments) || r.segments.length === 0 || !r.segments.every((sg) => isNum(sg.size) && sg.size > 0)) {
          bad(`rows[${i}] cần label và segments [{size>0, text}]`);
        }
      });
      break;
    case 'shape':
      if (!SHAPE_NAMES.has(fig.shape)) bad(`shape phải là ${[...SHAPE_NAMES].join(', ')}`);
      if (fig.labels !== undefined && !(Array.isArray(fig.labels) && fig.labels.every((l) => typeof l === 'string'))) bad('labels phải là mảng chuỗi');
      break;
    case 'clock':
      if (!Number.isInteger(fig.hour) || fig.hour < 0 || fig.hour > 23 || !Number.isInteger(fig.minute ?? 0) || (fig.minute ?? 0) < 0 || (fig.minute ?? 0) > 59) bad('clock cần hour 0-23, minute 0-59');
      break;
    case 'fraction':
      if (!Number.isInteger(fig.parts) || fig.parts < 1 || fig.parts > 24 || !Number.isInteger(fig.shaded) || fig.shaded < 0 || fig.shaded > fig.parts) bad('fraction cần parts 1-24, shaded 0..parts');
      break;
    case 'numberline':
      if (!isNum(fig.from) || !isNum(fig.to) || fig.to <= fig.from || (fig.step !== undefined && !(isNum(fig.step) && fig.step > 0))) return bad('numberline cần from < to, step > 0');
      if ((fig.to - fig.from) / (fig.step || 1) > 40) bad('numberline quá nhiều vạch (> 40)');
      break;
    case 'scene':
      if (!(fig.w > 0) || !(fig.h > 0) || !Array.isArray(fig.items) || fig.items.length === 0) return bad('scene cần w, h > 0 và items');
      fig.items.forEach((it, i) => {
        const problem = sceneItemError(it);
        if (problem) bad(`items[${i}] ${problem}`);
      });
      break;
    default:
      break;
  }
}

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** True when the hint contains the correct option verbatim (the hint must never give the answer away). */
export function hintRevealsAnswer(q) {
  if (!Array.isArray(q.options) || !Number.isInteger(q.answer) || typeof q.hint !== 'string') return false;
  const answer = String(q.options[q.answer] ?? '').trim().toLowerCase();
  if (answer.length < 2 && !/^\d$/.test(answer)) return false; // single letters like "a" are too common to judge
  const hint = q.hint.toLowerCase();
  // whole-token match: "17" must not match inside "170" or "1,7"
  const re = new RegExp(`(^|[^\\p{L}\\p{N}])${escapeRe(answer)}($|[^\\p{L}\\p{N}])`, 'u');
  if (!re.test(hint)) return false;
  // Repeating a value the question itself already gives (e.g. "chia hết cho 3" when the answer is 3) is not a leak.
  if (re.test(String(q.q).toLowerCase())) return false;
  // if the hint quotes every option equally (e.g. explains all choices), the answer is still revealed only by context;
  // count it as a leak anyway: authors must rephrase.
  return true;
}

/** True when the correct option is so much longer than every wrong one that its length gives it away. */
export function answerStandsOutByLength(q) {
  if (!Array.isArray(q.options) || !Number.isInteger(q.answer)) return false;
  const lengths = q.options.map((o) => String(o).length);
  const longestWrong = Math.max(...lengths.filter((_, i) => i !== q.answer));
  const correct = lengths[q.answer];
  return correct > longestWrong * GUESSABLE_RATIO && correct - longestWrong > GUESSABLE_EXTRA_CHARS;
}

function validateQuestion(q, where, seenIds, errors, warnings) {
  validateFigure(q.figure, where, errors);
  if (hintRevealsAnswer(q)) warnings.push(`${where}: LỘ ĐÁP ÁN – gợi ý chứa nguyên văn đáp án đúng "${q.options[q.answer]}"`);
  if (answerStandsOutByLength(q)) warnings.push(`${where}: DỄ ĐOÁN – đáp án đúng dài hơn hẳn các lựa chọn khác`);
  if (typeof q.hint === 'string' && /(chọn|đáp án( đúng)? là|đáp án)\s+[ABCD]\b/u.test(q.hint)) {
    warnings.push(`${where}: LỘ ĐÁP ÁN – gợi ý nhắc tới chữ cái đáp án (đáp án bị xáo trộn, và không được nói đáp án)`);
  }
  if (!isNonEmptyString(q.id) || !ID_PATTERN.test(q.id)) errors.push(`${where}: id không hợp lệ "${q.id}"`);
  else if (seenIds.has(q.id)) errors.push(`${where}: trùng id câu hỏi "${q.id}"`);
  else seenIds.add(q.id);

  if (!isNonEmptyString(q.q)) errors.push(`${where}: thiếu nội dung câu hỏi "q"`);
  if (!Array.isArray(q.options) || q.options.length !== OPTION_COUNT || !q.options.every(isNonEmptyString)) {
    errors.push(`${where}: options phải có đúng ${OPTION_COUNT} chuỗi`);
    return;
  }
  const normalized = q.options.map((o) => o.trim()); // case-sensitive: 'Hà Nội' vs 'hà nội' are different answers
  if (new Set(normalized).size !== OPTION_COUNT) errors.push(`${where}: có đáp án trùng nhau`);
  q.options.forEach((o, i) => {
    if (POSITIONAL_OPTION.test(o.trim())) errors.push(`${where}: options[${i}] nhắc vị trí đáp án (sẽ sai khi xáo trộn): "${o}"`);
  });
  if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer >= OPTION_COUNT) errors.push(`${where}: answer phải là số 0-3`);
  if (q.recall !== undefined && typeof q.recall !== 'boolean') errors.push(`${where}: recall phải là true/false`);
  // recall: true = câu học thuộc, không hiện gợi ý nên không bắt buộc có hint.
  if (q.recall !== true && (!isNonEmptyString(q.hint) || q.hint.trim().length < MIN_HINT_LENGTH)) errors.push(`${where}: hint quá ngắn (< ${MIN_HINT_LENGTH} ký tự)`);
}

export function validateFile(path) {
  const errors = [];
  const warnings = [];
  let doc;
  try {
    doc = JSON.parse(readFileSync(path, 'utf8'));
  } catch (e) {
    return { errors: [`${path}: JSON lỗi - ${e.message}`], warnings, stats: null };
  }
  if (!isNonEmptyString(doc.title)) errors.push(`${path}: thiếu "title"`);
  if (!Array.isArray(doc.lessons) || doc.lessons.length === 0) {
    errors.push(`${path}: "lessons" rỗng`);
    return { errors, warnings, stats: null };
  }
  const lessonIds = new Set();
  const questionIds = new Set();
  let total = 0;
  doc.lessons.forEach((lesson, li) => {
    const where = `${path} > lessons[${li}](${lesson.id})`;
    if (!isNonEmptyString(lesson.id) || !ID_PATTERN.test(lesson.id)) errors.push(`${where}: id bài không hợp lệ`);
    else if (lessonIds.has(lesson.id)) errors.push(`${where}: trùng id bài`);
    else lessonIds.add(lesson.id);
    if (!isNonEmptyString(lesson.title)) errors.push(`${where}: thiếu title`);
    validateTheory(lesson.theory, where, errors);
    validateVideos(lesson.videos, where, errors);
    if (!Array.isArray(lesson.questions)) {
      errors.push(`${where}: thiếu questions`);
      return;
    }
    if (lesson.questions.length < MIN_QUESTIONS_PER_LESSON) {
      errors.push(`${where}: chỉ có ${lesson.questions.length} câu, cần >= ${MIN_QUESTIONS_PER_LESSON}`);
    }
    const qTexts = new Set();
    lesson.questions.forEach((q, qi) => {
      validateQuestion(q, `${where} > q[${qi}](${q.id})`, questionIds, errors, warnings);
      const key = `${String(q.q).trim().toLowerCase()}|${(q.options || []).join('|')}`;
      if (qTexts.has(key)) warnings.push(`${where} > q[${qi}]: câu hỏi trùng nội dung`);
      qTexts.add(key);
    });
    total += lesson.questions.length;
  });
  return { errors, warnings, stats: { lessons: doc.lessons.length, questions: total } };
}

const WRITING_KINDS = new Set(['bai-van', 'doan-van']);
const strList = (v) => Array.isArray(v) && v.length > 0 && v.every(isNonEmptyString);

/** Tập làm văn: { title, intro, types: [{ id, name, kind, prompts, yeuCau, outline{moBai,thanBai,ketBai}, sample }] } */
export function validateWritingFile(path) {
  const errors = [];
  let doc;
  try {
    doc = JSON.parse(readFileSync(path, 'utf8'));
  } catch (e) {
    return { errors: [`${path}: JSON lỗi - ${e.message}`], stats: null };
  }
  if (!doc || typeof doc !== 'object') return { errors: [`${path}: không phải object`], stats: null };
  if (!isNonEmptyString(doc.title)) errors.push(`${path}: thiếu "title"`);
  if (!Array.isArray(doc.types) || doc.types.length === 0) return { errors: [...errors, `${path}: "types" rỗng`], stats: null };
  const ids = new Set();
  doc.types.forEach((t, i) => {
    const where = `${path} > types[${i}](${t?.id})`;
    if (!t || typeof t !== 'object') {
      errors.push(`${where}: phải là object`);
      return;
    }
    if (!isNonEmptyString(t.id) || !ID_PATTERN.test(t.id) || ids.has(t.id)) errors.push(`${where}: id thiếu/trùng/sai`);
    ids.add(t.id);
    if (!isNonEmptyString(t.name)) errors.push(`${where}: thiếu name`);
    if (!WRITING_KINDS.has(t.kind)) errors.push(`${where}: kind phải là bai-van | doan-van`);
    if (!strList(t.prompts)) errors.push(`${where}: thiếu prompts`);
    if (!strList(t.yeuCau)) errors.push(`${where}: thiếu yeuCau`);
    for (const k of ['moBai', 'thanBai', 'ketBai']) {
      if (!strList(t.outline?.[k])) errors.push(`${where}: dàn ý thiếu ${k}`);
    }
    const s = t.sample || {};
    if (!strList(s.thanBai)) errors.push(`${where}: bài mẫu thiếu thanBai`);
    if (t.kind === 'bai-van' && (!strList(s.moBai) || !strList(s.ketBai))) errors.push(`${where}: bài văn mẫu cần đủ mở bài và kết bài`);
    for (const k of ['moBai', 'ketBai']) {
      if (s[k] !== undefined && !(Array.isArray(s[k]) && s[k].every(isNonEmptyString))) errors.push(`${where}: sample.${k} sai kiểu`);
    }
  });
  return { errors, stats: { types: doc.types.length } };
}

/**
 * Dịch văn: { title, intro, passages: [{ id, lesson, title, titleVi, en[], vi[], words: [[en, vi]] }] }
 * Mỗi từ vựng phải có trong bài đọc và có trong nội dung bài học (Unit) tương ứng.
 */
export function validateTranslationDoc(doc, subjectDoc, path) {
  if (!isNonEmptyString(doc?.title)) return [`${path}: thiếu "title"`];
  if (!Array.isArray(doc.passages) || !doc.passages.length) return [`${path}: "passages" rỗng`];
  const errors = [];
  const ids = new Set();
  const lessonText = new Map(subjectDoc.lessons.map((l) => [l.id, JSON.stringify(l).toLowerCase()]));
  doc.passages.forEach((p, i) => {
    const where = `${path} > passages[${i}](${p?.id})`;
    if (!isNonEmptyString(p?.id) || !ID_PATTERN.test(p.id) || ids.has(p.id)) errors.push(`${where}: id thiếu/trùng/sai`);
    ids.add(p?.id);
    if (!isNonEmptyString(p?.title) || !isNonEmptyString(p?.titleVi)) errors.push(`${where}: thiếu title/titleVi`);
    if (!strList(p?.en) || !strList(p?.vi) || p.en.length !== p.vi.length) {
      errors.push(`${where}: en và vi phải có cùng số đoạn`);
      return;
    }
    if (!Array.isArray(p.words) || !p.words.length || !p.words.every((w) => strList(w) && w.length === 2)) {
      errors.push(`${where}: words phải là danh sách [tiếng Anh, nghĩa]`);
      return;
    }
    const taught = lessonText.get(p.lesson);
    if (!taught) errors.push(`${where}: không có bài học "${p.lesson}"`);
    for (const [word] of p.words) {
      if (!p.en.some((text) => splitByWords(text, [word]).some((part) => part.word))) errors.push(`${where}: "${word}" không có trong bài đọc`);
      if (taught && !taught.includes(word.toLowerCase())) errors.push(`${where}: "${word}" không có trong bài học ${p.lesson}`);
    }
  });
  for (const id of lessonText.keys()) {
    if (!doc.passages.some((p) => p?.lesson === id)) errors.push(`${path}: bài học ${id} chưa có bài dịch`);
  }
  return errors;
}

// Đề toán đố phải kể thành tình huống, không được gọi tên dạng toán.
const PUZZLE_GIVEAWAY = /ƯCLN|UCLN|BCNN|ước (số )?chung|bội (số )?chung|số nguyên tố|l(uỹ|ũy) thừa|trung bình cộng|tỉ lệ (thuận|nghịch)|tỉ số|xác suất|trục đối xứng|tâm đối xứng/iu;

/** Toán đố: { title, intro, puzzles: [{ id, lesson, title, problem, hint, solution[], answer }] } */
export function validatePuzzleDoc(doc, subjectDoc, path) {
  if (!isNonEmptyString(doc?.title)) return [`${path}: thiếu "title"`];
  if (!Array.isArray(doc.puzzles) || !doc.puzzles.length) return [`${path}: "puzzles" rỗng`];
  const errors = [];
  const ids = new Set();
  const lessonIds = subjectDoc.lessons.map((l) => l.id);
  doc.puzzles.forEach((p, i) => {
    const where = `${path} > puzzles[${i}](${p?.id})`;
    if (!isNonEmptyString(p?.id) || !ID_PATTERN.test(p.id) || ids.has(p.id)) errors.push(`${where}: id thiếu/trùng/sai`);
    ids.add(p?.id);
    for (const key of ['title', 'problem', 'hint', 'answer']) {
      if (!isNonEmptyString(p?.[key])) errors.push(`${where}: thiếu ${key}`);
    }
    if (!strList(p?.solution)) errors.push(`${where}: thiếu solution`);
    if (lessonIds.includes(p?.id)) errors.push(`${where}: id trùng với id bài học`);
    if (!lessonIds.includes(p?.lesson)) errors.push(`${where}: không có bài học "${p?.lesson}"`);
    validateFigure(p?.figure, where, errors);
    validateFigure(p?.solutionFigure, `${where} lời giải`, errors);
    const giveaway = `${p?.title} ${p?.problem}`.match(PUZZLE_GIVEAWAY);
    if (giveaway) errors.push(`${where}: đề nói thẳng dạng toán "${giveaway[0]}"`);
  });
  for (const id of lessonIds) {
    if (!doc.puzzles.some((p) => p?.lesson === id)) errors.push(`${path}: bài học ${id} chưa có toán đố`);
  }
  return errors;
}

const EXTRA_CHECKS = [
  { key: 'translation', items: 'passages', label: 'bài dịch văn', validate: validateTranslationDoc },
  { key: 'puzzles', items: 'puzzles', label: 'bài toán đố', validate: validatePuzzleDoc },
];

/** Kiểm tra mọi file học thêm (dịch văn, toán đố) khai báo trong catalog, trả về số file lỗi. */
function checkExtras() {
  return EXTRA_CHECKS.reduce((failed, check) => failed + checkExtra(check), 0);
}

function checkExtra({ key, items, label, validate }) {
  const catalog = JSON.parse(readFileSync(join(DATA, 'catalog.json'), 'utf8'));
  const semesters = catalog.grades.flatMap((g) => g.subjects.flatMap((s) => s.semesters)).filter((sem) => sem[key]);
  let failed = 0;
  for (const sem of semesters) {
    const file = join(DATA, sem[key]);
    let errors;
    let count = 0;
    try {
      const doc = JSON.parse(readFileSync(file, 'utf8'));
      errors = validate(doc, JSON.parse(readFileSync(join(DATA, sem.file), 'utf8')), file);
      count = doc[items]?.length ?? 0;
    } catch (e) {
      errors = [`${file}: ${e.message}`];
    }
    if (errors.length) {
      failed++;
      console.log(`✗ ${file}`);
      errors.slice(0, 50).forEach((e) => console.log('   - ' + e));
    } else console.log(`✓ ${file} — ${count} ${label}`);
  }
  return failed;
}

function isWritingFile(file) {
  try {
    const doc = JSON.parse(readFileSync(file, 'utf8'));
    return Boolean(doc && Array.isArray(doc.types) && !doc.lessons);
  } catch {
    return false;
  }
}

function writingFilesFromCatalog() {
  const catalog = JSON.parse(readFileSync(join(DATA, 'catalog.json'), 'utf8'));
  return catalog.grades.flatMap((g) => g.subjects.flatMap((s) => s.semesters
    .filter((sem) => sem.writing).map((sem) => join(DATA, sem.writing))));
}

function filesFromCatalog() {
  const catalog = JSON.parse(readFileSync(join(DATA, 'catalog.json'), 'utf8'));
  return catalog.grades.flatMap((g) => g.subjects.flatMap((s) => s.semesters.map((sem) => join(DATA, sem.file))));
}

function main() {
  const targets = process.argv.length > 2 ? process.argv.slice(2).map((p) => resolve(p)) : filesFromCatalog();
  let failed = 0;
  for (const file of targets) {
    if (!existsSync(file)) {
      console.log(`✗ THIẾU FILE ${file}`);
      failed++;
      continue;
    }
    if (isWritingFile(file)) {
      const res = validateWritingFile(file);
      if (res.errors.length) {
        failed++;
        console.log(`✗ ${file}`);
        res.errors.slice(0, 50).forEach((e) => console.log('   - ' + e));
      } else console.log(`✓ ${file} — ${res.stats.types} dạng đề tập làm văn`);
      continue;
    }
    const { errors, warnings, stats } = validateFile(file);
    if (errors.length) {
      failed++;
      console.log(`✗ ${file}`);
      errors.slice(0, 50).forEach((e) => console.log('   - ' + e));
      if (errors.length > 50) console.log(`   ... và ${errors.length - 50} lỗi khác`);
    } else {
      console.log(`✓ ${file} — ${stats.lessons} bài, ${stats.questions} câu`);
    }
    warnings.slice(0, 10).forEach((w) => console.log('   ! ' + w));
  }
  if (process.argv.length <= 2) {
    for (const file of writingFilesFromCatalog()) {
      if (!existsSync(file)) {
        console.log(`✗ THIẾU FILE ${file}`);
        failed++;
        continue;
      }
      const { errors, stats } = validateWritingFile(file);
      if (errors.length) {
        failed++;
        console.log(`✗ ${file}`);
        errors.slice(0, 50).forEach((e) => console.log('   - ' + e));
      } else {
        console.log(`✓ ${file} — ${stats.types} dạng đề tập làm văn`);
      }
    }
  }
  if (process.argv.length <= 2) failed += checkExtras();
  process.exit(failed ? 1 : 0);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
