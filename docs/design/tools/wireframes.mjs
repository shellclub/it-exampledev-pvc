/** ส่วนที่ 3: การออกแบบหน้าจอ (Template Layout) 5 หน้าจอ — ตรงกับหน้าจอที่พัฒนาจริงใน frontend */
import { node } from './lib.mjs';

const INK = '#333333';
const MUTED = '#777777';
const LINE = '#9e9e9e';
const SOFT = '#f5f5f5';
const PRIMARY = '#1E5AA8';
const FX = 20; // กรอบหน้าจอ
const FY = 50;
const FW = 1280;
const FH = 800;

// ───────── primitive ─────────
const rect = (x, y, w, h, text = '', s = {}) => node('process', x, y, w, h, text, { fill: '#ffffff', stroke: LINE, fontColor: INK, ...s });
const txt = (x, y, w, h, text, s = {}) => node('text', x, y, w, h, text, { fontColor: INK, align: 'left', ...s });
const btn = (x, y, w, text, primary = true, s = {}) =>
  rect(x, y, w, 36, text, primary ? { fill: PRIMARY, stroke: PRIMARY, fontColor: '#ffffff', bold: true, radius: 6, ...s } : { radius: 6, ...s });
const chip = (x, y, w, text, fill = '#e8eef7', fontColor = PRIMARY) => rect(x, y, w, 24, text, { fill, stroke: fill, fontColor, radius: 12, fontSize: 12 });
const input = (x, y, w, label, value = '', h = 40) => [
  txt(x, y, w, 18, label, { fontSize: 12, fontColor: MUTED }),
  rect(x, y + 20, w, h, value, { align: 'left', fontColor: value ? INK : '#aaaaaa', radius: 4 }),
];
const progress = (x, y, w, pct, color = PRIMARY) => [
  rect(x, y, w, 10, '', { fill: '#e3e8ef', stroke: '#e3e8ef', radius: 5 }),
  rect(x, y, Math.max(10, (w * pct) / 100), 10, '', { fill: color, stroke: color, radius: 5 }),
];
const badge = (x, y, n) => node('ellipse', x, y, 24, 24, String(n), { fill: '#e53935', stroke: '#e53935', fontColor: '#ffffff', bold: true, fontSize: 12 });
const note = (x, y, w, h, text) => rect(x, y, w, h, text, { fill: '#fff8c4', stroke: '#e0c94a', align: 'left', valign: 'top', fontSize: 12 });

function table(x, y, cols, headers, rows, rowH = 34) {
  const cells = [];
  const w = cols.reduce((s, c) => s + c, 0);
  cells.push(rect(x, y, w, rowH, '', { fill: SOFT }));
  let cx = x;
  headers.forEach((h, i) => {
    cells.push(txt(cx, y, cols[i], rowH, h, { bold: true, fontSize: 12 }));
    cx += cols[i];
  });
  rows.forEach((row, r) => {
    const ry = y + rowH * (r + 1);
    cells.push(rect(x, ry, w, rowH, ''));
    let rx = x;
    row.forEach((v, i) => {
      cells.push(txt(rx, ry, cols[i], rowH, v, { fontSize: 12 }));
      rx += cols[i];
    });
  });
  return cells;
}

function browser(urlPath) {
  return [
    rect(FX, FY, FW, FH, '', { stroke: '#666666', strokeWidth: 2 }),
    rect(FX, FY, FW, 36, '', { fill: '#e9e9e9', stroke: '#666666' }),
    node('ellipse', FX + 14, FY + 12, 12, 12, '', { fill: '#ff5f57', stroke: '#ff5f57' }),
    node('ellipse', FX + 32, FY + 12, 12, 12, '', { fill: '#febc2e', stroke: '#febc2e' }),
    node('ellipse', FX + 50, FY + 12, 12, 12, '', { fill: '#28c840', stroke: '#28c840' }),
    rect(FX + 80, FY + 7, 560, 22, `http://172.16.3.10:8080${urlPath}`, { align: 'left', fontSize: 12, fontColor: MUTED, radius: 11, fill: '#ffffff' }),
  ];
}

const MENU = {
  admin: ['ภาพรวม', 'รอบและตัวชี้วัด', 'มอบหมายกรรมการ', 'ติดตามและรายงานผล', 'รายงานสรุปผล', 'ตรวจสอบข้อมูล', 'สำรอง/กู้คืนข้อมูล', 'จัดการผู้ใช้งาน', 'ข้อมูลส่วนตัว'],
  evaluatee: ['ภาพรวม', 'ประเมินตนเอง', 'รายงานของฉัน', 'ข้อมูลส่วนตัว'],
  evaluator: ['ภาพรวม', 'ประเมินผู้รับการประเมิน', 'ข้อมูลส่วนตัว'],
};
const ROLE_LABEL = { admin: 'ฝ่ายบุคลากร', evaluatee: 'ผู้รับการประเมิน', evaluator: 'กรรมการผู้ประเมิน' };

