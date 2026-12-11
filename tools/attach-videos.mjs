#!/usr/bin/env node
// Gắn video YouTube (đã kiểm tra) vào các bài học lẻ.
// Dùng: node tools/attach-videos.mjs <thư mục parts> <file video> <môn> "<bài>=<chủ đề>[+<chủ đề>],..."
//   vd: node tools/attach-videos.mjs data/_parts/lop3_congnghe data/_videos/candidates.json congnghe3 "t1=0,t2=1,t3=2"
// File video: { "<môn>": [ { topic, videos: [{ id, title, channel, note? }] } ] }. Chủ đề ghi theo số thứ tự.
// Ghi đè lesson.videos; bài không có trong danh sách giữ nguyên. Chạy merge-parts sau đó.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const MAX_VIDEOS_PER_LESSON = 4;
const [, , partsDir, videoFile, subjectKey, mapping] = process.argv;
if (!partsDir || !videoFile || !subjectKey || !mapping) {
  console.error('Dùng: node tools/attach-videos.mjs <parts> <file video> <môn> "t1=0,t2=1+2"');
  process.exit(2);
}

const topics = JSON.parse(readFileSync(videoFile, 'utf8'))[subjectKey];
if (!Array.isArray(topics)) {
  console.error(`Không có môn "${subjectKey}" trong ${videoFile}`);
  process.exit(1);
}

const YT_ID = /^[A-Za-z0-9_-]{11}$/;
const fail = (msg) => {
  console.error('✗ ' + msg);
  process.exit(1);
};

for (const pair of mapping.split(',').map((s) => s.trim()).filter(Boolean)) {
  const [lessonId, topicList] = pair.split('=');
  if (!/^[a-z0-9_-]+$/.test(lessonId || '') || !/^\d+(\+\d+)*$/.test(topicList || '')) fail(`Sai cú pháp "${pair}" (cần dạng t1=0+2)`);
  const file = join(partsDir, `${lessonId}.json`);
  if (!existsSync(file)) fail(`Không có ${file}`);
  const seen = new Set();
  const videos = topicList.split('+').flatMap((n) => {
    const topic = topics[Number(n)];
    if (!topic || !Array.isArray(topic.videos)) fail(`Không có chủ đề số ${n} (hoặc thiếu videos)`);
    for (const v of topic.videos) {
      if (!v || typeof v.id !== 'string' || !YT_ID.test(v.id) || typeof v.title !== 'string' || !v.title.trim()) {
        fail(`Chủ đề ${n}: video sai id/title ${JSON.stringify(v)}`);
      }
    }
    return topic.videos;
  }).filter((v) => !seen.has(v.id) && seen.add(v.id)).slice(0, MAX_VIDEOS_PER_LESSON)
    .map(({ id, title, channel, note }) => ({ id, title, ...(channel ? { channel } : {}), ...(note ? { note } : {}) }));
  const lesson = JSON.parse(readFileSync(file, 'utf8'));
  writeFileSync(file, JSON.stringify({ ...lesson, videos }, null, 1) + '\n');
  console.log(`✓ ${lessonId}: ${videos.length} video`);
}
