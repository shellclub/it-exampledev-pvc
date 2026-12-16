const { query } = require('../config/db');
const { buildUpdate } = require('../utils/sql');

function toTopic(row) {
  if (!row) return null;
  return { id: row.id, periodId: row.period_id, name: row.name, sortOrder: row.sort_order };
}

async function findByPeriod(periodId) {
  const rows = await query('SELECT * FROM topics WHERE period_id = ? ORDER BY sort_order, id', [periodId]);
  return rows.map(toTopic);
}

async function findById(id) {
  const rows = await query('SELECT * FROM topics WHERE id = ?', [id]);
  return toTopic(rows[0]);
}

async function create({ periodId, name, sortOrder }) {
  // ไม่ระบุลำดับ → ต่อท้าย
  let order = sortOrder;
  if (order === undefined || order === null) {
    const [row] = await query('SELECT COALESCE(MAX(sort_order), 0) + 1 AS next FROM topics WHERE period_id = ?', [periodId]);
    order = row.next;
  }
  const result = await query('INSERT INTO topics (period_id, name, sort_order) VALUES (?, ?, ?)', [
    periodId,
    name,
    order,
  ]);
  return findById(result.insertId);
}

async function update(id, data) {
  const { sql, params } = buildUpdate({ name: 'name', sortOrder: 'sort_order' }, data);
  if (sql) await query(`UPDATE topics SET ${sql} WHERE id = ?`, [...params, id]);
  return findById(id);
}

async function remove(id) {
  const result = await query('DELETE FROM topics WHERE id = ?', [id]);
  return result.affectedRows > 0;
}

module.exports = { findByPeriod, findById, create, update, remove };
