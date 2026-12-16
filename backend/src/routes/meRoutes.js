// ผู้รับการประเมิน — จัดการข้อมูลการประเมินของ "ตนเอง"
const router = require('express').Router();
const controller = require('../controllers/meController');
const { authorize } = require('../middleware/auth');
const { evidenceUpload } = require('../middleware/upload');
const validate = require('../middleware/validate');
const asyncHandler = require('../utils/asyncHandler');
const v = require('../validators/assessmentValidators');

router.use(authorize('evaluatee'));
router.get('/evaluation', validate(v.periodQueryRules), asyncHandler(controller.getEvaluation));
router.put('/self-assessments/:indicatorId', validate(v.selfScoreRules), asyncHandler(controller.saveSelfScore));
// multer ต้องมาก่อน validate เพื่อให้อ่านฟิลด์ข้อความใน multipart ได้
router.post('/indicators/:indicatorId/evidences', evidenceUpload, validate(v.createEvidenceRules), asyncHandler(controller.addEvidence));
router.put('/evidences/:id', validate(v.updateEvidenceRules), asyncHandler(controller.updateEvidence));
router.delete('/evidences/:id', validate(v.idRules), asyncHandler(controller.deleteEvidence));
router.get('/report', validate(v.periodQueryRules), asyncHandler(controller.getReport));

module.exports = router;
