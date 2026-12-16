const { query } = require('../config/db');
const { fileUrl } = require('../utils/files');

function toAssignment(row) {
  if (!row) return null;
  return {
    id: row.id,
    periodId: row.period_id,
    evaluateeId: row.evaluatee_id,
    evaluateeName: row.evaluatee_name,
    evaluateeDepartment: row.evaluatee_department,
    evaluatorId: row.evaluator_id,
    evaluatorName: row.evaluator_name,
    evaluatorPosition: row.evaluator_position,
    committeeRole: row.committee_role,
    status: row.status,
    overallComment: row.overall_comment,
    signaturePath: row.signature_path,
    signatureUrl: fileUrl(row.signature_path),
    submittedAt: row.submitted_at,
    createdAt: row.created_at,
  };
}

const SELECT_JOINED = `
  SELECT a.*,
    ee.full_name AS evaluatee_name, ee.department AS evaluatee_department,
    ev.full_name AS evaluator_name, ev.position AS evaluator_position
  FROM assignments a
  JOIN users ee ON ee.id = a.evaluatee_id
  JOIN users ev ON ev.id = a.evaluator_id`;

/** ค้นหาด้วยเงื่อนไขที่ส่งมา (ทุกตัวไม่บังคับ) — ประธานขึ้นก่อนเสมอ */
async function findAll({ periodId, evaluateeId, evaluatorId, status } = {}) {
  const where = [];
  const params = [];
  const filters = { 'a.period_id': periodId, 'a.evaluatee_id': evaluateeId, 'a.evaluator_id': evaluatorId, 'a.status': status };
  for (const [column, value] of Object.entries(filters)) {
    if (value !== undefined && value !== null && value !== '') {
      where.push(`${column} = ?`);
      params.push(value);
    }
  }
  const rows = await query(
    `${SELECT_JOINED} ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
     ORDER BY ee.full_name, a.committee_role = 'chair' DESC, ev.full_name`,
    params,
  );
  return rows.map(toAssignment);
}

async function findById(id) {
  const rows = await query(`${SELECT_JOINED} WHERE a.id = ?`, [id]);
  return toAssignment(rows[0]);
}

/** มีประธานของผู้รับการประเมินคนนี้ในรอบนี้แล้วหรือยัง (ไม่นับ excludeId) */
async function hasChair(periodId, evaluateeId, excludeId = 0) {
  const rows = await query(
    `SELECT id FROM assignments
     WHERE period_id = ? AND evaluatee_id = ? AND committee_role = 'chair' AND id <> ?`,
    [periodId, evaluateeId, excludeId],
  );
  return rows.length > 0;
}

async function create({ periodId, evaluateeId, evaluatorId, committeeRole }) {
  const result = await query(
    'INSERT INTO assignments (period_id, evaluatee_id, evaluator_id, committee_role) VALUES (?, ?, ?, ?)',
    [periodId, evaluateeId, evaluatorId, committeeRole],
  );
  return findById(result.insertId);
}

async function updateRole(id, committeeRole) {
  await query('UPDATE assignments SET committee_role = ? WHERE id = ?', [committeeRole, id]);
  return findById(id);
}

async function remove(id) {
  const result = await query('DELETE FROM assignments WHERE id = ?', [id]);
  return result.affectedRows > 0;
}

module.exports = { toAssignment, findAll, findById, hasChair, create, updateRole, remove };
