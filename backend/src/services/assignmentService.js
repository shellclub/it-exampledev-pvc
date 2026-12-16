const assignmentRepository = require('../repositories/assignmentRepository');
const userRepository = require('../repositories/userRepository');
const periodService = require('./periodService');
const AppError = require('../utils/AppError');

async function list(filters) {
  const period = await periodService.resolvePeriod(filters.periodId);
  return { period, items: await assignmentRepository.findAll({ ...filters, periodId: period.id }) };
}

async function getOrFail(id) {
  const assignment = await assignmentRepository.findById(id);
  if (!assignment) throw AppError.notFound('ไม่พบการมอบหมาย');
  return assignment;
}

async function assertUserRole(userId, role, field, label) {
  const user = await userRepository.findById(userId);
  if (!user) throw AppError.badRequest(`ไม่พบ${label}`, [{ field, message: `ไม่พบ${label}` }]);
  if (user.role !== role) {
    throw AppError.badRequest(`ผู้ใช้ที่เลือกไม่ใช่${label}`, [{ field, message: `ผู้ใช้ที่เลือกไม่ใช่${label}` }]);
  }
}

async function assertSingleChair(periodId, evaluateeId, excludeId) {
  if (await assignmentRepository.hasChair(periodId, evaluateeId, excludeId)) {
    throw AppError.conflict('ผู้รับการประเมินคนนี้มีประธานกรรมการแล้ว');
  }
}

/** มอบหมายกรรมการ 1 คนให้ประเมินผู้รับการประเมิน 1 คน */
async function create(data) {
  await periodService.getPeriodOrFail(data.periodId);
  await assertUserRole(data.evaluateeId, 'evaluatee', 'evaluateeId', 'ผู้รับการประเมิน');
  await assertUserRole(data.evaluatorId, 'evaluator', 'evaluatorId', 'กรรมการผู้ประเมิน');
  if (data.committeeRole === 'chair') await assertSingleChair(data.periodId, data.evaluateeId);
  try {
    return await assignmentRepository.create(data);
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') throw AppError.conflict('กรรมการคนนี้ถูกมอบหมายให้ผู้รับการประเมินคนนี้แล้ว');
    throw err;
  }
}

/** เปลี่ยนบทบาท ประธาน/กรรมการร่วม (ห้ามแก้หลังกรรมการยืนยันผลแล้ว) */
async function updateRole(id, committeeRole) {
  const assignment = await getOrFail(id);
  if (assignment.status === 'submitted') throw AppError.badRequest('กรรมการยืนยันผลแล้ว ไม่สามารถแก้ไขได้');
  if (committeeRole === 'chair') await assertSingleChair(assignment.periodId, assignment.evaluateeId, id);
  return assignmentRepository.updateRole(id, committeeRole);
}

async function remove(id) {
  const assignment = await getOrFail(id);
  if (assignment.status === 'submitted') throw AppError.badRequest('กรรมการยืนยันผลแล้ว ไม่สามารถยกเลิกการมอบหมายได้');
  await assignmentRepository.remove(id);
}

module.exports = { list, getOrFail, create, updateRole, remove };
