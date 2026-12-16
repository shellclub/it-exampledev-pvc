// ทดสอบฟังก์ชันเฉพาะจุด: คำนวณคะแนน (เกณฑ์ข้อ 7.5)
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { calculateWeightedScore, isValidScore, progressPercent, gradeOf } = require('../../src/utils/score');

test('คะแนนเต็มทุกข้อ = 100%', () => {
  const r = calculateWeightedScore([
    { weight: 60, evalType: 'scale_4', score: 4 },
    { weight: 40, evalType: 'yes_no', score: 1 },
  ]);
  assert.deepEqual(r, { total: 100, maxTotal: 100, percent: 100, scoredCount: 2 });
});

test('คำนวณถ่วงน้ำหนักถูกต้อง: (3/4×30) + (2/4×30) + (0/1×40) = 37.5', () => {
  const r = calculateWeightedScore([
    { weight: 30, evalType: 'scale_4', score: 3 },
    { weight: '30.00', evalType: 'scale_4', score: 2 }, // DECIMAL จาก MySQL มาเป็น string
    { weight: 40, evalType: 'yes_no', score: 0 },
  ]);
  assert.equal(r.total, 37.5);
  assert.equal(r.percent, 37.5);
});

test('ตัวชี้วัดที่ยังไม่ให้คะแนนไม่นับคะแนน แต่ยังนับในคะแนนเต็ม', () => {
  const r = calculateWeightedScore([
    { weight: 50, evalType: 'scale_4', score: 4 },
    { weight: 50, evalType: 'scale_4', score: null },
  ]);
  assert.equal(r.total, 50);
  assert.equal(r.maxTotal, 100);
  assert.equal(r.scoredCount, 1);
});

test('คะแนนนอกช่วงต้อง throw', () => {
  assert.throws(() => calculateWeightedScore([{ weight: 10, evalType: 'scale_4', score: 5 }]));
  assert.throws(() => calculateWeightedScore([{ weight: 10, evalType: 'yes_no', score: 2 }]));
});

test('isValidScore ตามรูปแบบการประเมิน', () => {
  assert.equal(isValidScore('scale_4', 1), true);
  assert.equal(isValidScore('scale_4', 0), false);
  assert.equal(isValidScore('yes_no', 0), true);
  assert.equal(isValidScore('scale_4', 2.5), false);
});

test('progressPercent และ gradeOf', () => {
  assert.equal(progressPercent(1, 3), 33.33);
  assert.equal(progressPercent(0, 0), 0);
  assert.equal(gradeOf(95), 'ดีเยี่ยม');
  assert.equal(gradeOf(59.99), 'ต้องปรับปรุง');
});

test('skipInvalid: คะแนนผิดช่วงถูกข้าม (ไม่ throw) — ใช้ในรายงาน', () => {
  const r = calculateWeightedScore(
    [
      { weight: 50, evalType: 'yes_no', score: 3 }, // ผิดช่วง
      { weight: 50, evalType: 'scale_4', score: 4 },
    ],
    { skipInvalid: true },
  );
  assert.deepEqual(r, { total: 50, maxTotal: 100, percent: 50, scoredCount: 1 });
});
