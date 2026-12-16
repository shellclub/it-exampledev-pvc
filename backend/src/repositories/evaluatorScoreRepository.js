const { query, withTransaction } = require('../config/db');

async function findByAssignment(assignmentId) {
  return query('SELECT indicator_id, score, comment FROM evaluator_scores WHERE assignment_id = ?', [assignmentId]);
}

/**
 * บันทึกร่าง: คะแนนหลายตัวชี้วัด + ความคิดเห็นสรุป ใน transaction เดียว
 * สถานะ pending → draft (ถ้า draft อยู่แล้วก็คงเดิม)
 */
async function saveDraft(assignmentId, { scores = [], overallComment }) {
  await withTransaction(async (conn) => {
    for (const s of scores) {
      await conn.query(
        `INSERT INTO evaluator_scores (assignment_id, indicator_id, score, comment) VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE score = VALUES(score), comment = VALUES(comment)`,
        [assignmentId, s.indicatorId, s.score ?? null, s.comment || null],
      );
    }
    if (overallComment !== undefined) {
      await conn.query('UPDATE assignments SET overall_comment = ?, status = \'draft\' WHERE id = ?', [
        overallComment || null,
        assignmentId,
      ]);
    } else {
      await conn.query('UPDATE assignments SET status = \'draft\' WHERE id = ?', [assignmentId]);
    }
  });
}

async function setSignature(assignmentId, signaturePath) {
  await query('UPDATE assignments SET signature_path = ? WHERE id = ?', [signaturePath, assignmentId]);
}

async function submit(assignmentId) {
  await query('UPDATE assignments SET status = \'submitted\', submitted_at = NOW() WHERE id = ?', [assignmentId]);
}

module.exports = { findByAssignment, saveDraft, setSignature, submit };
