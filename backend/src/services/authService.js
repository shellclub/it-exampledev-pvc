const userRepository = require('../repositories/userRepository');
const { hashPassword, verifyPassword } = require('../utils/password');
const { signToken } = require('../middleware/auth');
const AppError = require('../utils/AppError');

async function login(email, password) {
  const row = await userRepository.findRawByEmail(email);
  // ข้อความเดียวกันทั้งกรณีไม่พบอีเมล/รหัสผิด — ไม่บอกใบ้ว่าอีเมลนี้มีในระบบ
  if (!row || !verifyPassword(password, row.password_hash)) {
    throw AppError.unauthorized('อีเมลหรือรหัสผ่านไม่ถูกต้อง');
  }
  return { token: signToken(row), user: userRepository.toUser(row) };
}

async function getMe(userId) {
  const user = await userRepository.findById(userId);
  if (!user) throw AppError.notFound('ไม่พบผู้ใช้');
  return user;
}

async function changePassword(userId, currentPassword, newPassword) {
  const row = await userRepository.findRawById(userId);
  if (!row) throw AppError.notFound('ไม่พบผู้ใช้');
  if (!verifyPassword(currentPassword, row.password_hash)) {
    throw AppError.badRequest('รหัสผ่านเดิมไม่ถูกต้อง');
  }
  if (currentPassword === newPassword) {
    throw AppError.badRequest('รหัสผ่านใหม่ต้องไม่ซ้ำกับรหัสผ่านเดิม');
  }
  await userRepository.updatePassword(userId, hashPassword(newPassword), false);
  // ออก token ใหม่ เพราะสถานะ "ต้องเปลี่ยนรหัสผ่าน" เปลี่ยนแล้ว
  const updated = await userRepository.findRawById(userId);
  return { token: signToken(updated), user: userRepository.toUser(updated) };
}

module.exports = { login, getMe, changePassword };
