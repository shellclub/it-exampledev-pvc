require('dotenv').config();
const app = require('./app');
const { waitForDb } = require('./config/db');

const PORT = Number(process.env.PORT) || 3000;

waitForDb()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`🚀 API พร้อมใช้งานที่ http://localhost:${PORT}/api`);
      console.log(`🩺 Health check: http://localhost:${PORT}/api/health`);
    });
  })
  .catch((err) => {
    console.error('❌ เริ่มเซิร์ฟเวอร์ไม่สำเร็จ:', err.message);
    process.exit(1);
  });
