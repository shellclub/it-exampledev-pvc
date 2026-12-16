/**
 * ตัวช่วยทดสอบ API: เปิดเซิร์ฟเวอร์จริงบนพอร์ตสุ่ม แล้วยิง request ด้วย fetch (มากับ Node)
 * ใช้ฐานข้อมูล TEST_DB_NAME (ค่าเริ่มต้น eval_test) ซึ่ง npm test จะรีเซ็ตจาก init.sql ให้ก่อนทุกครั้ง
 */
require('dotenv').config();
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret';
// ใช้ฐานข้อมูลแยกสำหรับทดสอบ — ไม่ยุ่งกับข้อมูลที่ใช้งานอยู่ (ต้องตั้งก่อน require app/db)
process.env.DB_NAME = process.env.TEST_DB_NAME || 'eval_test';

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

/**
 * ส่ง multipart/form-data (อัปโหลดไฟล์) ด้วย FormData ที่มากับ Node
 * file = { field, name, type, content }
 */
async function apiForm(method, path, { token, fields = {}, file } = {}) {
  const form = new FormData();
  Object.entries(fields).forEach(([k, v]) => form.append(k, v));
  if (file) form.append(file.field, new Blob([file.content], { type: file.type }), file.name);
  const headers = token ? { Authorization: `Bearer ${token}` } : {};
  const res = await fetch(baseUrl + path, { method, headers, body: form });
  return { status: res.status, body: await res.json() };
}

/** เรียก API ที่ตอบเป็นไฟล์ (CSV/JSON download) → { status, headers, text } */
async function apiText(method, path, { token } = {}) {
  const res = await fetch(baseUrl + path, { method, headers: token ? { Authorization: `Bearer ${token}` } : {} });
  // ignoreBOM: true → เก็บ BOM ไว้ (res.text() จะตัดทิ้ง) เพื่อตรวจไฟล์ CSV สำหรับ Excel ได้
  const text = new TextDecoder('utf-8', { ignoreBOM: true }).decode(await res.arrayBuffer());
  return { status: res.status, headers: res.headers, text };
}

/** ดึงไฟล์ static (เช่น /uploads/...) */
async function getRaw(urlPath) {
  const res = await fetch(baseUrl.replace(/\/api$/, '') + urlPath);
  return { status: res.status, type: res.headers.get('content-type') };
}

const ADMIN = { email: 'admin@hr.local', password: 'Admin@1234' };

/** สร้างผู้ใช้ใหม่ผ่าน API แล้วเปลี่ยนรหัสผ่านครั้งแรกให้เรียบร้อย → { id, email, token } */
async function createUser(adminToken, role, label) {
  const email = `${label}.${Date.now()}.${Math.random().toString(36).slice(2, 6)}@test.local`;
  const created = await api('POST', '/users', {
    token: adminToken,
    body: { email, password: 'Init1234', fullName: `ทดสอบ ${label}`, position: 'ครู', department: 'แผนกทดสอบ', role },
  });
  if (created.status !== 201) throw new Error(`สร้างผู้ใช้ไม่สำเร็จ: ${created.body.message}`);
  const first = await loginAs(email, 'Init1234');
  const changed = await api('PUT', '/auth/change-password', {
    token: first,
    body: { currentPassword: 'Init1234', newPassword: 'Ready1234' },
  });
  return { id: created.body.data.id, email, token: changed.body.data.token };
}

module.exports = { start, stop, api, apiForm, apiText, getRaw, loginAs, createUser, ADMIN, pool };
