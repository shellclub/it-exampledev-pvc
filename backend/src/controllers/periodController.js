const periodService = require('../services/periodService');
const { success, created } = require('../utils/response');

const pick = (obj, keys) => Object.fromEntries(keys.filter((k) => obj[k] !== undefined).map((k) => [k, obj[k]]));
const PERIOD_FIELDS = ['name', 'startDate', 'endDate', 'isActive'];
const TOPIC_FIELDS = ['periodId', 'name', 'sortOrder'];
const INDICATOR_FIELDS = ['topicId', 'name', 'description', 'weight', 'evalType', 'evidenceType', 'sortOrder'];

// ───────── /api/periods ─────────
// GET /api/periods
async function listPeriods(req, res) {
  return success(res, await periodService.listPeriods());
}

// GET /api/periods/:id  → รอบ + หัวข้อ + ตัวชี้วัด
async function getPeriod(req, res) {
  return success(res, await periodService.getPeriodDetail(Number(req.params.id)));
}

// POST /api/periods
async function createPeriod(req, res) {
  return created(res, await periodService.createPeriod(pick(req.body, PERIOD_FIELDS)), 'เพิ่มรอบการประเมินสำเร็จ');
}

// PUT /api/periods/:id
async function updatePeriod(req, res) {
  const period = await periodService.updatePeriod(Number(req.params.id), pick(req.body, PERIOD_FIELDS));
  return success(res, period, 'แก้ไขรอบการประเมินสำเร็จ');
}

// DELETE /api/periods/:id
async function deletePeriod(req, res) {
  await periodService.deletePeriod(Number(req.params.id));
  return success(res, null, 'ลบรอบการประเมินสำเร็จ');
}

// ───────── /api/topics ─────────
// POST /api/topics
async function createTopic(req, res) {
  return created(res, await periodService.createTopic(pick(req.body, TOPIC_FIELDS)), 'เพิ่มหัวข้อการประเมินสำเร็จ');
}

// PUT /api/topics/:id
async function updateTopic(req, res) {
  const topic = await periodService.updateTopic(Number(req.params.id), pick(req.body, ['name', 'sortOrder']));
  return success(res, topic, 'แก้ไขหัวข้อสำเร็จ');
}

// DELETE /api/topics/:id
async function deleteTopic(req, res) {
  await periodService.deleteTopic(Number(req.params.id));
  return success(res, null, 'ลบหัวข้อสำเร็จ (รวมตัวชี้วัดในหัวข้อ)');
}

// ───────── /api/indicators ─────────
// GET /api/indicators?periodId=&topicId=
async function listIndicators(req, res) {
  const indicators = await periodService.listIndicators({
    periodId: Number(req.query.periodId) || undefined,
    topicId: Number(req.query.topicId) || undefined,
  });
  return success(res, indicators);
}

// POST /api/indicators
async function createIndicator(req, res) {
  const indicator = await periodService.createIndicator(pick(req.body, INDICATOR_FIELDS));
  return created(res, indicator, 'เพิ่มตัวชี้วัดสำเร็จ');
}

// PUT /api/indicators/:id
async function updateIndicator(req, res) {
  const indicator = await periodService.updateIndicator(Number(req.params.id), pick(req.body, INDICATOR_FIELDS));
  return success(res, indicator, 'แก้ไขตัวชี้วัดสำเร็จ');
}

// DELETE /api/indicators/:id
async function deleteIndicator(req, res) {
  await periodService.deleteIndicator(Number(req.params.id));
  return success(res, null, 'ลบตัวชี้วัดสำเร็จ');
}

module.exports = {
  listPeriods,
  getPeriod,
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
