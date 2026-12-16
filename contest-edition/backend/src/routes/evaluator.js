// กรรมการประเมิน: รายชื่อที่ได้รับมอบหมาย, ให้คะแนน, ลายเซ็น, ยืนยันผล
const router = require('express').Router();
const { body, param } = require('express-validator');
const { q, pool } = require('../db');
const { auth, role } = require('../auth');
const upload = require('../upload');
const { ok, wrap, validate, HttpError, isValidScore, getPeriod, assertOpen, calcScore } = require('../utils');
const { selfSheet } = require('../report');

const V = [auth(), role('evaluator')];
const idParam = [param('id').isInt(), validate];

// ดึงงานที่มอบหมาย — ต้องเป็นของกรรมการคนนี้เท่านั้น
async function myAssignment(id, userId) {
  const [a] = await q(
    `SELECT a.id, a.period_id periodId, a.evaluatee_id evaluateeId, u.full_name evaluateeName, u.position, u.department,
       a.committee_role committeeRole, a.status, a.overall_comment overallComment, a.signature_path signaturePath, a.submitted_at submittedAt
     FROM assignments a JOIN users u ON u.id = a.evaluatee_id WHERE a.id = ? AND a.evaluator_id = ?`,
    [id, userId]
  );
  if (!a) throw new HttpError(404, 'ไม่พบรายการประเมิน');
  return a;
}
// แก้ไขได้เมื่อยังไม่ยืนยัน และอยู่ในช่วงเวลาประเมิน
async function editable(a) {
  if (a.status === 'submitted') throw new HttpError(400, 'ยืนยันผลแล้ว แก้ไขไม่ได้');
  assertOpen(await getPeriod(a.periodId));
}

// GET /api/evaluator/assignments
router.get(
  '/assignments',
  V,
  wrap(async (req, res) => {
    const period = await getPeriod();
    const rows = await q(
      `SELECT a.id, u.full_name evaluateeName, u.position, u.department, a.committee_role committeeRole, a.status,
         (SELECT COUNT(*) FROM evaluator_scores s WHERE s.assignment_id = a.id AND s.score IS NOT NULL) scored
       FROM assignments a JOIN users u ON u.id = a.evaluatee_id WHERE a.evaluator_id = ? AND a.period_id = ? ORDER BY u.full_name`,
      [req.user.id, period.id]
    );
    ok(res, { period, items: rows });
  })
);

// GET /api/evaluator/assignments/:id → ข้อมูลผู้รับการประเมิน + หลักฐาน + คะแนนที่ให้ไว้
router.get(
  '/assignments/:id',
  V,
  idParam,
  wrap(async (req, res) => {
    const a = await myAssignment(req.params.id, req.user.id);
    const period = await getPeriod(a.periodId);
    const mine = await q('SELECT indicator_id, score, comment FROM evaluator_scores WHERE assignment_id = ?', [a.id]);
    const indicators = (await selfSheet(a.evaluateeId, a.periodId)).map((i) => {
      const s = mine.find((m) => m.indicator_id === i.id);
      return { ...i, score: s?.score ?? null, comment: s?.comment ?? '' };
    });
    ok(res, { assignment: a, period, canEdit: a.status !== 'submitted' && period.status === 'open', indicators, result: calcScore(indicators) });
  })
);

// PUT /api/evaluator/assignments/:id  body: { scores: [{ indicatorId, score, comment }], comment } → บันทึกร่าง
router.put(
  '/assignments/:id',
  V,
  param('id').isInt(),
  body('scores').isArray().withMessage('scores ต้องเป็น array'),
  validate,
  wrap(async (req, res) => {
    const a = await myAssignment(req.params.id, req.user.id);
    await editable(a);
    const types = await q('SELECT i.id, i.eval_type evalType FROM indicators i JOIN topics t ON t.id = i.topic_id WHERE t.period_id = ?', [a.periodId]);
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      for (const s of req.body.scores) {
        const ind = types.find((t) => t.id === Number(s.indicatorId));
        if (!ind) throw new HttpError(400, `ไม่พบตัวชี้วัด ${s.indicatorId}`);
        const score = s.score === null || s.score === '' || s.score === undefined ? null : Number(s.score);
        if (score !== null && !isValidScore(ind.evalType, score)) throw new HttpError(400, 'คะแนนไม่อยู่ในช่วงที่กำหนด');
        await conn.query(
          'INSERT INTO evaluator_scores (assignment_id, indicator_id, score, comment) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE score = VALUES(score), comment = VALUES(comment)',
          [a.id, ind.id, score, s.comment || null]
        );
      }
      await conn.query("UPDATE assignments SET overall_comment = ?, status = 'draft' WHERE id = ?", [req.body.comment || null, a.id]);
      await conn.commit();
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
    ok(res, null, 'บันทึกร่างสำเร็จ');
  })
);

// POST /api/evaluator/assignments/:id/signature  multipart: file (รูปลายเซ็น)
router.post(
  '/assignments/:id/signature',
  V,
  idParam,
  upload.single('file'),
  wrap(async (req, res) => {
    const a = await myAssignment(req.params.id, req.user.id);
    await editable(a);
    if (!req.file || !req.file.mimetype.startsWith('image/')) throw new HttpError(400, 'กรุณาแนบรูปลายเซ็น (JPG/PNG)');
    const p = `/uploads/${req.file.filename}`;
    await q('UPDATE assignments SET signature_path = ? WHERE id = ?', [p, a.id]);
    ok(res, { signaturePath: p }, 'บันทึกลายเซ็นสำเร็จ');
  })
);

// POST /api/evaluator/assignments/:id/submit → ต้องครบทุกตัวชี้วัด + ความเห็น + ลายเซ็น
router.post(
  '/assignments/:id/submit',
  V,
  idParam,
  wrap(async (req, res) => {
    const a = await myAssignment(req.params.id, req.user.id);
    await editable(a);
    const [{ total, scored }] = await q(
      `SELECT COUNT(*) total, COUNT(s.score) scored FROM indicators i JOIN topics t ON t.id = i.topic_id
       LEFT JOIN evaluator_scores s ON s.indicator_id = i.id AND s.assignment_id = ? WHERE t.period_id = ?`,
      [a.id, a.periodId]
    );
    const errors = [];
    if (Number(scored) < Number(total)) errors.push({ field: 'scores', message: `ให้คะแนนแล้ว ${scored}/${total} ตัวชี้วัด` });
    if (!a.overallComment) errors.push({ field: 'comment', message: 'กรุณากรอกความเห็นโดยรวม' });
    if (!a.signaturePath) errors.push({ field: 'signature', message: 'กรุณาแนบลายเซ็น' });
    if (errors.length) throw new HttpError(400, 'ยังยืนยันผลไม่ได้', errors);
    await q("UPDATE assignments SET status = 'submitted', submitted_at = NOW() WHERE id = ?", [a.id]);
    ok(res, null, 'ยืนยันผลการประเมินสำเร็จ');
  })
);

module.exports = router;
