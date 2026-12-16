const periodRepository = require('../repositories/periodRepository');
const topicRepository = require('../repositories/topicRepository');
const indicatorRepository = require('../repositories/indicatorRepository');
const { todayBangkok } = require('../utils/date');
const AppError = require('../utils/AppError');

const MAX_TOTAL_WEIGHT = 100;

// ───────── รอบการประเมิน ─────────
async function getPeriodOrFail(id) {
  const period = await periodRepository.findById(id);
  if (!period) throw AppError.notFound('ไม่พบรอบการประเมิน');
  return period;
}

/** periodId ไม่ระบุ → ใช้รอบเริ่มต้น (รอบที่เปิดอยู่) */
async function resolvePeriod(periodId) {
  if (periodId) return getPeriodOrFail(periodId);
  const period = await periodRepository.findDefault(todayBangkok());
  if (!period) throw AppError.notFound('ยังไม่มีรอบการประเมินในระบบ');
  return period;
}

/** บันทึก/แก้ไขข้อมูลการประเมินได้เฉพาะช่วงที่รอบเปิดอยู่ */
function assertOpen(period) {
  if (period.status !== 'open') {
    const reason = { upcoming: 'ยังไม่ถึงช่วงเวลาการประเมิน', closed: 'หมดเวลาการประเมินแล้ว', inactive: 'ระบบปิดการประเมินแล้ว' };
    throw AppError.forbidden(`${reason[period.status]} — ไม่สามารถบันทึกข้อมูลได้`);
  }
}

function assertDateRange(startDate, endDate) {
  if (startDate && endDate && endDate < startDate) {
    throw AppError.badRequest('วันสิ้นสุดต้องไม่ก่อนวันเริ่มต้น', [
      { field: 'endDate', message: 'วันสิ้นสุดต้องไม่ก่อนวันเริ่มต้น' },
    ]);
  }
}

const listPeriods = () => periodRepository.findAll();

/** รอบ + หัวข้อ + ตัวชี้วัด (โครงสร้างแบบประเมินทั้งชุด) */
async function getPeriodDetail(id) {
  const period = await getPeriodOrFail(id);
  const [topics, indicators] = await Promise.all([
    topicRepository.findByPeriod(id),
    indicatorRepository.findByPeriod(id),
  ]);
  const totalWeight = indicators.reduce((sum, i) => sum + i.weight, 0);
  return {
    ...period,
    totalWeight: Math.round(totalWeight * 100) / 100,
    topics: topics.map((t) => ({ ...t, indicators: indicators.filter((i) => i.topicId === t.id) })),
  };
}

async function createPeriod(data) {
  assertDateRange(data.startDate, data.endDate);
  return periodRepository.create(data);
}

async function updatePeriod(id, data) {
  const existing = await getPeriodOrFail(id);
  assertDateRange(data.startDate ?? existing.startDate, data.endDate ?? existing.endDate);
  return periodRepository.update(id, data);
}

async function deletePeriod(id) {
  if (!(await periodRepository.remove(id))) throw AppError.notFound('ไม่พบรอบการประเมิน');
}

// ───────── หัวข้อ ─────────
async function getTopicOrFail(id) {
  const topic = await topicRepository.findById(id);
  if (!topic) throw AppError.notFound('ไม่พบหัวข้อการประเมิน');
  return topic;
}

async function createTopic(data) {
  await getPeriodOrFail(data.periodId);
  return topicRepository.create(data);
}

async function updateTopic(id, data) {
  await getTopicOrFail(id);
  return topicRepository.update(id, data);
}

async function deleteTopic(id) {
  if (!(await topicRepository.remove(id))) throw AppError.notFound('ไม่พบหัวข้อการประเมิน');
}

// ───────── ตัวชี้วัด ─────────
async function getIndicatorOrFail(id) {
  const indicator = await indicatorRepository.findById(id);
  if (!indicator) throw AppError.notFound('ไม่พบตัวชี้วัด');
  return indicator;
}

/** น้ำหนักรวมของทั้งรอบต้องไม่เกิน 100 */
async function assertWeightFits(periodId, weight, excludeId = 0) {
  const others = await indicatorRepository.sumWeightByPeriod(periodId, excludeId);
  if (others + Number(weight) > MAX_TOTAL_WEIGHT) {
    const remaining = Math.max(0, MAX_TOTAL_WEIGHT - others);
    throw AppError.badRequest(`น้ำหนักรวมเกิน ${MAX_TOTAL_WEIGHT} (กำหนดได้อีกไม่เกิน ${remaining})`, [
      { field: 'weight', message: `กำหนดได้ไม่เกิน ${remaining}` },
    ]);
  }
}

async function listIndicators({ topicId, periodId }) {
  if (topicId) return indicatorRepository.findByTopic(topicId);
  const period = await resolvePeriod(periodId);
  return indicatorRepository.findByPeriod(period.id);
}

async function createIndicator(data) {
  const topic = await getTopicOrFail(data.topicId);
  await assertWeightFits(topic.periodId, data.weight);
  return indicatorRepository.create(data);
}

async function updateIndicator(id, data) {
  const existing = await getIndicatorOrFail(id);
  let periodId = existing.periodId;
  if (data.topicId && data.topicId !== existing.topicId) {
    const topic = await getTopicOrFail(data.topicId);
    if (topic.periodId !== existing.periodId) throw AppError.badRequest('ย้ายตัวชี้วัดข้ามรอบการประเมินไม่ได้');
    periodId = topic.periodId;
  }
  if (data.weight !== undefined) await assertWeightFits(periodId, data.weight, id);
  // เปลี่ยนรูปแบบหลังมีคะแนนแล้ว → คะแนนเดิมจะผิดช่วง (เช่น 3 ในแบบ มี/ไม่มี) จึงไม่อนุญาต
  if (data.evalType && data.evalType !== existing.evalType && (await indicatorRepository.countScores(id)) > 0) {
    throw AppError.badRequest('ตัวชี้วัดนี้มีการให้คะแนนแล้ว ไม่สามารถเปลี่ยนรูปแบบการประเมินได้', [
      { field: 'evalType', message: 'มีการให้คะแนนแล้ว เปลี่ยนรูปแบบไม่ได้' },
    ]);
  }
  return indicatorRepository.update(id, data);
}

async function deleteIndicator(id) {
  if (!(await indicatorRepository.remove(id))) throw AppError.notFound('ไม่พบตัวชี้วัด');
}

module.exports = {
  resolvePeriod,
  assertOpen,
  getPeriodOrFail,
  listPeriods,
  getPeriodDetail,
  createPeriod,
  updatePeriod,
  deletePeriod,
  createTopic,
  updateTopic,
  deleteTopic,
  listIndicators,
  createIndicator,
  updateIndicator,
  deleteIndicator,
};
