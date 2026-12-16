# ตารางเกณฑ์คะแนน → ตำแหน่งในโปรเจค → วิธีสาธิต

ใช้ 3 แบบ: (1) ตรวจว่าทำครบหรือยังระหว่างซ้อม (2) เปิดดูตอนนำเสนอเพื่อสาธิตให้ครบทุกข้อ (3) แบ่งงานในทีม

> path ในตารางอ้างอิงจากรากของโปรเจค • ✅ = ทำแล้วในโปรเจคตัวอย่าง

## ส่วนที่ 1 ผังงาน (5) · ส่วนที่ 2 ฐานข้อมูล (5) · ส่วนที่ 3 หน้าจอ (5)

| ข้อ | คะแนน | อยู่ที่ |
|---|---|---|
| 1.1–1.4 ผังงาน Login / บุคลากร / ผู้รับการประเมิน / กรรมการ | 4 | `docs/design/01-flow-diagrams.drawio` หน้า 1.1–1.4 |
| 1.5 ภาพรวมระบบ (Use Case) | 1 | `docs/design/01-flow-diagrams.drawio` หน้า 1.5 |
| 2.1 ≥ 3 ตาราง | 1 | `database/init.sql` (8 ตาราง) |
| 2.2 ความสัมพันธ์เหมาะสม | 1 | ER Diagram + FK/UNIQUE/CASCADE ใน `init.sql` |
| 2.3 ชนิดข้อมูลเหมาะสม | 1 | เหตุผลอยู่ใน `docs/design/README.md` § ชนิดข้อมูล |
| 2.4 Class Diagram | 1 | `docs/design/02-database-er-class.drawio` หน้า 2.2 |
| 2.5 การตั้งชื่อ | 1 | `docs/design/README.md` § การตั้งชื่อ |
| 3.1–3.5 Template Layout 5 หน้าจอ | 5 | `docs/design/03-screen-wireframes.drawio` |

## ส่วนที่ 4 ออกแบบ RESTful API (5) — `docs/API.md`

| ข้อ | อยู่ที่ |
|---|---|
| 4.1 ใช้ GET/POST/PUT/DELETE เหมาะสม | § 1 หลักการออกแบบ + ตาราง endpoint ทุกกลุ่ม |
| 4.2 ชื่อ endpoint สื่อความหมาย | `/users`, `/periods/{id}`, `/evaluator/assignments/{id}/submit` |
| 4.3 ตัวอย่าง Response ตาม status code | ตัวอย่าง JSON 200/201/400/401/403/404/409 |
| 4.4 รองรับ error 401/404 | § ตาราง HTTP Status Code |
| 4.5 ความปลอดภัย (JWT/สิทธิ์) | § 2 ความปลอดภัย |

## ส่วนที่ 5.1 งานบุคลากร (14) — login `admin@hr.local`

| ข้อ | สาธิต (เมนู → ทำอะไร) | โค้ดหลัก |
|---|---|---|
| 5.1.1 เพิ่มหัวข้อ | รอบและตัวชี้วัด → หัวข้อและตัวชี้วัด → **+ เพิ่มหัวข้อ** | `views/admin/PeriodDetailView.vue`, `POST /api/topics` |
| 5.1.2 ช่วงเปิด/ปิด | รอบและตัวชี้วัด → เพิ่ม/แก้ไขรอบ (วันเริ่ม–สิ้นสุด + สวิตช์ปิดระบบ) → ชิปสถานะเปลี่ยน | `components/PeriodFormDialog.vue`, `utils/date.js` |
| 5.1.3 ตัวชี้วัด (ชื่อ รายละเอียด น้ำหนัก หลักฐาน) | **+ เพิ่มตัวชี้วัด** | `components/IndicatorFormDialog.vue` |
| 5.1.4 (1) มี/ไม่มี | ในฟอร์มเลือก "มี / ไม่มี" | `eval_type = 'yes_no'` |
| 5.1.4 (2) สเกล 1–4 + คำอธิบาย | เลือก "สเกล 1–4" → แสดงคำอธิบาย 4 ระดับตามเกณฑ์ | `utils/labels.js` `SCALE_LEVELS` |
| 5.1.5 เพิ่มผู้รับการประเมิน | จัดการผู้ใช้งาน → เพิ่ม (บทบาทผู้รับการประเมิน) | `views/admin/UsersView.vue` |
| 5.1.6 เพิ่มกรรมการ | เพิ่ม (บทบาทกรรมการผู้ประเมิน) | เดียวกัน |
| 5.1.7 รีเซ็ตรหัสผ่าน | ปุ่ม 🔒 → ได้รหัสชั่วคราว → ผู้ใช้ถูกบังคับเปลี่ยน | `PUT /api/users/{id}/reset-password` |
| 5.1.8 มอบหมายกรรมการ | มอบหมายกรรมการ → **+ กรรมการ** | `views/admin/AssignmentsView.vue` |
| 5.1.9 บทบาทประธาน/กรรมการร่วม | เลือกในฟอร์ม หรือคลิกชิปชื่อกรรมการเพื่อเปลี่ยน | `components/AssignmentFormDialog.vue` |
| 5.1.10 สรุปรายกรรมการ/รายผู้รับการประเมิน | ติดตามและรายงานผล → แท็บรายกรรมการ (กดขยาย) / ปุ่มรายงาน | `views/admin/ProgressView.vue`, `components/EvaluateeReport.vue` |
| 5.1.11 สถานะกรรมการ | แท็บรายผู้รับการประเมิน: ชิป ยังไม่ประเมิน / บันทึกร่าง / ยืนยันแล้ว | `GET /api/reports/progress` |
| 5.1.12 ร้อยละการบันทึก | แถบ "3/4 ตัวชี้วัด 75%" | `utils/score.js` `progressPercent` |
| 5.1.13 รายงานรายบุคคล | ปุ่ม "รายงาน" → พิมพ์/PDF | `views/ReportView.vue` |

