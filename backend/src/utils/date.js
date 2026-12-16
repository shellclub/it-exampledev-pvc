/** วันนี้ตามเวลาประเทศไทย ในรูปแบบ YYYY-MM-DD (เทียบกับคอลัมน์ DATE ได้ตรง ๆ) */
function todayBangkok(now = new Date()) {
  return now.toLocaleDateString('sv-SE', { timeZone: 'Asia/Bangkok' });
}

/**
 * สถานะรอบการประเมิน
 *   inactive = ฝ่ายบุคลากรปิดระบบเอง
 *   upcoming = ยังไม่ถึงวันเริ่ม
 *   open     = อยู่ในช่วงเปิดประเมิน (รวมวันเริ่มและวันสิ้นสุด)
 *   closed   = เลยวันสิ้นสุดแล้ว
 */
function periodStatus({ startDate, endDate, isActive }, today = todayBangkok()) {
  if (!isActive) return 'inactive';
  if (today < startDate) return 'upcoming';
  if (today > endDate) return 'closed';
  return 'open';
}

module.exports = { todayBangkok, periodStatus };
