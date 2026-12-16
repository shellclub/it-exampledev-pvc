/**
 * ตัวช่วยทดสอบ API: เปิดเซิร์ฟเวอร์จริงบนพอร์ตสุ่ม แล้วยิง request ด้วย fetch (มากับ Node)
 * ต้องมี MySQL ที่รัน init.sql แล้ว (docker compose ในโฟลเดอร์ database หรือ npm run db:reset)
 */
require('dotenv').config();
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret';

const app = require('../src/app');
const { pool } = require('../src/config/db');

let server;
let baseUrl;

async function start() {
  await new Promise((resolve) => {
    server = app.listen(0, resolve);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}/api`;
}

async function stop() {
  server.closeAllConnections(); // ปิด keep-alive ของ fetch ไม่งั้น close() จะรอค้าง
  await new Promise((resolve) => server.close(resolve));
  await pool.end();
}

async function api(method, path, { token, body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(baseUrl + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  return { status: res.status, body: await res.json() };
}

async function loginAs(email, password) {
  const res = await api('POST', '/auth/login', { body: { email, password } });
  if (res.status !== 200) throw new Error(`login ${email} ไม่สำเร็จ: ${res.body.message}`);
  return res.body.data.token;
}

const ADMIN = { email: 'admin@hr.local', password: 'Admin@1234' };

module.exports = { start, stop, api, loginAs, ADMIN, pool };
