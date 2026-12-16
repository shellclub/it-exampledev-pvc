// ทดสอบ API: npm test (ล้างฐานข้อมูลเป็นข้อมูลตั้งต้นก่อนเริ่ม)
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const app = require('../src/server');
const { pool } = require('../src/db');
const resetDb = require('../scripts/reset-db');
const { calcScore } = require('../src/utils');

let server;
let base;
let admin;
const call = async (method, url, body, token = admin) => {
  const res = await fetch(base + url, {
    method,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, body: await res.json() };
};

before(async () => {
  await resetDb();
  server = app.listen(0);
  base = `http://127.0.0.1:${server.address().port}/api`;
  admin = (await call('POST', '/auth/login', { email: 'admin@hr.local', password: 'Admin@1234' })).body.data.token;
});
after(async () => {
  server.closeAllConnections();
  server.close();
  await pool.end();
});

test('login ถูกต้อง → 200 + token', async () => {
  const r = await call('POST', '/auth/login', { email: 'admin@hr.local', password: 'Admin@1234' });
  assert.equal(r.status, 200);
  assert.ok(r.body.data.token);
  assert.equal(r.body.data.user.role, 'admin');
});

test('login รหัสผิด → 401', async () => {
  const r = await call('POST', '/auth/login', { email: 'admin@hr.local', password: 'wrong' });
  assert.equal(r.status, 401);
});

test('ไม่มี token → 401 / ผิดบทบาท → 403', async () => {
  assert.equal((await call('GET', '/users', null, '')).status, 401);
  const r = await call('POST', '/auth/login', { email: 'teacher1@hr.local', password: 'Pass@1234' });
  assert.equal((await call('GET', '/users', null, r.body.data.token)).status, 403); // ยังไม่เปลี่ยนรหัส
});

test('ข้อมูลไม่ถูกต้อง → 400 พร้อมชื่อช่อง', async () => {
  const r = await call('POST', '/users', { email: 'bad', fullName: '', role: 'x', password: '1' });
  assert.equal(r.status, 400);
  assert.ok(r.body.errors.some((e) => e.field === 'email'));
});

test('เพิ่ม → แก้ไข → อ่านกลับ → ลบ ผู้ใช้', async () => {
  const user = { email: 'new@hr.local', password: 'Pass@1234', fullName: 'ทดสอบ ระบบ', role: 'evaluatee' };
  const add = await call('POST', '/users', user);
  assert.equal(add.status, 201);
  const id = add.body.data.id;
  assert.equal((await call('PUT', `/users/${id}`, { ...user, fullName: 'แก้ไข แล้ว' })).status, 200);
  const list = await call('GET', '/users?search=new@hr');
  assert.equal(list.body.data[0].fullName, 'แก้ไข แล้ว');
  assert.equal((await call('POST', '/users', user)).status, 409); // อีเมลซ้ำ
  assert.equal((await call('DELETE', `/users/${id}`)).status, 200);
});

test('น้ำหนักตัวชี้วัดรวมเกิน 100 → 400', async () => {
  const r = await call('POST', '/indicators', { topicId: 1, name: 'เกิน', weight: 10, evalType: 'scale_4', evidenceType: 'any' });
  assert.equal(r.status, 400);
});

test('ขั้นตอนเต็ม: ประเมินตนเอง → กรรมการให้คะแนน → ยืนยัน → รายงาน', async () => {
  // ให้รอบเปิดอยู่ตลอดสำหรับการทดสอบ
  await call('PUT', '/periods/1', { name: 'รอบทดสอบ', startDate: '2020-01-01', endDate: '2099-12-31', isActive: true });
  const login = async (email) => {
    const r = await call('POST', '/auth/login', { email, password: 'Pass@1234' });
    return (await call('PUT', '/auth/change-password', { currentPassword: 'Pass@1234', newPassword: 'NewPass123' }, r.body.data.token)).body.data.token;
  };
  const t1 = await login('teacher1@hr.local');
  assert.equal((await call('PUT', '/me/scores/1', { score: 4 }, t1)).status, 200);
  assert.equal((await call('PUT', '/me/scores/4', { score: 3 }, t1)).status, 400); // yes_no รับแค่ 0/1
  const sheet = await call('GET', '/me/sheet', null, t1);
  assert.equal(sheet.body.data.indicators[0].selfScore, 4);

  const c1 = await login('committee1@hr.local');
  const list = await call('GET', '/evaluator/assignments', null, c1);
  const a = list.body.data.items.find((x) => x.evaluateeName === 'สมชาย ใจดี');
  assert.equal((await call('POST', `/evaluator/assignments/${a.id}/submit`, null, c1)).status, 400); // ยังไม่ครบ
  const scores = [1, 2, 3].map((id) => ({ indicatorId: id, score: 4 })).concat({ indicatorId: 4, score: 1 });
  assert.equal((await call('PUT', `/evaluator/assignments/${a.id}`, { scores, comment: 'ดีมาก' }, c1)).status, 200);
  await pool.query("UPDATE assignments SET signature_path = '/uploads/sig.png' WHERE id = ?", [a.id]);
  assert.equal((await call('POST', `/evaluator/assignments/${a.id}/submit`, null, c1)).status, 200);

  const report = await call('GET', '/reports/evaluatees/2');
  assert.equal(report.body.data.final.percent, 100);
  assert.equal(report.body.data.final.grade, 'ดีเยี่ยม');
});

test('calcScore: คะแนน ÷ เต็ม × น้ำหนัก', () => {
  const r = calcScore([
    { weight: 60, evalType: 'scale_4', score: 2 },
    { weight: 40, evalType: 'yes_no', score: 1 },
  ]);
  assert.deepEqual(r, { total: 70, max: 100, percent: 70, count: 2 });
});
