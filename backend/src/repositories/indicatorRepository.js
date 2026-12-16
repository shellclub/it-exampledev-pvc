const { query } = require('../config/db');
const { buildUpdate } = require('../utils/sql');

function toIndicator(row) {
  if (!row) return null;
  return {
    id: row.id,
    topicId: row.topic_id,
    periodId: row.period_id,
    topicName: row.topic_name,
    name: row.name,
    description: row.description,
    weight: Number(row.weight),
    evalType: row.eval_type,
    evidenceType: row.evidence_type,
    sortOrder: row.sort_order,
  };
}

const SELECT_WITH_TOPIC = `
  SELECT i.*, t.period_id, t.name AS topic_name
  FROM indicators i JOIN topics t ON t.id = i.topic_id`;

/** ตัวชี้วัดทั้งหมดของรอบ เรียงตามหัวข้อ → ลำดับ */
async function findByPeriod(periodId) {
  const rows = await query(
    `${SELECT_WITH_TOPIC} WHERE t.period_id = ? ORDER BY t.sort_order, t.id, i.sort_order, i.id`,
    [periodId],
  );
  return rows.map(toIndicator);
}

async function findByTopic(topicId) {
  const rows = await query(`${SELECT_WITH_TOPIC} WHERE i.topic_id = ? ORDER BY i.sort_order, i.id`, [topicId]);
  return rows.map(toIndicator);
}

async function findById(id) {
  const rows = await query(`${SELECT_WITH_TOPIC} WHERE i.id = ?`, [id]);
  return toIndicator(rows[0]);
}

/** ผลรวมน้ำหนักของรอบ (ไม่นับตัวชี้วัด excludeId — ใช้ตอนแก้ไข) */
async function sumWeightByPeriod(periodId, excludeId = 0) {
  const [row] = await query(
    `SELECT COALESCE(SUM(i.weight), 0) AS total
     FROM indicators i JOIN topics t ON t.id = i.topic_id
     WHERE t.period_id = ? AND i.id <> ?`,
    [periodId, excludeId],
  );
  return Number(row.total);
}

/** จำนวนคะแนนที่บันทึกแล้วของตัวชี้วัด (ทั้งประเมินตนเองและกรรมการ) */
async function countScores(id) {
  const [row] = await query(
    `SELECT
       (SELECT COUNT(*) FROM self_assessments WHERE indicator_id = ? AND score IS NOT NULL) +
       (SELECT COUNT(*) FROM evaluator_scores WHERE indicator_id = ? AND score IS NOT NULL) AS total`,
    [id, id],
  );
  return Number(row.total);
}

const FIELDS = {
  topicId: 'topic_id',
  name: 'name',
  description: 'description',
  weight: 'weight',
  evalType: 'eval_type',
  evidenceType: 'evidence_type',
  sortOrder: 'sort_order',
};

async function create(data) {
  // ไม่ระบุลำดับ → ต่อท้ายในหัวข้อนั้น
  let order = data.sortOrder;
  if (order === undefined || order === null) {
    const [row] = await query('SELECT COALESCE(MAX(sort_order), 0) + 1 AS next FROM indicators WHERE topic_id = ?', [
      data.topicId,
    ]);
    order = row.next;
  }
  const result = await query(
    `INSERT INTO indicators (topic_id, name, description, weight, eval_type, evidence_type, sort_order)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [data.topicId, data.name, data.description || null, data.weight, data.evalType, data.evidenceType || 'any', order],
  );
  return findById(result.insertId);
}

async function update(id, data) {
  const { sql, params } = buildUpdate(FIELDS, data);
  if (sql) await query(`UPDATE indicators SET ${sql} WHERE id = ?`, [...params, id]);
  return findById(id);
}

async function remove(id) {
  const result = await query('DELETE FROM indicators WHERE id = ?', [id]);
  return result.affectedRows > 0;
}

module.exports = { findByPeriod, findByTopic, findById, sumWeightByPeriod, countScores, create, update, remove };