/** โครงหน้าหลัง login: แถบเมนูซ้าย + แถบบน */
function shell(role, active, title, user, urlPath) {
  const top = FY + 36;
  const cells = [...browser(urlPath)];
  cells.push(rect(FX, top, 240, FH - 36, '', { fill: '#fafafa' }));
  cells.push(node('ellipse', FX + 16, top + 16, 36, 36, 'ป', { fill: PRIMARY, stroke: PRIMARY, fontColor: '#ffffff', bold: true }));
  cells.push(txt(FX + 60, top + 12, 170, 22, 'ระบบประเมินบุคลากร', { bold: true, fontSize: 13 }));
  cells.push(txt(FX + 60, top + 32, 170, 20, ROLE_LABEL[role], { fontSize: 12, fontColor: MUTED }));
  MENU[role].forEach((m, i) => {
    const y = top + 74 + i * 42;
    const on = m === active;
    cells.push(rect(FX + 10, y, 220, 36, `▪  ${m}`, on ? { fill: '#e3ecf9', stroke: '#e3ecf9', fontColor: PRIMARY, bold: true, align: 'left', radius: 6 } : { fill: '#fafafa', stroke: '#fafafa', align: 'left', radius: 6 }));
  });
  cells.push(rect(FX + 240, top, FW - 240, 56, '', { fill: '#ffffff' }));
  cells.push(txt(FX + 260, top, 500, 56, title, { fontSize: 16, bold: true }));
  cells.push(node('ellipse', FX + FW - 240, top + 12, 32, 32, '', { fill: '#dddddd', stroke: '#bbbbbb' }));
  cells.push(txt(FX + FW - 200, top, 190, 56, `${user}  ▾`, { fontSize: 13 }));
  return cells;
}

const CX = FX + 260; // ซ้ายของพื้นที่เนื้อหา
const CY = FY + 36 + 56 + 20; // บนของพื้นที่เนื้อหา
const CW = FW - 280; // กว้างพื้นที่เนื้อหา

// ───────────────────────── 3.1 Login ─────────────────────────
function loginScreen() {
  const top = FY + 36;
  const card = { x: FX + FW / 2 - 210, y: top + 100, w: 420, h: 540 };
  return {
    name: '3.1 หน้าจอเข้าสู่ระบบ (Login)',
    width: 1320,
    height: 870,
    cells: [
      txt(FX, 10, 900, 30, '3.1 Template Layout — หน้าจอเข้าสู่ระบบ (Login Screen)', { fontSize: 18, bold: true }),
      ...browser('/login'),
      rect(FX, top, FW / 2, FH - 36, '', { fill: PRIMARY, stroke: PRIMARY }),
      rect(FX + FW / 2, top, FW / 2, FH - 36, '', { fill: '#e8eef7', stroke: '#e8eef7' }),
      rect(card.x, card.y, card.w, card.h, '', { radius: 12, strokeWidth: 1 }),
      node('ellipse', card.x + 178, card.y + 30, 64, 64, 'โลโก้', { fill: PRIMARY, stroke: PRIMARY, fontColor: '#ffffff', fontSize: 12 }),
      txt(card.x, card.y + 104, card.w, 30, 'ระบบประเมินบุคลากร', { align: 'center', fontSize: 20, bold: true }),
      txt(card.x, card.y + 134, card.w, 22, 'กรุณาเข้าสู่ระบบด้วยอีเมลและรหัสผ่าน', { align: 'center', fontColor: MUTED }),
      rect(card.x + 30, card.y + 170, 360, 34, '⚠ อีเมลหรือรหัสผ่านไม่ถูกต้อง', { fill: '#fdecea', stroke: '#f5c6c2', fontColor: '#b3261e', radius: 4, fontSize: 12 }),
      ...input(card.x + 30, card.y + 218, 360, 'อีเมล', 'admin@hr.local'),
      ...input(card.x + 30, card.y + 290, 360, 'รหัสผ่าน', '••••••••                                       👁'),
      txt(card.x + 30, card.y + 352, 360, 18, 'กรุณากรอกรหัสผ่าน', { fontSize: 11, fontColor: '#b3261e' }),
      btn(card.x + 30, card.y + 382, 360, 'เข้าสู่ระบบ'),
      txt(card.x, card.y + 432, card.w, 22, 'ลืมรหัสผ่าน? ติดต่อฝ่ายบุคลากร', { align: 'center', fontSize: 12, fontColor: PRIMARY }),
      rect(card.x + 30, card.y + 470, 360, 44, '▸ บัญชีทดสอบ (เฉพาะโหมดพัฒนา)', { fill: SOFT, align: 'left', fontSize: 12, radius: 4 }),
      badge(card.x + card.w + 6, card.y + 170, 1),
      badge(card.x + card.w + 6, card.y + 240, 2),
      badge(card.x + card.w + 6, card.y + 382, 3),
      note(FX + FW / 2 + 260, top + 120, 340, 170,
        '**คำอธิบาย**\n' +
        '① ข้อความจาก API เมื่อ login ไม่สำเร็จ (401)\n' +
        '    ใช้ข้อความเดียวกันทั้งไม่พบอีเมล/รหัสผิด\n' +
        '② ตรวจข้อมูลก่อนส่ง: ห้ามว่าง, รูปแบบอีเมล\n' +
        '    แสดงข้อความใต้ช่องที่ผิด (vee-validate + yup)\n' +
        '③ ปุ่มแสดงสถานะกำลังโหลดระหว่างรอ API\n\n' +
        'สำเร็จ → เก็บ JWT แล้วพาไปหน้าตามบทบาท\n' +
        'เข้าใช้ครั้งแรก → หน้าเปลี่ยนรหัสผ่าน'),
    ],
  };
}

