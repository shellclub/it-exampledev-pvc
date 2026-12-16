/** ส่วนที่ 1: ผังงาน (Flow Diagram) 4 หน้า + Use Case Diagram ภาพรวมระบบ */
import { C, node, edge } from './lib.mjs';

// ตาราง layout: กำหนดตำแหน่งด้วย (คอลัมน์, แถว) → ศูนย์กลางของรูป
const W = 220; // ความกว้างกล่อง
const ROW = 100; // ระยะห่างแถว
const colX = (col) => 150 + col * 280;
const rowY = (row) => 60 + row * ROW;

const SIZE = { start: [160, 44], process: [W, 56], io: [W, 56], db: [W, 60], doc: [W, 60], decision: [230, 78], error: [W, 56] };

function at(kind, col, row, text, extra = {}) {
  const k = kind === 'error' ? 'process' : kind;
  const [w, h] = SIZE[kind];
  const color = C[kind] || C.process;
  return node(k, colX(col) - w / 2, rowY(row) - h / 2, w, h, text, { ...color, ...extra });
}

const YES = 'ใช่';
const NO = 'ไม่ใช่';
const B = [0.5, 1]; // ล่าง
const T = [0.5, 0]; // บน
const L = [0, 0.5]; // ซ้าย
const R = [1, 0.5]; // ขวา
const down = (a, b, opts = {}) => edge(a, b, { exit: B, entry: T, ...opts });

/** เส้นวนกลับขึ้นไปทางขวา ผ่านเลน x */
const loopRight = (from, to, laneX, label, { exit = R, entry = R } = {}) =>
  edge(from, to, {
    exit,
    entry,
    points: [
      [laneX, from.y + from.h * exit[1]],
      [laneX, to.y + to.h * entry[1]],
    ],
    label,
    labelAt: label ? -0.7 : undefined,
  });

const loopLeft = (from, to, laneX, label, { exit = L, entry = L } = {}) =>
  edge(from, to, {
    exit,
    entry,
    points: [
      [laneX, from.y + from.h * exit[1]],
      [laneX, to.y + to.h * entry[1]],
    ],
    label,
    labelAt: label ? -0.7 : undefined,
  });

