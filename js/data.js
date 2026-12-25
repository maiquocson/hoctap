// Đọc catalog và file bài học (có cache trong bộ nhớ).
const cache = new Map();

async function fetchJson(path) {
  if (cache.has(path)) return cache.get(path);
  const promise = fetch(`data/${path}`, { cache: 'no-cache' }).then((res) => {
    if (!res.ok) throw new Error(`Không tải được dữ liệu (${res.status}): ${path}`);
    return res.json();
  });
  cache.set(path, promise);
  try {
    return await promise;
  } catch (err) {
    cache.delete(path);
    throw err;
  }
}

export const loadCatalog = () => fetchJson('catalog.json');

export async function loadSubject(file) {
  const doc = await fetchJson(file);
  if (!doc || !Array.isArray(doc.lessons)) throw new Error(`File dữ liệu sai cấu trúc: ${file}`);
  return doc;
}

export async function loadWriting(file) {
  const doc = await fetchJson(file);
  if (!doc || !Array.isArray(doc.types)) throw new Error(`File tập làm văn sai cấu trúc: ${file}`);
  return doc;
}

export async function loadTranslation(file) {
  const doc = await fetchJson(file);
  if (!doc || !Array.isArray(doc.passages)) throw new Error(`File dịch văn sai cấu trúc: ${file}`);
  return doc;
}

export async function loadPuzzles(file) {
  const doc = await fetchJson(file);
  if (!doc || !Array.isArray(doc.puzzles)) throw new Error(`File toán đố sai cấu trúc: ${file}`);
  return doc;
}

/** Resolve grade/subject/semester ids against the catalog. Returns null if any id is unknown. */
export function findInCatalog(catalog, gradeId, subjectId, semesterId) {
  const grade = catalog.grades.find((g) => g.id === gradeId);
  if (!grade) return null;
  if (!subjectId) return { grade };
  const subject = grade.subjects.find((s) => s.id === subjectId);
  if (!subject) return null;
  if (!semesterId) return { grade, subject };
  const semester = subject.semesters.find((s) => s.id === semesterId);
  if (!semester) return null;
  return { grade, subject, semester };
}