// ───────────────────────── 3.2 Dashboard ─────────────────────────
function dashboardScreen() {
  const cells = shell('admin', 'ภาพรวม', 'ภาพรวม', 'ผู้ดูแลฝ่ายบุคลากร', '/');
  const y0 = CY;
  cells.push(rect(CX, y0, 400, 40, 'รอบการประเมิน: ภาคเรียนที่ 2/2569   ▾', { align: 'left', radius: 4 }));
  cells.push(chip(CX + CW - 380, y0 + 8, 200, '⚠ ข้อควรตรวจสอบ 1 รายการ', '#fff3e0', '#b26a00'));
  cells.push(rect(CX + CW - 160, y0 + 2, 150, 36, '⟳ รีเฟรช', { radius: 6 }));

  // hero + KPI
  const y1 = y0 + 56;
  cells.push(rect(CX, y1, 320, 130, '', { radius: 8 }));
  cells.push(txt(CX + 10, y1 + 8, 300, 22, 'คะแนนเฉลี่ยผลการประเมิน', { fontSize: 12, fontColor: MUTED }));
  cells.push(txt(CX + 10, y1 + 34, 300, 60, '67.5%', { fontSize: 44, bold: true }));
  cells.push(txt(CX + 10, y1 + 98, 300, 22, 'จากผู้ที่มีผลแล้ว 1/2 คน', { fontSize: 12, fontColor: MUTED }));
  const kpi = [
    ['ผู้รับการประเมิน', '2', 'กรรมการ 2 คน'],
    ['ตัวชี้วัด', '4', '2 หัวข้อ • น้ำหนัก 100'],
    ['ประเมินตนเองเฉลี่ย', '37.5%', 'ครบแล้ว 0 คน'],
    ['กรรมการยืนยันผล', '1/3', 'ร่าง 1 • ยังไม่ประเมิน 1'],
  ];
  const kw = (CW - 340 - 3 * 12) / 4;
  kpi.forEach(([label, value, sub], i) => {
    const x = CX + 340 + i * (kw + 12);
    cells.push(rect(x, y1, kw, 130, '', { radius: 8 }));
    cells.push(txt(x + 10, y1 + 10, kw - 20, 20, label, { fontSize: 12, fontColor: MUTED }));
    cells.push(txt(x + 10, y1 + 40, kw - 20, 40, value, { fontSize: 26, bold: true }));
    cells.push(txt(x + 10, y1 + 92, kw - 20, 20, sub, { fontSize: 11, fontColor: MUTED }));
  });

  // กราฟ 2 x 2
  const y2 = y1 + 146;
  const gw = (CW - 16) / 2;
  const charts = [
    ['สถานะการประเมินของกรรมการ', 'seg'],
    ['การกระจายระดับผลการประเมิน', 'bars'],
    ['คะแนนเฉลี่ยรายหัวข้อ (%)', 'bars2'],
    ['ความคืบหน้าการประเมินตนเองรายแผนก', 'meters'],
  ];
  charts.forEach(([title, kind], i) => {
    const x = CX + (i % 2) * (gw + 16);
    const y = y2 + Math.floor(i / 2) * 170;
    cells.push(rect(x, y, gw, 156, '', { radius: 8 }));
    cells.push(txt(x + 12, y + 8, gw - 120, 24, title, { bold: true }));
    cells.push(rect(x + gw - 84, y + 10, 72, 26, '▮ กราฟ | ▦ ตาราง', { fontSize: 10, radius: 4 }));
    if (kind === 'seg') {
      cells.push(rect(x + 16, y + 56, (gw - 40) / 3, 28, '1', { fill: '#0ca30c', stroke: '#0ca30c', fontColor: '#ffffff', radius: 4, align: 'left' }));
      cells.push(rect(x + 20 + (gw - 40) / 3, y + 56, (gw - 40) / 3, 28, '1', { fill: '#fab219', stroke: '#fab219', radius: 4, align: 'left' }));
      cells.push(rect(x + 24 + (2 * (gw - 40)) / 3, y + 56, (gw - 40) / 3, 28, '1', { fill: '#c3c2b7', stroke: '#c3c2b7', radius: 4, align: 'left' }));
      cells.push(txt(x + 16, y + 96, gw - 32, 22, '■ ยืนยันผลแล้ว 1    ■ บันทึกร่าง 1    ■ ยังไม่ได้ประเมิน 1', { fontSize: 12, fontColor: MUTED }));
    } else {
      const labels = kind === 'bars' ? ['ดีเยี่ยม', 'พอใช้', 'รอผล'] : kind === 'bars2' ? ['ด้านการสอน', 'ด้านพัฒนาตนเอง'] : ['แผนก IT', 'แผนกคอมพิวเตอร์ธุรกิจ'];
      const values = kind === 'bars' ? [0, 60, 60] : kind === 'bars2' ? [87, 37] : [75, 5];
      labels.forEach((l, j) => {
        const by = y + 48 + j * 32;
        cells.push(txt(x + 12, by, 150, 24, l, { fontSize: 12, fontColor: MUTED }));
        if (kind === 'meters') {
          cells.push(...progress(x + 170, by + 7, gw - 260, values[j]));
        } else if (values[j] > 0) {
          cells.push(rect(x + 170, by + 2, ((gw - 260) * values[j]) / 100, 20, '', { fill: PRIMARY, stroke: PRIMARY, radius: 4 }));
        }
        cells.push(txt(x + gw - 80, by, 70, 24, kind === 'bars' ? `${j === 0 ? 0 : 1} คน` : `${values[j]}%`, { fontSize: 12, bold: true }));
      });
    }
  });
  cells.push(badge(CX + 300, y1 - 10, 1));
  cells.push(badge(CX + gw - 40, y2 - 10, 2));
  cells.push(note(CX + CW - 300, y2 + 346, 300, 64, '① Hero + KPI คลิกไปหน้ารายละเอียดได้\n② ทุกกราฟมี tooltip และสลับเป็นตารางได้'));
  return { name: '3.2 หน้าจอหลัก (Dashboard)', width: 1320, height: 870, cells: [txt(FX, 10, 900, 30, '3.2 Template Layout — หน้าจอหลักของระบบ (Dashboard / Overview) — ฝ่ายบุคลากร', { fontSize: 18, bold: true }), ...cells] };
}

