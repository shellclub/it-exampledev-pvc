const backupService = require('../services/backupService');
const { success, created } = require('../utils/response');
const AppError = require('../utils/AppError');

// GET /api/backup?files=0   → ดาวน์โหลดไฟล์สำรองทันที (files=0 = ไม่รวมไฟล์อัปโหลด)
async function download(req, res) {
  const backup = await backupService.createBackup({ includeFiles: req.query.files !== '0' });
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${backupService.fileNameFor('eval-backup')}"`);
  return res.send(JSON.stringify(backup));
}

// POST /api/backup/restore   multipart: file (.json)
async function restoreUpload(req, res) {
  if (!req.file) throw AppError.badRequest('กรุณาแนบไฟล์สำรอง (ฟิลด์ "file")');
  const backup = backupService.parseBackup(req.file.buffer.toString('utf8'));
  const result = await backupService.restore(backup);
  return success(res, result, 'กู้คืนข้อมูลเรียบร้อย');
}

// GET /api/backup/snapshots
async function listSnapshots(req, res) {
  return success(res, backupService.listSnapshots());
}

// POST /api/backup/snapshots   → สำรองเก็บไว้บนเซิร์ฟเวอร์
async function createSnapshot(req, res) {
  return created(res, await backupService.saveSnapshot('manual'), 'สำรองข้อมูลบนเซิร์ฟเวอร์แล้ว');
}

// GET /api/backup/snapshots/:name   → ดาวน์โหลด
async function downloadSnapshot(req, res) {
  return res.download(backupService.snapshotPath(req.params.name), req.params.name);
}

// POST /api/backup/snapshots/:name/restore
async function restoreSnapshot(req, res) {
  const result = await backupService.restore(backupService.readSnapshot(req.params.name));
  return success(res, result, 'กู้คืนข้อมูลเรียบร้อย');
}

// DELETE /api/backup/snapshots/:name
async function deleteSnapshot(req, res) {
  backupService.deleteSnapshot(req.params.name);
  return success(res, null, 'ลบไฟล์สำรองแล้ว');
}

module.exports = { download, restoreUpload, listSnapshots, createSnapshot, downloadSnapshot, restoreSnapshot, deleteSnapshot };
