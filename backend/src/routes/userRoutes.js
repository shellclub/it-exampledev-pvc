const router = require('express').Router();
const controller = require('../controllers/userController');
const { authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const asyncHandler = require('../utils/asyncHandler');
const { listUsersRules, createUserRules, updateUserRules, idRules } = require('../validators/userValidators');

// ทุก route ในไฟล์นี้ผ่าน authenticate + requirePasswordChanged มาแล้ว (ดู routes/index.js)
router.get('/', authorize('admin'), validate(listUsersRules), asyncHandler(controller.list));
router.post('/', authorize('admin'), validate(createUserRules), asyncHandler(controller.create));
router.get('/:id', validate(idRules), asyncHandler(controller.getById));
router.put('/:id', validate(updateUserRules), asyncHandler(controller.update));
router.put('/:id/reset-password', authorize('admin'), validate(idRules), asyncHandler(controller.resetPassword));
router.delete('/:id', authorize('admin'), validate(idRules), asyncHandler(controller.remove));

module.exports = router;
