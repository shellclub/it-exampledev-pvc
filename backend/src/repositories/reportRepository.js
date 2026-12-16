const { query } = require('../config/db');

/** ผู้รับการประเมินทั้งหมด (ทุกคนต้องอยู่ในรายงานแม้ยังไม่ถูกมอบหมาย) */
function findEvaluatees() {
  return query(
    'SELECT id, full_name, position, department, email FROM users WHERE role = \'evaluatee\' ORDER BY full_name',
  );
}

function findEvaluators() {
  return query(
    'SELECT id, full_name, position, department, email FROM users WHERE role = \'evaluator\' ORDER BY full_name',
  );
}

/**
 * คะแนนประเมินตนเอง + จำนวนหลักฐาน ของตัวชี้วัดในรอบนี้
 * evaluateeId ไม่ระบุ = ทุกคน
 */
function findSelfAssessments(periodId, evaluateeId) {
  const params = [periodId];
  let extra = '';
  if (evaluateeId) {
    extra = 'AND sa.evaluatee_id = ?';
    params.push(evaluateeId);
  }
  return query(
    `SELECT sa.id, sa.evaluatee_id, sa.indicator_id, sa.score, sa.updated_at,
            COUNT(e.id) AS evidence_count
     FROM self_assessments sa
     JOIN indicators i ON i.id = sa.indicator_id
     JOIN topics t ON t.id = i.topic_id
     LEFT JOIN evidences e ON e.self_assessment_id = sa.id
     WHERE t.period_id = ? ${extra}
     GROUP BY sa.id`,
    params,
  );
}

/** คะแนนที่กรรมการให้ ของทุกการมอบหมายในรอบนี้ */
function findEvaluatorScores(periodId, evaluateeId) {
  const params = [periodId];
  let extra = '';
  if (evaluateeId) {
    extra = 'AND a.evaluatee_id = ?';
    params.push(evaluateeId);
  }
  return query(
    `SELECT es.assignment_id, es.indicator_id, es.score, es.comment
     FROM evaluator_scores es
     JOIN assignments a ON a.id = es.assignment_id
     WHERE a.period_id = ? ${extra}`,
    params,
  );
}

module.exports = { findEvaluatees, findEvaluators, findSelfAssessments, findEvaluatorScores };