## ส่วนที่ 5.2 ผู้รับการประเมิน (10) — login `teacher2@hr.local` / `Pass@1234`

| ข้อ | สาธิต | โค้ดหลัก |
|---|---|---|
| 5.2.1 บังคับเปลี่ยนรหัสครั้งแรก (1) | login ครั้งแรก → ถูกพาไปหน้าเปลี่ยนรหัส, เรียก API อื่นได้ 403 | `router/index.js` guard, `middleware/auth.js` `requirePasswordChanged` |
| 5.2.2 แก้ไขข้อมูลส่วนตัว (1) | เมนูข้อมูลส่วนตัว | `views/ProfileView.vue` |
| 5.2.3 รายละเอียดหลายรายการ (2) | ตัวชี้วัด → **+ เพิ่ม** 2 ครั้ง (ตัวชี้วัดเดียวกัน) | `components/EvidenceFormDialog.vue`, ตาราง `evidences` |
| 5.2.4 แนบ PDF/รูป/URL (1) | แนบไฟล์ PDF และใส่ลิงก์ | `middleware/upload.js` (multer) |
| 5.2.5 กรอกคะแนนตนเอง (1) | คลิกระดับ 1–4 (บันทึกทันที) | `components/ScoreInput.vue` |
| 5.2.6 แก้ไขการประเมินตนเอง (1) | คลิกระดับใหม่ / แก้ไข ✎ หลักฐาน | `PUT /api/me/self-assessments/{id}` |
| 5.2.7 ความก้าวหน้ารายตัวชี้วัด (1) | ชิป ครบถ้วน / ยังไม่ครบ / ยังไม่บันทึก + แถบรวม | `services/sheetService.js` |
| 5.2.8 Export PDF (1) | รายงานของฉัน → พิมพ์ → Save as PDF | `views/ReportView.vue` |
| 5.2.9 ดูความเห็นกรรมการ (1) | การ์ดคณะกรรมการ (แสดงเมื่อกรรมการยืนยันแล้ว) | `services/evaluateeService.js` `committeeFeedback` |

## ส่วนที่ 5.3 กรรมการ (10) — login `committee1@hr.local` / `Pass@1234`

| ข้อ | สาธิต | โค้ดหลัก |
|---|---|---|
| 5.3.1 รายชื่อที่ต้องประเมิน | เมนูประเมินผู้รับการประเมิน | `views/evaluator/MyAssignmentsView.vue` |
| 5.3.2 หัวข้อ ตัวชี้วัด รายละเอียด หลักฐาน | เปิดรายชื่อ → กล่องเทา "รายละเอียด / หลักฐาน" (กดลิงก์เปิดไฟล์) | `views/evaluator/EvaluateView.vue` |
| 5.3.3 คะแนนที่ประเมินตนเอง | "ผู้รับการประเมินประเมินตนเอง: ระดับ 3" | เดียวกัน |
| 5.3.4 ให้คะแนน | คลิกระดับ (สีม่วง) | `components/ScoreInput.vue` |
| 5.3.5 ความเห็นสรุป | การ์ดความคิดเห็นสรุปโดยภาพรวม | — |
| 5.3.6 ตารางผล + สรุปรายบุคคล | แท็บ **สรุปผล** (คะแนนถ่วงน้ำหนัก ร้อยละ ระดับ) | — |
| 5.3.7 / 5.3.9 ลงนามแนบลายเซ็น (2) | เซ็นบนจอ หรืออัปโหลดรูป → บันทึกลายเซ็น | `components/SignaturePad.vue`, `POST .../signature` |
| 5.3.8 แก้ไขร่าง | เปลี่ยนคะแนน → บันทึกร่าง | `PUT /api/evaluator/assignments/{id}` |
| 5.3.10 ยืนยันส่งผล | ยืนยันและส่งผล → checklist → ยืนยัน → แก้ไขไม่ได้ | `POST .../submit` |

