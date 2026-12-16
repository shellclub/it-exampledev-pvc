/** ฝั่งผู้รับการประเมิน (เกณฑ์ 5.2) — ทุกฟังก์ชันทำงานกับข้อมูลของ "ตัวเอง" เท่านั้น */
const periodService = require('./periodService');
const reportService = require('./reportService');
const { buildSheet } = require('./sheetService');
const periodRepository = require('../repositories/periodRepository');
const indicatorRepository = require('../repositories/indicatorRepository');
const selfAssessmentRepository = require('../repositories/selfAssessmentRepository');
const assignmentRepository = require('../repositories/assignmentRepository');
const reportRepository = require('../repositories/reportRepository');
const { isValidScore } = require('../utils/score');
const { relativeFromUpload, removeUpload, fileKind } = require('../utils/files');
const AppError = require('../utils/AppError');

/** ความคิดเห็นของกรรมการที่ "ยืนยันผลแล้ว" (เกณฑ์ 5.2.9) — ร่างของกรรมการยังไม่แสดง */
async function committeeFeedback(evaluateeId, periodId) {
  const [assignments, scoreRows] = await Promise.all([
    assignmentRepository.findAll({ periodId, evaluateeId }),
    reportRepository.findEvaluatorScores(periodId, evaluateeId),
  ]);
  return assignments.map((a) => {
    const submitted = a.status === 'submitted';
    return {
      assignmentId: a.id,
      evaluatorName: a.evaluatorName,
      evaluatorPosition: a.evaluatorPosition,
      committeeRole: a.committeeRole,
      status: a.status,
      submittedAt: a.submittedAt,
      overallComment: submitted ? a.overallComment : null,
      indicatorComments: submitted
        ? scoreRows
          .filter((r) => r.assignment_id === a.id && r.comment)
          .map((r) => ({ indicatorId: r.indicator_id, comment: r.comment }))
        : [],
    };
  });
}

// GET /me/evaluation
async function getMyEvaluation(userId, periodId) {
  const period = await periodService.resolvePeriod(periodId);
  const [{ sheet }, feedback] = await Promise.all([
    buildSheet({ periodId: period.id, evaluateeId: userId }),
    committeeFeedback(userId, period.id),
  ]);
  return { period, canEdit: period.status === 'open', ...sheet, committees: feedback };
}

/** ตัวชี้วัด + รอบของมัน (ตรวจว่ามีจริงและรอบเปิดอยู่) */
async function getWritableIndicator(indicatorId) {
  const indicator = await indicatorRepository.findById(indicatorId);
  if (!indicator) throw AppError.notFound('ไม่พบตัวชี้วัด');
  periodService.assertOpen(await periodRepository.findById(indicator.periodId));
  return indicator;
}

async function indicatorView(userId, indicator) {
  const { indicators } = await buildSheet({ periodId: indicator.periodId, evaluateeId: userId });
  return indicators.find((i) => i.id === indicator.id);
}

// PUT /me/self-assessments/:indicatorId  — กรอก/แก้ไขคะแนนตนเอง (5.2.5, 5.2.6)
async function saveSelfScore(userId, indicatorId, score) {
  const indicator = await getWritableIndicator(indicatorId);
  if (score !== null && !isValidScore(indicator.evalType, score)) {
    const hint = indicator.evalType === 'yes_no' ? '0 (ไม่มี) หรือ 1 (มี)' : '1–4';
    throw AppError.badRequest(`คะแนนต้องเป็น ${hint}`, [{ field: 'score', message: `คะแนนต้องเป็น ${hint}` }]);
  }
  await selfAssessmentRepository.upsertScore(userId, indicatorId, score);
  return indicatorView(userId, indicator);
}

/** ตรวจว่าไฟล์/URL ตรงกับ "หลักฐานที่ใช้แนบ" ที่ฝ่ายบุคลากรกำหนดไว้ในตัวชี้วัด */
function assertEvidenceType(indicator, { kind, url }) {
  const t = indicator.evidenceType;
  if (t === 'url' && kind) throw AppError.badRequest('ตัวชี้วัดนี้กำหนดให้แนบเป็นลิงก์ (URL) เท่านั้น');
  if (t === 'pdf' && kind && kind !== 'pdf') throw AppError.badRequest('ตัวชี้วัดนี้กำหนดให้แนบไฟล์ PDF เท่านั้น');
  if (t === 'image' && kind && kind !== 'image') throw AppError.badRequest('ตัวชี้วัดนี้กำหนดให้แนบรูปภาพเท่านั้น');
  if ((t === 'pdf' || t === 'image') && url && !kind) {
    throw AppError.badRequest(`ตัวชี้วัดนี้กำหนดให้แนบ${t === 'pdf' ? 'ไฟล์ PDF' : 'รูปภาพ'}`);
  }
}

// POST /me/indicators/:indicatorId/evidences  — เพิ่มรายละเอียด/หลักฐาน (5.2.3, 5.2.4)
async function addEvidence(userId, indicatorId, { description, url }, file) {
  const indicator = await getWritableIndicator(indicatorId);
  if (!description && !url && !file) {
    throw AppError.badRequest('กรุณากรอกรายละเอียด แนบไฟล์ หรือใส่ลิงก์อย่างน้อย 1 อย่าง');
  }
  const filePath = file ? relativeFromUpload(file) : null;
  assertEvidenceType(indicator, { kind: fileKind(filePath), url });

  const selfAssessmentId = await selfAssessmentRepository.ensureRow(userId, indicatorId);
  return selfAssessmentRepository.createEvidence({
    selfAssessmentId,
    description,
    url,
    filePath,
    originalName: file?.originalname,
  });
}

async function getOwnEvidence(userId, evidenceId) {
  const row = await selfAssessmentRepository.findEvidenceRaw(evidenceId);
  if (!row || row.evaluatee_id !== userId) throw AppError.notFound('ไม่พบหลักฐาน');
  await getWritableIndicator(row.indicator_id);
  return row;
}

// PUT /me/evidences/:id  — แก้ไขรายละเอียด/ลิงก์ (ไฟล์ต้องลบแล้วแนบใหม่)
async function updateEvidence(userId, evidenceId, { description, url }) {
  const row = await getOwnEvidence(userId, evidenceId);
  const next = { description: description ?? row.description, url: url ?? row.url };
  if (!next.description && !next.url && !row.file_path) {
    throw AppError.badRequest('ต้องมีรายละเอียด ไฟล์ หรือลิงก์อย่างน้อย 1 อย่าง');
  }
  const indicator = await indicatorRepository.findById(row.indicator_id);
  assertEvidenceType(indicator, { kind: fileKind(row.file_path), url: next.url });
  return selfAssessmentRepository.updateEvidence(evidenceId, next);
}

// DELETE /me/evidences/:id
async function deleteEvidence(userId, evidenceId) {
  const row = await getOwnEvidence(userId, evidenceId);
  await selfAssessmentRepository.removeEvidence(evidenceId);
  await removeUpload(row.file_path);
}

// GET /me/report  — รายงานของตนเอง (Export PDF 5.2.8) เห็นเฉพาะกรรมการที่ยืนยันผลแล้ว
function getMyReport(userId, periodId) {
  return reportService.evaluateeReport(userId, periodId, { onlySubmitted: true });
}

module.exports = { getMyEvaluation, saveSelfScore, addEvidence, updateEvidence, deleteEvidence, getMyReport };
