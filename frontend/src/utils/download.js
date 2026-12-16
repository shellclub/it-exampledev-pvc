import api from '@/services/api';

/**
 * ดาวน์โหลดไฟล์จาก API ที่ต้องใช้ JWT (ลิงก์ <a href> ธรรมดาแนบ token ไม่ได้)
 * → ขอเป็น blob ผ่าน axios แล้วสร้างลิงก์ชั่วคราวให้เบราว์เซอร์บันทึกไฟล์
 */
export async function downloadFromApi(
  url,
  { params, fallbackName = 'download' } = {}
) {
  const res = await api.get(url, { params, responseType: 'blob' });
  const disposition = res.headers['content-disposition'] || '';
  const match = disposition.match(/filename="?([^";]+)"?/);
  const name = match ? decodeURIComponent(match[1]) : fallbackName;

  const href = URL.createObjectURL(res.data);
  const a = document.createElement('a');
  a.href = href;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(href), 1000);
  return name;
}

/** error ของ axios ที่ responseType = blob → อ่านข้อความ error JSON ออกมา */
export async function blobErrorMessage(err, fallback = 'ดาวน์โหลดไม่สำเร็จ') {
  try {
    const text = await err.response?.data?.text?.();
    return JSON.parse(text).message || fallback;
  } catch {
    return fallback;
  }
}

export function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}
