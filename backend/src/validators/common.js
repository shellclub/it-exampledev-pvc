const { body, param, query } = require('express-validator');

const ROLES = ['admin', 'evaluatee', 'evaluator'];

const idParam = (name = 'id') => param(name).isInt({ min: 1 }).withMessage(`${name} ต้องเป็นตัวเลขจำนวนเต็มบวก`).toInt();

const emailField = (field = 'email', { optional = false } = {}) => {
  let chain = body(field);
  if (optional) chain = chain.optional();
  return chain
    .trim()
    .notEmpty()
    .withMessage('กรุณากรอกอีเมล')
    .bail()
    .isEmail()
    .withMessage('รูปแบบอีเมลไม่ถูกต้อง')
    .bail()
    .isLength({ max: 100 })
    .withMessage('อีเมลยาวเกิน 100 ตัวอักษร')
    .toLowerCase();
};

// รหัสผ่าน: อย่างน้อย 8 ตัว มีทั้งตัวอักษรและตัวเลข
const strongPassword = (field) =>
  body(field)
    .isString()
    .withMessage('กรุณากรอกรหัสผ่าน')
    .bail()
    .isLength({ min: 8, max: 64 })
    .withMessage('รหัสผ่านต้องมี 8–64 ตัวอักษร')
    .bail()
    .matches(/[A-Za-z]/)
    .withMessage('รหัสผ่านต้องมีตัวอักษรภาษาอังกฤษอย่างน้อย 1 ตัว')
    .matches(/\d/)
    .withMessage('รหัสผ่านต้องมีตัวเลขอย่างน้อย 1 ตัว');

const paginationQuery = [
  query('page').optional().isInt({ min: 1 }).withMessage('page ต้องเป็นตัวเลขตั้งแต่ 1').toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('limit ต้องอยู่ระหว่าง 1–100').toInt(),
];

module.exports = { ROLES, idParam, emailField, strongPassword, paginationQuery };