// ─────────────────────────── 1.1 Login Flow ───────────────────────────
function loginFlow() {
  const s = at('start', 1, 0, 'เริ่มต้น', C.start);
  const input = at('io', 1, 1, 'กรอกอีเมลและรหัสผ่าน');
  const valid = at('decision', 1, 2, 'กรอกครบและ\nรูปแบบอีเมลถูกต้อง?');
  const warn = at('error', 2, 2, 'แจ้งเตือนใต้ช่องกรอก\n(ตรวจด้วย vee-validate + yup)');
  const send = at('process', 1, 3, 'ส่ง POST /api/auth/login');
  const find = at('db', 1, 4, 'ค้นหาผู้ใช้จากอีเมล\n(ตาราง users)');
  const ok = at('decision', 1, 5, 'พบผู้ใช้ และ\nรหัสผ่านถูกต้อง?');
  const fail = at('error', 0, 5, 'แจ้ง "อีเมลหรือ\nรหัสผ่านไม่ถูกต้อง" (401)');
  const jwt = at('process', 1, 6, 'สร้าง JWT (HS256, หมดอายุ 8 ชม.)\nส่ง token + ข้อมูลผู้ใช้กลับ');
  const store = at('process', 1, 7, 'เก็บ token ไว้ในเบราว์เซอร์\nแนบไปกับทุกคำขอ API');
  const must = at('decision', 1, 8, 'ต้องเปลี่ยนรหัสผ่าน?\n(เข้าใช้ครั้งแรก/ถูกรีเซ็ต)');
  const change = at('io', 2, 8, 'หน้าเปลี่ยนรหัสผ่าน');
  const strong = at('decision', 2, 9, 'รหัสใหม่ ≥ 8 ตัว\nมีตัวอักษร + ตัวเลข?');
  const save = at('process', 2, 10, 'บันทึกรหัสผ่านใหม่\nออก token ใหม่');
  const role = at('decision', 1, 10, 'บทบาทผู้ใช้?');
  const admin = at('process', 0, 11.4, 'Dashboard\nฝ่ายบุคลากร');
  const evaluatee = at('process', 1, 11.4, 'หน้าประเมินตนเอง');
  const evaluator = at('process', 2, 11.4, 'หน้ารายชื่อ\nผู้รับการประเมิน');
  const end = at('start', 1, 12.6, 'สิ้นสุด', C.start);

  const cells = [s, input, valid, warn, send, find, ok, fail, jwt, store, must, change, strong, save, role, admin, evaluatee, evaluator, end];
  const busY = rowY(10.7);
  return {
    name: '1.1 Login Flow',
    width: 1000,
    height: 1380,
    cells: [
      ...cells,
      down(s, input),
      down(input, valid),
      edge(valid, warn, { exit: R, entry: L, label: NO }),
      edge(warn, input, { exit: T, entry: R, points: [[colX(2), rowY(1)]] }),
      down(valid, send, { label: YES, labelAt: -0.3 }),
      down(send, find),
      down(find, ok),
      edge(ok, fail, { exit: L, entry: R, label: NO }),
      edge(fail, input, { exit: T, entry: L, points: [[colX(0), rowY(1)]] }),
      down(ok, jwt, { label: YES, labelAt: -0.3 }),
      down(jwt, store),
      down(store, must),
      edge(must, change, { exit: R, entry: L, label: YES }),
      down(change, strong),
      loopRight(strong, change, colX(2) + 160, NO),
      down(strong, save, { label: YES, labelAt: -0.3 }),
      edge(save, role, { exit: L, entry: R }),
      down(must, role, { label: NO, labelAt: -0.6 }),
      edge(role, admin, { exit: B, entry: T, points: [[colX(1), busY], [colX(0), busY]], label: 'admin', labelAt: 0.5 }),
      edge(role, evaluatee, { exit: B, entry: T, label: 'evaluatee', labelAt: 0.3 }),
      edge(role, evaluator, { exit: B, entry: T, points: [[colX(1), busY], [colX(2), busY]], label: 'evaluator', labelAt: 0.5 }),
      edge(admin, end, { exit: B, entry: L, points: [[colX(0), rowY(12.6)]] }),
      down(evaluatee, end),
      edge(evaluator, end, { exit: B, entry: R, points: [[colX(2), rowY(12.6)]] }),
    ],
  };
}

