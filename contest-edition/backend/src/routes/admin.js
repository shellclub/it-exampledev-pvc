// ฝ่ายบุคลากร: ผู้ใช้, รอบ/หัวข้อ/ตัวชี้วัด, มอบหมายกรรมการ, รายงาน, Dashboard, Backup/Restore
const router = require('express').Router();
const { body, param } = require('express-validator');
const { q, pool } = require('../db');
const { auth, role } = require('../auth');
const { USER_COLS } = require('./auth');
const { ok, wrap, validate, HttpError, hashPassword, getPeriod, periodStatus, PERIOD_COLS } = require('../utils');
const { progress, evaluateeReport, indicatorsOf } = require('../report');

const A = [auth(), role('admin')];
const idParam = [param('id').isInt().withMessage('id ไม่ถูกต้อง'), validate];
const pid = (req) => Number(req.query.periodId) || undefined;

// ───── ผู้ใช้ ─────
// GET /api/users?role=&search=
router.get(
  '/users',
  A,
  wrap(async (req, res) => {
    const { role: r = '', search = '' } = req.query;
    const rows = await q(
      `SELECT ${USER_COLS} FROM users WHERE (? = '' OR role = ?) AND (full_name LIKE ? OR email LIKE ?) ORDER BY role, full_name`,
      [r, r, `%${search}%`, `%${search}%`]
    );
    ok(res, rows);
  })
);

const userRules = [
  body('email').isEmail().withMessage('รูปแบบอีเมลไม่ถูกต้อง').toLowerCase(),
  body('fullName').trim().notEmpty().withMessage('กรุณากรอกชื่อ-นามสกุล').isLength({ max: 150 }),
  body('role').isIn(['admin', 'evaluatee', 'evaluator']).withMessage('บทบาทไม่ถูกต้อง'),
];

// POST /api/users  body: { email, password, fullName, position, department, role }
router.post(
  '/users',
  A,
  userRules,
  body('password').isLength({ min: 8 }).withMessage('รหัสผ่านอย่างน้อย 8 ตัว'),
  validate,
  wrap(async (req, res) => {
    const b = req.body;
    const r = await q('INSERT INTO users (email, password_hash, full_name, position, department, role) VALUES (?, ?, ?, ?, ?, ?)', [
      b.email, hashPassword(b.password), b.fullName, b.position || null, b.department || null, b.role,
    ]);
    ok(res, { id: r.insertId }, 'เพิ่มผู้ใช้สำเร็จ', 201);
  })
);

// PUT /api/users/:id
router.put(
  '/users/:id',
  A,
  idParam,
  userRules,
  validate,
  wrap(async (req, res) => {
    const b = req.body;
    const r = await q('UPDATE users SET email = ?, full_name = ?, position = ?, department = ?, role = ? WHERE id = ?', [
      b.email, b.fullName, b.position || null, b.department || null, b.role, req.params.id,
    ]);
    if (!r.affectedRows) throw new HttpError(404, 'ไม่พบผู้ใช้');
    ok(res, null, 'แก้ไขข้อมูลสำเร็จ');
  })
);

// PUT /api/users/:id/reset-password → รหัสชั่วคราว + บังคับเปลี่ยน
router.put(
  '/users/:id/reset-password',
  A,
  idParam,
  wrap(async (req, res) => {
    const temp = Math.random().toString(36).slice(2, 8) + '9A';
    const r = await q('UPDATE users SET password_hash = ?, must_change_password = 1 WHERE id = ?', [hashPassword(temp), req.params.id]);
    if (!r.affectedRows) throw new HttpError(404, 'ไม่พบผู้ใช้');
    ok(res, { tempPassword: temp }, 'รีเซ็ตรหัสผ่านสำเร็จ');
  })
);

// DELETE /api/users/:id
router.delete(
  '/users/:id',
  A,
  idParam,
  wrap(async (req, res) => {
    if (Number(req.params.id) === req.user.id) throw new HttpError(400, 'ลบบัญชีของตนเองไม่ได้');
    const r = await q('DELETE FROM users WHERE id = ?', [req.params.id]);
    if (!r.affectedRows) throw new HttpError(404, 'ไม่พบผู้ใช้');
    ok(res, null, 'ลบผู้ใช้สำเร็จ');
  })
);

// ───── รอบการประเมิน ─────
router.get(
  '/periods',
  auth(),
  wrap(async (req, res) => {
    const rows = await q(`SELECT ${PERIOD_COLS} FROM evaluation_periods ORDER BY start_date DESC`);
    ok(res, rows.map((p) => ({ ...p, status: periodStatus(p) })));
  })
);

