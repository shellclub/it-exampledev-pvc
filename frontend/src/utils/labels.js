export const ROLES = {
  admin: { label: 'ฝ่ายบุคลากร', color: 'primary', icon: 'mdi-account-tie' },
  evaluatee: {
    label: 'ผู้รับการประเมิน',
    color: 'success',
    icon: 'mdi-account-school',
  },
  evaluator: {
    label: 'กรรมการผู้ประเมิน',
    color: 'warning',
    icon: 'mdi-account-check',
  },
};

export const toOptions = map =>
  Object.entries(map).map(([value, item]) => ({ value, title: item.label }));

export const ROLE_OPTIONS = toOptions(ROLES);

export const PERIOD_STATUS = {
  open: { label: 'เปิดประเมิน', color: 'success', icon: 'mdi-lock-open-variant' },
  upcoming: { label: 'ยังไม่ถึงกำหนด', color: 'info', icon: 'mdi-clock-outline' },
  closed: { label: 'หมดเวลา', color: 'grey', icon: 'mdi-lock' },
  inactive: { label: 'ปิดระบบ', color: 'error', icon: 'mdi-cancel' },
};

export const EVAL_TYPES = {
  scale_4: {
    label: 'สเกลคะแนน 1–4',
    icon: 'mdi-numeric-4-box-outline',
    max: 4,
  },
  yes_no: { label: 'มี / ไม่มี', icon: 'mdi-checkbox-marked-outline', max: 1 },
};

// คำอธิบายระดับคะแนนตามเกณฑ์ข้อ 5.1.4
export const SCALE_LEVELS = [
  { value: 1, label: 'ปฏิบัติได้ต่ำกว่าระดับการปฏิบัติที่คาดหวังมาก' },
  { value: 2, label: 'ปฏิบัติได้ต่ำกว่าระดับการปฏิบัติที่คาดหวัง' },
  { value: 3, label: 'ปฏิบัติได้ตามระดับการปฏิบัติที่คาดหวัง' },
  { value: 4, label: 'ปฏิบัติได้สูงกว่าระดับการปฏิบัติที่คาดหวัง' },
];

export const YES_NO_LEVELS = [
  { value: 1, label: 'มี' },
  { value: 0, label: 'ไม่มี' },
];

export const EVIDENCE_TYPES = {
  any: { label: 'ไฟล์หรือลิงก์', icon: 'mdi-paperclip' },
  pdf: { label: 'ไฟล์ PDF', icon: 'mdi-file-pdf-box' },
  image: { label: 'รูปภาพ', icon: 'mdi-image' },
  url: { label: 'ลิงก์ (URL)', icon: 'mdi-link-variant' },
};

export const COMMITTEE_ROLES = {
  chair: {
    label: 'ประธานกรรมการ',
    short: 'ประธาน',
    color: 'deep-purple',
    icon: 'mdi-star',
  },
  member: {
    label: 'กรรมการร่วม',
    short: 'กรรมการ',
    color: 'blue-grey',
    icon: 'mdi-account',
  },
};

export const ASSIGNMENT_STATUS = {
  pending: { label: 'ยังไม่ได้ประเมิน', color: 'grey', icon: 'mdi-clock-outline' },
  draft: {
    label: 'บันทึกร่างคะแนน',
    color: 'warning',
    icon: 'mdi-content-save-edit',
  },
  submitted: {
    label: 'ยืนยันผลแล้ว',
    color: 'success',
    icon: 'mdi-check-decagram',
  },
};

/** แปลงคะแนนเป็นข้อความ เช่น 3 → "3", yes_no: 1 → "มี" */
export function scoreText(score, evalType) {
  if (score === null || score === undefined) return '-';
  if (evalType === 'yes_no') return score ? 'มี' : 'ไม่มี';
  return String(score);
}

// สถานะรายตัวชี้วัดของผู้รับการประเมิน (เกณฑ์ 5.2.7)
export const INDICATOR_STATUS = {
  complete: { label: 'ครบถ้วน', color: 'success', icon: 'mdi-check-circle' },
  partial: { label: 'ยังไม่ครบ', color: 'warning', icon: 'mdi-progress-alert' },
  empty: { label: 'ยังไม่บันทึก', color: 'grey', icon: 'mdi-circle-outline' },
};

/** ชนิดไฟล์ที่เลือกได้ตาม "หลักฐานที่ใช้แนบ" ของตัวชี้วัด */
export const EVIDENCE_ACCEPT = {
  any: '.pdf,.jpg,.jpeg,.png,.webp',
  pdf: '.pdf',
  image: '.jpg,.jpeg,.png,.webp',
  url: '',
};
