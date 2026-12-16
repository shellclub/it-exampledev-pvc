const jwt = require('jsonwebtoken');
const AppError = require('../utils/AppError');

const JWT_ALGORITHM = 'HS256';

function getSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error('ยังไม่ได้ตั้งค่า JWT_SECRET');
  return secret;
}

/** สร้าง JWT ที่ลงนาม (sign) ด้วย secret ของเซิร์ฟเวอร์ */
function signToken(user) {
  return jwt.sign(
    { sub: user.id, email: user.email, role: user.role, mcp: Boolean(user.must_change_password) },
    getSecret(),
    { algorithm: JWT_ALGORITHM, expiresIn: process.env.JWT_EXPIRES_IN || '8h' },
  );
}

/** ตรวจ token จาก header "Authorization: Bearer <token>" → 401 ถ้าไม่มี/ไม่ถูกต้อง/หมดอายุ */
function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) {
    return next(AppError.unauthorized('กรุณาเข้าสู่ระบบ (ไม่พบ Token)'));
  }
  try {
    const payload = jwt.verify(token, getSecret(), { algorithms: [JWT_ALGORITHM] });
    req.user = { id: payload.sub, email: payload.email, role: payload.role, mustChangePassword: payload.mcp };
    return next();
  } catch (err) {
    const message = err.name === 'TokenExpiredError' ? 'Token หมดอายุ กรุณาเข้าสู่ระบบใหม่' : 'Token ไม่ถูกต้อง';
    return next(AppError.unauthorized(message));
  }
}

/** ตรวจบทบาท → 403 ถ้า role ไม่อยู่ในรายการที่อนุญาต. ใช้: authorize('admin') */
function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user) return next(AppError.unauthorized());
    if (!roles.includes(req.user.role)) return next(AppError.forbidden());
    return next();
  };
}

/** บังคับเปลี่ยนรหัสผ่านครั้งแรก — บล็อก API อื่น ๆ จนกว่าจะเปลี่ยน */
function requirePasswordChanged(req, res, next) {
  if (req.user && req.user.mustChangePassword) {
    return next(new AppError(403, 'กรุณาเปลี่ยนรหัสผ่านก่อนใช้งานระบบ', [{ code: 'MUST_CHANGE_PASSWORD' }]));
  }
  return next();
}

module.exports = { signToken, authenticate, authorize, requirePasswordChanged };
