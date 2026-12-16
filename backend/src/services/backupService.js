/**
 * สำรองและกู้คืนข้อมูล (เกณฑ์ 8.3 / 8.4)
 *
 * ไฟล์สำรอง = JSON 1 ไฟล์: ข้อมูลทุกตาราง + ไฟล์อัปโหลด (base64)
 *   { app, version, createdAt, tables: { users: [...], ... }, files: { "evidences/x.pdf": "<base64>" } }
 *
 * กู้คืน = ตรวจความถูกต้องของไฟล์ → สำรองข้อมูลปัจจุบันอัตโนมัติ → ล้างแล้วใส่ข้อมูลใหม่ใน transaction เดียว
 */
const fs = require('fs');
const path = require('path');
const { query, withTransaction } = require('../config/db');
const { UPLOAD_ROOT } = require('../utils/files');
const AppError = require('../utils/AppError');

const APP_ID = 'eval-system';
const VERSION = 1;
const BACKUP_DIR = path.join(__dirname, '..', '..', 'backups');
const SNAPSHOT_NAME = /^[\w-]+\.json$/;
const FILE_PATH = /^(evidences|signatures)\/[\w.-]+$/;

// ลำดับตามความสัมพันธ์ (ตารางแม่ก่อน) — ลบย้อนลำดับ
const TABLES = [
  'users',
  'evaluation_periods',
  'topics',
  'indicators',
  'assignments',
  'self_assessments',
  'evidences',
  'evaluator_scores',
];

// foreign key ที่ต้องตรวจก่อนกู้คืน: [ตาราง, คอลัมน์, ตารางที่อ้างถึง]
const REFERENCES = [
  ['topics', 'period_id', 'evaluation_periods'],
  ['indicators', 'topic_id', 'topics'],
  ['assignments', 'period_id', 'evaluation_periods'],
  ['assignments', 'evaluatee_id', 'users'],
  ['assignments', 'evaluator_id', 'users'],
  ['self_assessments', 'evaluatee_id', 'users'],
  ['self_assessments', 'indicator_id', 'indicators'],
  ['evidences', 'self_assessment_id', 'self_assessments'],
  ['evaluator_scores', 'assignment_id', 'assignments'],
  ['evaluator_scores', 'indicator_id', 'indicators'],
];

fs.mkdirSync(BACKUP_DIR, { recursive: true });

// ───────── สร้างไฟล์สำรอง ─────────
async function createBackup({ includeFiles = true } = {}) {
  const tables = {};
  for (const table of TABLES) {
    tables[table] = await query(`SELECT * FROM ${table} ORDER BY id`);
  }

  const files = {};
  if (includeFiles) {
    const paths = [
      ...tables.evidences.map((e) => e.file_path),
      ...tables.assignments.map((a) => a.signature_path),
    ].filter(Boolean);
    for (const rel of paths) {
      const full = path.join(UPLOAD_ROOT, rel);
      if (fs.existsSync(full)) files[rel] = fs.readFileSync(full).toString('base64');
    }
  }

  return {
    app: APP_ID,
    version: VERSION,
    createdAt: new Date().toISOString(),
    counts: Object.fromEntries(TABLES.map((t) => [t, tables[t].length])),
    tables,
    files,
  };
}

const timestamp = () => new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
const fileNameFor = (prefix) => `${prefix}-${timestamp()}.json`;

/** บันทึกไฟล์สำรองไว้บนเซิร์ฟเวอร์ (โฟลเดอร์ backups/) */
async function saveSnapshot(prefix = 'manual') {
  const backup = await createBackup();
  const name = fileNameFor(prefix);
  fs.writeFileSync(path.join(BACKUP_DIR, name), JSON.stringify(backup));
  return snapshotInfo(name);
}

function snapshotInfo(name) {
  const stat = fs.statSync(path.join(BACKUP_DIR, name));
  return { name, size: stat.size, createdAt: stat.mtime.toISOString(), auto: name.startsWith('auto-') };
}

