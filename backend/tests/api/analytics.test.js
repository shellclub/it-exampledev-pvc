// โจทย์พิเศษ: Dashboard (8.1), ตรวจสอบความถูกต้องของข้อมูล (8.2), รายงานสรุป + CSV (8.5)
// ใช้ข้อมูลตัวอย่างจาก init.sql (รอบที่ 1) — npm test รีเซ็ตฐานข้อมูลทดสอบให้ก่อน
const { describe, test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { start, stop, api, apiText, loginAs, createUser, ADMIN, pool } = require('../helpers');

describe('Analytics API (dashboard / summary / validation)', () => {
  let token;

  before(async () => {
    await start();
    token = await loginAs(ADMIN.email, ADMIN.password);
  });
  after(stop);

  test('GET /dashboard สรุปภาพรวมของรอบ', async () => {
    const res = await api('GET', '/dashboard?periodId=1', { token });
    assert.equal(res.status, 200);
    const d = res.body.data;
    assert.deepEqual(d.totals, { evaluatees: 2, evaluators: 2, topics: 2, indicators: 4, assignments: 3, totalWeight: 100 });
    assert.deepEqual(d.assignmentStatus, { pending: 1, draft: 1, submitted: 1 });
    assert.deepEqual(d.selfAssessment, { averageProgress: 37.5, completedCount: 0, notStartedCount: 1 });
    assert.deepEqual(d.results, { finalizedCount: 1, averagePercent: 67.5 });
    assert.equal(d.gradeDistribution.find((g) => g.grade === 'พอใช้').count, 1);
    assert.equal(d.gradeDistribution.find((g) => g.grade === 'รอผล').count, 1);
  });

  test('ค่าเฉลี่ยรายหัวข้อคิดจากกรรมการที่ยืนยันแล้วเท่านั้น', async () => {
    const res = await api('GET', '/dashboard?periodId=1', { token });
    const [t1, t2] = res.body.data.topicAverages;
    // หัวข้อ 1: (4/4, 3/4) → (100 + 75) / 2 = 87.5 | หัวข้อ 2: (3/4, 0/1) → (75 + 0) / 2 = 37.5
    assert.equal(t1.averagePercent, 87.5);
    assert.equal(t2.averagePercent, 37.5);
    assert.equal(res.body.data.departments.length, 2);
    assert.equal(res.body.data.recentSubmissions[0].evaluateeName, 'สมชาย ใจดี');
  });

  test('GET /reports/summary จัดอันดับตามคะแนนสุดท้าย (ยังไม่มีผลไว้ท้าย)', async () => {
    const res = await api('GET', '/reports/summary?periodId=1', { token });
    assert.equal(res.status, 200);
    const [first, second] = res.body.data.items;
    assert.equal(first.rank, 1);
    assert.equal(first.evaluatee.fullName, 'สมชาย ใจดี');
    assert.equal(first.finalPercent, 67.5);
    assert.equal(first.grade, 'พอใช้');
    assert.equal(first.committeeSubmitted, 1);
    assert.equal(second.rank, null);
    assert.equal(second.grade, null);
    assert.deepEqual(res.body.data.stats, {
      evaluateeCount: 2, finalizedCount: 1, averagePercent: 67.5, maxPercent: 67.5, minPercent: 67.5,
    });
  });

  test('GET /reports/summary/export ดาวน์โหลด CSV (มี BOM สำหรับ Excel)', async () => {
    const res = await apiText('GET', '/reports/summary/export?periodId=1', { token });
    assert.equal(res.status, 200);
    assert.match(res.headers.get('content-type'), /text\/csv/);
    assert.match(res.headers.get('content-disposition'), /attachment; filename="summary-period-1\.csv"/);
    assert.equal(res.text.charCodeAt(0), 0xfeff);
    const lines = res.text.trim().split('\r\n');
    assert.equal(lines.length, 3); // หัวตาราง + 2 คน
    assert.match(lines[0], /ชื่อ-นามสกุล/);
    assert.match(lines[1], /^1,สมชาย ใจดี,/);
    assert.match(lines[2], /รอผล$/);
  });

  test('GET /reports/validation ข้อมูลตัวอย่าง: ไม่มี error แต่เตือนผลที่ยืนยันแล้วไม่มีลายเซ็น', async () => {
    const res = await api('GET', '/reports/validation?periodId=1', { token });
    assert.equal(res.status, 200);
    const codes = res.body.data.issues.map((i) => i.code);
    assert.equal(res.body.data.ok, true);
    assert.equal(res.body.data.summary.error, 0);
    assert.ok(codes.includes('SUBMITTED_INCOMPLETE'));
    assert.ok(codes.includes('SELF_INCOMPLETE'));
    assert.ok(codes.includes('MUST_CHANGE_PASSWORD'));
  });

  test('ห้ามเปลี่ยนรูปแบบตัวชี้วัดที่มีคะแนนแล้ว (ป้องกันคะแนนผิดช่วง)', async () => {
    const res = await api('PUT', '/indicators/4', { token, body: { evalType: 'scale_4' } });
    assert.equal(res.status, 400);
    assert.equal(res.body.errors[0].field, 'evalType');
  });

  describe('ตรวจพบปัญหาในรอบที่ตั้งค่าไม่ครบ', () => {
    let periodId;
    before(async () => {
      const p = await api('POST', '/periods', { token, body: { name: 'รอบตรวจสอบข้อมูล', startDate: '2020-01-01', endDate: '2099-12-31' } });
      periodId = p.body.data.id;
      const t = await api('POST', '/topics', { token, body: { periodId, name: 'หัวข้อมีตัวชี้วัด' } });
      await api('POST', '/topics', { token, body: { periodId, name: 'หัวข้อว่าง' } });
      const ind = await api('POST', '/indicators', {
        token,
        body: { topicId: t.body.data.id, name: 'มี/ไม่มี', weight: 50, evalType: 'yes_no' },
      });
      // จำลองข้อมูลเสีย: คะแนน 3 ในตัวชี้วัดแบบ มี/ไม่มี + หลักฐานที่ไฟล์หายไปจากเซิร์ฟเวอร์
      await pool.query('INSERT INTO self_assessments (evaluatee_id, indicator_id, score) VALUES (2, ?, 3)', [ind.body.data.id]);
      const [sa] = await pool.query('SELECT id FROM self_assessments WHERE evaluatee_id = 2 AND indicator_id = ?', [ind.body.data.id]);
      await pool.query('INSERT INTO evidences (self_assessment_id, file_path) VALUES (?, \'evidences/missing-file.pdf\')', [sa[0].id]);
    });
    after(async () => {
      await pool.query('DELETE FROM evaluation_periods WHERE id = ?', [periodId]);
    });

    test('รายงานปัญหาครบทุกประเภท และรายงานอื่นยังทำงานได้', async () => {
      const res = await api('GET', `/reports/validation?periodId=${periodId}`, { token });
      const byCode = Object.fromEntries(res.body.data.issues.map((i) => [i.code, i]));
      assert.equal(res.body.data.ok, false);
      assert.equal(byCode.WEIGHT_NOT_100.level, 'error');
      assert.equal(byCode.NO_COMMITTEE.count, 2);
      assert.deepEqual(byCode.EMPTY_TOPIC.items, ['หัวข้อว่าง']);
      assert.match(byCode.INVALID_SCORE.items[0], /สมชาย ใจดี — มี\/ไม่มี = 3/);
      assert.match(byCode.MISSING_FILE.items[0], /missing-file\.pdf/);
      assert.equal(byCode.IDLE_EVALUATOR.count, 2);

      // คะแนนผิดช่วงต้องไม่ทำให้ dashboard/รายงานล่ม (ถูกข้ามในการคำนวณ)
      assert.equal((await api('GET', `/dashboard?periodId=${periodId}`, { token })).status, 200);
      const report = await api('GET', `/reports/evaluatees/2?periodId=${periodId}`, { token });
      assert.equal(report.status, 200);
      assert.equal(report.body.data.selfResult.total, 0);
    });
  });

  test('ผู้ใช้ที่ไม่ใช่ admin เข้าถึงไม่ได้ (403)', async () => {
    const user = await createUser(token, 'evaluator', 'analytics');
    for (const p of ['/dashboard', '/reports/summary', '/reports/summary/export', '/reports/validation']) {
      assert.equal((await api('GET', p, { token: user.token })).status, 403, p);
    }
    await pool.query('DELETE FROM users WHERE id = ?', [user.id]);
  });
});
