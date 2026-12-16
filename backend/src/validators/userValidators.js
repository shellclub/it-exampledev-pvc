const { body, query } = require('express-validator');
const { ROLES, idParam, emailField, strongPassword, paginationQuery } = require('./common');

const textField = (field, label, max, { required = false } = {}) => {
  let chain = body(field);
  chain = required ? chain.exists({ values: 'falsy' }).withMessage(`กรุณากรอก${label}`).bail() : chain.optional({ values: 'null' });
  return chain.isString().trim().isLength({ max }).withMessage(`${label}ยาวเกิน ${max} ตัวอักษร`);
};

const listUsersRules = [
  query('role').optional().isIn(ROLES).withMessage(`role ต้องเป็น ${ROLES.join(', ')}`),
  query('search').optional().trim().isLength({ max: 100 }),
  ...paginationQuery,
];

const createUserRules = [
  emailField('email'),
  strongPassword('password'),
  textField('fullName', 'ชื่อ-นามสกุล', 150, { required: true }),
  textField('position', 'ตำแหน่ง', 100),
  textField('department', 'แผนก/หน่วยงาน', 100),
  body('role').isIn(ROLES).withMessage(`บทบาทต้องเป็น ${ROLES.join(', ')}`),
];

const updateUserRules = [
  idParam('id'),
  emailField('email', { optional: true }),
  body('fullName').optional().isString().trim().notEmpty().withMessage('ชื่อ-นามสกุลห้ามว่าง').isLength({ max: 150 }),
  textField('position', 'ตำแหน่ง', 100),
  textField('department', 'แผนก/หน่วยงาน', 100),
  body('role').optional().isIn(ROLES).withMessage(`บทบาทต้องเป็น ${ROLES.join(', ')}`),
];

module.exports = { listUsersRules, createUserRules, updateUserRules, idRules: [idParam('id')] };