// ───────────────────────── 3.3 งานบุคลากร ─────────────────────────
function hrScreen() {
  const cells = shell('admin', 'รอบและตัวชี้วัด', 'หัวข้อและตัวชี้วัด', 'ผู้ดูแลฝ่ายบุคลากร', '/admin/periods/1');
  const y0 = CY;
  cells.push(rect(CX, y0, CW, 76, '', { radius: 8 }));
  cells.push(txt(CX + 14, y0 + 8, 560, 26, 'การประเมินผลการปฏิบัติงาน ภาคเรียนที่ 2/2569', { bold: true, fontSize: 15 }));
  cells.push(chip(CX + 470, y0 + 10, 100, 'เปิดประเมิน', '#e6f4ea', '#1e7e34'));
  cells.push(txt(CX + 14, y0 + 40, 500, 24, '📅 1 พฤศจิกายน 2569 – 31 มีนาคม 2570', { fontSize: 12, fontColor: MUTED }));
  cells.push(txt(CX + CW - 300, y0 + 14, 280, 20, 'น้ำหนักคะแนนรวม            100 / 100', { fontSize: 12 }));
  cells.push(...progress(CX + CW - 300, y0 + 44, 280, 100, '#2e7d32'));

  const y1 = y0 + 92;
  cells.push(txt(CX, y1, 300, 36, 'หัวข้อการประเมิน (2)', { bold: true }));
  const listW = 600;
  cells.push(btn(CX + listW - 300, y1, 130, '+ เพิ่มหัวข้อ', false));
  cells.push(btn(CX + listW - 160, y1, 160, '+ เพิ่มตัวชี้วัด'));

  const y2 = y1 + 48;
  cells.push(rect(CX, y2, listW, 44, '①  ด้านการจัดการเรียนการสอน                      2 ตัวชี้วัด   น้ำหนัก 60   ▴', { fill: SOFT, align: 'left', bold: true, radius: 6 }));
  cells.push(...table(CX + 10, y2 + 54, [40, 260, 70, 130, 80], ['#', 'ตัวชี้วัด', 'น้ำหนัก', 'รูปแบบ', ''], [
    ['1.1', 'การจัดทำแผนการจัดการเรียนรู้', '30', 'สเกล 1–4', '✎  🗑'],
    ['1.2', 'การใช้สื่อและเทคโนโลยีในการสอน', '30', 'สเกล 1–4', '✎  🗑'],
  ]));
  cells.push(rect(CX, y2 + 170, listW, 44, '②  ด้านการพัฒนาตนเองและวิชาชีพ                   2 ตัวชี้วัด   น้ำหนัก 40   ▾', { fill: SOFT, align: 'left', bold: true, radius: 6 }));
  cells.push(btn(CX, y2 + 230, 190, 'มอบหมายกรรมการ →', false));
  cells.push(btn(CX + 200, y2 + 230, 190, 'ติดตามและรายงานผล →', false));

  // dialog เพิ่มตัวชี้วัด
  const dx = CX + listW + 20;
  const dw = CW - listW - 20;
  const dy = y1 - 10;
  cells.push(rect(dx, dy, dw, 560, '', { radius: 10, strokeWidth: 2, stroke: '#666666' }));
  cells.push(txt(dx + 16, dy + 10, dw - 32, 28, '◎ เพิ่มตัวชี้วัด', { bold: true, fontSize: 15 }));
  cells.push(...input(dx + 16, dy + 46, dw - 32, 'หัวข้อการประเมิน *', 'ด้านการจัดการเรียนการสอน   ▾'));
  cells.push(...input(dx + 16, dy + 110, dw - 32, 'ชื่อตัวชี้วัด *', ''));
  cells.push(...input(dx + 16, dy + 174, dw - 32, 'รายละเอียด / เกณฑ์การพิจารณา', '', 52));
  cells.push(...input(dx + 16, dy + 250, (dw - 44) / 2, 'น้ำหนักคะแนน * (เหลือ ≤ 0)', ''));
  cells.push(...input(dx + 28 + (dw - 44) / 2, dy + 250, (dw - 44) / 2, 'หลักฐานที่ใช้แนบ', 'ไฟล์ PDF   ▾'));
  cells.push(txt(dx + 16, dy + 316, dw - 32, 20, 'รูปแบบการประเมิน *     ◉ สเกลคะแนน 1–4     ○ มี / ไม่มี', { fontSize: 12 }));
  const levels = ['ต่ำกว่าระดับที่คาดหวังมาก', 'ต่ำกว่าระดับที่คาดหวัง', 'ตามระดับที่คาดหวัง', 'สูงกว่าระดับที่คาดหวัง'];
  cells.push(rect(dx + 16, dy + 342, dw - 32, 150, '', { fill: '#fafafa' }));
  levels.forEach((l, i) => cells.push(txt(dx + 26, dy + 350 + i * 34, dw - 52, 28, `[ระดับ ${i + 1}]  ปฏิบัติได้${l}`, { fontSize: 12 })));
  cells.push(btn(dx + dw - 236, dy + 510, 100, 'ยกเลิก', false));
  cells.push(btn(dx + dw - 124, dy + 510, 108, 'บันทึก'));
  cells.push(badge(dx + dw - 40, dy + 248, 1));
  cells.push(badge(dx + dw - 40, dy + 314, 2));
  cells.push(note(CX, y2 + 290, listW, 120,
    '**ส่วนงานบุคลากรอื่น ๆ ใช้โครงเดียวกัน (การ์ด + ตาราง + dialog ฟอร์ม):**\n' +
    'จัดการผู้ใช้ (เพิ่ม/แก้ไข/รีเซ็ตรหัสผ่าน) • มอบหมายกรรมการ (ชิปประธาน/กรรมการร่วม)\n' +
    'ติดตามสถานะ (แถบร้อยละ + ชิปสถานะกรรมการ) • รายงานรายบุคคล (พิมพ์ PDF)\n\n' +
    '① น้ำหนักรวมของรอบต้องไม่เกิน 100   ② แสดงคำอธิบายระดับ 1–4 ตามเกณฑ์'));
  return { name: '3.3 หน้าจองานบุคลากร', width: 1320, height: 870, cells: [txt(FX, 10, 900, 30, '3.3 Template Layout — หน้าจองานบุคลากร (จัดการหัวข้อและตัวชี้วัด)', { fontSize: 18, bold: true }), ...cells] };
}

