// 3 màn:
//   1. Trang chủ:        chọn lớp + môn                         (#g=lop3)
//   2. Danh sách bài:    các bài học, cuối cùng là Ôn tập HK1    (#g=lop3&s=toan&k=hk1)
//   3a. Bài học:         tab Lý thuyết | Bài tập                 (#...&l=t2&m=lt|bt)
//   3b. Ôn tập:          đề tổng hợp                             (#...&m=thi)
//   3c. Tập làm văn:     dạng đề + dàn ý + bài mẫu (nếu môn có)  (#...&m=tlv&l=w1)
//   3d. Dịch văn:        bài đọc tiếng Anh + bản dịch ẩn (nếu có) (#...&m=dich&l=d1 cả học kỳ, &l=t2 theo bài học)
//   3e. Toán đố:         bài toán kể thành tình huống, gợi ý + lời giải ẩn (nếu có) (#...&m=do, &l như Dịch văn)
// Bài tập / Ôn tập: mỗi lần mở là 1 đề ngẫu nhiên mới, không lặp câu đã ra cho tới khi hết kho.
import { el, clear } from './dom.js';
import { startRouter, toHash } from './router.js';
import { loadCatalog, loadSubject, loadWriting, loadTranslation, loadPuzzles } from './data.js';
import { buildLessonTest, buildExam } from './quiz-engine.js';
import { getBest, getLastGrade, setLastGrade, getRound, saveRound } from './storage.js';
import { theoryBlock } from './views/lesson.js';
import { quizView } from './views/quiz.js';
import { writingView } from './views/writing.js';
import { lessonTranslationView, semesterTranslationView } from './views/translation.js';
import { lessonPuzzleView, semesterPuzzleView } from './views/puzzle.js';
import { videoBlock } from './views/video.js';

const app = document.getElementById('app');
const titleEl = document.getElementById('page-title');
const backEl = document.getElementById('back-link');
const studentEl = document.getElementById('student');
let renderToken = 0;

/* Phần học thêm: học kỳ có khai báo khoá `key` trong catalog thì hiện tab trong bài và 1 dòng trong danh sách. */
const EXTRAS = [
  {
    mode: 'dich', key: 'translation', tab: '🌐 Dịch văn', name: 'Dịch văn', icon: '✎', note: 'đọc bài tiếng Anh rồi tự dịch',
    load: loadTranslation,
    lessonView: lessonTranslationView,
    semesterView: (doc, itemId, hashFor) => semesterTranslationView({ doc, passageId: itemId, hashFor }),
  },
  {
    mode: 'do', key: 'puzzles', tab: '🧩 Toán đố', name: 'Toán đố', icon: '?', note: 'trộn mọi bài, con tự đoán cách giải',
    load: loadPuzzles,
    lessonView: lessonPuzzleView,
    semesterView: (doc, itemId, hashFor) => semesterPuzzleView({ doc, puzzleId: itemId, hashFor }),
  },
];
const extrasOf = (semester) => EXTRAS.filter((extra) => semester[extra.key]);
const activeExtra = (semester, mode) => extrasOf(semester).find((extra) => extra.mode === mode);

const byId = (list, id) => list.find((x) => x.id === id);

function chip(label, hash, active, badge = null) {
  return el('a', { class: `chip${active ? ' active' : ''}`, href: hash, 'aria-current': active ? 'true' : null }, [label, badge]);
}

function scoreBadge(score) {
  const cls = score >= 8 ? 'good' : score >= 5 ? 'ok' : 'low';
  return el('span', { class: `badge ${cls}`, title: 'Điểm cao nhất' }, [String(score)]);
}

function bestBadge(poolKey) {
  const best = getBest(poolKey);
  return best ? scoreBadge(best.score) : null;
}

