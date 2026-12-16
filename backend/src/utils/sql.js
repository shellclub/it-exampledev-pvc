/**
 * สร้างส่วน SET ของคำสั่ง UPDATE จากฟิลด์ที่ส่งมาจริงเท่านั้น
 * fieldMap = { ชื่อฟิลด์ใน API: 'ชื่อคอลัมน์ใน DB' } (whitelist กันการแก้คอลัมน์อื่น)
 *
 * buildUpdate({ name: 'name', sortOrder: 'sort_order' }, { name: 'ก' })
 *   → { sql: 'name = ?', params: ['ก'] }
 */
function buildUpdate(fieldMap, data) {
  const sets = [];
  const params = [];
  for (const [key, column] of Object.entries(fieldMap)) {
    if (data[key] !== undefined) {
      sets.push(`${column} = ?`);
      params.push(data[key]);
    }
  }
  return { sql: sets.join(', '), params };
}

module.exports = { buildUpdate };
