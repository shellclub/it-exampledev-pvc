const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  database: process.env.DB_NAME || 'eval_db',
  user: process.env.DB_USER || 'eval_user',
  password: process.env.DB_PASSWORD || 'eval_pass',
  charset: 'utf8mb4',
  dateStrings: true,
});

// รัน SQL แบบ placeholder (?) แล้วคืนเฉพาะ rows — กัน SQL Injection
const q = async (sql, params = []) => (await pool.query(sql, params))[0];

module.exports = { pool, q };
