const { test } = require('node:test');
const assert = require('node:assert/strict');
const { hashPassword, verifyPassword, generateTempPassword } = require('../../src/utils/password');

test('hashPassword ไม่เก็บรหัสผ่านแบบข้อความธรรมดา และ salt ต่างกันทุกครั้ง', () => {
  const a = hashPassword('Secret123');
  const b = hashPassword('Secret123');
  assert.ok(!a.includes('Secret123'));
  assert.notEqual(a, b);
  assert.match(a, /^[0-9a-f]{32}:[0-9a-f]{128}$/);
});

test('verifyPassword: รหัสถูก = true, รหัสผิด = false', () => {
  const stored = hashPassword('Secret123');
  assert.equal(verifyPassword('Secret123', stored), true);
  assert.equal(verifyPassword('secret123', stored), false);
  assert.equal(verifyPassword('', stored), false);
});

test('verifyPassword: ค่าที่เก็บผิดรูปแบบ = false (ไม่ throw)', () => {
  assert.equal(verifyPassword('x', 'not-a-hash'), false);
  assert.equal(verifyPassword('x', null), false);
});

test('generateTempPassword ยาว 10 ตัวอักษร', () => {
  assert.equal(generateTempPassword().length, 10);
});