// ─────────────────────── 1.2 กระบวนการฝ่ายบุคลากร ───────────────────────
function hrFlow() {
  // ผังยาว → แบ่ง 2 คอลัมน์ (ซ้ายลงล่าง แล้วต่อคอลัมน์ขวาจากบน)
  const s = at('start', 0, 0, 'เริ่มต้น', C.start);
  const login = at('process', 0, 1, 'เข้าสู่ระบบ\n(บทบาทฝ่ายบุคลากร)');
  const period = at('process', 0, 2, 'สร้างรอบการประเมิน\nกำหนดวันเปิด – ปิดระบบ');
  const topic = at('process', 0, 3, 'เพิ่มหัวข้อการประเมิน');
  const ind = at('process', 0, 4, 'เพิ่มตัวชี้วัดในแต่ละหัวข้อ\n(ชื่อ รายละเอียด น้ำหนัก หลักฐาน)');
  const type = at('process', 0, 5, 'กำหนดรูปแบบการประเมิน\n(มี/ไม่มี หรือ สเกล 1–4)');
  const weight = at('decision', 0, 6, 'น้ำหนักรวม\nเท่ากับ 100?');
  const users = at('process', 0, 7, 'เพิ่มผู้รับการประเมิน\nและกรรมการผู้ประเมิน');
  const assign = at('process', 0, 8, 'มอบหมายกรรมการให้ผู้รับการประเมิน\nกำหนดประธาน / กรรมการร่วม');
  const allAssigned = at('decision', 0, 9, 'ทุกคนมีกรรมการ\nและมีประธาน?');

  const open = at('process', 1.75, 0, 'ระบบเปิดให้ประเมิน\nตามช่วงวันที่กำหนด');
  const track = at('process', 1.75, 1, 'ติดตามสถานะกรรมการ และ\nร้อยละการบันทึกข้อมูลรายบุคคล');
  const reset = at('process', 2.75, 5, 'งานเสริมระหว่างรอบ:\nรีเซ็ตรหัสผ่านเมื่อผู้ใช้ร้องขอ', { ...C.note, dashed: true });
  const done = at('decision', 1.75, 2, 'กรรมการยืนยันผล\nครบทุกคน?');
  const remind = at('process', 2.75, 2, 'แจ้งเตือน / ติดตาม\nผู้ที่ยังไม่ส่งผล', C.error);
  const check = at('process', 1.75, 3, 'ตรวจสอบความถูกต้องของข้อมูล\n(หน้า "ตรวจสอบข้อมูล")');
  const summary = at('process', 1.75, 4, 'สรุปผลการประเมิน\nรายกรรมการ / รายบุคคล / ภาพรวม');
  const report = at('doc', 1.75, 5, 'รายงานผล\n(พิมพ์ PDF / CSV)');
  const backup = at('db', 1.75, 6, 'สำรองข้อมูล (Backup)');
  const end = at('start', 1.75, 7, 'สิ้นสุด', C.start);

  const midX = (colX(0) + colX(1.75)) / 2;
  return {
    name: '1.2 กระบวนการฝ่ายบุคลากร',
    width: 1060,
    height: 1060,
    cells: [
      s, login, period, topic, ind, type, weight, users, assign, allAssigned,
      open, track, reset, done, remind, check, summary, report, backup, end,
      down(s, login), down(login, period), down(period, topic), down(topic, ind), down(ind, type), down(type, weight),
      loopRight(weight, ind, colX(0) + 160, `${NO}\n(ปรับน้ำหนัก)`),
      down(weight, users, { label: YES, labelAt: -0.3 }),
      down(users, assign),
      down(assign, allAssigned),
      loopRight(allAssigned, assign, colX(0) + 160, NO),
      edge(allAssigned, open, {
        exit: B,
        entry: T,
        points: [[colX(0), rowY(9.65)], [midX, rowY(9.65)], [midX, rowY(-0.5)], [colX(1.75), rowY(-0.5)]],
        label: YES,
        labelAt: -0.92,
      }),
      down(open, track),
      down(track, done),
      edge(done, remind, { exit: R, entry: L, label: NO }),
      edge(remind, track, { exit: T, entry: R, points: [[colX(2.75), rowY(1)]] }),
      down(done, check, { label: YES, labelAt: -0.3 }),
      down(check, summary),
      down(summary, report),
      down(report, backup),
      down(backup, end),
    ],
  };
}

// ────────────────────── 1.3 กระบวนการผู้รับการประเมิน ──────────────────────
function evaluateeFlow() {
  const s = at('start', 1, 0, 'เริ่มต้น', C.start);
  const login = at('process', 1, 1, 'เข้าสู่ระบบ\n(บทบาทผู้รับการประเมิน)');
  const first = at('decision', 1, 2, 'เข้าใช้งาน\nครั้งแรก?');
  const change = at('process', 2, 2, 'บังคับเปลี่ยนรหัสผ่าน');
  const profile = at('process', 1, 3, 'แก้ไขข้อมูลส่วนตัวเบื้องต้น\n(ชื่อ ตำแหน่ง แผนก)');
  const pick = at('process', 1, 4, 'เลือกรอบ และตัวชี้วัด\nที่ต้องการบันทึก');
  const open = at('decision', 1, 5, 'อยู่ในช่วงเวลา\nเปิดประเมิน?');
  const readonly = at('process', 0, 5, 'ดูข้อมูลได้อย่างเดียว');
  const score = at('io', 1, 6, 'ให้คะแนนตนเอง\n(ระดับ 1–4 หรือ มี/ไม่มี)');
  const evidence = at('io', 1, 7, 'เพิ่มรายละเอียด / แนบหลักฐาน\n(PDF, รูปภาพ, URL) ได้หลายรายการ');
  const fileOk = at('decision', 1, 8, 'ไฟล์ถูกประเภท\nและไม่เกิน 5 MB?');
  const fileErr = at('process', 2, 8, 'แจ้งข้อผิดพลาด\nให้แนบใหม่', C.error);
  const save = at('db', 1, 9, 'บันทึกคะแนนและหลักฐาน');
  const all = at('decision', 1, 10, 'บันทึกครบ\nทุกตัวชี้วัด?');
  const progress = at('process', 1, 11, 'ดูความคืบหน้ารายตัวชี้วัด\n(ครบถ้วน / ยังไม่ครบ / ยังไม่บันทึก)');
  const feedback = at('doc', 1, 12, 'ดูความคิดเห็นกรรมการ\nและ Export เป็น PDF');
  const end = at('start', 1, 13, 'สิ้นสุด', C.start);

  return {
    name: '1.3 กระบวนการผู้รับการประเมิน',
    width: 1060,
    height: 1440,
    cells: [
      s, login, first, change, profile, pick, open, readonly, score, evidence, fileOk, fileErr, save, all, progress, feedback, end,
      down(s, login), down(login, first),
      edge(first, change, { exit: R, entry: L, label: YES }),
      edge(change, profile, { exit: B, entry: R, points: [[colX(2), rowY(3)]] }),
      down(first, profile, { label: NO, labelAt: -0.3 }),
      down(profile, pick), down(pick, open),
      edge(open, readonly, { exit: L, entry: R, label: NO }),
      edge(readonly, feedback, { exit: B, entry: L, points: [[colX(0), rowY(12)]] }),
      down(open, score, { label: YES, labelAt: -0.3 }),
      down(score, evidence), down(evidence, fileOk),
      edge(fileOk, fileErr, { exit: R, entry: L, label: NO }),
      edge(fileErr, evidence, { exit: T, entry: R, points: [[colX(2), rowY(7)]] }),
      down(fileOk, save, { label: YES, labelAt: -0.3 }),
      down(save, all),
      loopRight(all, pick, colX(2) + 170, NO),
      down(all, progress, { label: YES, labelAt: -0.3 }),
      down(progress, feedback), down(feedback, end),
    ],
  };
}

