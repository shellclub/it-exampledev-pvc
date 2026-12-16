// รีเซ็ตฐานข้อมูลกลับเป็นข้อมูลตั้งต้น: npm run db:reset
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

async function resetDb() {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    multipleStatements: true,
  });
  await conn.query(fs.readFileSync(path.join(__dirname, '..', '..', 'database', 'init.sql'), 'utf8'));
  await conn.end();
}

if (require.main === module) resetDb().then(() => console.log('รีเซ็ตฐานข้อมูลแล้ว'));
module.exports = resetDb;
