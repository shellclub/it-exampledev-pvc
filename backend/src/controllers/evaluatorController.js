const evaluatorService = require('../services/evaluatorService');
const { success } = require('../utils/response');

// GET /api/evaluator/assignments?periodId=
async function list(req, res) {
  return success(res, await evaluatorService.listMine(req.user.id, Number(req.query.periodId) || undefined));
}

// GET /api/evaluator/assignments/:id
async function getOne(req, res) {
  return success(res, await evaluatorService.getAssignment(req.user.id, Number(req.params.id)));
}

// PUT /api/evaluator/assignments/:id   body: { scores: [{ indicatorId, score, comment }], overallComment }
async function saveDraft(req, res) {
  const { scores, overallComment } = req.body;
  const result = await evaluatorService.saveDraft(req.user.id, Number(req.params.id), { scores, overallComment });
  return success(res, result, 'บันทึกร่างผลการประเมินแล้ว');
}

// POST /api/evaluator/assignments/:id/signature   multipart: signature (รูปภาพ)
async function uploadSignature(req, res) {
  const result = await evaluatorService.uploadSignature(req.user.id, Number(req.params.id), req.file);
  return success(res, result, 'แนบลายเซ็นแล้ว');
}

// POST /api/evaluator/assignments/:id/submit
async function submit(req, res) {
  const result = await evaluatorService.submit(req.user.id, Number(req.params.id));
  return success(res, result, 'ยืนยันและส่งผลการประเมินเรียบร้อย');
}

module.exports = { list, getOne, saveDraft, uploadSignature, submit };
