/** ฝั่งกรรมการผู้ประเมิน (เกณฑ์ 5.3) — เข้าถึงได้เฉพาะการประเมินที่ได้รับมอบหมาย */
const periodService = require('./periodService');
const { buildSheet } = require('./sheetService');
const assignmentRepository = require('../repositories/assignmentRepository');
const evaluatorScoreRepository = require('../repositories/evaluatorScoreRepository');
const indicatorRepository = require('../repositories/indicatorRepository');
const reportRepository = require('../repositories/reportRepository');
const userRepository = require('../repositories/userRepository');
const { calculateWeightedScore, isValidScore, gradeOf, progressPercent } = require('../utils/score');
const { relativeFromUpload, removeUpload } = require('../utils/files');
const AppError = require('../utils/AppError');

// GET /evaluator/assignments  — รายชื่อผู้รับการประเมินที่ต้องประเมิน (5.3.1)
async function listMine(userId, periodId) {
  const period = await periodService.resolvePeriod(periodId);
  const [assignments, indicators, scoreRows] = await Promise.all([
    assignmentRepository.findAll({ periodId: period.id, evaluatorId: userId }),
    indicatorRepository.findByPeriod(period.id),
    reportRepository.findEvaluatorScores(period.id),
  ]);
  const items = assignments.map((a) => {
    const mine = new Map(
      scoreRows.filter((r) => r.assignment_id === a.id && r.score !== null).map((r) => [r.indicator_id, r.score]),
    );
    const result = calculateWeightedScore(
      indicators.map((i) => ({ weight: i.weight, evalType: i.evalType, score: mine.get(i.id) ?? null })),
      { skipInvalid: true },
    );
    return {
      id: a.id,
      evaluateeId: a.evaluateeId,
      evaluateeName: a.evaluateeName,
      evaluateeDepartment: a.evaluateeDepartment,
      committeeRole: a.committeeRole,
      status: a.status,
      submittedAt: a.submittedAt,
      scoredCount: mine.size,
      totalIndicators: indicators.length,
      progressPercent: progressPercent(mine.size, indicators.length),
      result,
    };
  });
  const count = (s) => items.filter((i) => i.status === s).length;
  return {
    period,
    summary: { total: items.length, pending: count('pending'), draft: count('draft'), submitted: count('submitted') },
    items,
  };
}

async function getOwnAssignment(userId, assignmentId) {
  const assignment = await assignmentRepository.findById(assignmentId);
  if (!assignment) throw AppError.notFound('ไม่พบการประเมิน');
  if (assignment.evaluatorId !== userId) throw AppError.forbidden('ไม่ใช่การประเมินที่ท่านได้รับมอบหมาย');
  return assignment;
}

/** สิ่งที่ยังขาดก่อนยืนยันผล (ใช้ทั้งแสดงบนหน้าจอ และตรวจตอน submit) */
function submitChecklist(assignment, indicators) {
  const unscored = indicators.filter((i) => i.evaluatorScore === null);
  const errors = [];
  if (!indicators.length) errors.push({ field: 'scores', message: 'รอบนี้ยังไม่มีตัวชี้วัด' });
  if (unscored.length) errors.push({ field: 'scores', message: `ยังไม่ได้ให้คะแนน ${unscored.length} ตัวชี้วัด` });
  if (!assignment.overallComment?.trim()) errors.push({ field: 'overallComment', message: 'ยังไม่ได้ให้ความคิดเห็นสรุป' });
  if (!assignment.signaturePath) errors.push({ field: 'signature', message: 'ยังไม่ได้แนบลายเซ็น' });
  return errors;
}

