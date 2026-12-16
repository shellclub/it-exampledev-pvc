const mysql = require('mysql2/promise');

// Connection pool เดียวใช้ทั้งแอป — ใช้ placeholder (?) เสมอเพื่อกัน SQL Injection
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  database: process.env.DB_NAME || 'eval_db',
  user: process.env.DB_USER || 'eval_user',
  password: process.env.DB_PASSWORD || 'eval_pass',
  waitForConnections: true,
  connectionLimit: 10,
  dateStrings: true,
  charset: 'utf8mb4',
});

/** รัน SQL แล้วคืนเฉพาะ rows */
async function query(sql, params = []) {
  const [rows] = await pool.query(sql, params);
  return rows;
}

/**
 * รันหลายคำสั่งใน transaction เดียว — สำเร็จทั้งหมดหรือยกเลิกทั้งหมด
 * ใช้: await withTransaction(async (conn) => { await conn.query(...); })
 */
async function withTransaction(fn) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const result = await fn(conn);
    await conn.commit();
    return result;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

/** รอให้ DB พร้อม (ใช้ตอน start ใน Docker ที่ MySQL อาจยังบูตไม่เสร็จ) */
async function waitForDb(retries = 20, delayMs = 3000) {
  for (let i = 1; i <= retries; i += 1) {
    try {
      await pool.query('SELECT 1');
      return;
    } catch (err) {
      console.log(`⏳ รอฐานข้อมูล (${i}/${retries}): ${err.code || err.message}`);
      await new Promise((r) => setTimeout(r, delayMs));
    }
  }
  throw new Error('เชื่อมต่อฐานข้อมูลไม่สำเร็จ');
}

module.exports = { pool, query, withTransaction, waitForDb };
