const router = require('express').Router();
const controller = require('../controllers/assignmentController');
const { authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const asyncHandler = require('../utils/asyncHandler');
const v = require('../validators/evaluationValidators');

// มอบหมายกรรมการ — เฉพาะฝ่ายบุคลากร
router.use(authorize('admin'));
router.get('/', validate(v.listAssignmentRules), asyncHandler(controller.list));
router.post('/', validate(v.createAssignmentRules), asyncHandler(controller.create));
router.put('/:id', validate(v.updateAssignmentRules), asyncHandler(controller.updateRole));
router.delete('/:id', validate(v.idRules), asyncHandler(controller.remove));

module.exports = router;
