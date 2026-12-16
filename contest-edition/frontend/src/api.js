// axios กลาง: แนบ token อัตโนมัติ, แจ้งเตือน error, 401 → กลับไปหน้า login
import axios from 'axios';
import { reactive } from 'vue';

export const toast = reactive({ show: false, text: '', color: 'success' });
export const notify = (text, color = 'success') => Object.assign(toast, { show: true, text, color });

const api = axios.create({ baseURL: '/api' });

api.interceptors.request.use((config) => {
  const token = JSON.parse(localStorage.getItem('token') || 'null');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res.data, // คืน { status, message, data } ตรง ๆ
  (err) => {
    const res = err.response?.data || {};
    if (err.response?.status === 401 && !err.config.url.includes('/auth/login')) {
      localStorage.clear();
      location.href = '/login';
    }
    const detail = res.errors?.map((e) => e.message).join(', ');
    notify(detail ? `${res.message}: ${detail}` : res.message || 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้', 'error');
    return Promise.reject(err);
  }
);

export default api;

// กฎตรวจฟอร์มของ Vuetify (ใช้กับ :rules)
export const rules = {
  required: (v) => (v !== null && v !== undefined && String(v).trim() !== '') || 'กรุณากรอกข้อมูล',
  email: (v) => /^\S+@\S+\.\S+$/.test(v || '') || 'รูปแบบอีเมลไม่ถูกต้อง',
  password: (v) => (String(v || '').length >= 8 && /\d/.test(v)) || 'อย่างน้อย 8 ตัว และมีตัวเลข',
};

export const ROLES = { admin: 'ฝ่ายบุคลากร', evaluatee: 'ผู้รับการประเมิน', evaluator: 'กรรมการประเมิน' };
export const STATUS = {
  pending: { text: 'รอประเมิน', color: 'grey' },
  draft: { text: 'บันทึกร่าง', color: 'orange' },
  submitted: { text: 'ยืนยันแล้ว', color: 'green' },
  open: { text: 'เปิดประเมิน', color: 'green' },
  upcoming: { text: 'ยังไม่เริ่ม', color: 'blue' },
  closed: { text: 'ปิดแล้ว', color: 'grey' },
  inactive: { text: 'ปิดใช้งาน', color: 'grey' },
};
export const scoreOptions = (type) =>
  type === 'yes_no'
    ? [{ title: 'มี (1)', value: 1 }, { title: 'ไม่มี (0)', value: 0 }]
    : [4, 3, 2, 1].map((v) => ({ title: `${v} — ${['', 'ปรับปรุง', 'พอใช้', 'ดี', 'ดีมาก'][v]}`, value: v }));
export const HOME = { admin: '/admin', evaluatee: '/me', evaluator: '/evaluator' };
