const router = require('express').Router();
const { body } = require('express-validator');
const { q } = require('../db');
const { signToken, auth } = require('../auth');
const { ok, wrap, validate, HttpError, hashPassword, checkPassword } = require('../utils');

const USER_COLS = 'id, email, full_name fullName, position, department, role, must_change_password mustChangePassword';
const session = async (id) => {
  const [user] = await q(`SELECT ${USER_COLS} FROM users WHERE id = ?`, [id]);
  user.mustChangePassword = Boolean(user.mustChangePassword);
  return { token: signToken(user), user };
};

// POST /api/auth/login  body: { email, password }
router.post(
  '/login',
  body('email').isEmail().withMessage('รูปแบบอีเมลไม่ถูกต้อง').toLowerCase(),
  body('password').notEmpty().withMessage('กรุณากรอกรหัสผ่าน'),
  validate,
  wrap(async (req, res) => {
    const [row] = await q('SELECT id, password_hash FROM users WHERE email = ?', [req.body.email]);
    if (!row || !checkPassword(req.body.password, row.password_hash)) throw new HttpError(401, 'อีเมลหรือรหัสผ่านไม่ถูกต้อง');
    ok(res, await session(row.id), 'เข้าสู่ระบบสำเร็จ');
  })
);

// GET /api/auth/me
router.get('/me', auth(true), wrap(async (req, res) => ok(res, (await session(req.user.id)).user)));

// PUT /api/auth/change-password  body: { currentPassword, newPassword }
router.put(
  '/change-password',
  auth(true),
  body('newPassword').isLength({ min: 8 }).withMessage('รหัสผ่านอย่างน้อย 8 ตัว').matches(/\d/).withMessage('ต้องมีตัวเลข'),
  validate,
  wrap(async (req, res) => {
    const [row] = await q('SELECT password_hash FROM users WHERE id = ?', [req.user.id]);
    if (!checkPassword(req.body.currentPassword, row.password_hash)) throw new HttpError(400, 'รหัสผ่านเดิมไม่ถูกต้อง');
    await q('UPDATE users SET password_hash = ?, must_change_password = 0 WHERE id = ?', [hashPassword(req.body.newPassword), req.user.id]);
    ok(res, await session(req.user.id), 'เปลี่ยนรหัสผ่านสำเร็จ');
  })
);

module.exports = router;
module.exports.USER_COLS = USER_COLS;
