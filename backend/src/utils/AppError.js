/**
 * Error ที่รู้สถานะ HTTP — โยนจาก service/controller แล้วให้ errorHandler แปลงเป็น JSON
 * ตัวอย่าง: throw AppError.notFound('ไม่พบผู้ใช้')
 */
class AppError extends Error {
  constructor(statusCode, message, errors) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
  }

  static badRequest(message = 'ข้อมูลไม่ถูกต้อง', errors) {
    return new AppError(400, message, errors);
  }

  static unauthorized(message = 'กรุณาเข้าสู่ระบบ') {
    return new AppError(401, message);
  }

  static forbidden(message = 'ไม่มีสิทธิ์เข้าถึงข้อมูลนี้') {
    return new AppError(403, message);
  }

  static notFound(message = 'ไม่พบข้อมูล') {
    return new AppError(404, message);
  }

  static conflict(message = 'ข้อมูลซ้ำในระบบ') {
    return new AppError(409, message);
  }
}

module.exports = AppError;