## ส่วนที่ 6 Back-end (12)

| ข้อ | ตัวอย่างที่ชี้ให้กรรมการดู |
|---|---|
| 6.1 GET + query/path | `GET /api/users?role=evaluator&search=` และ `GET /api/users/:id` → `routes/userRoutes.js` |
| 6.2 POST body | `POST /api/users` (validator `validators/userValidators.js`) |
| 6.3 PUT | `PUT /api/users/:id` |
| 6.4 DELETE | `DELETE /api/users/:id` |
| 6.5 Upload | `POST /api/me/indicators/:id/evidences` → `middleware/upload.js` |
| 6.6 Login JWT (signing) | `middleware/auth.js` `signToken` (HS256 + `JWT_SECRET` + หมดอายุ) |
| 6.7 Exception handling | `utils/AppError.js`, `middleware/errorHandler.js`, `middleware/validate.js` |
| 6.8 Response มาตรฐาน | `utils/response.js` → `{ status, message, data }` |
| 6.9 คำอธิบายแต่ละ API | `docs/API.md` |
| 6.10 ระบุ parameter | ตาราง "ที่มา: path/query/body" ใน `docs/API.md` |
| 6.11 โครงสร้างโค้ด | routes → controllers → services → repositories, `utils/asyncHandler.js` |
| 6.12 ความปลอดภัย | `authenticate` + `authorize(role)` + ตรวจความเป็นเจ้าของใน service + placeholder SQL |

## ส่วนที่ 7 ทดสอบ (14)

| ข้อ | คะแนน | หลักฐาน |
|---|---|---|
| 7.1 Login ถูก/ผิด | 1 | `backend/tests/api/auth.test.js` |
| 7.2 Insert | 1 | `tests/api/users.test.js` "POST /users", `evaluation.test.js` |
| 7.3 Update | 1 | `users.test.js` "PUT ... แล้วอ่านกลับได้ค่าใหม่" |
| 7.4 Validate ก่อนส่ง | 1 | หน้าเว็บ: ลองส่งฟอร์มว่าง/อีเมลผิด (`frontend/src/schemas/index.js`) + test 400 |
| 7.5 ฟังก์ชันเฉพาะจุด | 1 | `tests/unit/score.test.js` (คำนวณคะแนน), `date.test.js` |
| 7.6 Service API ≥ 3 | 1 | `cd backend && npm test` (85 tests) |
| 7.7 DevTools ไม่มี Error | 1 | F12 → Console/Network สะอาด + `node tools/ui-check/check.mjs` |
| 7.8 GitLab Server | 2 | `.gitlab-ci.yml`, commit history, pipeline เขียว |
| 7.9 แสดงบนเครื่องแม่ข่าย | 2 | `docker compose pull && up -d` บนเซิร์ฟเวอร์ (`docs/DEPLOY.md`) |
| 7.10 Responsive | 3 | DevTools `Ctrl+Shift+M` (iPhone) + Desktop, รายงาน ui-check |

## ส่วนที่ 8 โจทย์พิเศษ (10)

| ข้อ | สาธิต |
|---|---|
| 8.1 Dashboard | หน้าแรกของฝ่ายบุคลากร: hero, KPI, กราฟ 4 ชุด (สลับเป็นตารางได้) |
| 8.2 Data Validation | (1) ฟอร์ม: yup ฝั่งหน้าเว็บ + express-validator ฝั่ง API (2) เมนู "ตรวจสอบข้อมูล" ตรวจ 12 รายการ |
| 8.3 / 8.4 Backup & Restore | เมนูสำรอง/กู้คืน: ดาวน์โหลด → ลบข้อมูลบางอย่าง → กู้คืน → ข้อมูลกลับมา |
| 8.5 Reporting | รายงานสรุปผล: จัดอันดับ, พิมพ์ PDF, ดาวน์โหลด CSV เปิดใน Excel |
| (3.5.8.3) Upload/Download | แนบหลักฐาน + ดาวน์โหลดไฟล์/CSV/ไฟล์สำรอง |

## ส่วนที่ 9 การนำเสนอ (10) → [03-presentation.md](03-presentation.md) และ [04-qa-bank.md](04-qa-bank.md)
