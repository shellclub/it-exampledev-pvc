// Template ตั้งต้น — มีแค่ health check ให้ทดสอบว่า server ทำงาน
require('dotenv').config();
const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.json({ status: 'success', message: 'OK', data: { time: new Date().toISOString() } });
});

const PORT = Number(process.env.PORT) || 3000;
app.listen(PORT, () => console.log(`API: http://localhost:${PORT}/api/health`));
