/** ห่อ async controller เพื่อส่ง error ไปที่ errorHandler อัตโนมัติ (ไม่ต้องเขียน try/catch ทุกที่) */
module.exports = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
