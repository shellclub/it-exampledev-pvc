// ข้อมูลของผู้ใช้ที่ล็อกอิน: โปรไฟล์ (ทุกบทบาท) + ประเมินตนเอง/หลักฐาน/รายงาน (ผู้รับการประเมิน)
const fs = require('fs');
const path = require('path');
const router = require('express').Router();
const { body, param } = require('express-validator');
const { q } = require('../db');
const { auth, role } = require('../auth');
const upload = require('../upload');
const { ok, wrap, validate, HttpError, isValidScore, getPeriod, assertOpen } = require('../utils');
const { selfSheet, evaluateeReport, assignmentsOf } = require('../report');

const E = [auth(), role('evaluatee')];
const removeFile = (p) => p && fs.unlink(path.join(__dirname, '..', '..', p.replace(/^\//, '')), () => {});

// PUT /api/me/profile  body: { fullName, position, department }
router.put(
  '/profile',
  auth(),
  body('fullName').trim().notEmpty().withMessage('กรุณากรอกชื่อ-นามสกุล'),
  validate,
  wrap(async (req, res) => {
    const { fullName, position, department } = req.body;
    await q('UPDATE users SET full_name = ?, position = ?, department = ? WHERE id = ?', [fullName, position || null, department || null, req.user.id]);
    ok(res, null, 'บันทึกโปรไฟล์สำเร็จ');
  })
);

// GET /api/me/sheet → แบบประเมินตนเองของรอบปัจจุบัน
router.get(
  '/sheet',
  E,
  wrap(async (req, res) => {
    const period = await getPeriod();
    const indicators = await selfSheet(req.user.id, period.id);
    // ความเห็นกรรมการ: เห็นเฉพาะที่ยืนยันผลแล้ว
    const committees = (await assignmentsOf(period.id, 'AND a.evaluatee_id = ?', [req.user.id]))
      .filter((a) => a.status === 'submitted')
      .map((a) => ({ evaluatorName: a.evaluatorName, committeeRole: a.committeeRole, overallComment: a.overallComment }));
    ok(res, { period, canEdit: period.status === 'open', indicators, committees });
  })
);

// ตรวจว่าตัวชี้วัดอยู่ในรอบปัจจุบัน และรอบยังเปิดอยู่
async function openIndicator(indicatorId) {
  const period = await getPeriod();
  assertOpen(period);
  const [ind] = await q('SELECT i.id, i.eval_type evalType FROM indicators i JOIN topics t ON t.id = i.topic_id WHERE i.id = ? AND t.period_id = ?', [
    indicatorId,
    period.id,
  ]);
  if (!ind) throw new HttpError(404, 'ไม่พบตัวชี้วัด');
  return ind;
}

// PUT /api/me/scores/:indicatorId  body: { score }
router.put(
  '/scores/:indicatorId',
  E,
  param('indicatorId').isInt(),
  body('score').isInt().withMessage('กรุณาเลือกคะแนน').toInt(),
  validate,
  wrap(async (req, res) => {
    const ind = await openIndicator(req.params.indicatorId);
    if (!isValidScore(ind.evalType, req.body.score)) throw new HttpError(400, 'คะแนนไม่อยู่ในช่วงที่กำหนด');
    await q('INSERT INTO self_assessments (evaluatee_id, indicator_id, score) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE score = VALUES(score)', [
      req.user.id, ind.id, req.body.score,
    ]);
    ok(res, null, 'บันทึกคะแนนสำเร็จ');
  })
);

// POST /api/me/evidences  multipart: indicatorId, description, url, file
router.post(
  '/evidences',
  E,
  upload.single('file'),
  wrap(async (req, res) => {
    const filePath = req.file ? `/uploads/${req.file.filename}` : null;
    try {
      const { indicatorId, description = '', url = '' } = req.body;
      if (!filePath && !url) throw new HttpError(400, 'กรุณาแนบไฟล์หรือใส่ลิงก์');
      if (url && !/^https?:\/\/\S+$/.test(url)) throw new HttpError(400, 'ลิงก์ต้องขึ้นต้นด้วย http:// หรือ https://');
      const ind = await openIndicator(indicatorId);
      // ยังไม่มีแถวประเมินตนเอง → สร้างแถวว่าง แล้วใช้ id นั้น
      const sa = await q(
        'INSERT INTO self_assessments (evaluatee_id, indicator_id) VALUES (?, ?) ON DUPLICATE KEY UPDATE id = LAST_INSERT_ID(id)',
        [req.user.id, ind.id]
      );
      const r = await q('INSERT INTO evidences (self_assessment_id, description, file_path, url) VALUES (?, ?, ?, ?)', [
        sa.insertId, description || null, filePath, url || null,
      ]);
      ok(res, { id: r.insertId, filePath }, 'แนบหลักฐานสำเร็จ', 201);
    } catch (err) {
      removeFile(filePath);
      throw err;
    }
  })
);

// DELETE /api/me/evidences/:id (ลบได้เฉพาะของตนเอง)
router.delete(
  '/evidences/:id',
  E,
  param('id').isInt(),
  validate,
  wrap(async (req, res) => {
    assertOpen(await getPeriod());
    const [ev] = await q(
      'SELECT e.id, e.file_path filePath FROM evidences e JOIN self_assessments sa ON sa.id = e.self_assessment_id WHERE e.id = ? AND sa.evaluatee_id = ?',
      [req.params.id, req.user.id]
    );
    if (!ev) throw new HttpError(404, 'ไม่พบหลักฐาน');
    await q('DELETE FROM evidences WHERE id = ?', [ev.id]);
    removeFile(ev.filePath);
    ok(res, null, 'ลบหลักฐานสำเร็จ');
  })
);

// GET /api/me/report → รายงานผลของตนเอง (เฉพาะกรรมการที่ยืนยันแล้ว)
router.get('/report', E, wrap(async (req, res) => ok(res, await evaluateeReport(req.user.id, undefined, true))));

module.exports = router;