// ───────────────────── 1.4 กระบวนการกรรมการผู้ประเมิน ─────────────────────
function evaluatorFlow() {
  const s = at('start', 1, 0, 'เริ่มต้น', C.start);
  const login = at('process', 1, 1, 'เข้าสู่ระบบ\n(บทบาทกรรมการผู้ประเมิน)');
  const list = at('process', 1, 2, 'ดูรายชื่อผู้รับการประเมิน\nที่ได้รับมอบหมาย พร้อมสถานะ');
  const pick = at('process', 1, 3, 'เลือกผู้รับการประเมิน');
  const view = at('process', 1, 4, 'ดูหัวข้อ ตัวชี้วัด รายละเอียด หลักฐาน\nและคะแนนที่ประเมินตนเอง');
  const score = at('io', 1, 5, 'ให้คะแนนรายตัวชี้วัด\nพร้อมความเห็น (ถ้ามี)');
  const comment = at('io', 1, 6, 'ให้ความคิดเห็นสรุป\nโดยภาพรวม');
  const draft = at('db', 1, 7, 'บันทึกร่าง\n(สถานะ: บันทึกร่างคะแนน)');
  const edit = at('decision', 1, 8, 'ต้องการแก้ไข\nร่างคะแนน?');
  const sign = at('io', 1, 9, 'ลงนามการประเมิน\n(เซ็นบนจอ หรืออัปโหลดลายเซ็น)');
  const ready = at('decision', 1, 10, 'คะแนนครบ มีความเห็น\nและลายเซ็น?');
  const missing = at('process', 2, 10, 'แสดงรายการ\nที่ยังขาด', C.error);
  const submit = at('process', 1, 11, 'ยืนยันและส่งผลการประเมิน\n(หลังจากนี้แก้ไขไม่ได้)');
  const more = at('decision', 1, 12, 'ยังมีผู้ที่\nต้องประเมิน?');
  const end = at('start', 1, 13, 'สิ้นสุด', C.start);

  return {
    name: '1.4 กระบวนการกรรมการผู้ประเมิน',
    width: 1060,
    height: 1440,
    cells: [
      s, login, list, pick, view, score, comment, draft, edit, sign, ready, missing, submit, more, end,
      down(s, login), down(login, list), down(list, pick), down(pick, view), down(view, score), down(score, comment), down(comment, draft), down(draft, edit),
      loopRight(edit, score, colX(1) + 170, YES, { entry: [1, 0.3] }),
      down(edit, sign, { label: NO, labelAt: -0.3 }),
      down(sign, ready),
      edge(ready, missing, { exit: R, entry: L, label: NO }),
      edge(missing, score, { exit: T, entry: [1, 0.75], points: [[colX(2), rowY(5) + 14]] }),
      down(ready, submit, { label: YES, labelAt: -0.3 }),
      down(submit, more),
      loopLeft(more, pick, colX(1) - 200, YES),
      down(more, end, { label: NO, labelAt: -0.3 }),
    ],
  };
}

