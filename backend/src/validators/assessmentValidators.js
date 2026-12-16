const { body, param, query } = require('express-validator');
const { idParam } = require('./common');

/** คะแนน: null (ล้างคะแนน) หรือจำนวนเต็ม 0–4 — ช่วงที่ถูกต้องตามรูปแบบตัวชี้วัดตรวจใน service */
const scoreValue = (chain) =>
  chain.custom((v) => v === null || (Number.isInteger(v) && v >= 0 && v <= 4)).withMessage('คะแนนต้องเป็นจำนวนเต็ม 0–4 หรือ null');

const urlField = body('url')
  .optional({ values: 'falsy' })
  .trim()
  .isURL({ protocols: ['http', 'https'], require_protocol: true })
  .withMessage('ลิงก์ต้องขึ้นต้นด้วย http:// หรือ https://')
  .isLength({ max: 500 })
  .withMessage('ลิงก์ยาวเกิน 500 ตัวอักษร');

const descriptionField = body('description')
  .optional({ values: 'falsy' })
  .isString()
  .trim()
  .isLength({ max: 2000 })
  .withMessage('รายละเอียดยาวเกิน 2000 ตัวอักษร');

const periodQuery = query('periodId').optional().isInt({ min: 1 }).withMessage('periodId ต้องเป็นตัวเลข');

module.exports = {
  periodQueryRules: [periodQuery],

  // ───── ผู้รับการประเมิน ─────
  selfScoreRules: [
    param('indicatorId').isInt({ min: 1 }).withMessage('indicatorId ไม่ถูกต้อง'),
    scoreValue(body('score').exists().withMessage('กรุณาระบุคะแนน').bail()),
  ],
  createEvidenceRules: [param('indicatorId').isInt({ min: 1 }).withMessage('indicatorId ไม่ถูกต้อง'), descriptionField, urlField],
  updateEvidenceRules: [idParam('id'), descriptionField, urlField],
  idRules: [idParam('id')],

  // ───── กรรมการ ─────
  saveScoresRules: [
    idParam('id'),
    body('scores').optional().isArray({ max: 500 }).withMessage('scores ต้องเป็น array'),
    body('scores.*.indicatorId').isInt({ min: 1 }).withMessage('indicatorId ไม่ถูกต้อง').toInt(),
    scoreValue(body('scores.*.score').exists().withMessage('กรุณาระบุคะแนน').bail()),
    body('scores.*.comment').optional({ values: 'null' }).isString().trim().isLength({ max: 1000 }).withMessage('ความเห็นยาวเกิน 1000 ตัวอักษร'),
    body('overallComment').optional({ values: 'null' }).isString().trim().isLength({ max: 3000 }).withMessage('ความเห็นสรุปยาวเกิน 3000 ตัวอักษร'),
  ],
};
