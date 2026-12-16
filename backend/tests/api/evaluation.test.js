// ฝ่ายบุคลากร: รอบประเมิน / หัวข้อ / ตัวชี้วัด / มอบหมายกรรมการ (เกณฑ์ 5.1.1–5.1.4, 5.1.8–5.1.9)
const { describe, test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { start, stop, api, loginAs, ADMIN, pool } = require('../helpers');

// ผู้ใช้ตัวอย่างจาก init.sql
const TEACHER1 = 2;
const TEACHER2 = 3;
const COMMITTEE1 = 4;
const COMMITTEE2 = 5;

describe('Evaluation structure API', () => {
  let token;
  let periodId;
  let topicId;
  let indicatorId;

  before(async () => {
    await start();
    token = await loginAs(ADMIN.email, ADMIN.password);
  });

  after(async () => {
    if (periodId) await pool.query('DELETE FROM evaluation_periods WHERE id = ?', [periodId]);
    await stop();
  });

  test('POST /periods วันสิ้นสุดก่อนวันเริ่ม → 400, วันที่ผิดรูปแบบ → 400', async () => {
    const bad = await api('POST', '/periods', {
      token,
      body: { name: 'ทดสอบ', startDate: '2027-05-01', endDate: '2027-04-01' },
    });
    assert.equal(bad.status, 400);
    assert.equal(bad.body.errors[0].field, 'endDate');

    const badFormat = await api('POST', '/periods', {
      token,
      body: { name: 'ทดสอบ', startDate: '01/05/2027', endDate: '2027-02-30' },
    });
    assert.equal(badFormat.status, 400);
    assert.deepEqual(badFormat.body.errors.map((e) => e.field).sort(), ['endDate', 'startDate']);
  });

  test('POST /periods สร้างรอบ (กำหนดวันเปิด–ปิด) → 201 พร้อมสถานะ', async () => {
    const res = await api('POST', '/periods', {
      token,
      body: { name: 'รอบทดสอบอัตโนมัติ', startDate: '2020-01-01', endDate: '2099-12-31' },
    });
    assert.equal(res.status, 201);
    assert.equal(res.body.data.status, 'open');
    periodId = res.body.data.id;
  });

  test('PUT /periods/:id ปิดระบบ → status = inactive', async () => {
    const res = await api('PUT', `/periods/${periodId}`, { token, body: { isActive: false } });
    assert.equal(res.status, 200);
    assert.equal(res.body.data.status, 'inactive');
    await api('PUT', `/periods/${periodId}`, { token, body: { isActive: true } });
  });

  test('POST /topics เพิ่มหัวข้อ → 201, รอบไม่มีจริง → 404', async () => {
    const res = await api('POST', '/topics', { token, body: { periodId, name: 'ด้านการสอน' } });
    assert.equal(res.status, 201);
    assert.equal(res.body.data.sortOrder, 1);
    topicId = res.body.data.id;

    const missing = await api('POST', '/topics', { token, body: { periodId: 999999, name: 'x' } });
    assert.equal(missing.status, 404);
  });

  test('POST /indicators เพิ่มตัวชี้วัดแบบสเกล 1–4 และ มี/ไม่มี', async () => {
    const scale = await api('POST', '/indicators', {
      token,
      body: { topicId, name: 'แผนการสอน', description: 'ครบทุกวิชา', weight: 60, evalType: 'scale_4', evidenceType: 'pdf' },
    });
    assert.equal(scale.status, 201);
    assert.equal(scale.body.data.weight, 60);
    indicatorId = scale.body.data.id;

    const yesNo = await api('POST', '/indicators', {
      token,
      body: { topicId, name: 'มีผลงานเผยแพร่', weight: 30, evalType: 'yes_no', evidenceType: 'url' },
    });
    assert.equal(yesNo.status, 201);
    assert.equal(yesNo.body.data.sortOrder, 2);
  });

  test('POST /indicators น้ำหนักรวมเกิน 100 → 400 บอกค่าที่เหลือ', async () => {
    const res = await api('POST', '/indicators', {
      token,
      body: { topicId, name: 'เกิน', weight: 20, evalType: 'scale_4' },
    });
    assert.equal(res.status, 400);
    assert.match(res.body.message, /ไม่เกิน 10/);
  });

  test('POST /indicators validate: ไม่กรอก / รูปแบบผิด / น้ำหนัก 0 → 400', async () => {
    const res = await api('POST', '/indicators', { token, body: { topicId, name: '', weight: 0, evalType: 'abc' } });
    assert.equal(res.status, 400);
    assert.deepEqual(res.body.errors.map((e) => e.field).sort(), ['evalType', 'name', 'weight']);
  });

  test('PUT /indicators/:id แก้น้ำหนัก (ไม่นับค่าเดิมของตัวเอง) แล้วอ่านกลับ', async () => {
    const res = await api('PUT', `/indicators/${indicatorId}`, { token, body: { weight: 70 } });
    assert.equal(res.status, 200);
    const detail = await api('GET', `/periods/${periodId}`, { token });
    assert.equal(detail.body.data.totalWeight, 100);
    assert.equal(detail.body.data.topics[0].indicators.length, 2);
    assert.equal(detail.body.data.topics[0].indicators[0].weight, 70);
  });

  test('GET /periods แสดงจำนวนหัวข้อ/ตัวชี้วัด/น้ำหนักรวม', async () => {
    const res = await api('GET', '/periods', { token });
    const mine = res.body.data.find((p) => p.id === periodId);
    assert.equal(mine.topicCount, 1);
    assert.equal(mine.indicatorCount, 2);
    assert.equal(mine.totalWeight, 100);
  });

  test('POST /assignments มอบหมายประธาน + กรรมการร่วม', async () => {
    const chair = await api('POST', '/assignments', {
      token,
      body: { periodId, evaluateeId: TEACHER1, evaluatorId: COMMITTEE1, committeeRole: 'chair' },
    });
    assert.equal(chair.status, 201);
    assert.equal(chair.body.data.status, 'pending');
    assert.equal(chair.body.data.evaluatorName, 'ประเสริฐ มั่นคง');

    const member = await api('POST', '/assignments', {
      token,
      body: { periodId, evaluateeId: TEACHER1, evaluatorId: COMMITTEE2, committeeRole: 'member' },
    });
    assert.equal(member.status, 201);
  });

  test('POST /assignments ซ้ำ → 409, ประธานคนที่ 2 → 409, ผู้ใช้ผิดบทบาท → 400', async () => {
    const dup = await api('POST', '/assignments', {
      token,
      body: { periodId, evaluateeId: TEACHER1, evaluatorId: COMMITTEE1, committeeRole: 'member' },
    });
    assert.equal(dup.status, 409);

    const list = await api('GET', `/assignments?periodId=${periodId}&evaluatorId=${COMMITTEE2}`, { token });
    const memberId = list.body.data.items[0].id;
    const secondChair = await api('PUT', `/assignments/${memberId}`, { token, body: { committeeRole: 'chair' } });
    assert.equal(secondChair.status, 409);

    const wrongRole = await api('POST', '/assignments', {
      token,
      body: { periodId, evaluateeId: COMMITTEE1, evaluatorId: TEACHER2, committeeRole: 'member' },
    });
    assert.equal(wrongRole.status, 400);
    assert.deepEqual(wrongRole.body.errors.map((e) => e.field), ['evaluateeId']);
  });

  test('GET /assignments?periodId= กรองตามรอบ, DELETE แล้วหายไป', async () => {
    const before = await api('GET', `/assignments?periodId=${periodId}`, { token });
    assert.equal(before.body.data.items.length, 2);
    assert.equal(before.body.data.items[0].committeeRole, 'chair', 'ประธานต้องอยู่ก่อน');

    const del = await api('DELETE', `/assignments/${before.body.data.items[1].id}`, { token });
    assert.equal(del.status, 200);
    const after = await api('GET', `/assignments?periodId=${periodId}`, { token });
    assert.equal(after.body.data.items.length, 1);
  });

  test('ยกเลิกการมอบหมายที่ยืนยันผลแล้วไม่ได้ → 400', async () => {
    const list = await api('GET', `/assignments?periodId=${periodId}`, { token });
    const id = list.body.data.items[0].id;
    await pool.query('UPDATE assignments SET status = \'submitted\' WHERE id = ?', [id]);
    assert.equal((await api('DELETE', `/assignments/${id}`, { token })).status, 400);
    assert.equal((await api('PUT', `/assignments/${id}`, { token, body: { committeeRole: 'member' } })).status, 400);
  });

  test('DELETE /topics/:id ลบหัวข้อพร้อมตัวชี้วัด', async () => {
    const res = await api('DELETE', `/topics/${topicId}`, { token });
    assert.equal(res.status, 200);
    const indicators = await api('GET', `/indicators?topicId=${topicId}`, { token });
    assert.equal(indicators.body.data.length, 0);
  });

  test('ผู้ใช้ที่ไม่ใช่ admin: อ่านรอบได้ แต่สร้าง/มอบหมายไม่ได้ (403)', async () => {
    const email = `eval.test.${Date.now()}@hr.local`;
    const created = await api('POST', '/users', {
      token,
      body: { email, password: 'Init1234', fullName: 'กรรมการทดสอบ', role: 'evaluator' },
    });
    const first = await loginAs(email, 'Init1234');
    const changed = await api('PUT', '/auth/change-password', {
      token: first,
      body: { currentPassword: 'Init1234', newPassword: 'Next12345' },
    });
    const userToken = changed.body.data.token;

    assert.equal((await api('GET', '/periods', { token: userToken })).status, 200);
    assert.equal((await api('POST', '/periods', { token: userToken, body: {} })).status, 403);
    assert.equal((await api('GET', '/assignments', { token: userToken })).status, 403);
    assert.equal((await api('GET', '/reports/progress', { token: userToken })).status, 403);

    await pool.query('DELETE FROM users WHERE id = ?', [created.body.data.id]);
  });
});