const periodRules = [
  body('name').trim().notEmpty().withMessage('กรุณากรอกชื่อรอบ'),
  body('startDate').isDate().withMessage('วันเริ่มไม่ถูกต้อง'),
  body('endDate')
    .isDate()
    .withMessage('วันสิ้นสุดไม่ถูกต้อง')
    .custom((v, { req }) => v >= req.body.startDate)
    .withMessage('วันสิ้นสุดต้องไม่ก่อนวันเริ่ม'),
  validate,
];
router.post(
  '/periods',
  A,
  periodRules,
  wrap(async (req, res) => {
    const { name, startDate, endDate, isActive = true } = req.body;
    const r = await q('INSERT INTO evaluation_periods (name, start_date, end_date, is_active) VALUES (?, ?, ?, ?)', [name, startDate, endDate, isActive ? 1 : 0]);
    ok(res, { id: r.insertId }, 'เพิ่มรอบการประเมินสำเร็จ', 201);
  })
);
router.put(
  '/periods/:id',
  A,
  idParam,
  periodRules,
  wrap(async (req, res) => {
    const { name, startDate, endDate, isActive = true } = req.body;
    await q('UPDATE evaluation_periods SET name = ?, start_date = ?, end_date = ?, is_active = ? WHERE id = ?', [name, startDate, endDate, isActive ? 1 : 0, req.params.id]);
    ok(res, null, 'แก้ไขรอบการประเมินสำเร็จ');
  })
);
router.delete('/periods/:id', A, idParam, wrap(async (req, res) => ok(res, await q('DELETE FROM evaluation_periods WHERE id = ?', [req.params.id]) && null, 'ลบรอบสำเร็จ')));

// GET /api/periods/:id/topics → หัวข้อพร้อมตัวชี้วัด
router.get(
  '/periods/:id/topics',
  auth(),
  idParam,
  wrap(async (req, res) => {
    const topics = await q('SELECT id, name FROM topics WHERE period_id = ? ORDER BY sort_order, id', [req.params.id]);
    const indicators = await indicatorsOf(req.params.id);
    ok(res, topics.map((t) => ({ ...t, indicators: indicators.filter((i) => i.topicId === t.id) })));
  })
);

// ───── หัวข้อ ─────
router.post(
  '/topics',
  A,
  body('periodId').isInt(),
  body('name').trim().notEmpty().withMessage('กรุณากรอกชื่อหัวข้อ'),
  validate,
  wrap(async (req, res) => {
    const r = await q('INSERT INTO topics (period_id, name) VALUES (?, ?)', [req.body.periodId, req.body.name]);
    ok(res, { id: r.insertId }, 'เพิ่มหัวข้อสำเร็จ', 201);
  })
);
router.put('/topics/:id', A, idParam, wrap(async (req, res) => ok(res, await q('UPDATE topics SET name = ? WHERE id = ?', [req.body.name, req.params.id]) && null, 'แก้ไขหัวข้อสำเร็จ')));
router.delete('/topics/:id', A, idParam, wrap(async (req, res) => ok(res, await q('DELETE FROM topics WHERE id = ?', [req.params.id]) && null, 'ลบหัวข้อสำเร็จ')));

// ───── ตัวชี้วัด ─────
const indicatorRules = [
  body('topicId').isInt().withMessage('กรุณาเลือกหัวข้อ'),
  body('name').trim().notEmpty().withMessage('กรุณากรอกชื่อตัวชี้วัด'),
  body('weight').isFloat({ gt: 0, max: 100 }).withMessage('น้ำหนัก 0–100').toFloat(),
  body('evalType').isIn(['yes_no', 'scale_4']).withMessage('รูปแบบการประเมินไม่ถูกต้อง'),
  body('evidenceType').isIn(['pdf', 'image', 'url', 'any']),
  validate,
];
// น้ำหนักรวมทั้งรอบต้องไม่เกิน 100
async function checkWeight(topicId, weight, exceptId = 0) {
  const [row] = await q(
    `SELECT COALESCE(SUM(i.weight), 0) sum FROM indicators i JOIN topics t ON t.id = i.topic_id
     WHERE t.period_id = (SELECT period_id FROM topics WHERE id = ?) AND i.id <> ?`,
    [topicId, exceptId]
  );
  if (Number(row.sum) + weight > 100) throw new HttpError(400, `น้ำหนักรวมเกิน 100 (เหลือได้อีก ${100 - Number(row.sum)})`);
}
router.post(
  '/indicators',
  A,
  indicatorRules,
  wrap(async (req, res) => {
    const b = req.body;
    await checkWeight(b.topicId, b.weight);
    const r = await q('INSERT INTO indicators (topic_id, name, description, weight, eval_type, evidence_type) VALUES (?, ?, ?, ?, ?, ?)', [
      b.topicId, b.name, b.description || null, b.weight, b.evalType, b.evidenceType,
    ]);
    ok(res, { id: r.insertId }, 'เพิ่มตัวชี้วัดสำเร็จ', 201);
  })
);
router.put(
  '/indicators/:id',
  A,
  idParam,
  indicatorRules,
  wrap(async (req, res) => {
    const b = req.body;
    await checkWeight(b.topicId, b.weight, req.params.id);
    await q('UPDATE indicators SET topic_id = ?, name = ?, description = ?, weight = ?, eval_type = ?, evidence_type = ? WHERE id = ?', [
      b.topicId, b.name, b.description || null, b.weight, b.evalType, b.evidenceType, req.params.id,
    ]);
    ok(res, null, 'แก้ไขตัวชี้วัดสำเร็จ');
  })
);
router.delete('/indicators/:id', A, idParam, wrap(async (req, res) => ok(res, await q('DELETE FROM indicators WHERE id = ?', [req.params.id]) && null, 'ลบตัวชี้วัดสำเร็จ')));

