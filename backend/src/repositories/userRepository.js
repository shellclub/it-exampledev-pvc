const { query } = require('../config/db');

// คอลัมน์ที่ส่งออกได้ (ไม่รวม password_hash)
const PUBLIC_COLUMNS = `id, email, full_name, position, department, role,
  must_change_password, created_at, updated_at`;

/** แปลงแถวจาก DB (snake_case) → object ของ API (camelCase) */
function toUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    email: row.email,
    fullName: row.full_name,
    position: row.position,
    department: row.department,
    role: row.role,
    mustChangePassword: Boolean(row.must_change_password),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function findAll({ role, search, limit = 20, offset = 0 } = {}) {
  const where = [];
  const params = [];
  if (role) {
    where.push('role = ?');
    params.push(role);
  }
  if (search) {
    where.push('(full_name LIKE ? OR email LIKE ? OR department LIKE ?)');
    const like = `%${search}%`;
    params.push(like, like, like);
  }
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const rows = await query(
    `SELECT ${PUBLIC_COLUMNS} FROM users ${whereSql} ORDER BY role, full_name LIMIT ? OFFSET ?`,
    [...params, limit, offset],
  );
  const [{ total }] = await query(`SELECT COUNT(*) AS total FROM users ${whereSql}`, params);
  return { items: rows.map(toUser), total };
}

async function findById(id) {
  const rows = await query(`SELECT ${PUBLIC_COLUMNS} FROM users WHERE id = ?`, [id]);
  return toUser(rows[0]);
}

/** ใช้เฉพาะตอนตรวจรหัสผ่าน — คืนแถวดิบที่มี password_hash */
async function findRawByEmail(email) {
  const rows = await query('SELECT * FROM users WHERE email = ?', [email]);
  return rows[0] || null;
}

async function findRawById(id) {
  const rows = await query('SELECT * FROM users WHERE id = ?', [id]);
  return rows[0] || null;
}

async function existsByEmail(email, excludeId = 0) {
  const rows = await query('SELECT id FROM users WHERE email = ? AND id <> ?', [email, excludeId]);
  return rows.length > 0;
}

async function create({ email, passwordHash, fullName, position, department, role }) {
  const result = await query(
    `INSERT INTO users (email, password_hash, full_name, position, department, role, must_change_password)
     VALUES (?, ?, ?, ?, ?, ?, 1)`,
    [email, passwordHash, fullName, position || null, department || null, role],
  );
  return findById(result.insertId);
}

// map ชื่อฟิลด์ API → คอลัมน์ DB (whitelist กันการแก้คอลัมน์อื่น)
const UPDATABLE = {
  email: 'email',
  fullName: 'full_name',
  position: 'position',
  department: 'department',
  role: 'role',
};

async function update(id, data) {
  const sets = [];
  const params = [];
  for (const [key, column] of Object.entries(UPDATABLE)) {
    if (data[key] !== undefined) {
      sets.push(`${column} = ?`);
      params.push(data[key]);
    }
  }
  if (sets.length) {
    await query(`UPDATE users SET ${sets.join(', ')} WHERE id = ?`, [...params, id]);
  }
  return findById(id);
}

async function updatePassword(id, passwordHash, mustChangePassword) {
  await query('UPDATE users SET password_hash = ?, must_change_password = ? WHERE id = ?', [
    passwordHash,
    mustChangePassword ? 1 : 0,
    id,
  ]);
}

async function remove(id) {
  const result = await query('DELETE FROM users WHERE id = ?', [id]);
  return result.affectedRows > 0;
}

module.exports = {
  toUser,
  findAll,
  findById,
  findRawByEmail,
  findRawById,
  existsByEmail,
  create,
  update,
  updatePassword,
  remove,
};
