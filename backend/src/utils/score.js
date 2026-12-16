/**
 * ฟังก์ชันคำนวณคะแนน (ใช้ทั้งรายงาน และทดสอบหน่วยตามเกณฑ์ข้อ 7.5)
 *
 * คะแนนถ่วงน้ำหนัก = Σ (score / maxScore × weight)
 *   - yes_no  : 0 = ไม่มี, 1 = มี       → maxScore = 1
 *   - scale_4 : 1–4                      → maxScore = 4
 * ผลลัพธ์เป็นคะแนนเทียบเต็ม = Σ weight (เช่น น้ำหนักรวม 100 → เต็ม 100)
 */
const MAX_SCORE = { yes_no: 1, scale_4: 4 };

function maxScoreOf(evalType) {
  const max = MAX_SCORE[evalType];
  if (!max) throw new Error(`ไม่รู้จักรูปแบบการประเมิน: ${evalType}`);
  return max;
}

function isValidScore(evalType, score) {
  if (!Number.isInteger(score)) return false;
  if (evalType === 'yes_no') return score === 0 || score === 1;
  if (evalType === 'scale_4') return score >= 1 && score <= 4;
  return false;
}

/**
 * @param {Array<{weight:number|string, evalType:string, score:number|null}>} items
 * @param {{ skipInvalid?: boolean }} options  skipInvalid = ข้ามคะแนนที่ผิดช่วง (ไม่ throw) — ใช้ในรายงาน
 *        เพื่อไม่ให้ข้อมูลเสียแถวเดียวทำให้รายงานทั้งหน้าใช้ไม่ได้ (หน้า "ตรวจสอบข้อมูล" จะแจ้งให้แก้)
 * @returns {{ total:number, maxTotal:number, percent:number, scoredCount:number }}
 */
function calculateWeightedScore(items, { skipInvalid = false } = {}) {
  let total = 0;
  let maxTotal = 0;
  let scoredCount = 0;

  for (const item of items) {
    const weight = Number(item.weight) || 0;
    maxTotal += weight;
    if (item.score === null || item.score === undefined) continue;
    if (!isValidScore(item.evalType, item.score)) {
      if (skipInvalid) continue;
      throw new Error(`คะแนน ${item.score} ไม่ถูกต้องสำหรับรูปแบบ ${item.evalType}`);
    }
    total += (item.score / maxScoreOf(item.evalType)) * weight;
    scoredCount += 1;
  }

  const round2 = (n) => Math.round(n * 100) / 100;
  return {
    total: round2(total),
    maxTotal: round2(maxTotal),
    percent: maxTotal > 0 ? round2((total / maxTotal) * 100) : 0,
    scoredCount,
  };
}

/** ร้อยละความคืบหน้า = จำนวนที่ทำแล้ว / ทั้งหมด × 100 */
function progressPercent(done, all) {
  if (!all) return 0;
  return Math.round((done / all) * 10000) / 100;
}

/** แปลงคะแนนร้อยละเป็นระดับผล */
function gradeOf(percent) {
  if (percent >= 90) return 'ดีเยี่ยม';
  if (percent >= 80) return 'ดีมาก';
  if (percent >= 70) return 'ดี';
  if (percent >= 60) return 'พอใช้';
  return 'ต้องปรับปรุง';
}

module.exports = { MAX_SCORE, maxScoreOf, isValidScore, calculateWeightedScore, progressPercent, gradeOf };
