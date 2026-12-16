const { body } = require('express-validator');
const { emailField, strongPassword } = require('./common');

const loginRules = [emailField('email'), body('password').notEmpty().withMessage('กรุณากรอกรหัสผ่าน')];

const changePasswordRules = [
  body('currentPassword').notEmpty().withMessage('กรุณากรอกรหัสผ่านเดิม'),
  strongPassword('newPassword'),
];

module.exports = { loginRules, changePasswordRules };
