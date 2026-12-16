const assignmentService = require('../services/assignmentService');
const { success, created } = require('../utils/response');

// GET /api/assignments?periodId=&evaluateeId=&evaluatorId=&status=
async function list(req, res) {
  const { status } = req.query;
  const result = await assignmentService.list({
    periodId: Number(req.query.periodId) || undefined,
    evaluateeId: Number(req.query.evaluateeId) || undefined,
    evaluatorId: Number(req.query.evaluatorId) || undefined,
    status,
  });
  return success(res, result);
}

// POST /api/assignments  body: { periodId, evaluateeId, evaluatorId, committeeRole }
async function create(req, res) {
  const { periodId, evaluateeId, evaluatorId, committeeRole } = req.body;
  const assignment = await assignmentService.create({ periodId, evaluateeId, evaluatorId, committeeRole });
  return created(res, assignment, 'มอบหมายกรรมการสำเร็จ');
}

// PUT /api/assignments/:id  body: { committeeRole }
async function updateRole(req, res) {
  const assignment = await assignmentService.updateRole(Number(req.params.id), req.body.committeeRole);
  return success(res, assignment, 'เปลี่ยนบทบาทกรรมการสำเร็จ');
}

// DELETE /api/assignments/:id
async function remove(req, res) {
  await assignmentService.remove(Number(req.params.id));
  return success(res, null, 'ยกเลิกการมอบหมายสำเร็จ');
}

module.exports = { list, create, updateRole, remove };
