/** 'YYYY-MM-DD' → '1 พ.ย. 2569' (สร้าง Date ตามเวลาท้องถิ่น ไม่ให้วันเลื่อนเพราะ timezone) */
export function formatDate(ymd, style = 'medium') {
  if (!ymd) return '-';
  const [y, m, d] = String(ymd).slice(0, 10).split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('th-TH', {
    dateStyle: style,
  });
}

/** 'YYYY-MM-DD HH:mm:ss' → '10 ธ.ค. 2569 14:30' */
export function formatDateTime(value) {
  if (!value) return '-';
  const date = new Date(String(value).replace(' ', 'T'));
  return date.toLocaleString('th-TH', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

export function formatNumber(n, digits = 2) {
  if (n === null || n === undefined) return '-';
  return Number(n).toLocaleString('th-TH', { maximumFractionDigits: digits });
}

/** สีของแถบความคืบหน้าตามร้อยละ */
export function progressColor(percent) {
  if (percent >= 100) return 'success';
  if (percent >= 50) return 'primary';
  if (percent > 0) return 'warning';
  return 'grey';
}