// ───── มอบหมายกรรมการ ─────
router.post(
  '/assignments',
  A,
  body(['periodId', 'evaluateeId', 'evaluatorId']).isInt().withMessage('กรุณาเลือกให้ครบ'),
  body('committeeRole').isIn(['chair', 'member']),
  validate,
  wrap(async (req, res) => {
    const { periodId, evaluateeId, evaluatorId, committeeRole } = req.body;
    const [ev] = await q("SELECT id FROM users WHERE id = ? AND role = 'evaluator'", [evaluatorId]);
    if (!ev) throw new HttpError(400, 'ผู้ใช้ที่เลือกไม่ใช่กรรมการ');
    const r = await q('INSERT INTO assignments (period_id, evaluatee_id, evaluator_id, committee_role) VALUES (?, ?, ?, ?)', [periodId, evaluateeId, evaluatorId, committeeRole]);
    ok(res, { id: r.insertId }, 'มอบหมายกรรมการสำเร็จ', 201);
  })
);
router.get('/assignments', A, wrap(async (req, res) => ok(res, (await progress(pid(req))).assignments)));
router.put('/assignments/:id', A, idParam, wrap(async (req, res) => ok(res, await q('UPDATE assignments SET committee_role = ? WHERE id = ?', [req.body.committeeRole, req.params.id]) && null, 'เปลี่ยนบทบาทสำเร็จ')));
// ยืนยันผลแล้ว = ล็อก ยกเลิกไม่ได้
router.delete(
  '/assignments/:id',
  A,
  idParam,
  wrap(async (req, res) => {
    const r = await q("DELETE FROM assignments WHERE id = ? AND status <> 'submitted'", [req.params.id]);
    if (!r.affectedRows) throw new HttpError(400, 'ไม่พบรายการ หรือกรรมการยืนยันผลแล้ว');
    ok(res, null, 'ยกเลิกการมอบหมายสำเร็จ');
  })
);

// ───── รายงาน + Dashboard ─────
router.get('/reports/progress', A, wrap(async (req, res) => ok(res, await progress(pid(req)))));
router.get('/reports/evaluatees/:id', A, idParam, wrap(async (req, res) => ok(res, await evaluateeReport(Number(req.params.id), pid(req)))));
router.get(
  '/dashboard',
  A,
  wrap(async (req, res) => {
    const { period, items, assignments } = await progress(pid(req));
    const count = (s) => assignments.filter((a) => a.status === s).length;
    const [{ n: evaluators }] = await q("SELECT COUNT(*) n FROM users WHERE role = 'evaluator'");
    ok(res, {
      period,
      evaluatees: items.length,
      evaluators,
      indicators: items[0]?.total || (await indicatorsOf(period.id)).length,
      status: { pending: count('pending'), draft: count('draft'), submitted: count('submitted') },
      avgProgress: items.length ? Math.round(items.reduce((s, i) => s + i.percent, 0) / items.length) : 0,
      people: items.map((i) => ({ fullName: i.fullName, percent: i.percent })),
    });
  })
);

// ───── สำรอง / กู้คืนข้อมูล ─────
const TABLES = ['users', 'evaluation_periods', 'topics', 'indicators', 'assignments', 'self_assessments', 'evidences', 'evaluator_scores'];
router.get(
  '/backup',
  A,
  wrap(async (req, res) => {
    const tables = {};
    for (const t of TABLES) tables[t] = await q(`SELECT * FROM ${t}`);
    res.setHeader('Content-Disposition', `attachment; filename="backup-${Date.now()}.json"`);
    res.json({ app: 'eval-system', createdAt: new Date().toISOString(), tables });
  })
);
router.post(
  '/restore',
  A,
  wrap(async (req, res) => {
    const { tables } = req.body;
    if (!tables || !TABLES.every((t) => Array.isArray(tables[t]))) throw new HttpError(400, 'ไฟล์สำรองไม่ถูกต้อง');
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      await conn.query('SET FOREIGN_KEY_CHECKS = 0');
      for (const t of [...TABLES].reverse()) await conn.query(`DELETE FROM ${t}`);
      for (const t of TABLES) for (const row of tables[t]) await conn.query(`INSERT INTO ${t} SET ?`, [row]);
      await conn.query('SET FOREIGN_KEY_CHECKS = 1');
      await conn.commit();
    } catch (err) {
      await conn.rollback();
      throw new HttpError(400, `กู้คืนไม่สำเร็จ: ${err.message}`);
    } finally {
      conn.release();
    }
    ok(res, null, 'กู้คืนข้อมูลสำเร็จ');
  })
);

module.exports = router;
