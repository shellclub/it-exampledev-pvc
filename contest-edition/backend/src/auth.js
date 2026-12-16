const jwt = require('jsonwebtoken');
const { HttpError } = require('./utils');

const secret = () => process.env.JWT_SECRET || 'dev-secret';

// JWT ลงนามด้วย HS256 + JWT_SECRET หมดอายุ 8 ชั่วโมง
const signToken = (u) =>
  jwt.sign({ id: u.id, role: u.role, mcp: Boolean(u.mustChangePassword) }, secret(), { algorithm: 'HS256', expiresIn: '8h' });

// ตรวจ token → 401 · allowMustChange = ใช้ได้แม้ยังไม่เปลี่ยนรหัสครั้งแรก
const auth =
  (allowMustChange = false) =>
  (req, res, next) => {
    const token = (req.headers.authorization || '').replace(/^Bearer /, '');
    try {
      req.user = jwt.verify(token, secret(), { algorithms: ['HS256'] });
    } catch {
      return next(new HttpError(401, 'กรุณาเข้าสู่ระบบ'));
    }
    if (req.user.mcp && !allowMustChange) return next(new HttpError(403, 'กรุณาเปลี่ยนรหัสผ่านก่อนใช้งาน'));
    next();
  };

// ตรวจบทบาท → 403
const role =
  (...roles) =>
  (req, res, next) =>
    roles.includes(req.user.role) ? next() : next(new HttpError(403, 'ไม่มีสิทธิ์เข้าถึง'));

module.exports = { signToken, auth, role };