// ───────────────────── 1.5 ภาพรวมระบบ (Use Case Diagram) ─────────────────────
function useCase() {
  const uc = (x, y, text, w = 230) => node('ellipse', x, y, w, 52, text, { fill: '#ffffff', stroke: '#333333' });
  const actor = (x, y, text) => node('actor', x, y, 34, 64, text, { fill: '#ffffff', stroke: '#333333' });

  const boundary = node('boundary', 230, 20, 960, 790, 'ระบบประเมินบุคลากร', { fill: '#fafafa', stroke: '#333333', fontSize: 15 });

  const hr = actor(100, 330, 'ฝ่ายบุคลากร');
  const ee = actor(1290, 160, 'ผู้รับการประเมิน');
  const ev = actor(1290, 470, 'กรรมการ\nผู้ประเมิน');
  const user = actor(693, 880, 'ผู้ใช้งาน');

  const hrX = 270;
  const hrCases = [
    'จัดการรอบการประเมิน\n(กำหนดวันเปิด–ปิด)',
    'จัดการหัวข้อและตัวชี้วัด',
    'จัดการผู้ใช้\nและรีเซ็ตรหัสผ่าน',
    'มอบหมายกรรมการ\n(ประธาน/กรรมการร่วม)',
    'ติดตามสถานะการประเมิน',
    'ดูรายงานผล / สรุปผล\n(PDF, CSV)',
    'ตรวจสอบความถูกต้อง\nของข้อมูล',
    'สำรอง / กู้คืนข้อมูล',
  ].map((t, i) => uc(hrX, 60 + i * 72, t));

  const rx = 900;
  const eeCases = ['ประเมินตนเอง', 'แนบหลักฐาน\n(PDF, รูป, URL)', 'ดูความคิดเห็นกรรมการ', 'Export ผลเป็น PDF'].map((t, i) => uc(rx, 60 + i * 72, t, 250));
  const evCases = ['ดูรายชื่อผู้ที่ต้องประเมิน', 'ให้คะแนนและความเห็น', 'ลงนาม (แนบลายเซ็น)', 'ยืนยันและส่งผล'].map((t, i) => uc(rx, 380 + i * 72, t, 250));

  const shared = [uc(300, 700, 'เข้าสู่ระบบ'), uc(585, 700, 'เปลี่ยนรหัสผ่าน'), uc(870, 700, 'แก้ไขข้อมูลส่วนตัว')];

  const assoc = (a, b, opts = {}) => edge(a, b, { straight: true, endArrow: 'none', ...opts });
  const [login, changePw, profile] = shared;

  return {
    name: '1.5 ภาพรวมระบบ (Use Case Diagram)',
    width: 1420,
    height: 1000,
    cells: [
      boundary, hr, ee, ev, user, ...hrCases, ...eeCases, ...evCases, ...shared,
      ...hrCases.map((c) => assoc(hr, c, { exit: R, entry: L })),
      ...eeCases.map((c) => assoc(ee, c, { exit: L, entry: R })),
      ...evCases.map((c) => assoc(ev, c, { exit: L, entry: R })),
      ...shared.map((c) => assoc(user, c, { exit: T, entry: B })),
      // ทุกบทบาทเป็น "ผู้ใช้งาน" (generalization)
      edge(hr, user, { exit: L, entry: L, endArrow: 'hollow', points: [[60, 362], [60, 912]] }),
      edge(ee, user, { exit: R, entry: R, endArrow: 'hollow', points: [[1370, 192], [1370, 912]] }),
      edge(ev, user, { exit: R, entry: R, endArrow: 'hollow', points: [[1370, 502], [1370, 912]] }),
      // include / extend
      edge(evCases[3], evCases[2], { exit: T, entry: B, dashed: true, endArrow: 'open', label: '«include»' }),
      edge(eeCases[1], eeCases[0], { exit: T, entry: B, dashed: true, endArrow: 'open', label: '«extend»' }),
      edge(changePw, login, { exit: L, entry: R, dashed: true, endArrow: 'open', label: '«extend»\nครั้งแรก' }),
    ],
  };
}

export function flowPages() {
  return [loginFlow(), hrFlow(), evaluateeFlow(), evaluatorFlow(), useCase()];
}