/* ---------- 1. Trang chủ: lớp + học kỳ + môn ---------- */
function indexPage(catalog, grade, semesterId) {
  const semesters = catalog.semesters || [{ id: 'hk1', name: 'Học kỳ 1' }];
  const current = byId(semesters, semesterId) || semesters[0];
  const tiles = grade.subjects.map((s) => {
    const sem = byId(s.semesters, current.id);
    const inner = [
      el('span', { class: 'tile-icon', 'aria-hidden': 'true' }, [s.icon || '📚']),
      el('span', { class: 'tile-title' }, [s.name]),
      el('span', { class: 'tile-sub' }, [sem ? current.name : 'Chưa có bài']),
    ];
    return sem
      ? el('a', { class: 'tile', href: toHash({ g: grade.id, k: sem.id, s: s.id }) }, inner)
      : el('div', { class: 'tile tile-off', 'aria-disabled': 'true' }, inner);
  });
  return {
    title: `📚 ${catalog.appTitle}`,
    back: null,
    body: [
      el('p', { class: 'label' }, ['Lớp']),
      el('nav', { class: 'chips', 'aria-label': 'Chọn lớp' },
        catalog.grades.map((g) => chip(g.name, toHash({ g: g.id, k: current.id }), g.id === grade.id))),
      el('p', { class: 'label' }, ['Học kỳ']),
      el('nav', { class: 'chips', 'aria-label': 'Chọn học kỳ' },
        semesters.map((sem) => chip(sem.name, toHash({ g: grade.id, k: sem.id }), sem.id === current.id))),
      el('p', { class: 'label' }, ['Môn học']),
      el('div', { class: 'tiles' }, tiles),
    ],
  };
}

/* ---------- 2. Danh sách bài học + Ôn tập ---------- */
function listPage(catalog, ctx) {
  const { grade, subject, semester, doc } = ctx;
  const base = { g: grade.id, s: subject.id, k: semester.id };
  const cfg = catalog.quiz;
  const rows = doc.lessons.map((lesson, i) => el('li', {}, [
    el('a', { class: 'row', href: toHash({ ...base, l: lesson.id, m: 'lt' }) }, [
      el('span', { class: 'row-num', 'aria-hidden': 'true' }, [String(i + 1)]),
      el('span', { class: 'row-title' }, [lesson.title]),
      bestBadge(`${semester.file}:${lesson.id}`),
      el('span', { class: 'row-arrow', 'aria-hidden': 'true' }, ['›']),
    ]),
  ]));
  for (const extra of extrasOf(semester)) {
    rows.push(el('li', {}, [
      el('a', { class: 'row row-exam', href: toHash({ ...base, m: extra.mode }) }, [
        el('span', { class: 'row-num', 'aria-hidden': 'true' }, [extra.icon]),
        el('span', { class: 'row-title' }, [`${extra.name} ${semester.name}`, el('small', {}, [` – ${extra.note}`])]),
        el('span', { class: 'row-arrow', 'aria-hidden': 'true' }, ['›']),
      ]),
    ]));
  }
  rows.push(el('li', {}, [
    el('a', { class: 'row row-exam', href: toHash({ ...base, m: 'thi' }) }, [
      el('span', { class: 'row-num', 'aria-hidden': 'true' }, ['★']),
      el('span', { class: 'row-title' }, [`Ôn tập ${semester.name}`, el('small', {}, [' – đề tổng hợp tất cả các bài'])]),
      bestBadge(`${semester.file}:exam`),
      el('span', { class: 'row-arrow', 'aria-hidden': 'true' }, ['›']),
    ]),
  ]));
  return {
    title: `${subject.name} ${grade.name} · ${semester.name}`,
    back: toHash({ g: grade.id, k: semester.id }),
    body: [
      doc.lessons.length ? null : el('p', { class: 'muted' }, ['Môn này chưa có bài học.']),
      el('ol', { class: 'list' }, rows),
    ],
  };
}

