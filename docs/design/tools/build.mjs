/**
 * สร้างไฟล์ออกแบบทั้งหมดใน docs/design/
 *   node docs/design/tools/build.mjs
 *
 * ⚠️ ไฟล์ .drawio จะถูกเขียนทับ — ถ้าแก้ใน draw.io แล้ว ไม่ต้องรันสคริปต์นี้อีก
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { toDrawio, toSvg } from './lib.mjs';
import { flowPages } from './flows.mjs';
import { databasePages } from './database.mjs';
import { wireframePages } from './wireframes.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const previewDir = path.join(root, 'preview');
fs.mkdirSync(previewDir, { recursive: true });

const files = [
  ['01-flow-diagrams', flowPages()],
  ['02-database-er-class', databasePages()],
  ['03-screen-wireframes', wireframePages()],
];

for (const [name, pages] of files) {
  fs.writeFileSync(path.join(root, `${name}.drawio`), toDrawio(pages));
  pages.forEach((page, i) => {
    fs.writeFileSync(path.join(previewDir, `${name}-${i + 1}.svg`), toSvg(page));
  });
  console.log(`✔ ${name}.drawio (${pages.length} หน้า)`);
}