// GET /evaluator/assignments/:id  — ข้อมูลผู้รับการประเมิน + ตัวชี้วัด + หลักฐาน + คะแนนตนเอง + คะแนนของฉัน (5.3.2–5.3.6)
async function getAssignment(userId, assignmentId) {
  const assignment = await getOwnAssignment(userId, assignmentId);
  const period = await periodService.getPeriodOrFail(assignment.periodId);
  const [evaluatee, { sheet, indicators }] = await Promise.all([
    userRepository.findById(assignment.evaluateeId),
    buildSheet({ periodId: period.id, evaluateeId: assignment.evaluateeId, assignmentId }),
  ]);
  const missing = submitChecklist(assignment, indicators);
  return {
    assignment: {
      id: assignment.id,
      committeeRole: assignment.committeeRole,
      status: assignment.status,
      overallComment: assignment.overallComment,
      signatureUrl: assignment.signatureUrl,
      submittedAt: assignment.submittedAt,
    },
    period,
    evaluatee,
    canEdit: assignment.status !== 'submitted' && period.status === 'open',
    ...sheet,
    grade: sheet.evaluatorScoredCount ? gradeOf(sheet.evaluatorResult.percent) : null,
    readyToSubmit: missing.length === 0,
    missing,
  };
}

async function getEditableAssignment(userId, assignmentId) {
  const assignment = await getOwnAssignment(userId, assignmentId);
  if (assignment.status === 'submitted') throw AppError.badRequest('ยืนยันผลการประเมินแล้ว ไม่สามารถแก้ไขได้');
  periodService.assertOpen(await periodService.getPeriodOrFail(assignment.periodId));
  return assignment;
}

// PUT /evaluator/assignments/:id  — ให้คะแนน + ความคิดเห็น (บันทึกร่าง / แก้ไขร่าง) (5.3.4, 5.3.5, 5.3.8)
async function saveDraft(userId, assignmentId, { scores = [], overallComment }) {
  const assignment = await getEditableAssignment(userId, assignmentId);
  const indicators = await indicatorRepository.findByPeriod(assignment.periodId);
  const byId = new Map(indicators.map((i) => [i.id, i]));

  const errors = [];
  scores.forEach((s, index) => {
    const ind = byId.get(s.indicatorId);
    if (!ind) errors.push({ field: `scores[${index}].indicatorId`, message: 'ตัวชี้วัดไม่อยู่ในรอบการประเมินนี้' });
    else if (s.score !== null && s.score !== undefined && !isValidScore(ind.evalType, s.score)) {
      const hint = ind.evalType === 'yes_no' ? '0 หรือ 1' : '1–4';
      errors.push({ field: `scores[${index}].score`, message: `${ind.name}: คะแนนต้องเป็น ${hint}` });
    }
  });
  if (errors.length) throw AppError.badRequest('คะแนนไม่ถูกต้อง', errors);

  await evaluatorScoreRepository.saveDraft(assignmentId, { scores, overallComment });
  return getAssignment(userId, assignmentId);
}

// POST /evaluator/assignments/:id/signature  — แนบลายเซ็น (5.3.7, 5.3.9)
async function uploadSignature(userId, assignmentId, file) {
  if (!file) throw AppError.badRequest('กรุณาแนบไฟล์ลายเซ็น (ฟิลด์ "signature")');
  const assignment = await getEditableAssignment(userId, assignmentId);
  await evaluatorScoreRepository.setSignature(assignmentId, relativeFromUpload(file));
  await removeUpload(assignment.signaturePath); // ลบลายเซ็นเดิม
  return getAssignment(userId, assignmentId);
}

// POST /evaluator/assignments/:id/submit  — ยืนยันและส่งผล (5.3.10)
async function submit(userId, assignmentId) {
  await getEditableAssignment(userId, assignmentId);
  const detail = await getAssignment(userId, assignmentId);
  if (!detail.readyToSubmit) throw AppError.badRequest('ข้อมูลยังไม่ครบ ไม่สามารถยืนยันผลได้', detail.missing);
  await evaluatorScoreRepository.submit(assignmentId);
  return getAssignment(userId, assignmentId);
}

module.exports = { listMine, getAssignment, saveDraft, uploadSignature, submit };
