const { query } = require('../config/db');
const { fileUrl, fileKind } = require('../utils/files');

function toEvidence(row) {
  return {
    id: row.id,
    indicatorId: row.indicator_id,
    description: row.description,
    url: row.url,
    fileUrl: fileUrl(row.file_path),
    fileType: fileKind(row.file_path),
    originalName: row.original_name,
    createdAt: row.created_at,
  };
}

/** การประเมินตนเองของผู้รับการประเมิน 1 คน ในรอบที่ระบุ */
async function findScores(evaluateeId, periodId) {
  return query(
    `SELECT sa.id, sa.indicator_id, sa.score, sa.updated_at
     FROM self_assessments sa
     JOIN indicators i ON i.id = sa.indicator_id
     JOIN topics t ON t.id = i.topic_id
     WHERE sa.evaluatee_id = ? AND t.period_id = ?`,
    [evaluateeId, periodId],
  );
}

/** บันทึก/แก้ไขคะแนนตนเอง (มีแถวอยู่แล้ว = UPDATE, ยังไม่มี = INSERT) */
async function upsertScore(evaluateeId, indicatorId, score) {
  await query(
    `INSERT INTO self_assessments (evaluatee_id, indicator_id, score) VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE score = VALUES(score)`,
    [evaluateeId, indicatorId, score],
  );
}

/** หา id ของแถวประเมินตนเอง (สร้างแถวว่างถ้ายังไม่มี) — ใช้ก่อนเพิ่มหลักฐาน */
async function ensureRow(evaluateeId, indicatorId) {
  await query(
    `INSERT INTO self_assessments (evaluatee_id, indicator_id, score) VALUES (?, ?, NULL)
     ON DUPLICATE KEY UPDATE id = id`,
    [evaluateeId, indicatorId],
  );
  const [row] = await query('SELECT id FROM self_assessments WHERE evaluatee_id = ? AND indicator_id = ?', [
    evaluateeId,
    indicatorId,
  ]);
  return row.id;
}

// ───────── หลักฐาน / รายละเอียดประกอบ ─────────
const EVIDENCE_SELECT = `
  SELECT e.*, sa.indicator_id, sa.evaluatee_id
  FROM evidences e JOIN self_assessments sa ON sa.id = e.self_assessment_id`;

async function findEvidences(evaluateeId, periodId) {
  const rows = await query(
    `${EVIDENCE_SELECT}
     JOIN indicators i ON i.id = sa.indicator_id
     JOIN topics t ON t.id = i.topic_id
     WHERE sa.evaluatee_id = ? AND t.period_id = ?
     ORDER BY e.id`,
    [evaluateeId, periodId],
  );
  return rows.map(toEvidence);
}

/** คืนแถวดิบ (มี evaluatee_id, file_path) เพื่อตรวจความเป็นเจ้าของ */
async function findEvidenceRaw(id) {
  const rows = await query(`${EVIDENCE_SELECT} WHERE e.id = ?`, [id]);
  return rows[0] || null;
}

async function findEvidenceById(id) {
  const row = await findEvidenceRaw(id);
  return row ? toEvidence(row) : null;
}

async function createEvidence({ selfAssessmentId, description, url, filePath, originalName }) {
  const result = await query(
    `INSERT INTO evidences (self_assessment_id, description, url, file_path, original_name)
     VALUES (?, ?, ?, ?, ?)`,
    [selfAssessmentId, description || null, url || null, filePath || null, originalName || null],
  );
  return findEvidenceById(result.insertId);
}

async function updateEvidence(id, { description, url }) {
  await query('UPDATE evidences SET description = ?, url = ? WHERE id = ?', [description || null, url || null, id]);
  return findEvidenceById(id);
}

async function removeEvidence(id) {
  await query('DELETE FROM evidences WHERE id = ?', [id]);
}

module.exports = {
  findScores,
  upsertScore,
  ensureRow,
  findEvidences,
  findEvidenceRaw,
  findEvidenceById,
  createEvidence,
  updateEvidence,
  removeEvidence,
};
