const { validationResult } = require('express-validator');
const AppError = require('../utils/AppError');

/**
 * รวมกฎของ express-validator + ส่ง 400 พร้อมรายการ error ถ้าไม่ผ่าน
 * ใช้: router.post('/', validate(createUserRules), controller.create)
 */
function validate(rules) {
  return [
    ...rules,
    (req, res, next) => {
      const result = validationResult(req);
      if (result.isEmpty()) return next();
      const errors = result.array().map((e) => ({ field: e.path, location: e.location, message: e.msg }));
      return next(AppError.badRequest('ข้อมูลไม่ครบหรือไม่ถูกต้อง', errors));
    },
  ];
}

module.exports = validate;
