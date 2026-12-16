const fs = require('fs');
const path = require('path');

const UPLOAD_ROOT = path.join(__dirname, '..', '..', 'uploads');

/** path ที่เก็บใน DB (เช่น "evidences/abc.pdf") → URL ที่ frontend เปิดได้ */
function fileUrl(relativePath) {
  return relativePath ? `/uploads/${relativePath}` : null;
}

/** ไฟล์ที่ multer บันทึก → path สัมพัทธ์จากโฟลเดอร์ uploads (ใช้ "/" เสมอ) */
function relativeFromUpload(file) {
  return path.relative(UPLOAD_ROOT, file.path).split(path.sep).join('/');
}

/** ลบไฟล์อัปโหลดแบบปลอดภัย — ไม่ยอมลบไฟล์นอกโฟลเดอร์ uploads และไม่ throw */
async function removeUpload(relativePath) {
  if (!relativePath) return;
  const full = path.resolve(UPLOAD_ROOT, relativePath);
  if (!full.startsWith(UPLOAD_ROOT + path.sep)) return;
  await fs.promises.unlink(full).catch(() => {});
}

/** ประเภทไฟล์จากนามสกุล: 'pdf' | 'image' | null */
function fileKind(relativePath) {
  if (!relativePath) return null;
  const ext = path.extname(relativePath).toLowerCase();
  if (ext === '.pdf') return 'pdf';
  if (['.jpg', '.jpeg', '.png', '.webp'].includes(ext)) return 'image';
  return null;
}

module.exports = { UPLOAD_ROOT, fileUrl, relativeFromUpload, removeUpload, fileKind };