// ───────────────────────── 3.4 ผู้รับการประเมิน ─────────────────────────
function evaluateeScreen() {
  const cells = shell('evaluatee', 'ประเมินตนเอง', 'ประเมินตนเอง', 'สมชาย ใจดี', '/my-evaluation');
  const y0 = CY;
  cells.push(rect(CX, y0, 400, 40, 'รอบการประเมิน: ภาคเรียนที่ 2/2569   ▾', { align: 'left', radius: 4 }));
  cells.push(btn(CX + CW - 260, y0 + 2, 260, '▣ รายงานของฉัน / Export PDF', false));

  const y1 = y0 + 54;
  cells.push(rect(CX, y1, 640, 96, '', { radius: 8 }));
  cells.push(txt(CX + 14, y1 + 8, 400, 22, 'ความคืบหน้าการประเมินตนเอง', { fontSize: 13 }));
  cells.push(txt(CX + 540, y1 + 6, 90, 26, '75%', { fontSize: 18, bold: true, align: 'right' }));
  cells.push(...progress(CX + 14, y1 + 40, 612, 75));
  cells.push(txt(CX + 14, y1 + 60, 612, 24, '★ ให้คะแนนแล้ว 3/4     ✔ ครบถ้วน 3     📎 หลักฐาน 4 รายการ', { fontSize: 12, fontColor: MUTED }));
  cells.push(rect(CX + 656, y1, CW - 656, 96, '', { radius: 8 }));
  cells.push(txt(CX + 656, y1 + 8, CW - 656, 20, 'คะแนนประเมินตนเอง (ถ่วงน้ำหนัก)', { fontSize: 12, align: 'center', fontColor: MUTED }));
  cells.push(txt(CX + 656, y1 + 30, CW - 656, 40, '67.5', { fontSize: 30, bold: true, align: 'center', fontColor: PRIMARY }));
  cells.push(txt(CX + 656, y1 + 68, CW - 656, 20, 'จาก 100 คะแนน', { fontSize: 12, align: 'center', fontColor: MUTED }));

  const y2 = y1 + 110;
  cells.push(rect(CX, y2, CW, 64, '', { radius: 8 }));
  cells.push(txt(CX + 14, y2 + 4, 300, 24, '👥 คณะกรรมการผู้ประเมิน', { bold: true, fontSize: 13 }));
  cells.push(txt(CX + 14, y2 + 30, 470, 28, 'ประเสริฐ มั่นคง (ประธาน)  ✔ ยืนยันผลแล้ว — "ปฏิบัติงานได้ดี ..."', { fontSize: 12 }));
  cells.push(txt(CX + 500, y2 + 30, 460, 28, 'วิไลวรรณ ศรีสุข (กรรมการ)  ⏸ บันทึกร่าง — ความเห็นแสดงเมื่อยืนยันผล', { fontSize: 12, fontColor: MUTED }));

  const y3 = y2 + 80;
  cells.push(txt(CX, y3, 600, 26, '1. ด้านการจัดการเรียนการสอน', { bold: true, fontSize: 14 }));
  const iy = y3 + 32;
  cells.push(rect(CX, iy, CW, 326, '', { radius: 8 }));
  cells.push(txt(CX + 14, iy + 8, 700, 24, '1.1 การจัดทำแผนการจัดการเรียนรู้', { bold: true, fontSize: 14 }));
  cells.push(txt(CX + 14, iy + 32, 700, 20, 'น้ำหนัก 30 • สเกลคะแนน 1–4 • หลักฐาน: ไฟล์ PDF', { fontSize: 12, fontColor: MUTED }));
  cells.push(chip(CX + CW - 120, iy + 10, 104, '✔ ครบถ้วน', '#e6f4ea', '#1e7e34'));
  cells.push(txt(CX + 14, iy + 60, 400, 20, 'คะแนนประเมินตนเอง   (บันทึกทันทีเมื่อเลือก)', { fontSize: 12, bold: true }));
  const ow = (CW - 28 - 3 * 10) / 4;
  ['ต่ำกว่าที่คาดหวังมาก', 'ต่ำกว่าที่คาดหวัง', 'ตามที่คาดหวัง', 'สูงกว่าที่คาดหวัง'].forEach((l, i) => {
    const sel = i === 3;
    cells.push(rect(CX + 14 + i * (ow + 10), iy + 86, ow, 48, `(${i + 1})  ${l}`, sel ? { fill: PRIMARY, stroke: PRIMARY, fontColor: '#ffffff', radius: 6, fontSize: 12, align: 'left' } : { radius: 6, fontSize: 12, align: 'left' }));
  });
  cells.push(rect(CX + 14, iy + 148, CW - 28, 1, '', { fill: '#e0e0e0', stroke: '#e0e0e0' }));
  cells.push(txt(CX + 14, iy + 156, 400, 24, 'รายละเอียด / หลักฐานประกอบ (2)', { fontSize: 12, bold: true }));
  cells.push(btn(CX + CW - 104, iy + 154, 90, '+ เพิ่ม', false));
  cells.push(txt(CX + 14, iy + 190, CW - 140, 26, '[PDF]  1. แผนการจัดการเรียนรู้รายวิชาการเขียนโปรแกรมเว็บ   ⤓ lesson-plan-web.pdf', { fontSize: 12 }));
  cells.push(txt(CX + CW - 120, iy + 190, 100, 26, '✎   🗑', { fontSize: 12, align: 'right' }));
  cells.push(txt(CX + 14, iy + 222, CW - 140, 26, '[URL]  2. แผนการจัดการเรียนรู้รายวิชาฐานข้อมูล   ↗ https://example.com/lesson-plan-db', { fontSize: 12 }));
  cells.push(txt(CX + CW - 120, iy + 222, 100, 26, '✎   🗑', { fontSize: 12, align: 'right' }));
  cells.push(rect(CX + 14, iy + 262, CW - 28, 1, '', { fill: '#e0e0e0', stroke: '#e0e0e0' }));
  cells.push(txt(CX + 14, iy + 272, CW - 28, 40, '💬 ประเสริฐ มั่นคง: แผนครบถ้วนทุกรายวิชา   (ความเห็นรายตัวชี้วัดจากกรรมการที่ยืนยันผลแล้ว)', { fontSize: 12, fontColor: MUTED }));
  cells.push(badge(CX + 624, y1 - 10, 1));
  cells.push(badge(CX + 4 + 3 * (ow + 10) + ow - 16, iy + 76, 2));
  cells.push(badge(CX + CW - 116, iy + 144, 3));
  cells.push(badge(CX + CW - 24, y0 - 6, 4));
  return {
    name: '3.4 หน้าจอผู้รับการประเมิน',
    width: 1320,
    height: 870,
    cells: [
      txt(FX, 10, 1200, 30, '3.4 Template Layout — หน้าจอผู้รับการประเมิน   (① ความคืบหน้า  ② ให้คะแนนตนเอง  ③ แนบหลักฐานได้หลายรายการ  ④ Export PDF)', { fontSize: 17, bold: true }),
      ...cells,
    ],
  };
}

