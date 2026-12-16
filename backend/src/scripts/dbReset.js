/**
 * ล้างและสร้างตารางใหม่จาก database/init.sql (พร้อมข้อมูลตัวอย่าง)
 * ⚠️ ข้อมูลเดิมทั้งหมดจะหายไป — ใช้กับเครื่อง dev/CI เท่านั้น
 * รัน: npm run db:reset
 */
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

async function main() {
  const sqlPath = process.env.INIT_SQL || path.join(__dirname, '..', '..', '..', 'database', 'init.sql');
  const sql = fs.readFileSync(sqlPath, 'utf8');
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    database: process.env.DB_NAME || 'eval_db',
    user: process.env.DB_USER || 'eval_user',
    password: process.env.DB_PASSWORD || 'eval_pass',
    charset: 'utf8mb4',
    multipleStatements: true,
  });
  await conn.query(sql);
  await conn.end();
  console.log(`✅ รีเซ็ตฐานข้อมูลจาก ${sqlPath} เรียบร้อย`);
}

main().catch((err) => {
  console.error('❌ รีเซ็ตฐานข้อมูลไม่สำเร็จ:', err.message);
  process.exit(1);
});
