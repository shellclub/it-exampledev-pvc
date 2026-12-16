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
