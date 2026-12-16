const userService = require('../services/userService');
const { success, created } = require('../utils/response');

// GET /api/users?role=&search=&page=&limit=
async function list(req, res) {
  const { role, search } = req.query;
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 20;
  const result = await userService.list({ role, search, page, limit });
  return success(res, result);
}

// GET /api/users/:id
async function getById(req, res) {
  const user = await userService.getById(Number(req.params.id), req.user);
  return success(res, user);
}

// POST /api/users
async function create(req, res) {
  const { email, password, fullName, position, department, role } = req.body;
  const user = await userService.create({ email, password, fullName, position, department, role });
  return created(res, user, 'เพิ่มผู้ใช้สำเร็จ');
}

// PUT /api/users/:id
async function update(req, res) {
  const { email, fullName, position, department, role } = req.body;
  const user = await userService.update(Number(req.params.id), { email, fullName, position, department, role }, req.user);
  return success(res, user, 'แก้ไขข้อมูลสำเร็จ');
}

// PUT /api/users/:id/reset-password
async function resetPassword(req, res) {
  const result = await userService.resetPassword(Number(req.params.id), req.user);
  return success(res, result, 'รีเซ็ตรหัสผ่านสำเร็จ ผู้ใช้ต้องเปลี่ยนรหัสผ่านเมื่อเข้าสู่ระบบครั้งถัดไป');
}

// DELETE /api/users/:id
async function remove(req, res) {
  await userService.remove(Number(req.params.id), req.user);
  return success(res, null, 'ลบผู้ใช้สำเร็จ');
}

module.exports = { list, getById, create, update, resetPassword, remove };
