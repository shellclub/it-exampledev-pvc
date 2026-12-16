const router = require('express').Router();
const { authenticate, requirePasswordChanged } = require('../middleware/auth');
const { pool } = require('../config/db');
const { success, error } = require('../utils/response');

// สาธารณะ (ไม่ต้อง login)
router.get('/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    return success(res, { database: 'connected', time: new Date().toISOString() }, 'OK');
  } catch {
    return error(res, 503, 'ฐานข้อมูลไม่พร้อมใช้งาน');
  }
});
router.use('/auth', require('./authRoutes'));

// ตั้งแต่บรรทัดนี้ต้องมี JWT และเปลี่ยนรหัสผ่านครั้งแรกแล้ว
router.use(authenticate, requirePasswordChanged);
router.use('/users', require('./userRoutes'));

const evaluation = require('./evaluationRoutes');
router.use('/periods', evaluation.periods);
router.use('/topics', evaluation.topics);
router.use('/indicators', evaluation.indicators);
router.use('/assignments', require('./assignmentRoutes'));
router.use('/reports', require('./reportRoutes'));
router.use('/me', require('./meRoutes'));
router.use('/evaluator', require('./evaluatorRoutes'));

module.exports = router;
