#!/usr/bin/env node
// Gộp các file bài học lẻ thành 1 file môn học.
// Dùng: node tools/merge-parts.mjs <thư mục parts> <file đích> "<tiêu đề>"
//   vd: node tools/merge-parts.mjs data/_parts/lop3_toan data/lop3/toan_hk1.json "Toán lớp 3 – Học kỳ 1"
// Mỗi file trong thư mục parts là 1 bài: { id, title, theory, questions }. Thứ tự theo tên file (t1, t2, ...).
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { validateFile } from './validate.mjs';

const [, , partsDir, target, title] = process.argv;
if (!partsDir || !target || !title) {
  console.error('Dùng: node tools/merge-parts.mjs <thư mục parts> <file đích> "<tiêu đề>"');
  process.exit(2);
}

const natural = (a, b) => a.localeCompare(b, undefined, { numeric: true });
const files = readdirSync(partsDir).filter((f) => f.endsWith('.json')).sort(natural);
const lessons = files.map((f) => {
  try {
    return JSON.parse(readFileSync(join(partsDir, f), 'utf8'));
  } catch (e) {
    console.error(`✗ ${f}: JSON lỗi - ${e.message}`);
    process.exit(1);
  }
});

writeFileSync(target, JSON.stringify({ title, lessons }, null, 1) + '\n');
const { errors, warnings, stats } = validateFile(target);
const leaks = warnings.filter((w) => w.includes('LỘ ĐÁP ÁN'));
if (errors.length) {
  console.log(`✗ Đã gộp ${files.length} bài nhưng còn lỗi:`);
  errors.slice(0, 40).forEach((e) => console.log('   - ' + e));
  process.exit(1);
}
console.log(`✓ ${target} — ${stats.lessons} bài, ${stats.questions} câu`);
if (leaks.length) {
  console.log(`! ${leaks.length} gợi ý LỘ ĐÁP ÁN (phải sửa về 0):`);
  leaks.slice(0, 60).forEach((w) => console.log('   - ' + w.replace(/^.*?lessons/, 'lessons')));
}
