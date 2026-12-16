const crypto = require('crypto');

// ใช้ scrypt ที่มากับ Node.js — ไม่ต้องติดตั้ง package เพิ่ม (เหมาะกับสนามแข่งแบบ offline)
// รูปแบบที่เก็บใน DB: "<salt hex>:<hash hex>"
const KEY_LENGTH = 64;

function hashPassword(plain) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(plain, salt, KEY_LENGTH).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(plain, stored) {
  if (typeof plain !== 'string' || typeof stored !== 'string') return false;
  const [salt, hash] = stored.split(':');
  if (!salt || !hash) return false;
  const expected = Buffer.from(hash, 'hex');
  const actual = crypto.scryptSync(plain, salt, KEY_LENGTH);
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
}

/** สุ่มรหัสผ่านชั่วคราว 10 ตัวอักษร (ใช้ตอน Reset Password) */
function generateTempPassword() {
  return crypto.randomBytes(8).toString('base64url').slice(0, 10);
}

module.exports = { hashPassword, verifyPassword, generateTempPassword };
