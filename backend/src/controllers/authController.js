const authService = require('../services/authService');
const { success } = require('../utils/response');

// POST /api/auth/login  body: { email, password }
async function login(req, res) {
  const result = await authService.login(req.body.email, req.body.password);
  return success(res, result, 'เข้าสู่ระบบสำเร็จ');
}

// GET /api/auth/me
async function me(req, res) {
  const user = await authService.getMe(req.user.id);
  return success(res, user);
}

// PUT /api/auth/change-password  body: { currentPassword, newPassword }
async function changePassword(req, res) {
  const result = await authService.changePassword(req.user.id, req.body.currentPassword, req.body.newPassword);
  return success(res, result, 'เปลี่ยนรหัสผ่านสำเร็จ');
}

module.exports = { login, me, changePassword };
