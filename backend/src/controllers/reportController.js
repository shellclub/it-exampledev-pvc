const reportService = require('../services/reportService');
const { success } = require('../utils/response');

const periodIdOf = (req) => Number(req.query.periodId) || undefined;

// GET /api/reports/progress?periodId=
async function progress(req, res) {
  return success(res, await reportService.progress(periodIdOf(req)));
}

// GET /api/reports/evaluators?periodId=
async function byEvaluator(req, res) {
  return success(res, await reportService.byEvaluator(periodIdOf(req)));
}

// GET /api/reports/evaluatees/:id?periodId=
async function evaluateeReport(req, res) {
  return success(res, await reportService.evaluateeReport(Number(req.params.id), periodIdOf(req)));
}

module.exports = { progress, byEvaluator, evaluateeReport };
