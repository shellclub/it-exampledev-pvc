/**
 * รูปแบบ Response มาตรฐานของทุก API
 *   สำเร็จ:   { status: 'success', message, data }
 *   ผิดพลาด: { status: 'error',   message, errors? }
 */
function success(res, data = null, message = 'สำเร็จ', statusCode = 200) {
  return res.status(statusCode).json({ status: 'success', message, data });
}

function created(res, data, message = 'สร้างข้อมูลสำเร็จ') {
  return success(res, data, message, 201);
}

function error(res, statusCode, message, errors) {
  const body = { status: 'error', message };
  if (errors) body.errors = errors;
  return res.status(statusCode).json(body);
}

module.exports = { success, created, error };
