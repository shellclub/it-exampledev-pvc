// กรรมการผู้ประเมิน — เฉพาะการประเมินที่ได้รับมอบหมาย
const router = require('express').Router();
const controller = require('../controllers/evaluatorController');
const { authorize } = require('../middleware/auth');
const { signatureUpload } = require('../middleware/upload');
const validate = require('../middleware/validate');
const asyncHandler = require('../utils/asyncHandler');
const v = require('../validators/assessmentValidators');

router.use(authorize('evaluator'));
router.get('/assignments', validate(v.periodQueryRules), asyncHandler(controller.list));
router.get('/assignments/:id', validate(v.idRules), asyncHandler(controller.getOne));
router.put('/assignments/:id', validate(v.saveScoresRules), asyncHandler(controller.saveDraft));
router.post('/assignments/:id/signature', validate(v.idRules), signatureUpload, asyncHandler(controller.uploadSignature));
router.post('/assignments/:id/submit', validate(v.idRules), asyncHandler(controller.submit));

module.exports = router;
