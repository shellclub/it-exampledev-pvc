// ทดสอบระบบ Login (เกณฑ์ข้อ 7.1) + JWT + บังคับเปลี่ยนรหัสผ่านครั้งแรก
const { describe, test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { start, stop, api, loginAs, ADMIN, pool } = require('../helpers');

const TEST_EMAIL = `auth.test.${Date.now()}@hr.local`;

describe('Auth API', () => {
  let adminToken;

  before(async () => {
    await start();
    adminToken = await loginAs(ADMIN.email, ADMIN.password);
  });

  after(async () => {
    await pool.query('DELETE FROM users WHERE email = ?', [TEST_EMAIL]);
    await stop();
  });

  test('login ถูกต้อง → 200 + token + ข้อมูลผู้ใช้ (ไม่มี password)', async () => {
    const res = await api('POST', '/auth/login', { body: ADMIN });
    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'success');
    assert.ok(res.body.data.token.split('.').length === 3, 'ต้องเป็น JWT 3 ส่วน');
    assert.equal(res.body.data.user.role, 'admin');
    assert.equal(res.body.data.user.passwordHash, undefined);
  });

  test('อีเมลไม่ตรงตัวพิมพ์ก็ login ได้ (normalize เป็นตัวเล็ก)', async () => {
    const res = await api('POST', '/auth/login', { body: { email: 'ADMIN@HR.LOCAL', password: ADMIN.password } });
    assert.equal(res.status, 200);
  });

  test('รหัสผ่านผิด → 401', async () => {
    const res = await api('POST', '/auth/login', { body: { email: ADMIN.email, password: 'wrong-pass1' } });
    assert.equal(res.status, 401);
    assert.equal(res.body.status, 'error');
    assert.equal(res.body.message, 'อีเมลหรือรหัสผ่านไม่ถูกต้อง');
  });

  test('ไม่มีอีเมลนี้ในระบบ → 401 (ข้อความเดียวกับรหัสผิด)', async () => {
    const res = await api('POST', '/auth/login', { body: { email: 'nobody@hr.local', password: 'Abcd1234' } });
    assert.equal(res.status, 401);
    assert.equal(res.body.message, 'อีเมลหรือรหัสผ่านไม่ถูกต้อง');
  });

  test('ไม่กรอกข้อมูล / อีเมลผิดรูปแบบ → 400 พร้อมรายการ field', async () => {
    const res = await api('POST', '/auth/login', { body: { email: 'not-an-email' } });
    assert.equal(res.status, 400);
    const fields = res.body.errors.map((e) => e.field);
    assert.ok(fields.includes('email'));
    assert.ok(fields.includes('password'));
  });

  test('GET /auth/me ไม่มี token → 401, token ปลอม → 401, token ถูก → 200', async () => {
    assert.equal((await api('GET', '/auth/me')).status, 401);
    assert.equal((await api('GET', '/auth/me', { token: 'abc.def.ghi' })).status, 401);
    const ok = await api('GET', '/auth/me', { token: adminToken });
    assert.equal(ok.status, 200);
    assert.equal(ok.body.data.email, ADMIN.email);
  });

  test('ผู้ใช้ใหม่ถูกบังคับเปลี่ยนรหัสผ่านก่อนใช้ API อื่น', async () => {
    const created = await api('POST', '/users', {
      token: adminToken,
      body: { email: TEST_EMAIL, password: 'First1234', fullName: 'ทดสอบ เปลี่ยนรหัส', role: 'evaluatee' },
    });
    assert.equal(created.status, 201);
    const userId = created.body.data.id;

    const firstToken = await loginAs(TEST_EMAIL, 'First1234');
    const blocked = await api('GET', `/users/${userId}`, { token: firstToken });
    assert.equal(blocked.status, 403);
    assert.equal(blocked.body.errors[0].code, 'MUST_CHANGE_PASSWORD');

    const weak = await api('PUT', '/auth/change-password', {
      token: firstToken,
      body: { currentPassword: 'First1234', newPassword: 'short' },
    });
    assert.equal(weak.status, 400);

    const changed = await api('PUT', '/auth/change-password', {
      token: firstToken,
      body: { currentPassword: 'First1234', newPassword: 'Second1234' },
    });
    assert.equal(changed.status, 200);
    assert.equal(changed.body.data.user.mustChangePassword, false);

    const allowed = await api('GET', `/users/${userId}`, { token: changed.body.data.token });
    assert.equal(allowed.status, 200);
  });
});
