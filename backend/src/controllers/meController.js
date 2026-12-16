const evaluateeService = require('../services/evaluateeService');
const { success, created } = require('../utils/response');

const periodIdOf = (req) => Number(req.query.periodId) || undefined;

// GET /api/me/evaluation?periodId=
async function getEvaluation(req, res) {
  return success(res, await evaluateeService.getMyEvaluation(req.user.id, periodIdOf(req)));
}

// PUT /api/me/self-assessments/:indicatorId   body: { score }
async function saveSelfScore(req, res) {
  const indicator = await evaluateeService.saveSelfScore(req.user.id, Number(req.params.indicatorId), req.body.score);
  return success(res, indicator, 'บันทึกคะแนนประเมินตนเองแล้ว');
}

// POST /api/me/indicators/:indicatorId/evidences   multipart: file?, description?, url?
async function addEvidence(req, res) {
  const { description, url } = req.body;
  const evidence = await evaluateeService.addEvidence(
    req.user.id,
    Number(req.params.indicatorId),
    { description, url },
    req.file,
  );
  return created(res, evidence, 'เพิ่มหลักฐานแล้ว');
}

// PUT /api/me/evidences/:id   body: { description?, url? }
async function updateEvidence(req, res) {
  const { description, url } = req.body;
  const evidence = await evaluateeService.updateEvidence(req.user.id, Number(req.params.id), { description, url });
  return success(res, evidence, 'แก้ไขหลักฐานแล้ว');
}

// DELETE /api/me/evidences/:id
async function deleteEvidence(req, res) {
  await evaluateeService.deleteEvidence(req.user.id, Number(req.params.id));
  return success(res, null, 'ลบหลักฐานแล้ว');
}

// GET /api/me/report?periodId=
async function getReport(req, res) {
  return success(res, await evaluateeService.getMyReport(req.user.id, periodIdOf(req)));
}

module.exports = { getEvaluation, saveSelfScore, addEvidence, updateEvidence, deleteEvidence, getReport };