/* ---------- 3. Bài học (Lý thuyết | Bài tập) và Ôn tập ---------- */
/** Make a fresh random test, remember which questions were used, return the quiz element. */
function freshQuiz(catalog, ctx, { isExam, lesson }) {
  const { grade, subject, semester, doc } = ctx;
  const poolKey = `${semester.file}:${isExam ? 'exam' : lesson.id}`;
  const size = catalog.quiz.questionsPerTest;
  const round = getRound(poolKey);
  const built = isExam ? buildExam(doc.lessons, round.used, size) : buildLessonTest(lesson, round.used, size);
  const next = built.newRound
    ? { used: built.used, tests: 1, round: round.round + 1 }
    : { used: built.used, tests: round.tests + 1, round: round.round };
  saveRound(poolKey, next);

  const bank = isExam ? doc.lessons.reduce((n, l) => n + l.questions.length, 0) : lesson.questions.length;
  const left = Math.max(0, bank - next.used.length);
  const info = `Đề số ${next.tests} (vòng ${next.round}) · ${built.test.length} câu ngẫu nhiên · `
    + `kho còn ${left}/${bank} câu chưa ra${built.newRound && round.used.length ? ' · đã làm hết kho, bắt đầu vòng mới 🎉' : ''}`;

  const holder = el('div', {});
  const mount = () => holder.replaceChildren(quizView({
    test: built.test,
    poolKey,
    info,
    newTest: () => {
      holder.replaceWith(freshQuiz(catalog, ctx, { isExam, lesson }));
      window.scrollTo({ top: 0 });
    },
    meta: {
      student: grade.student || 'Con',
      grade: grade.name, subject: subject.name, semester: semester.name,
      lesson: isExam ? `Ôn tập tổng hợp ${semester.name}` : lesson.title,
      testName: isExam ? `Đề ôn tập số ${next.tests}` : `Bài tập đề số ${next.tests}`,
    },
  }));
  mount();
  return holder;
}

async function lessonPage(catalog, ctx, state) {
  const { grade, subject, semester, doc } = ctx;
  const lesson = byId(doc.lessons, state.l);
  const base = { g: grade.id, s: subject.id, k: semester.id, l: lesson.id };
  const extra = activeExtra(semester, state.m);
  const mode = extra ? extra.mode : state.m === 'bt' ? 'bt' : 'lt';
  const index = doc.lessons.indexOf(lesson);

  const body = [
    el('nav', { class: 'chips tabs', 'aria-label': 'Phần học' }, [
      chip('📘 Lý thuyết', toHash({ ...base, m: 'lt' }), mode === 'lt'),
      chip('✏️ Bài tập', toHash({ ...base, m: 'bt' }), mode === 'bt', bestBadge(`${semester.file}:${lesson.id}`)),
      ...extrasOf(semester).map((x) => chip(x.tab, toHash({ ...base, m: x.mode }), x === extra)),
    ]),
  ];
  if (mode === 'lt') {
    body.push(theoryBlock(lesson.theory));
    body.push(videoBlock(lesson.videos));
    body.push(el('a', { class: 'btn btn-wide', href: toHash({ ...base, m: 'bt' }) }, ['✏️ Làm bài tập bài này']));
  } else if (extra) {
    body.push(extra.lessonView(await extra.load(semester[extra.key]), lesson.id));
  } else {
    body.push(freshQuiz(catalog, ctx, { isExam: false, lesson }));
  }
  const numbered = /^(Bài\s+\d|Sử\s+–|Địa\s+–)/u.test(lesson.title); // tiêu đề đã có số bài thì không thêm nữa
  return { title: numbered ? lesson.title : `Bài ${index + 1}. ${lesson.title}`, back: toHash({ g: grade.id, s: subject.id, k: semester.id }), body };
}

function examTabs(ctx, mode) {
  const { grade, subject, semester } = ctx;
  if (!semester.writing) return null;
  const base = { g: grade.id, s: subject.id, k: semester.id };
  return el('nav', { class: 'chips tabs', 'aria-label': 'Phần ôn tập' }, [
    chip('📝 Trắc nghiệm', toHash({ ...base, m: 'thi' }), mode === 'thi', bestBadge(`${semester.file}:exam`)),
    chip('✍️ Tập làm văn', toHash({ ...base, m: 'tlv' }), mode === 'tlv'),
  ]);
}

