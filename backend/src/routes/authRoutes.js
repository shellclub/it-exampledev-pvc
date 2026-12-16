const router = require('express').Router();
const controller = require('../controllers/authController');
const { authenticate } = require('../middleware/auth');
const validate = require('../middleware/validate');
const asyncHandler = require('../utils/asyncHandler');
const { loginRules, changePasswordRules } = require('../validators/authValidators');

router.post('/login', validate(loginRules), asyncHandler(controller.login));
router.get('/me', authenticate, asyncHandler(controller.me));
router.put('/change-password', authenticate, validate(changePasswordRules), asyncHandler(controller.changePassword));

module.exports = router;
