// ทดสอบ Service API: GET / POST (Insert) / PUT (Update) / DELETE + สิทธิ์ + validation (เกณฑ์ 7.2–7.4, 7.6)
const { describe, test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { start, stop, api, loginAs, ADMIN, pool } = require('../helpers');

const stamp = Date.now();
const NEW_USER = {
  email: `users.test.${stamp}@hr.local`,
  password: 'Init1234',
  fullName: 'ผู้ทดสอบ ระบบ',
  position: 'ครู',
  department: 'แผนกทดสอบ',
  role: 'evaluator',
};

describe('Users API', () => {
  let adminToken;
  let userId;

  before(async () => {
    await start();
    adminToken = await loginAs(ADMIN.email, ADMIN.password);
  });

  after(async () => {
    await pool.query('DELETE FROM users WHERE email LIKE ?', [`users.test.${stamp}%`]);
    await stop();
  });

  test('POST /users เพิ่มผู้ใช้ → 201 และบังคับเปลี่ยนรหัสผ่าน', async () => {
    const res = await api('POST', '/users', { token: adminToken, body: NEW_USER });
    assert.equal(res.status, 201);
    assert.equal(res.body.data.email, NEW_USER.email);
    assert.equal(res.body.data.mustChangePassword, true);
    userId = res.body.data.id;
  });

  test('POST /users อีเมลซ้ำ → 409', async () => {
    const res = await api('POST', '/users', { token: adminToken, body: NEW_USER });
    assert.equal(res.status, 409);
  });

  test('POST /users validate: ช่องว่าง / อีเมลผิด / รหัสสั้น / role ผิด → 400', async () => {
    const res = await api('POST', '/users', {
      token: adminToken,
      body: { email: 'bad', password: '123', fullName: '', role: 'boss' },
    });
    assert.equal(res.status, 400);
    const fields = res.body.errors.map((e) => e.field).sort();
    assert.deepEqual(fields, ['email', 'fullName', 'password', 'role']);
  });

  test('GET /users?role=evaluator&search= (query params) → พบผู้ใช้ที่เพิ่ม', async () => {
    const res = await api('GET', `/users?role=evaluator&search=users.test.${stamp}`, { token: adminToken });
    assert.equal(res.status, 200);
    assert.equal(res.body.data.items.length, 1);
    assert.equal(res.body.data.pagination.total, 1);
  });

  test('GET /users/:id (path param) ไม่พบ → 404, id ไม่ใช่ตัวเลข → 400', async () => {
    assert.equal((await api('GET', '/users/999999', { token: adminToken })).status, 404);
    assert.equal((await api('GET', '/users/abc', { token: adminToken })).status, 400);
  });

  test('PUT /users/:id แก้ไขแล้วอ่านกลับได้ค่าใหม่', async () => {
    const res = await api('PUT', `/users/${userId}`, {
      token: adminToken,
      body: { position: 'ครูชำนาญการพิเศษ', role: 'evaluatee' },
    });
    assert.equal(res.status, 200);
    const check = await api('GET', `/users/${userId}`, { token: adminToken });
    assert.equal(check.body.data.position, 'ครูชำนาญการพิเศษ');
    assert.equal(check.body.data.role, 'evaluatee');
    assert.equal(check.body.data.fullName, NEW_USER.fullName, 'ฟิลด์ที่ไม่ได้ส่งต้องไม่เปลี่ยน');
  });

  test('ผู้ใช้ทั่วไป: แก้ข้อมูลตนเองได้แต่เปลี่ยน role ไม่ได้, ดูรายชื่อทั้งหมดไม่ได้ (403)', async () => {
    const reset = await api('PUT', `/users/${userId}/reset-password`, { token: adminToken });
    assert.equal(reset.status, 200);
    const temp = reset.body.data.tempPassword;

    const firstToken = await loginAs(NEW_USER.email, temp);
    const changed = await api('PUT', '/auth/change-password', {
      token: firstToken,
      body: { currentPassword: temp, newPassword: 'Mine12345' },
    });
    const token = changed.body.data.token;

    assert.equal((await api('GET', '/users', { token })).status, 403);

    const self = await api('PUT', `/users/${userId}`, {
      token,
      body: { department: 'แผนกใหม่', role: 'admin' },
    });
    assert.equal(self.status, 200);
    assert.equal(self.body.data.department, 'แผนกใหม่');
    assert.equal(self.body.data.role, 'evaluatee', 'role ต้องไม่เปลี่ยน');

    const other = await api('GET', '/users/1', { token });
    assert.equal(other.status, 403);
  });

  test('DELETE /users/:id → 200 แล้วลบซ้ำ → 404; admin ลบตัวเองไม่ได้ → 400', async () => {
    assert.equal((await api('DELETE', `/users/${userId}`, { token: adminToken })).status, 200);
    assert.equal((await api('DELETE', `/users/${userId}`, { token: adminToken })).status, 404);
    assert.equal((await api('DELETE', '/users/1', { token: adminToken })).status, 400);
  });

  test('route ที่ไม่มี → 404 รูปแบบ JSON มาตรฐาน', async () => {
    const res = await api('GET', '/nothing-here', { token: adminToken });
    assert.equal(res.status, 404);
    assert.equal(res.body.status, 'error');
  });
});