function examPage(catalog, ctx) {
  const { grade, subject, semester } = ctx;
  return {
    title: `Ôn tập ${semester.name} – ${subject.name}`,
    back: toHash({ g: grade.id, s: subject.id, k: semester.id }),
    body: [examTabs(ctx, 'thi'), freshQuiz(catalog, ctx, { isExam: true })],
  };
}

async function writingPage(ctx, state) {
  const { grade, subject, semester } = ctx;
  const base = { g: grade.id, s: subject.id, k: semester.id, m: 'tlv' };
  const doc = await loadWriting(semester.writing);
  return {
    title: `Tập làm văn – ${subject.name} ${grade.name}`,
    back: toHash({ g: grade.id, s: subject.id, k: semester.id }),
    body: [examTabs(ctx, 'tlv'), writingView({ doc, typeId: state.l, hashFor: (id) => toHash({ ...base, l: id }) })],
  };
}

async function extraPage({ grade, subject, semester }, state, extra) {
  const base = { g: grade.id, s: subject.id, k: semester.id };
  const doc = await extra.load(semester[extra.key]);
  return {
    title: `${extra.name} ${semester.name} – ${subject.name} ${grade.name}`,
    back: toHash(base),
    body: [extra.semesterView(doc, state.l, (id) => toHash({ ...base, m: extra.mode, l: id }))],
  };
}

/* ---------- Render ---------- */
async function resolvePage(state) {
  const catalog = await loadCatalog();
  const grade = byId(catalog.grades, state.g) || byId(catalog.grades, getLastGrade()) || catalog.grades[0];
  setLastGrade(grade.id);
  studentEl.textContent = `👦 ${grade.student || 'Con'}`;

  const subject = byId(grade.subjects, state.s);
  if (!subject) return indexPage(catalog, grade, state.k);
  const semester = byId(subject.semesters, state.k);
  if (!semester) return indexPage(catalog, grade, state.k);
  if (state.m === 'tlv' && semester.writing) return writingPage({ grade, subject, semester }, state);
  const ctx = { grade, subject, semester, doc: await loadSubject(semester.file) };

  if (state.m === 'thi') return examPage(catalog, ctx);
  if (state.l && byId(ctx.doc.lessons, state.l)) return lessonPage(catalog, ctx, state);
  const extra = activeExtra(semester, state.m);
  if (extra) return extraPage(ctx, state, extra);
  return listPage(catalog, ctx);
}

function show(page) {
  titleEl.textContent = page.title;
  document.title = page.title;
  backEl.hidden = !page.back;
  if (page.back) backEl.setAttribute('href', page.back);
  clear(app);
  app.append(...page.body.filter(Boolean));
}

async function render(state) {
  const token = ++renderToken;
  app.setAttribute('aria-busy', 'true');
  try {
    const page = await resolvePage(state);
    if (token === renderToken) show(page);
  } catch (err) {
    console.error(err);
    if (token === renderToken) {
      show({ title: 'Ôi, có lỗi rồi', back: '#', body: [el('div', { class: 'card error' }, ['Không tải được bài học. Con kiểm tra mạng rồi thử lại nhé.'])] });
    }
  } finally {
    if (token === renderToken) app.removeAttribute('aria-busy');
  }
}

// Có bản mới (sw.js đổi) thì tải lại trang ở lần chuyển trang kế tiếp — không cắt ngang khi bé đang làm bài.
// Quay lại app (mở lại từ màn hình chính) thì kiểm tra bản mới.
let updateReady = false;
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  const hadController = Boolean(navigator.serviceWorker.controller);
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hadController) updateReady = true;
  });
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js')
      .then((reg) => {
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') reg.update().catch(() => {});
        });
      })
      .catch((err) => console.warn('SW lỗi:', err));
  });
}

startRouter((state) => {
  if (updateReady) {
    updateReady = false;
    location.reload(); // hash mới đã nằm trên URL nên tải lại đúng trang bé vừa chọn
    return;
  }
  render(state);
  window.scrollTo({ top: 0 });
});
