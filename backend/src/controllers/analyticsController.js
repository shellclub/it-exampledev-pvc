const analyticsService = require('../services/analyticsService');
const { success } = require('../utils/response');

const periodIdOf = (req) => Number(req.query.periodId) || undefined;

// GET /api/dashboard?periodId=
async function dashboard(req, res) {
  return success(res, await analyticsService.dashboard(periodIdOf(req)));
}

// GET /api/reports/summary?periodId=
async function summary(req, res) {
  return success(res, await analyticsService.summary(periodIdOf(req)));
}

// GET /api/reports/summary/export?periodId=   → ดาวน์โหลดไฟล์ CSV (เปิดด้วย Excel ได้)
async function exportSummary(req, res) {
  const report = await analyticsService.summary(periodIdOf(req));
  const fileName = `summary-period-${report.period.id}.csv`;
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
  return res.send(analyticsService.summaryToCsv(report));
}

// GET /api/reports/validation?periodId=
async function validation(req, res) {
  return success(res, await analyticsService.validate(periodIdOf(req)));
}

module.exports = { dashboard, summary, exportSummary, validation };
