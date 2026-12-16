const userRepository = require('../repositories/userRepository');
const { hashPassword, generateTempPassword } = require('../utils/password');
const AppError = require('../utils/AppError');

async function list({ role, search, page = 1, limit = 20 }) {
  const offset = (page - 1) * limit;
  const { items, total } = await userRepository.findAll({ role, search, limit, offset });
  return {
    items,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
  };
}

function assertSelfOrAdmin(targetId, requester) {
  if (requester.role !== 'admin' && requester.id !== targetId) {
    throw AppError.forbidden('ดูหรือแก้ไขได้เฉพาะข้อมูลของตนเอง');
  }
}

async function getById(id, requester) {
  assertSelfOrAdmin(id, requester);
  const user = await userRepository.findById(id);
  if (!user) throw AppError.notFound('ไม่พบผู้ใช้');
  return user;
}

async function create(data) {
  if (await userRepository.existsByEmail(data.email)) {
    throw AppError.conflict('อีเมลนี้มีในระบบแล้ว');
  }
  return userRepository.create({ ...data, passwordHash: hashPassword(data.password) });
}

async function update(id, data, requester) {
  assertSelfOrAdmin(id, requester);
  const existing = await userRepository.findById(id);
  if (!existing) throw AppError.notFound('ไม่พบผู้ใช้');

  // ผู้ใช้ทั่วไปแก้ได้เฉพาะข้อมูลส่วนตัวเบื้องต้น ไม่ให้แก้ email/role ของตัวเอง
  const allowed =
    requester.role === 'admin'
      ? data
      : { fullName: data.fullName, position: data.position, department: data.department };

  if (allowed.email && (await userRepository.existsByEmail(allowed.email, id))) {
    throw AppError.conflict('อีเมลนี้มีในระบบแล้ว');
  }
  if (requester.role === 'admin' && requester.id === id && allowed.role && allowed.role !== 'admin') {
    throw AppError.badRequest('ไม่สามารถเปลี่ยนบทบาทของตนเองได้');
  }
  return userRepository.update(id, allowed);
}

async function resetPassword(id, requester) {
  if (requester.id === id) {
    throw AppError.badRequest('ใช้เมนูเปลี่ยนรหัสผ่านสำหรับบัญชีของตนเอง');
  }
  const user = await userRepository.findById(id);
  if (!user) throw AppError.notFound('ไม่พบผู้ใช้');
  const tempPassword = generateTempPassword();
  await userRepository.updatePassword(id, hashPassword(tempPassword), true);
  return { userId: id, email: user.email, tempPassword };
}

async function remove(id, requester) {
  if (requester.id === id) throw AppError.badRequest('ไม่สามารถลบบัญชีของตนเองได้');
  const deleted = await userRepository.remove(id);
  if (!deleted) throw AppError.notFound('ไม่พบผู้ใช้');
}

module.exports = { list, getById, create, update, resetPassword, remove };
