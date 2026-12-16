import axios from 'axios';
import { storage } from '@/utils/storage';

/**
 * axios instance กลาง — แนบ JWT อัตโนมัติ และจัดการ 401/403 ที่เดียว
 * ทุก response จาก backend อยู่ในรูป { status, message, data }
 */
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 15000,
});

api.interceptors.request.use(config => {
  const token = storage.get('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  response => response,
  async error => {
    const status = error.response?.status;
    const isLoginRequest = error.config?.url?.includes('/auth/login');
    // import แบบ lazy เพื่อเลี่ยง circular import (router → store → api)
    if (status === 401 && !isLoginRequest) {
      const { useAuthStore } = await import('@/stores/auth');
      const { default: router } = await import('@/router');
      useAuthStore().logout();
      router.push({ name: 'login', query: { expired: '1' } });
    }
    if (
      status === 403 &&
      error.response.data?.errors?.[0]?.code === 'MUST_CHANGE_PASSWORD'
    ) {
      const { default: router } = await import('@/router');
      router.push({ name: 'change-password' });
    }
    return Promise.reject(error);
  }
);

/** ดึงข้อความ error ที่อ่านเข้าใจได้จาก axios error */
export function errorMessage(err, fallback = 'เกิดข้อผิดพลาด กรุณาลองใหม่') {
  if (err.response?.data?.message) return err.response.data.message;
  if (err.code === 'ERR_NETWORK') return 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้';
  return fallback;
}

/** นำ errors จาก backend (400) ไปแสดงที่ช่องกรอกของ vee-validate */
export function applyServerErrors(err, setFieldError) {
  const errors = err.response?.data?.errors;
  if (!Array.isArray(errors)) return false;
  errors.forEach(e => e.field && setFieldError(e.field, e.message));
  return true;
}

export default api;
