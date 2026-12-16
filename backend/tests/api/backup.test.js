// สำรองและกู้คืนข้อมูล (8.3 / 8.4)
// ⚠️ กู้คืน = แทนที่ข้อมูลทั้งฐานข้อมูลทดสอบ — ไฟล์นี้กู้คืนกลับเป็นสถานะเดิมก่อนจบเสมอ
const { describe, test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { start, stop, api, apiForm, apiText, loginAs, createUser, ADMIN, pool } = require('../helpers');

const asFile = (obj, name = 'backup.json') => ({
  field: 'file',
  name,
  type: 'application/json',
  content: typeof obj === 'string' ? obj : JSON.stringify(obj),
});

describe('Backup & Restore API', () => {
  let token;
  let original; // ไฟล์สำรองตอนเริ่ม (ข้อมูลตัวอย่าง)
  const createdSnapshots = new Set();

  before(async () => {
    await start();
    token = await loginAs(ADMIN.email, ADMIN.password);
  });

  after(async () => {
    if (original) await apiForm('POST', '/backup/restore', { token, file: asFile(original) });
    const list = await api('GET', '/backup/snapshots', { token });
    for (const s of list.body.data) {
      if (createdSnapshots.has(s.name) || s.name.startsWith('auto-before-restore')) {
        await api('DELETE', `/backup/snapshots/${s.name}`, { token });
      }
    }
    await stop();
  });

  test('GET /backup ดาวน์โหลดไฟล์สำรอง JSON ครบทุกตาราง', async () => {
    const res = await apiText('GET', '/backup', { token });
    assert.equal(res.status, 200);
    assert.match(res.headers.get('content-disposition'), /attachment; filename="eval-backup-.+\.json"/);
    original = JSON.parse(res.text);
    assert.equal(original.app, 'eval-system');
    assert.equal(original.version, 1);
    assert.equal(original.counts.users, 5);
    assert.equal(original.counts.evaluator_scores, 6);
    assert.equal(original.tables.users[0].email, 'admin@hr.local');
    assert.ok(original.tables.users[0].password_hash, 'ต้องสำรอง hash รหัสผ่านเพื่อให้ login ได้หลังกู้คืน');
  });

  test('กู้คืน: ลบข้อมูลไปแล้วกู้คืนกลับมาได้ครบ + สำรองอัตโนมัติก่อนกู้คืน', async () => {
    await api('DELETE', '/periods/1', { token }); // ลบรอบ → หัวข้อ/ตัวชี้วัด/คะแนน หายตาม
    const [[{ n }]] = await pool.query('SELECT COUNT(*) AS n FROM evaluator_scores');
    assert.equal(n, 0);

    const res = await apiForm('POST', '/backup/restore', { token, file: asFile(original) });
    assert.equal(res.status, 200);
    assert.equal(res.body.data.counts.evaluator_scores, 6);
    assert.match(res.body.data.safetySnapshot, /^auto-before-restore-.+\.json$/);

    const report = await api('GET', '/reports/evaluatees/2?periodId=1', { token });
    assert.equal(report.body.data.final.percent, 67.5, 'ผลการประเมินกลับมาเหมือนเดิม');

    // AUTO_INCREMENT ต้องต่อจาก id เดิม (เพิ่มข้อมูลใหม่ได้ไม่ชน)
    const created = await api('POST', '/periods', { token, body: { name: 'หลังกู้คืน', startDate: '2027-01-01', endDate: '2027-02-01' } });
    assert.equal(created.status, 201);
    assert.ok(created.body.data.id > 1);
    await api('DELETE', `/periods/${created.body.data.id}`, { token });
  });

  test('token เดิมยังใช้ได้หลังกู้คืน (ผู้ใช้ id เดิม)', async () => {
    assert.equal((await api('GET', '/auth/me', { token })).status, 200);
  });

  test('ไฟล์ไม่ถูกต้อง → 400 และข้อมูลไม่ถูกแตะ', async () => {
    const notJson = await apiForm('POST', '/backup/restore', { token, file: asFile('{broken') });
    assert.equal(notJson.status, 400);

    const wrongExt = await apiForm('POST', '/backup/restore', { token, file: { ...asFile(original), name: 'x.txt' } });
    assert.equal(wrongExt.status, 400);

    const otherApp = await apiForm('POST', '/backup/restore', { token, file: asFile({ ...original, app: 'other' }) });
    assert.equal(otherApp.status, 400);

    // ความสัมพันธ์เสีย: หัวข้ออ้างถึงรอบที่ไม่มีอยู่
    const broken = structuredClone(original);
    broken.tables.topics[0].period_id = 999;
    const fk = await apiForm('POST', '/backup/restore', { token, file: asFile(broken) });
    assert.equal(fk.status, 400);
    assert.match(fk.body.errors.map((e) => e.message).join(), /topics\.period_id/);

    // path ไฟล์อันตราย
    const evil = { ...original, files: { '../../etc/passwd': 'eA==' } };
    assert.equal((await apiForm('POST', '/backup/restore', { token, file: asFile(evil) })).status, 400);

    const [[{ n }]] = await pool.query('SELECT COUNT(*) AS n FROM evaluator_scores');
    assert.equal(n, 6, 'ข้อมูลเดิมต้องอยู่ครบ');
  });

  test('สำรองบนเซิร์ฟเวอร์: สร้าง → แสดงรายการ → ดาวน์โหลด → กู้คืน → ลบ', async () => {
    const created = await api('POST', '/backup/snapshots', { token });
    assert.equal(created.status, 201);
    const { name } = created.body.data;
    createdSnapshots.add(name);
    assert.match(name, /^manual-.+\.json$/);

    const list = await api('GET', '/backup/snapshots', { token });
    assert.ok(list.body.data.some((s) => s.name === name));

    const file = await apiText('GET', `/backup/snapshots/${name}`, { token });
    assert.equal(file.status, 200);
    assert.equal(JSON.parse(file.text).app, 'eval-system');

    const restored = await api('POST', `/backup/snapshots/${name}/restore`, { token });
    assert.equal(restored.status, 200);

    assert.equal((await api('GET', '/backup/snapshots/..%2Fpackage.json', { token })).status, 400);
    assert.equal((await api('DELETE', `/backup/snapshots/${name}`, { token })).status, 200);
    assert.equal((await api('GET', `/backup/snapshots/${name}`, { token })).status, 404);
  });

  test('ผู้ใช้ที่ไม่ใช่ admin สำรอง/กู้คืนไม่ได้ (403)', async () => {
    const user = await createUser(token, 'evaluatee', 'backup');
    assert.equal((await apiText('GET', '/backup', { token: user.token })).status, 403);
    assert.equal((await apiForm('POST', '/backup/restore', { token: user.token, file: asFile(original) })).status, 403);
    await pool.query('DELETE FROM users WHERE id = ?', [user.id]);
  });
});
