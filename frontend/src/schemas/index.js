import * as yup from 'yup';

// กฎเดียวกับ backend (validators/common.js) — ตรวจก่อนส่งเพื่อลด request ที่ผิด
const email = yup
  .string()
  .trim()
  .required('กรุณากรอกอีเมล')
  .email('รูปแบบอีเมลไม่ถูกต้อง')
  .max(100, 'อีเมลยาวเกิน 100 ตัวอักษร');

const strongPassword = yup
  .string()
  .required('กรุณากรอกรหัสผ่าน')
  .min(8, 'รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร')
  .max(64, 'รหัสผ่านต้องไม่เกิน 64 ตัวอักษร')
  .matches(/[A-Za-z]/, 'ต้องมีตัวอักษรภาษาอังกฤษอย่างน้อย 1 ตัว')
  .matches(/\d/, 'ต้องมีตัวเลขอย่างน้อย 1 ตัว');

const optionalText = (label, max) =>
  yup.string().trim().nullable().max(max, `${label}ยาวเกิน ${max} ตัวอักษร`);

export const loginSchema = yup.object({
  email,
  password: yup.string().required('กรุณากรอกรหัสผ่าน'),
});

export const changePasswordSchema = yup.object({
  currentPassword: yup.string().required('กรุณากรอกรหัสผ่านเดิม'),
  newPassword: strongPassword.notOneOf(
    [yup.ref('currentPassword')],
    'รหัสผ่านใหม่ต้องไม่ซ้ำรหัสเดิม'
  ),
  confirmPassword: yup
    .string()
    .required('กรุณายืนยันรหัสผ่าน')
    .oneOf([yup.ref('newPassword')], 'รหัสผ่านยืนยันไม่ตรงกัน'),
});

export const profileSchema = yup.object({
  fullName: yup
    .string()
    .trim()
    .required('กรุณากรอกชื่อ-นามสกุล')
    .max(150, 'ยาวเกิน 150 ตัวอักษร'),
  position: optionalText('ตำแหน่ง', 100),
  department: optionalText('แผนก/หน่วยงาน', 100),
});

/** ฟอร์มผู้ใช้ของฝ่ายบุคลากร — ตอนเพิ่มใหม่ต้องกำหนดรหัสผ่านเริ่มต้น */
export const userSchema = isCreate =>
  profileSchema.shape({
    email,
    role: yup
      .string()
      .required('กรุณาเลือกบทบาท')
      .oneOf(['admin', 'evaluatee', 'evaluator']),
    password: isCreate ? strongPassword : yup.string().strip(),
  });

// ───────── เฟส 2: โครงสร้างแบบประเมิน ─────────
const dateString = label =>
  yup
    .string()
    .required(`กรุณาระบุ${label}`)
    .matches(/^\d{4}-\d{2}-\d{2}$/, `${label}ไม่ถูกต้อง`);

export const periodSchema = yup.object({
  name: yup
    .string()
    .trim()
    .required('กรุณากรอกชื่อรอบการประเมิน')
    .max(150, 'ยาวเกิน 150 ตัวอักษร'),
  startDate: dateString('วันเริ่มต้น'),
  endDate: dateString('วันสิ้นสุด').test(
    'after-start',
    'วันสิ้นสุดต้องไม่ก่อนวันเริ่มต้น',
    (value, ctx) =>
      !value || !ctx.parent.startDate || value >= ctx.parent.startDate
  ),
  isActive: yup.boolean(),
});

export const topicSchema = yup.object({
  name: yup
    .string()
    .trim()
    .required('กรุณากรอกชื่อหัวข้อ')
    .max(255, 'ยาวเกิน 255 ตัวอักษร'),
});

/** maxWeight = น้ำหนักที่ยังกำหนดได้ในรอบนี้ (ตรวจซ้ำที่ backend อีกชั้น) */
export const indicatorSchema = maxWeight =>
  yup.object({
    topicId: yup.number().required('กรุณาเลือกหัวข้อ'),
    name: yup
      .string()
      .trim()
      .required('กรุณากรอกชื่อตัวชี้วัด')
      .max(255, 'ยาวเกิน 255 ตัวอักษร'),
    description: yup.string().trim().nullable().max(2000, 'ยาวเกิน 2000 ตัวอักษร'),
    weight: yup
      .number()
      .typeError('กรุณากรอกน้ำหนักเป็นตัวเลข')
      .required('กรุณากรอกน้ำหนักคะแนน')
      .moreThan(0, 'น้ำหนักต้องมากกว่า 0')
      .max(maxWeight, `กำหนดได้ไม่เกิน ${maxWeight}`),
    evalType: yup
      .string()
      .required('กรุณาเลือกรูปแบบการประเมิน')
      .oneOf(['scale_4', 'yes_no']),
    evidenceType: yup.string().oneOf(['any', 'pdf', 'image', 'url']),
  });

export const assignmentSchema = yup.object({
  evaluateeId: yup.number().required('กรุณาเลือกผู้รับการประเมิน'),
  evaluatorId: yup.number().required('กรุณาเลือกกรรมการ'),
  committeeRole: yup
    .string()
    .required('กรุณาเลือกบทบาท')
    .oneOf(['chair', 'member']),
});

// ───────── เฟส 3: หลักฐาน ─────────
export const evidenceSchema = yup.object({
  description: yup.string().trim().max(2000, 'ยาวเกิน 2000 ตัวอักษร'),
  url: yup
    .string()
    .trim()
    .max(500, 'ยาวเกิน 500 ตัวอักษร')
    .matches(/^(https?:\/\/.+)?$/, 'ลิงก์ต้องขึ้นต้นด้วย http:// หรือ https://'),
});
