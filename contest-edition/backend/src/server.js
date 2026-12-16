require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json({ limit: '20mb' })); // 20mb สำหรับกู้คืนไฟล์สำรอง
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

app.get('/api/health', (req, res) => res.json({ status: 'success', message: 'OK', data: null }));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/me', require('./routes/me'));
app.use('/api/evaluator', require('./routes/evaluator'));
app.use('/api', require('./routes/admin'));

app.use((req, res) => res.status(404).json({ status: 'error', message: 'ไม่พบ API' }));

// จัดการ error ทุกชนิดในที่เดียว
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  let status = err.status || 500;
  let message = err.message;
  if (err.code === 'ER_DUP_ENTRY') [status, message] = [409, 'ข้อมูลซ้ำในระบบ'];
  if (err.code === 'LIMIT_FILE_SIZE') [status, message] = [400, 'ไฟล์ต้องไม่เกิน 5 MB'];
  if (err.type === 'entity.parse.failed') [status, message] = [400, 'รูปแบบ JSON ไม่ถูกต้อง'];
  if (status === 500) {
    console.error(err);
    message = 'เกิดข้อผิดพลาดภายในเซิร์ฟเวอร์';
  }
  res.status(status).json({ status: 'error', message, errors: err.errors });
});

if (require.main === module) {
  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, () => console.log(`API: http://localhost:${PORT}/api`));
}
module.exports = app;
