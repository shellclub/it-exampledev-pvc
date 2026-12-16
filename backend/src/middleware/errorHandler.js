const { error } = require('../utils/response');
const { relativeFromUpload, removeUpload } = require('../utils/files');

/** route ที่ไม่มีอยู่ → 404 */
function notFoundHandler(req, res) {
  return error(res, 404, `ไม่พบ API: ${req.method} ${req.originalUrl}`);
}

/** จัดการ error ทุกชนิดในที่เดียว (Exception Handling) */
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  // request ล้มเหลว → ลบไฟล์ที่ multer บันทึกไว้แล้ว ไม่ให้เหลือไฟล์ขยะ
  if (req.file?.path) removeUpload(relativeFromUpload(req.file));

  // error ที่เราตั้งใจโยนเอง (AppError)
  if (err.statusCode) {
    return error(res, err.statusCode, err.message, err.errors);
  }
  // JSON ใน body ผิดรูปแบบ
  if (err.type === 'entity.parse.failed') {
    return error(res, 400, 'รูปแบบ JSON ไม่ถูกต้อง');
  }
  // MySQL: ข้อมูลซ้ำ (UNIQUE) / อ้างอิง FK ไม่พบ
  if (err.code === 'ER_DUP_ENTRY') {
    return error(res, 409, 'ข้อมูลซ้ำในระบบ');
  }
  if (err.code === 'ER_NO_REFERENCED_ROW_2') {
    return error(res, 400, 'ข้อมูลอ้างอิงไม่ถูกต้อง');
  }
  // multer: ไฟล์ใหญ่เกิน/ผิดประเภท
  if (err.name === 'MulterError') {
    return error(res, 400, err.code === 'LIMIT_FILE_SIZE' ? 'ไฟล์มีขนาดใหญ่เกินกำหนด' : err.message);
  }

  console.error('[ERROR]', err);
  return error(res, 500, 'เกิดข้อผิดพลาดภายในเซิร์ฟเวอร์');
}

module.exports = { notFoundHandler, errorHandler };
