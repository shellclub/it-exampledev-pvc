// เฟส 3–4: ผู้รับการประเมิน (5.2) + กรรมการผู้ประเมิน (5.3) + อัปโหลดไฟล์ (6.5)
// สร้างรอบ/ผู้ใช้ของตัวเองทั้งหมด แล้วลบทิ้งตอนจบ — ไม่แตะข้อมูลตัวอย่าง
const { describe, test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { start, stop, api, apiForm, getRaw, loginAs, createUser, ADMIN, pool } = require('../helpers');

const UPLOADS = path.join(__dirname, '..', '..', 'uploads');
const PDF = { field: 'file', name: 'แผนการสอน.pdf', type: 'application/pdf', content: '%PDF-1.4\n%test\n' };
const PNG = { field: 'file', name: 'photo.png', type: 'image/png', content: Buffer.from('89504e470d0a1a0a', 'hex') };
const countFiles = (dir) => (fs.existsSync(path.join(UPLOADS, dir)) ? fs.readdirSync(path.join(UPLOADS, dir)).length : 0);

describe('Self-assessment (evaluatee) + Evaluation (evaluator)', () => {
  let admin;
  let periodId;
  let indA; // สเกล 1–4, น้ำหนัก 60, หลักฐาน PDF
  let indB; // มี/ไม่มี, น้ำหนัก 40, หลักฐาน URL
  let evaluatee;
  let chair;
  let member;
  let chairAssignment;
  let memberAssignment;
  const uploadedFiles = [];

  before(async () => {
    await start();
    admin = await loginAs(ADMIN.email, ADMIN.password);
    const period = await api('POST', '/periods', {
      token: admin,
      body: { name: 'รอบทดสอบเฟส 3-4', startDate: '2020-01-01', endDate: '2099-12-31' },
    });
    periodId = period.body.data.id;
    const topic = await api('POST', '/topics', { token: admin, body: { periodId, name: 'หัวข้อทดสอบ' } });
    const a = await api('POST', '/indicators', {
      token: admin,
      body: { topicId: topic.body.data.id, name: 'แผนการสอน', weight: 60, evalType: 'scale_4', evidenceType: 'pdf' },
    });
    const b = await api('POST', '/indicators', {
      token: admin,
      body: { topicId: topic.body.data.id, name: 'ผลงานเผยแพร่', weight: 40, evalType: 'yes_no', evidenceType: 'url' },
    });
    indA = a.body.data.id;
    indB = b.body.data.id;

    evaluatee = await createUser(admin, 'evaluatee', 'ee');
    chair = await createUser(admin, 'evaluator', 'chair');
    member = await createUser(admin, 'evaluator', 'member');
    const c = await api('POST', '/assignments', {
      token: admin,
      body: { periodId, evaluateeId: evaluatee.id, evaluatorId: chair.id, committeeRole: 'chair' },
    });
    const m = await api('POST', '/assignments', {
      token: admin,
      body: { periodId, evaluateeId: evaluatee.id, evaluatorId: member.id, committeeRole: 'member' },
    });
    chairAssignment = c.body.data.id;
    memberAssignment = m.body.data.id;
  });

  after(async () => {
    for (const f of uploadedFiles) fs.rmSync(path.join(UPLOADS, f.replace('/uploads/', '')), { force: true });
    await pool.query('DELETE FROM evaluation_periods WHERE id = ?', [periodId]);
    await pool.query('DELETE FROM users WHERE id IN (?)', [[evaluatee.id, chair.id, member.id]]);
    await stop();
  });

  // ───────────── ผู้รับการประเมิน ─────────────
  describe('ผู้รับการประเมิน', () => {
    test('GET /me/evaluation เห็นตัวชี้วัดของรอบ ยังไม่มีความคืบหน้า', async () => {
      const res = await api('GET', `/me/evaluation?periodId=${periodId}`, { token: evaluatee.token });
      assert.equal(res.status, 200);
      assert.equal(res.body.data.canEdit, true);
      assert.equal(res.body.data.topics[0].indicators.length, 2);
      assert.deepEqual(
        { ...res.body.data.progress },
        { totalIndicators: 2, scoredCount: 0, completeCount: 0, evidenceCount: 0, percent: 0, completePercent: 0 },
      );
      assert.equal(res.body.data.committees.length, 2);
    });

    test('PUT /me/self-assessments: คะแนนเกินช่วง → 400, ถูกต้อง → 200 และแก้ไขได้', async () => {
      const bad = await api('PUT', `/me/self-assessments/${indA}`, { token: evaluatee.token, body: { score: 5 } });
      assert.equal(bad.status, 400);
      const badYesNo = await api('PUT', `/me/self-assessments/${indB}`, { token: evaluatee.token, body: { score: 3 } });
      assert.equal(badYesNo.status, 400);

      const ok = await api('PUT', `/me/self-assessments/${indA}`, { token: evaluatee.token, body: { score: 2 } });
      assert.equal(ok.status, 200);
      assert.equal(ok.body.data.selfScore, 2);
      assert.equal(ok.body.data.status, 'partial', 'มีคะแนนแต่ยังไม่มีหลักฐาน');

      const edited = await api('PUT', `/me/self-assessments/${indA}`, { token: evaluatee.token, body: { score: 3 } });
      assert.equal(edited.body.data.selfScore, 3);
      await api('PUT', `/me/self-assessments/${indB}`, { token: evaluatee.token, body: { score: 1 } });
    });

    test('เพิ่มรายละเอียดประกอบได้หลายรายการในตัวชี้วัดเดียว (5.2.3)', async () => {
      for (const description of ['สอน 3 รายวิชา', 'ปรับปรุงแผนทุกภาคเรียน']) {
        const res = await apiForm('POST', `/me/indicators/${indA}/evidences`, { token: evaluatee.token, fields: { description } });
        assert.equal(res.status, 201);
      }
      const sheet = await api('GET', `/me/evaluation?periodId=${periodId}`, { token: evaluatee.token });
      assert.equal(sheet.body.data.topics[0].indicators[0].evidences.length, 2);
    });

    test('อัปโหลด PDF → 201, เปิดไฟล์ได้, ชื่อไฟล์ภาษาไทยถูกต้อง (5.2.4 / 6.5)', async () => {
      const res = await apiForm('POST', `/me/indicators/${indA}/evidences`, {
        token: evaluatee.token,
        fields: { description: 'ไฟล์แผนการสอน' },
        file: PDF,
      });
      assert.equal(res.status, 201);
      assert.equal(res.body.data.fileType, 'pdf');
      assert.equal(res.body.data.originalName, 'แผนการสอน.pdf');
      assert.match(res.body.data.fileUrl, /^\/uploads\/evidences\/.+\.pdf$/);
      uploadedFiles.push(res.body.data.fileUrl);

      const file = await getRaw(res.body.data.fileUrl);
      assert.equal(file.status, 200);
      assert.equal(file.type, 'application/pdf');
    });

    test('ไฟล์ผิดประเภทตามที่ตัวชี้วัดกำหนด → 400 และไม่เหลือไฟล์ค้าง', async () => {
      const before = countFiles('evidences');
      const png = await apiForm('POST', `/me/indicators/${indA}/evidences`, { token: evaluatee.token, file: PNG });
      assert.equal(png.status, 400);
      assert.match(png.body.message, /PDF/);

      const exe = await apiForm('POST', `/me/indicators/${indA}/evidences`, {
        token: evaluatee.token,
        file: { field: 'file', name: 'virus.exe', type: 'application/octet-stream', content: 'MZ' },
      });
      assert.equal(exe.status, 400);

      const fileOnUrlIndicator = await apiForm('POST', `/me/indicators/${indB}/evidences`, { token: evaluatee.token, file: PDF });
      assert.equal(fileOnUrlIndicator.status, 400);
      assert.equal(countFiles('evidences'), before, 'ไฟล์ที่ถูกปฏิเสธต้องถูกลบ');
    });

    test('แนบลิงก์: URL ผิดรูปแบบ → 400, ถูกต้อง → 201, ว่างทั้งหมด → 400', async () => {
      const bad = await apiForm('POST', `/me/indicators/${indB}/evidences`, { token: evaluatee.token, fields: { url: 'ftp://x' } });
      assert.equal(bad.status, 400);
      assert.equal(bad.body.errors[0].field, 'url');

      const ok = await apiForm('POST', `/me/indicators/${indB}/evidences`, {
        token: evaluatee.token,
        fields: { description: 'บทความวารสาร', url: 'https://example.com/paper' },
      });
      assert.equal(ok.status, 201);

      const empty = await apiForm('POST', `/me/indicators/${indB}/evidences`, { token: evaluatee.token });
      assert.equal(empty.status, 400);
    });

    test('แก้ไขและลบหลักฐาน; ผู้ใช้บทบาทอื่นเข้าถึง /me ไม่ได้', async () => {
      const sheet = await api('GET', `/me/evaluation?periodId=${periodId}`, { token: evaluatee.token });
      const [first, second] = sheet.body.data.topics[0].indicators[0].evidences;

      const edited = await api('PUT', `/me/evidences/${first.id}`, { token: evaluatee.token, body: { description: 'สอน 4 รายวิชา' } });
      assert.equal(edited.status, 200);
      assert.equal(edited.body.data.description, 'สอน 4 รายวิชา');

      assert.equal((await api('DELETE', `/me/evidences/${second.id}`, { token: evaluatee.token })).status, 200);
      assert.equal((await api('DELETE', `/me/evidences/${second.id}`, { token: evaluatee.token })).status, 404);
      assert.equal((await api('DELETE', `/me/evidences/${first.id}`, { token: chair.token })).status, 403);
    });

    test('ความคืบหน้ารายตัวชี้วัด: มีคะแนน + หลักฐาน = complete (5.2.7)', async () => {
      const res = await api('GET', `/me/evaluation?periodId=${periodId}`, { token: evaluatee.token });
      const { progress, topics, selfResult } = res.body.data;
      assert.deepEqual(topics[0].indicators.map((i) => i.status), ['complete', 'complete']);
      assert.equal(progress.percent, 100);
      assert.equal(progress.completePercent, 100);
      // 3/4×60 + 1/1×40 = 85
      assert.equal(selfResult.total, 85);
    });
  });

  // ───────────── กรรมการ ─────────────
  describe('กรรมการผู้ประเมิน', () => {
    test('GET /evaluator/assignments เห็นเฉพาะงานของตน (5.3.1)', async () => {
      const res = await api('GET', `/evaluator/assignments?periodId=${periodId}`, { token: chair.token });
      assert.equal(res.status, 200);
      assert.equal(res.body.data.items.length, 1);
      assert.equal(res.body.data.items[0].evaluateeId, evaluatee.id);
      assert.equal(res.body.data.items[0].status, 'pending');
      assert.deepEqual(res.body.data.summary, { total: 1, pending: 1, draft: 0, submitted: 0 });
    });

    test('GET /evaluator/assignments/:id เห็นหลักฐานและคะแนนตนเองของผู้รับการประเมิน (5.3.2, 5.3.3)', async () => {
      const res = await api('GET', `/evaluator/assignments/${chairAssignment}`, { token: chair.token });
      assert.equal(res.status, 200);
      const [a, b] = res.body.data.topics[0].indicators;
      assert.equal(a.selfScore, 3);
      assert.equal(a.evidences.some((e) => e.fileType === 'pdf'), true);
      assert.equal(b.evidences[0].url, 'https://example.com/paper');
      assert.equal(res.body.data.readyToSubmit, false);
      assert.deepEqual(res.body.data.missing.map((m) => m.field), ['scores', 'overallComment', 'signature']);
    });

    test('กรรมการคนอื่นเปิดงานที่ไม่ได้รับมอบหมาย → 403', async () => {
      const res = await api('GET', `/evaluator/assignments/${chairAssignment}`, { token: member.token });
      assert.equal(res.status, 403);
    });

    test('PUT ให้คะแนน: ผิดช่วง → 400, ถูกต้อง → บันทึกร่าง (5.3.4, 5.3.5)', async () => {
      const bad = await api('PUT', `/evaluator/assignments/${chairAssignment}`, {
        token: chair.token,
        body: { scores: [{ indicatorId: indB, score: 3 }] },
      });
      assert.equal(bad.status, 400);

      const res = await api('PUT', `/evaluator/assignments/${chairAssignment}`, {
        token: chair.token,
        body: {
          scores: [{ indicatorId: indA, score: 2, comment: 'ควรเพิ่มแผนวิชาเลือก' }],
          overallComment: 'ร่างความเห็น',
        },
      });
      assert.equal(res.status, 200);
      assert.equal(res.body.data.assignment.status, 'draft');
      assert.equal(res.body.data.evaluatorResult.total, 30);
    });

    test('แก้ไขร่างคะแนนและความเห็นได้ (5.3.8) แล้วผลรวมถูกต้อง (5.3.6)', async () => {
      const res = await api('PUT', `/evaluator/assignments/${chairAssignment}`, {
        token: chair.token,
        body: {
          scores: [
            { indicatorId: indA, score: 4, comment: 'แผนครบถ้วน' },
            { indicatorId: indB, score: 1 },
          ],
          overallComment: 'ปฏิบัติงานดีเยี่ยม',
        },
      });
      const [a] = res.body.data.topics[0].indicators;
      assert.equal(a.evaluatorScore, 4);
      assert.equal(a.evaluatorComment, 'แผนครบถ้วน');
      assert.equal(res.body.data.evaluatorResult.total, 100);
      assert.equal(res.body.data.grade, 'ดีเยี่ยม');
      assert.deepEqual(res.body.data.missing.map((m) => m.field), ['signature']);
    });

    test('ยืนยันผลก่อนแนบลายเซ็น → 400 บอกสิ่งที่ขาด', async () => {
      const res = await api('POST', `/evaluator/assignments/${chairAssignment}/submit`, { token: chair.token });
      assert.equal(res.status, 400);
      assert.equal(res.body.errors[0].field, 'signature');
    });

    test('แนบลายเซ็น: ไม่ใช่รูปภาพ → 400, รูป PNG → 200 (5.3.7)', async () => {
      const pdf = await apiForm('POST', `/evaluator/assignments/${chairAssignment}/signature`, {
        token: chair.token,
        file: { ...PDF, field: 'signature' },
      });
      assert.equal(pdf.status, 400);

      const res = await apiForm('POST', `/evaluator/assignments/${chairAssignment}/signature`, {
        token: chair.token,
        file: { ...PNG, field: 'signature', name: 'sign.png' },
      });
      assert.equal(res.status, 200);
      assert.match(res.body.data.assignment.signatureUrl, /^\/uploads\/signatures\/.+\.png$/);
      assert.equal(res.body.data.readyToSubmit, true);
      uploadedFiles.push(res.body.data.assignment.signatureUrl);
    });

    test('ความเห็นกรรมการยังไม่แสดงให้ผู้รับการประเมินก่อนยืนยันผล', async () => {
      const res = await api('GET', `/me/evaluation?periodId=${periodId}`, { token: evaluatee.token });
      const c = res.body.data.committees.find((x) => x.assignmentId === chairAssignment);
      assert.equal(c.status, 'draft');
      assert.equal(c.overallComment, null);
    });

    test('ยืนยันและส่งผล → submitted แล้วแก้ไขไม่ได้ (5.3.10)', async () => {
      const res = await api('POST', `/evaluator/assignments/${chairAssignment}/submit`, { token: chair.token });
      assert.equal(res.status, 200);
      assert.equal(res.body.data.assignment.status, 'submitted');
      assert.equal(res.body.data.canEdit, false);
      assert.ok(res.body.data.assignment.submittedAt);

      const again = await api('PUT', `/evaluator/assignments/${chairAssignment}`, {
        token: chair.token,
        body: { overallComment: 'แก้' },
      });
      assert.equal(again.status, 400);
      const resubmit = await api('POST', `/evaluator/assignments/${chairAssignment}/submit`, { token: chair.token });
      assert.equal(resubmit.status, 400);
    });

    test('ผู้รับการประเมินเห็นความเห็นของกรรมการที่ยืนยันแล้ว (5.2.9) และรายงานของตน (5.2.8)', async () => {
      const sheet = await api('GET', `/me/evaluation?periodId=${periodId}`, { token: evaluatee.token });
      const c = sheet.body.data.committees.find((x) => x.assignmentId === chairAssignment);
      assert.equal(c.overallComment, 'ปฏิบัติงานดีเยี่ยม');
      assert.deepEqual(c.indicatorComments, [{ indicatorId: indA, comment: 'แผนครบถ้วน' }]);

      const report = await api('GET', `/me/report?periodId=${periodId}`, { token: evaluatee.token });
      assert.equal(report.status, 200);
      assert.equal(report.body.data.evaluators.length, 1, 'ไม่แสดงกรรมการที่ยังไม่ยืนยัน');
      assert.equal(report.body.data.final.percent, 100);
      assert.ok(report.body.data.evaluators[0].signatureUrl);
    });
  });

  describe('ช่วงเวลาการประเมิน', () => {
    test('ปิดระบบแล้ว → บันทึกไม่ได้ทั้งผู้รับการประเมินและกรรมการ (403) แต่ยังดูได้', async () => {
      await api('PUT', `/periods/${periodId}`, { token: admin, body: { isActive: false } });

      const self = await api('PUT', `/me/self-assessments/${indA}`, { token: evaluatee.token, body: { score: 1 } });
      assert.equal(self.status, 403);
      assert.match(self.body.message, /ปิดการประเมิน/);

      const evalSave = await api('PUT', `/evaluator/assignments/${memberAssignment}`, {
        token: member.token,
        body: { scores: [{ indicatorId: indA, score: 3 }] },
      });
      assert.equal(evalSave.status, 403);

      const view = await api('GET', `/me/evaluation?periodId=${periodId}`, { token: evaluatee.token });
      assert.equal(view.status, 200);
      assert.equal(view.body.data.canEdit, false);
    });
  });
});
