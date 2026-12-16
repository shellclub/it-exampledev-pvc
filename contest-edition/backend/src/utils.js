const crypto = require('crypto');
const { validationResult } = require('express-validator');
const { q } = require('./db');

// error ที่มี HTTP status — throw แล้วไปจบที่ error handler ใน server.js
class HttpError extends Error {
  constructor(status, message, errors) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

// response มาตรฐาน { status, message, data }
const ok = (res, data = null, message = 'สำเร็จ', status = 200) => res.status(status).json({ status: 'success', message, data });

// ห่อ async handler ให้ error ไปที่ next()
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// ใช้ต่อท้ายกฎของ express-validator → 400 พร้อมชื่อช่องที่ผิด
const validate = (req, res, next) => {
  const result = validationResult(req);
  if (result.isEmpty()) return next();
  next(new HttpError(400, 'ข้อมูลไม่ครบหรือไม่ถูกต้อง', result.array().map((e) => ({ field: e.path, message: e.msg }))));
};

// รหัสผ่าน: scrypt + salt (มากับ Node ไม่ต้องติดตั้งเพิ่ม)
const hashPassword = (pw) => {
  const salt = crypto.randomBytes(16).toString('hex');
  return `${salt}:${crypto.scryptSync(pw, salt, 64).toString('hex')}`;
};
const checkPassword = (pw, stored) => {
  const [salt, hash] = String(stored).split(':');
  if (!salt || !hash) return false;
  const a = Buffer.from(hash, 'hex');
  const b = crypto.scryptSync(String(pw), salt, 64);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
};

// คะแนน: yes_no เต็ม 1, scale_4 เต็ม 4 → Σ (คะแนน ÷ เต็ม × น้ำหนัก)
const MAX = { yes_no: 1, scale_4: 4 };
const isValidScore = (type, s) => Number.isInteger(s) && (type === 'yes_no' ? s === 0 || s === 1 : s >= 1 && s <= 4);
function calcScore(items) {
  let total = 0;
  let max = 0;
  let count = 0;
  for (const i of items) {
    max += Number(i.weight);
    if (i.score === null || i.score === undefined || !isValidScore(i.evalType, i.score)) continue;
    total += (i.score / MAX[i.evalType]) * Number(i.weight);
    count += 1;
  }
  const r = (n) => Math.round(n * 100) / 100;
  return { total: r(total), max: r(max), percent: max ? r((total / max) * 100) : 0, count };
}
const grade = (p) => (p >= 90 ? 'ดีเยี่ยม' : p >= 80 ? 'ดีมาก' : p >= 70 ? 'ดี' : p >= 60 ? 'พอใช้' : 'ต้องปรับปรุง');

// รอบการประเมิน: ไม่ระบุ id = รอบที่เปิดใช้งานล่าสุด
const today = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Bangkok' });
const periodStatus = (p) => (!p.isActive ? 'inactive' : today() < p.startDate ? 'upcoming' : today() > p.endDate ? 'closed' : 'open');
const PERIOD_COLS = 'id, name, start_date startDate, end_date endDate, is_active isActive';
async function getPeriod(id) {
  const rows = id
    ? await q(`SELECT ${PERIOD_COLS} FROM evaluation_periods WHERE id = ?`, [id])
    : await q(`SELECT ${PERIOD_COLS} FROM evaluation_periods ORDER BY is_active DESC, start_date DESC LIMIT 1`);
  if (!rows[0]) throw new HttpError(404, 'ไม่พบรอบการประเมิน');
  return { ...rows[0], status: periodStatus(rows[0]) };
}
const assertOpen = (period) => {
  if (period.status !== 'open') throw new HttpError(403, 'อยู่นอกช่วงเวลาการประเมิน');
};

module.exports = { HttpError, ok, wrap, validate, hashPassword, checkPassword, isValidScore, calcScore, grade, periodStatus, PERIOD_COLS, getPeriod, assertOpen };
