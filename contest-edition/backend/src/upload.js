const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const { HttpError } = require('./utils');

const DIR = path.join(__dirname, '..', 'uploads');
fs.mkdirSync(DIR, { recursive: true });
const TYPES = { '.pdf': 'application/pdf', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png' };

// PDF / JPG / PNG ไม่เกิน 5 MB ตั้งชื่อไฟล์ใหม่แบบสุ่ม
module.exports = multer({
  storage: multer.diskStorage({
    destination: DIR,
    filename: (req, f, cb) => cb(null, `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${path.extname(f.originalname).toLowerCase()}`),
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, f, cb) =>
    TYPES[path.extname(f.originalname).toLowerCase()] === f.mimetype ? cb(null, true) : cb(new HttpError(400, 'อนุญาตเฉพาะไฟล์ PDF, JPG, PNG')),
});
