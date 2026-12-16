const { body, query } = require('express-validator');
const { idParam } = require('./common');

const EVAL_TYPES = ['yes_no', 'scale_4'];
const EVIDENCE_TYPES = ['pdf', 'image', 'url', 'any'];
const COMMITTEE_ROLES = ['chair', 'member'];
const ASSIGNMENT_STATUS = ['pending', 'draft', 'submitted'];

/** body ฟิลด์ที่บังคับตอนสร้าง (แจ้ง requiredMsg ถ้าไม่ส่งมา) แต่ไม่บังคับตอนแก้ไข */
const field = (name, isCreate, requiredMsg) =>
  isCreate ? body(name).exists({ values: 'null' }).withMessage(requiredMsg).bail() : body(name).optional();

const dateField = (name, label, isCreate) =>
  field(name, isCreate, `กรุณาระบุ${label}`)
    .matches(/^\d{4}-\d{2}-\d{2}$/)
    .withMessage(`${label}ต้องอยู่ในรูปแบบ YYYY-MM-DD`)
    .bail()
    .isISO8601({ strict: true })
    .withMessage(`${label}ไม่ใช่วันที่ที่ถูกต้อง`);

const nameField = (label, max, isCreate) =>
  field('name', isCreate, `กรุณากรอก${label}`)
    .isString()
    .trim()
    .notEmpty()
    .withMessage(`กรุณากรอก${label}`)
    .isLength({ max })
    .withMessage(`${label}ยาวเกิน ${max} ตัวอักษร`);

const intField = (name, label, isCreate) =>
  field(name, isCreate, `กรุณาเลือก${label}`).isInt({ min: 1 }).withMessage(`${label}ไม่ถูกต้อง`).toInt();

const sortOrder = body('sortOrder').optional({ values: 'null' }).isInt({ min: 0, max: 9999 }).withMessage('ลำดับต้องเป็นตัวเลข 0–9999').toInt();

// ───────── รอบการประเมิน ─────────
const periodRules = (isCreate) => [
  nameField('ชื่อรอบการประเมิน', 150, isCreate),
  dateField('startDate', 'วันเริ่มต้น', isCreate),
  dateField('endDate', 'วันสิ้นสุด', isCreate),
  body('isActive').optional().isBoolean().withMessage('isActive ต้องเป็น true/false').toBoolean(),
];

// ───────── หัวข้อ ─────────
const topicRules = (isCreate) => [
  ...(isCreate ? [intField('periodId', 'รอบการประเมิน', true)] : []),
  nameField('ชื่อหัวข้อ', 255, isCreate),
  sortOrder,
];

// ───────── ตัวชี้วัด ─────────
const indicatorRules = (isCreate) => [
  intField('topicId', 'หัวข้อการประเมิน', isCreate),
  nameField('ชื่อตัวชี้วัด', 255, isCreate),
  body('description').optional({ values: 'null' }).isString().trim().isLength({ max: 2000 }).withMessage('รายละเอียดยาวเกิน 2000 ตัวอักษร'),
  field('weight', isCreate, 'กรุณากรอกน้ำหนักคะแนน')
    .isFloat({ gt: 0, max: 100 })
    .withMessage('น้ำหนักคะแนนต้องมากกว่า 0 และไม่เกิน 100')
    .toFloat(),
  field('evalType', isCreate, 'กรุณาเลือกรูปแบบการประเมิน')
    .isIn(EVAL_TYPES)
    .withMessage('รูปแบบการประเมินต้องเป็น yes_no หรือ scale_4'),
  body('evidenceType').optional().isIn(EVIDENCE_TYPES).withMessage(`ประเภทหลักฐานต้องเป็น ${EVIDENCE_TYPES.join(', ')}`),
  sortOrder,
];

// ───────── มอบหมายกรรมการ ─────────
const committeeRole = body('committeeRole')
  .exists({ values: 'falsy' })
  .withMessage('กรุณาเลือกบทบาทกรรมการ')
  .bail()
  .isIn(COMMITTEE_ROLES)
  .withMessage('บทบาทกรรมการต้องเป็น chair หรือ member');

const createAssignmentRules = [
  intField('periodId', 'รอบการประเมิน', true),
  intField('evaluateeId', 'ผู้รับการประเมิน', true),
  intField('evaluatorId', 'กรรมการผู้ประเมิน', true),
  committeeRole,
];

const optionalIdQuery = (name) => query(name).optional().isInt({ min: 1 }).withMessage(`${name} ต้องเป็นตัวเลข`);

const listAssignmentRules = [
  optionalIdQuery('periodId'),
  optionalIdQuery('evaluateeId'),
  optionalIdQuery('evaluatorId'),
  query('status').optional().isIn(ASSIGNMENT_STATUS).withMessage(`status ต้องเป็น ${ASSIGNMENT_STATUS.join(', ')}`),
];

module.exports = {
  createPeriodRules: periodRules(true),
  updatePeriodRules: [idParam('id'), ...periodRules(false)],
  createTopicRules: topicRules(true),
  updateTopicRules: [idParam('id'), ...topicRules(false)],
  createIndicatorRules: indicatorRules(true),
  updateIndicatorRules: [idParam('id'), ...indicatorRules(false)],
  listIndicatorRules: [optionalIdQuery('periodId'), optionalIdQuery('topicId')],
  createAssignmentRules,
  updateAssignmentRules: [idParam('id'), committeeRole],
  listAssignmentRules,
  periodQueryRules: [optionalIdQuery('periodId')],
  idRules: [idParam('id')],
};
