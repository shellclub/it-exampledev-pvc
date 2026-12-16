const { query } = require('../config/db');
const { buildUpdate } = require('../utils/sql');
const { periodStatus } = require('../utils/date');

function toPeriod(row) {
  if (!row) return null;
  const period = {
    id: row.id,
    name: row.name,
    startDate: row.start_date,
    endDate: row.end_date,
    isActive: Boolean(row.is_active),
    createdAt: row.created_at,
  };
  period.status = periodStatus(period);
  // ค่าสรุป (มีเฉพาะตอน findAll)
  if (row.topic_count !== undefined) {
    period.topicCount = Number(row.topic_count);
    period.indicatorCount = Number(row.indicator_count);
    period.totalWeight = Number(row.total_weight);
    period.assignmentCount = Number(row.assignment_count);
  }
  return period;
}

async function findAll() {
  const rows = await query(`
    SELECT p.*,
      (SELECT COUNT(*) FROM topics t WHERE t.period_id = p.id) AS topic_count,
      (SELECT COUNT(*) FROM indicators i JOIN topics t ON t.id = i.topic_id WHERE t.period_id = p.id) AS indicator_count,
      (SELECT COALESCE(SUM(i.weight), 0) FROM indicators i JOIN topics t ON t.id = i.topic_id WHERE t.period_id = p.id) AS total_weight,
      (SELECT COUNT(*) FROM assignments a WHERE a.period_id = p.id) AS assignment_count
    FROM evaluation_periods p
    ORDER BY p.start_date DESC, p.id DESC`);
  return rows.map(toPeriod);
}

async function findById(id) {
  const rows = await query('SELECT * FROM evaluation_periods WHERE id = ?', [id]);
  return toPeriod(rows[0]);
}

/** รอบที่ใช้เป็นค่าเริ่มต้น: รอบที่เปิดอยู่วันนี้ → รอบ active ล่าสุด → รอบล่าสุด */
async function findDefault(today) {
  const rows = await query(
    `SELECT * FROM evaluation_periods
     ORDER BY (is_active = 1 AND ? BETWEEN start_date AND end_date) DESC, is_active DESC, start_date DESC, id DESC
     LIMIT 1`,
    [today],
  );
  return toPeriod(rows[0]);
}

async function create({ name, startDate, endDate, isActive = true }) {
  const result = await query(
    'INSERT INTO evaluation_periods (name, start_date, end_date, is_active) VALUES (?, ?, ?, ?)',
    [name, startDate, endDate, isActive ? 1 : 0],
  );
  return findById(result.insertId);
}

async function update(id, data) {
  const { sql, params } = buildUpdate(
    { name: 'name', startDate: 'start_date', endDate: 'end_date', isActive: 'is_active' },
    { ...data, isActive: data.isActive === undefined ? undefined : Number(Boolean(data.isActive)) },
  );
  if (sql) await query(`UPDATE evaluation_periods SET ${sql} WHERE id = ?`, [...params, id]);
  return findById(id);
}

async function remove(id) {
  const result = await query('DELETE FROM evaluation_periods WHERE id = ?', [id]);
  return result.affectedRows > 0;
}

module.exports = { toPeriod, findAll, findById, findDefault, create, update, remove };