function listSnapshots() {
  return fs
    .readdirSync(BACKUP_DIR)
    .filter((n) => SNAPSHOT_NAME.test(n))
    .map(snapshotInfo)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

function snapshotPath(name) {
  if (!SNAPSHOT_NAME.test(name)) throw AppError.badRequest('ชื่อไฟล์สำรองไม่ถูกต้อง');
  const full = path.join(BACKUP_DIR, name);
  if (!fs.existsSync(full)) throw AppError.notFound('ไม่พบไฟล์สำรอง');
  return full;
}

function deleteSnapshot(name) {
  fs.unlinkSync(snapshotPath(name));
}

function readSnapshot(name) {
  return parseBackup(fs.readFileSync(snapshotPath(name), 'utf8'));
}

// ───────── ตรวจไฟล์สำรอง ─────────
function parseBackup(text) {
  try {
    return JSON.parse(text);
  } catch {
    throw AppError.badRequest('ไฟล์สำรองไม่ใช่ JSON ที่ถูกต้อง');
  }
}

/** ตรวจโครงสร้าง + id ซ้ำ + ความสัมพันธ์ (FK) + path ไฟล์ — คืนรายการปัญหา */
function validateBackup(backup) {
  const errors = [];
  if (!backup || typeof backup !== 'object') return [{ field: 'file', message: 'รูปแบบไฟล์ไม่ถูกต้อง' }];
  if (backup.app !== APP_ID) errors.push({ field: 'app', message: 'ไม่ใช่ไฟล์สำรองของระบบประเมินบุคลากร' });
  if (backup.version !== VERSION) errors.push({ field: 'version', message: `ไม่รองรับไฟล์สำรองเวอร์ชัน ${backup.version}` });
  if (!backup.tables || typeof backup.tables !== 'object') {
    errors.push({ field: 'tables', message: 'ไม่พบข้อมูลตาราง' });
    return errors;
  }

  const ids = {};
  for (const table of TABLES) {
    const rows = backup.tables[table];
    if (!Array.isArray(rows)) {
      errors.push({ field: `tables.${table}`, message: `ไม่พบตาราง ${table}` });
      continue;
    }
    ids[table] = new Set();
    rows.forEach((row, i) => {
      if (!Number.isInteger(row?.id)) errors.push({ field: `tables.${table}[${i}]`, message: 'ไม่มี id' });
      else if (ids[table].has(row.id)) errors.push({ field: `tables.${table}[${i}]`, message: `id ${row.id} ซ้ำ` });
      else ids[table].add(row.id);
    });
  }
  if (errors.length) return errors;

  if (!backup.tables.users.some((u) => u.role === 'admin')) {
    errors.push({ field: 'tables.users', message: 'ต้องมีผู้ใช้บทบาทฝ่ายบุคลากร (admin) อย่างน้อย 1 คน' });
  }

  for (const [table, column, parent] of REFERENCES) {
    const broken = backup.tables[table].filter((row) => !ids[parent].has(row[column]));
    if (broken.length) {
      errors.push({
        field: `tables.${table}.${column}`,
        message: `${table}.${column} อ้างถึง ${parent} ที่ไม่มีอยู่ ${broken.length} รายการ (id: ${broken.slice(0, 5).map((r) => r.id).join(', ')})`,
      });
    }
  }

  for (const rel of Object.keys(backup.files || {})) {
    if (!FILE_PATH.test(rel)) errors.push({ field: 'files', message: `path ไฟล์ไม่ปลอดภัย: ${rel}` });
  }
  return errors;
}

// ───────── กู้คืน ─────────
async function restore(backup) {
  const errors = validateBackup(backup);
  if (errors.length) throw AppError.badRequest('ไฟล์สำรองไม่ถูกต้อง ยกเลิกการกู้คืน', errors);

  // กันพลาด: สำรองข้อมูลปัจจุบันก่อนเสมอ
  const safety = await saveSnapshot('auto-before-restore');

  await withTransaction(async (conn) => {
    await conn.query('SET FOREIGN_KEY_CHECKS = 0');
    try {
      for (const table of [...TABLES].reverse()) await conn.query(`DELETE FROM ${table}`);
      for (const table of TABLES) {
        const rows = backup.tables[table];
        if (!rows.length) continue;
        // ใส่เฉพาะคอลัมน์ที่มีอยู่จริงในตาราง (กันคอลัมน์แปลกปลอมในไฟล์)
        const [columnRows] = await conn.query(`SHOW COLUMNS FROM ${table}`);
        const columns = columnRows.map((c) => c.Field).filter((c) => c in rows[0]);
        const values = rows.map((r) => columns.map((c) => r[c] ?? null));
        for (let i = 0; i < values.length; i += 500) {
          await conn.query(`INSERT INTO ${table} (${columns.map((c) => `\`${c}\``).join(', ')}) VALUES ?`, [
            values.slice(i, i + 500),
          ]);
        }
      }
    } finally {
      await conn.query('SET FOREIGN_KEY_CHECKS = 1');
    }
  });

  // เขียนไฟล์อัปโหลดกลับ (หลัง DB สำเร็จแล้ว)
  let fileCount = 0;
  for (const [rel, base64] of Object.entries(backup.files || {})) {
    const full = path.join(UPLOAD_ROOT, rel);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, Buffer.from(base64, 'base64'));
    fileCount += 1;
  }

  return {
    restoredFrom: backup.createdAt,
    counts: Object.fromEntries(TABLES.map((t) => [t, backup.tables[t].length])),
    files: fileCount,
    safetySnapshot: safety.name,
  };
}

module.exports = {
  TABLES,
  createBackup,
  fileNameFor,
  saveSnapshot,
  listSnapshots,
  snapshotPath,
  deleteSnapshot,
  readSnapshot,
  parseBackup,
  validateBackup,
  restore,
};
