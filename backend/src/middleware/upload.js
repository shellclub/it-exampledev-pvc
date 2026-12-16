/**
 * อัปโหลดไฟล์ด้วย multer
 *  - ตั้งชื่อไฟล์ใหม่แบบสุ่ม (กันชื่อซ้ำ/ชื่อแปลก ๆ และเดา URL ไม่ได้)
 *  - ตรวจทั้ง MIME type และนามสกุล
 *  - จำกัดขนาดไฟล์
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const AppError = require('../utils/AppError');
const { UPLOAD_ROOT } = require('../utils/files');

const TYPES = {
  pdf: { mimes: ['application/pdf'], exts: ['.pdf'] },
  image: { mimes: ['image/jpeg', 'image/png', 'image/webp'], exts: ['.jpg', '.jpeg', '.png', '.webp'] },
};

function createUploader({ folder, kinds, maxSizeMb, field }) {
  const dir = path.join(UPLOAD_ROOT, folder);
  fs.mkdirSync(dir, { recursive: true });

  const allowedMimes = kinds.flatMap((k) => TYPES[k].mimes);
  const allowedExts = kinds.flatMap((k) => TYPES[k].exts);

  const storage = multer.diskStorage({
    destination: dir,
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      cb(null, `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${ext}`);
    },
  });

  const upload = multer({
    storage,
    limits: { fileSize: maxSizeMb * 1024 * 1024, files: 1 },
    fileFilter: (req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      if (allowedMimes.includes(file.mimetype) && allowedExts.includes(ext)) return cb(null, true);
      return cb(AppError.badRequest(`อนุญาตเฉพาะไฟล์ ${allowedExts.join(', ')} (ไม่เกิน ${maxSizeMb} MB)`));
    },
  });

  return (req, res, next) => {
    upload.single(field)(req, res, (err) => {
      if (!err) {
        // ชื่อไฟล์ภาษาไทย: multer อ่านเป็น latin1 → แปลงกลับเป็น utf8
        if (req.file) req.file.originalname = Buffer.from(req.file.originalname, 'latin1').toString('utf8');
        return next();
      }
      if (err.code === 'LIMIT_FILE_SIZE') return next(AppError.badRequest(`ไฟล์ต้องมีขนาดไม่เกิน ${maxSizeMb} MB`));
      if (err.code === 'LIMIT_UNEXPECTED_FILE') return next(AppError.badRequest(`ชื่อฟิลด์ไฟล์ต้องเป็น "${field}"`));
      return next(err);
    });
  };
}

// หลักฐานประกอบการประเมิน: PDF หรือรูปภาพ ≤ 5 MB (ฟิลด์ "file")
const evidenceUpload = createUploader({ folder: 'evidences', kinds: ['pdf', 'image'], maxSizeMb: 5, field: 'file' });

// ลายเซ็นกรรมการ: รูปภาพ ≤ 2 MB (ฟิลด์ "signature")
const signatureUpload = createUploader({ folder: 'signatures', kinds: ['image'], maxSizeMb: 2, field: 'signature' });

// ไฟล์สำรองข้อมูล (.json) — เก็บใน memory ไม่บันทึกลงดิสก์ (ฟิลด์ "file", ไม่เกิน 100 MB)
const backupMulter = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 100 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => {
    if (path.extname(file.originalname).toLowerCase() === '.json') return cb(null, true);
    return cb(AppError.badRequest('ไฟล์สำรองต้องเป็นไฟล์ .json'));
  },
});
const backupUpload = (req, res, next) =>
  backupMulter.single('file')(req, res, (err) => {
    if (err?.code === 'LIMIT_FILE_SIZE') return next(AppError.badRequest('ไฟล์สำรองต้องไม่เกิน 100 MB'));
    return next(err);
  });

module.exports = { createUploader, evidenceUpload, signatureUpload, backupUpload };
