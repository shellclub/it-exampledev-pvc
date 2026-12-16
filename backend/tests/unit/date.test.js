const { test } = require('node:test');
const assert = require('node:assert/strict');
const { periodStatus, todayBangkok } = require('../../src/utils/date');

const period = { startDate: '2026-11-01', endDate: '2027-03-31', isActive: true };

test('periodStatus: ก่อนเริ่ม / วันแรก / วันสุดท้าย / หลังปิด', () => {
  assert.equal(periodStatus(period, '2026-10-31'), 'upcoming');
  assert.equal(periodStatus(period, '2026-11-01'), 'open');
  assert.equal(periodStatus(period, '2027-03-31'), 'open');
  assert.equal(periodStatus(period, '2027-04-01'), 'closed');
});

test('periodStatus: ปิดระบบเอง (isActive=false) → inactive แม้อยู่ในช่วงวันที่', () => {
  assert.equal(periodStatus({ ...period, isActive: false }, '2026-12-01'), 'inactive');
});

test('todayBangkok ใช้เวลาไทย (UTC+7)', () => {
  // 2026-12-31 18:00 UTC = 2027-01-01 01:00 ที่กรุงเทพฯ
  assert.equal(todayBangkok(new Date('2026-12-31T18:00:00Z')), '2027-01-01');
  assert.equal(todayBangkok(new Date('2026-12-31T16:59:00Z')), '2026-12-31');
});