// ───────────────────────── 3.5 กรรมการผู้ประเมิน ─────────────────────────
function evaluatorScreen() {
  const cells = shell('evaluator', 'ประเมินผู้รับการประเมิน', 'ประเมินผู้รับการประเมิน', 'ประเสริฐ มั่นคง', '/evaluator/assignments/3');
  const y0 = CY;
  cells.push(rect(CX, y0, CW, 64, '', { radius: 8 }));
  cells.push(node('ellipse', CX + 14, y0 + 12, 40, 40, '', { fill: '#dddddd', stroke: '#bbbbbb' }));
  cells.push(txt(CX + 64, y0 + 6, 500, 26, 'สมหญิง รักเรียน', { bold: true, fontSize: 15 }));
  cells.push(txt(CX + 64, y0 + 32, 560, 24, 'ครู • แผนกคอมพิวเตอร์ธุรกิจ • ภาคเรียนที่ 2/2569', { fontSize: 12, fontColor: MUTED }));
  cells.push(chip(CX + CW - 290, y0 + 20, 130, '★ ประธานกรรมการ', '#ede7f6', '#5e35b1'));
  cells.push(chip(CX + CW - 150, y0 + 20, 136, '⏸ บันทึกร่างคะแนน', '#fff3e0', '#b26a00'));

  const y1 = y0 + 76;
  cells.push(rect(CX, y1, 130, 36, 'ให้คะแนน', { fill: '#e3ecf9', stroke: '#e3ecf9', fontColor: PRIMARY, bold: true }));
  cells.push(rect(CX + 130, y1, 130, 36, 'สรุปผล', { fill: '#ffffff', stroke: '#ffffff', fontColor: MUTED }));
  cells.push(rect(CX, y1 + 36, CW, 2, '', { fill: '#e0e0e0', stroke: '#e0e0e0' }));

  const leftW = 640;
  const iy = y1 + 50;
  cells.push(rect(CX, iy, leftW, 400, '', { radius: 8 }));
  cells.push(txt(CX + 14, iy + 8, 600, 24, '1.1 การจัดทำแผนการจัดการเรียนรู้', { bold: true, fontSize: 14 }));
  cells.push(txt(CX + 14, iy + 32, 600, 20, 'น้ำหนัก 30 • สเกลคะแนน 1–4', { fontSize: 12, fontColor: MUTED }));
  cells.push(rect(CX + 14, iy + 60, leftW - 28, 120, '', { fill: SOFT, stroke: SOFT, radius: 6 }));
  cells.push(txt(CX + 24, iy + 66, leftW - 48, 24, 'ผู้รับการประเมินประเมินตนเอง:   [ระดับ 3]', { fontSize: 12, bold: true }));
  cells.push(txt(CX + 24, iy + 92, leftW - 48, 22, 'รายละเอียด / หลักฐาน', { fontSize: 12, fontColor: MUTED }));
  cells.push(txt(CX + 24, iy + 116, leftW - 48, 24, '[PDF]  1. แผนการสอนวิชาสื่อดิจิทัล   ⤓ plan.pdf', { fontSize: 12 }));
  cells.push(txt(CX + 24, iy + 144, leftW - 48, 24, '[URL]  2. คลิปการสอน   ↗ https://example.com/clip', { fontSize: 12 }));
  cells.push(txt(CX + 14, iy + 192, 300, 22, 'คะแนนจากกรรมการ', { fontSize: 12, bold: true }));
  const ow = (leftW - 28 - 30) / 4;
  [1, 2, 3, 4].forEach((n, i) => {
    const sel = n === 3;
    cells.push(rect(CX + 14 + i * (ow + 10), iy + 218, ow, 44, `(${n})  ระดับ ${n}`, sel ? { fill: '#5e35b1', stroke: '#5e35b1', fontColor: '#ffffff', radius: 6, fontSize: 12 } : { radius: 6, fontSize: 12 }));
  });
  cells.push(...input(CX + 14, iy + 276, leftW - 28, 'ความเห็นต่อตัวชี้วัดนี้ (ถ้ามี)', 'แผนครบถ้วน ควรเพิ่มการวัดผลระหว่างเรียน'));
  cells.push(txt(CX + 14, iy + 346, leftW - 28, 40, '… ตัวชี้วัดถัดไป (1.2, 2.1, 2.2) แสดงต่อด้านล่างในรูปแบบเดียวกัน', { fontSize: 12, fontColor: MUTED }));

  const rx = CX + leftW + 16;
  const rw = CW - leftW - 16;
  cells.push(rect(rx, iy, rw, 168, '', { radius: 8 }));
  cells.push(txt(rx + 14, iy + 8, rw - 28, 24, '💬 ความคิดเห็นสรุปโดยภาพรวม *', { bold: true, fontSize: 13 }));
  cells.push(rect(rx + 14, iy + 40, rw - 28, 112, 'จุดเด่น สิ่งที่ควรพัฒนา ข้อเสนอแนะ', { align: 'left', valign: 'top', fontColor: '#aaaaaa', radius: 4 }));
  cells.push(rect(rx, iy + 184, rw, 216, '', { radius: 8 }));
  cells.push(txt(rx + 14, iy + 192, rw - 28, 24, '✍ ลงนามการประเมิน *', { bold: true, fontSize: 13 }));
  cells.push(txt(rx + 14, iy + 218, rw - 28, 22, '[ เซ็นบนหน้าจอ ]   อัปโหลดรูปลายเซ็น', { fontSize: 12, fontColor: PRIMARY }));
  cells.push(rect(rx + 14, iy + 246, rw - 28, 100, 'เซ็นชื่อในกรอบนี้', { dashed: true, fontColor: '#aaaaaa', radius: 6 }));
  cells.push(btn(rx + 14, iy + 354, 150, '💾 บันทึกลายเซ็น', false));

  const by = FY + FH - 56;
  cells.push(rect(CX - 20, by, FW - 240, 56, '', { fill: '#ffffff' }));
  cells.push(txt(CX, by, 400, 56, 'ให้คะแนนแล้ว 3/4   • มีการแก้ไขที่ยังไม่บันทึก', { fontSize: 12, fontColor: '#b26a00' }));
  cells.push(btn(CX + CW - 330, by + 10, 140, '💾 บันทึกร่าง', false));
  cells.push(btn(CX + CW - 180, by + 10, 180, '✔ ยืนยันและส่งผล', true, { fill: '#2e7d32', stroke: '#2e7d32' }));
  cells.push(badge(CX + leftW - 40, iy + 66, 1));
  cells.push(badge(CX + leftW - 30, iy + 208, 2));
  cells.push(badge(rx + rw - 30, iy - 8, 3));
  cells.push(badge(rx + rw - 30, iy + 176, 4));
  cells.push(badge(CX + CW - 24, by - 4, 5));
  return {
    name: '3.5 หน้าจอกรรมการผู้ประเมิน',
    width: 1320,
    height: 870,
    cells: [
      txt(FX, 10, 1280, 30, '3.5 Template Layout — หน้าจอกรรมการ   (① หลักฐาน/คะแนนตนเอง ② ให้คะแนน ③ ความเห็นสรุป ④ ลายเซ็น ⑤ บันทึกร่าง/ยืนยันส่งผล)', { fontSize: 17, bold: true }),
      ...cells,
    ],
  };
}

export function wireframePages() {
  return [loginScreen(), dashboardScreen(), hrScreen(), evaluateeScreen(), evaluatorScreen()];
}
