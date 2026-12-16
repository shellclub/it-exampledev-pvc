// รายงานของฝ่ายบุคลากร (เกณฑ์ 5.1.10–5.1.13) — ใช้ข้อมูลตัวอย่างใน init.sql (รอบที่ 1)
// ⚠️ ต้องรีเซ็ตฐานข้อมูลก่อน (npm run db:reset) เพื่อให้ข้อมูลตัวอย่างตรงกับที่คาดไว้
const { describe, test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { start, stop, api, loginAs, ADMIN } = require('../helpers');

const PERIOD = 1;
const TEACHER1 = 2;
const TEACHER2 = 3;
const COMMITTEE1 = 4;

describe('Reports API', () => {
  let token;

  before(async () => {
    await start();
    token = await loginAs(ADMIN.email, ADMIN.password);
  });

  after(stop);

  test('GET /reports/evaluatees/:id คำนวณคะแนนถ่วงน้ำหนักรายกรรมการถูกต้อง', async () => {
    const res = await api('GET', `/reports/evaluatees/${TEACHER1}?periodId=${PERIOD}`, { token });
    assert.equal(res.status, 200);
    const report = res.body.data;

    // ประธาน: 4/4×30 + 3/4×30 + 3/4×20 + 0/1×20 = 30 + 22.5 + 15 + 0 = 67.5
    const chair = report.evaluators.find((e) => e.committeeRole === 'chair');
    assert.equal(chair.status, 'submitted');
    assert.equal(chair.result.total, 67.5);
    assert.equal(chair.result.scoredCount, 4);

    // กรรมการร่วม (ร่าง): 3/4×30 + 3/4×30 = 45 จาก 2 ตัวชี้วัด
    const member = report.evaluators.find((e) => e.committeeRole === 'member');
    assert.equal(member.status, 'draft');
    assert.equal(member.result.total, 45);

    // ผลสุดท้ายนับเฉพาะกรรมการที่ยืนยันแล้ว
    assert.deepEqual(report.final, { total: 67.5, percent: 67.5, grade: 'พอใช้', evaluatorCount: 1 });

    // ประเมินตนเอง: 30 + 22.5 + 15 = 67.5 (ยังไม่ทำตัวชี้วัดที่ 4)
    assert.equal(report.selfResult.total, 67.5);
    assert.deepEqual(report.progress, { totalIndicators: 4, scoredCount: 3, percent: 75 });
  });

  test('รายงานรายบุคคลจัดกลุ่มตามหัวข้อ พร้อมคะแนนตนเอง/หลักฐาน/คะแนนกรรมการ', async () => {
    const res = await api('GET', `/reports/evaluatees/${TEACHER1}?periodId=${PERIOD}`, { token });
    const [topic1, topic2] = res.body.data.topics;
    assert.equal(topic1.indicators.length, 2);
    assert.equal(topic2.indicators.length, 2);

    const lessonPlan = topic1.indicators[0];
    assert.equal(lessonPlan.selfScore, 4);
    assert.equal(lessonPlan.evidenceCount, 2);
    assert.equal(lessonPlan.maxScore, 4);
    assert.equal(lessonPlan.averageScore, 4, 'เฉลี่ยเฉพาะกรรมการที่ยืนยันแล้ว');

    const publication = topic2.indicators[1];
    assert.equal(publication.evalType, 'yes_no');
    assert.equal(publication.maxScore, 1);
    assert.equal(publication.selfScore, null);
  });

  test('ผู้รับการประเมินที่ยังไม่มีคะแนน → final = null', async () => {
    const res = await api('GET', `/reports/evaluatees/${TEACHER2}?periodId=${PERIOD}`, { token });
    assert.equal(res.status, 200);
    assert.equal(res.body.data.final, null);
    assert.equal(res.body.data.progress.percent, 0);
  });

  test('GET /reports/evaluatees/:id ที่ไม่ใช่ผู้รับการประเมิน → 404', async () => {
    const res = await api('GET', `/reports/evaluatees/${COMMITTEE1}`, { token });
    assert.equal(res.status, 404);
  });

  test('GET /reports/progress ร้อยละการบันทึก + สถานะกรรมการ', async () => {
    const res = await api('GET', `/reports/progress?periodId=${PERIOD}`, { token });
    assert.equal(res.status, 200);
    const t1 = res.body.data.items.find((i) => i.evaluatee.id === TEACHER1);
    assert.equal(t1.progressPercent, 75);
    assert.equal(t1.evidenceCount, 3);
    assert.deepEqual(t1.committees.map((c) => c.status).sort(), ['draft', 'submitted']);
    assert.equal(t1.committeeSubmitted, 1);

    const t2 = res.body.data.items.find((i) => i.evaluatee.id === TEACHER2);
    assert.equal(t2.progressPercent, 0);
    assert.equal(t2.committees[0].status, 'pending');

    assert.deepEqual(res.body.data.summary.assignmentStatus, { pending: 1, draft: 1, submitted: 1 });
  });

  test('GET /reports/evaluators สรุปรายกรรมการ', async () => {
    const res = await api('GET', `/reports/evaluators?periodId=${PERIOD}`, { token });
    const c1 = res.body.data.items.find((i) => i.evaluator.id === COMMITTEE1);
    assert.equal(c1.assignedCount, 2);
    assert.equal(c1.submittedCount, 1);
    const toTeacher1 = c1.assignments.find((a) => a.evaluateeId === TEACHER1);
    assert.equal(toTeacher1.result.percent, 67.5);
  });

  test('ไม่ระบุ periodId → ใช้รอบที่เปิดอยู่ (รอบที่ 1)', async () => {
    const res = await api('GET', '/reports/progress', { token });
    assert.equal(res.status, 200);
    assert.equal(res.body.data.period.id, PERIOD);
  });
});
