const router = require('express').Router();
const controller = require('../controllers/reportController');
const { authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const asyncHandler = require('../utils/asyncHandler');
const v = require('../validators/evaluationValidators');

// รายงานภาพรวม — เฉพาะฝ่ายบุคลากร (ผู้รับการประเมิน/กรรมการ จะมี endpoint ของตนเองในเฟส 3–4)
router.use(authorize('admin'));
router.get('/progress', validate(v.periodQueryRules), asyncHandler(controller.progress));
router.get('/evaluators', validate(v.periodQueryRules), asyncHandler(controller.byEvaluator));
router.get('/evaluatees/:id', validate([...v.idRules, ...v.periodQueryRules]), asyncHandler(controller.evaluateeReport));

module.exports = router;
