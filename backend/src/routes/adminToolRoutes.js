/**
 * เครื่องมือฝ่ายบุคลากร (โจทย์พิเศษ ส่วนที่ 8): Dashboard, รายงานสรุป/CSV, ตรวจสอบข้อมูล, Backup/Restore
 */
const express = require('express');
const { param, query } = require('express-validator');
const analytics = require('../controllers/analyticsController');
const backup = require('../controllers/backupController');
const { authorize } = require('../middleware/auth');
const { backupUpload } = require('../middleware/upload');
const validate = require('../middleware/validate');
const asyncHandler = require('../utils/asyncHandler');

const admin = authorize('admin');
const periodQuery = validate([query('periodId').optional().isInt({ min: 1 }).withMessage('periodId ต้องเป็นตัวเลข')]);
const snapshotName = validate([param('name').matches(/^[\w-]+\.json$/).withMessage('ชื่อไฟล์สำรองไม่ถูกต้อง')]);

const dashboard = express.Router();
dashboard.get('/', admin, periodQuery, asyncHandler(analytics.dashboard));

// เพิ่มเข้า /api/reports (ต่อจาก reportRoutes)
const reports = express.Router();
reports.get('/summary', admin, periodQuery, asyncHandler(analytics.summary));
reports.get('/summary/export', admin, periodQuery, asyncHandler(analytics.exportSummary));
reports.get('/validation', admin, periodQuery, asyncHandler(analytics.validation));

const backups = express.Router();
backups.use(admin);
backups.get('/', validate([query('files').optional().isIn(['0', '1'])]), asyncHandler(backup.download));
backups.post('/restore', backupUpload, asyncHandler(backup.restoreUpload));
backups.get('/snapshots', asyncHandler(backup.listSnapshots));
backups.post('/snapshots', asyncHandler(backup.createSnapshot));
backups.get('/snapshots/:name', snapshotName, asyncHandler(backup.downloadSnapshot));
backups.post('/snapshots/:name/restore', snapshotName, asyncHandler(backup.restoreSnapshot));
backups.delete('/snapshots/:name', snapshotName, asyncHandler(backup.deleteSnapshot));

module.exports = { dashboard, reports, backups };
