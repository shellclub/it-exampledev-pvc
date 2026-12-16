# แบบฝึกจับเวลา (Drills)

ฝึกทีละส่วนจนทำได้ภายในเวลาเป้าหมาย **โดยไม่เปิดดูเฉลย** แล้วค่อยเทียบกับโค้ดในโปรเจค

วิธีฝึก:
1. สร้างโฟลเดอร์ว่าง (หรือ branch ใหม่แล้วลบไฟล์ที่เกี่ยวข้องทิ้ง)
2. จับเวลา แล้วทำตาม "โจทย์"
3. ตรวจด้วย "วิธีตรวจ" ถ้าผ่านให้บันทึกเวลาในตารางท้ายไฟล์
4. เทียบกับ "เฉลย" ว่าตัวเองตกหล่นอะไร (เช่น ลืม validate หรือลืม status code)

ระดับ: 🟢 พื้นฐาน · 🟡 กลาง · 🔴 ยาก

---

## Back-end (คน A)

### B1 🟢 โครง Express + รูปแบบ Response — เป้า 20 นาที
**โจทย์:** สร้าง `app.js` ที่มี `express.json()`, `cors()`, route `GET /api/health`, ตัวจัดการ 404 และ error handler กลาง ทุก response อยู่ในรูป `{ status, message, data }`
**วิธีตรวจ:** `curl localhost:3000/api/health` ได้ 200 · `curl localhost:3000/api/xxx` ได้ 404 แบบ JSON
**เฉลย:** `backend/src/app.js`, `utils/response.js`, `utils/AppError.js`, `middleware/errorHandler.js`

### B2 🟢 เชื่อมต่อ MySQL ด้วย mysql2 — เป้า 15 นาที
**โจทย์:** สร้าง connection pool และฟังก์ชัน `query(sql, params)` แล้วให้ `/api/health` ตอบว่าเชื่อมต่อฐานข้อมูลได้
**วิธีตรวจ:** หยุด MariaDB แล้ว health ต้องตอบ 503
**เฉลย:** `backend/src/config/db.js`, `routes/index.js`

### B3 🟡 Login + JWT + middleware — เป้า 35 นาที
**โจทย์:** `POST /api/auth/login` ตรวจรหัสด้วย `crypto.scrypt` ออก JWT (HS256, หมดอายุ 8 ชม.) แล้วเขียน `authenticate` (401) และ `authorize(...roles)` (403)
**วิธีตรวจ:** รหัสผิดได้ 401 · ไม่มี token ได้ 401 · บทบาทผิดได้ 403
**เฉลย:** `services/authService.js`, `middleware/auth.js`, `utils/password.js`

### B4 🟡 CRUD + express-validator — เป้า 30 นาที
**โจทย์:** users CRUD ครบ 5 endpoint พร้อม validate (อีเมล, รหัส ≥ 8 ตัว, role) โดยอีเมลซ้ำต้องได้ 409 และ id ที่ไม่มีต้องได้ 404
**เฉลย:** `routes/userRoutes.js`, `validators/userValidators.js`, `services/userService.js`, `repositories/userRepository.js`

### B5 🟡 อัปโหลดไฟล์ด้วย multer — เป้า 20 นาที
**โจทย์:** รับเฉพาะ PDF/JPG/PNG ไม่เกิน 5 MB ตั้งชื่อไฟล์ใหม่แบบสุ่ม ถ้าผิดเงื่อนไขตอบ 400 และเปิดไฟล์ได้ที่ `/uploads/...`
**วิธีตรวจ:** `curl -F "file=@test.pdf" ...` ได้ 201 · ส่งไฟล์ `.exe` ได้ 400
**เฉลย:** `middleware/upload.js`, `utils/files.js`

### B6 🔴 คำนวณคะแนนถ่วงน้ำหนัก + unit test — เป้า 25 นาที
**โจทย์:** เขียน `calculateWeightedScore(items)` (scale_4 เต็ม 4, yes_no เต็ม 1) พร้อม test 4 เคส ได้แก่ เต็มทุกข้อ, ถ่วงน้ำหนัก, ยังไม่ให้คะแนน และคะแนนผิดช่วง
**วิธีตรวจ:** `node --test tests/unit/`
**เฉลย:** `utils/score.js`, `tests/unit/score.test.js`

### B7 🔴 ส่งผลการประเมินพร้อมตรวจความครบ — เป้า 30 นาที
**โจทย์:** `POST /api/evaluator/assignments/:id/submit` ต้องเป็นงานของตัวเอง (403), ยังไม่เคยส่ง, คะแนนครบ, มีความเห็นและลายเซ็น ถ้าไม่ครบตอบ 400 พร้อมรายการที่ขาด
**เฉลย:** `services/evaluatorService.js` (`submitChecklist`, `submit`)

### B8 🟡 Backup เป็น JSON + Restore — เป้า 30 นาที
**เฉลย:** `services/backupService.js` (ฉบับย่อ: SELECT ทุกตาราง → JSON, กู้คืนด้วย DELETE + INSERT ใน transaction)

---

## Front-end (คน B, C)

### F1 🟢 โครง Vue + Vuetify + Router — เป้า 15 นาที
**โจทย์:** `npm create vite@latest` → ติดตั้ง vuetify, vue-router, pinia, axios แล้วทำหน้า Login เปล่ากับ Dashboard เปล่า
**เฉลย:** `frontend/src/main.js`, `plugins/vuetify.js`, `vite.config.js` (อย่าลืม proxy `/api` และ `optimizeDeps.exclude: ['vuetify']`)

### F2 🟡 Login + store + guard — เป้า 35 นาที
**โจทย์:** ฟอร์ม login มี validate (vee-validate + yup), เก็บ token ใน Pinia + localStorage, axios แนบ token อัตโนมัติ, guard กันหน้าที่ต้อง login และบังคับเปลี่ยนรหัสครั้งแรก
**เฉลย:** `views/LoginView.vue`, `stores/auth.js`, `services/api.js`, `router/index.js`

### F3 🟡 Layout เมนูตามบทบาท (responsive) — เป้า 20 นาที
**เฉลย:** `layouts/AppLayout.vue` (drawer ค้างบนจอใหญ่ / เปิดจาก ☰ บนมือถือ)

### F4 🟡 ตาราง + dialog ฟอร์ม CRUD — เป้า 40 นาที
**โจทย์:** หน้าจัดการผู้ใช้ด้วย `v-data-table-server` (ค้นหา, กรอง, แบ่งหน้า) + dialog เพิ่ม/แก้ไข + ยืนยันลบ
**เฉลย:** `views/admin/UsersView.vue`, `components/UserFormDialog.vue`, `components/ConfirmDialog.vue`

### F5 🟡 อัปโหลดไฟล์จากหน้าเว็บ — เป้า 20 นาที
**เฉลย:** `components/EvidenceFormDialog.vue` (ใช้ `FormData` ไม่ต้องตั้ง Content-Type เอง)

### F6 🔴 ช่องเซ็นชื่อด้วย canvas — เป้า 25 นาที
**เฉลย:** `components/SignaturePad.vue` (pointer events, `toBlob`, `touch-action: none`)

### F7 🟢 Export PDF ด้วย `window.print()` — เป้า 10 นาที
**เฉลย:** `views/ReportView.vue` + CSS `@media print` ใน `App.vue`

### F8 🟡 ดาวน์โหลดไฟล์จาก API ที่ต้องใช้ token — เป้า 15 นาที
**เฉลย:** `utils/download.js` (`responseType: 'blob'` + `URL.createObjectURL`)

---

## DevOps + เอกสาร (คน A, C)

| Drill | เป้า | เฉลย |
|---|---|---|
| D1 🟢 Dockerfile backend + frontend (nginx) | 15 นาที | `backend/Dockerfile`, `frontend/Dockerfile`, `frontend/nginx.conf` |
| D2 🟡 `docker-compose.yml` ทั้งระบบ (DB healthcheck, volume) | 15 นาที | `docker-compose.yml` |
| D3 🟡 `.gitlab-ci.yml` test → build → deploy | 20 นาที | `.gitlab-ci.yml`, `docs/DEPLOY.md` |
| D4 🟢 ผังงาน 1 แผ่นใน draw.io | 8 นาที/แผ่น | `docs/design/01-flow-diagrams.drawio` |
| D5 🟡 ER + Class Diagram 8 ตาราง | 25 นาที | `docs/design/02-database-er-class.drawio` |
| D6 🟢 Wireframe 1 หน้าจอ | 6 นาที/หน้า | `docs/design/03-screen-wireframes.drawio` |
| D7 🟢 `API.md` ตาราง endpoint + ตัวอย่าง response | 20 นาที | `docs/API.md` |

---

## บันทึกเวลา

| Drill | เป้า | ครั้งที่ 1 | ครั้งที่ 2 | ครั้งที่ 3 | ผู้ฝึก |
|---|---|---|---|---|---|
| B1 | 20 | | | | |
| B3 | 35 | | | | |
| F2 | 35 | | | | |
| F4 | 40 | | | | |
| D3 | 20 | | | | |
| … | | | | | |

> ทำได้ตามเป้า 2 ครั้งติดกันจึงถือว่าผ่าน ถ้ายังช้ากว่าเป้าเกิน 50% ให้ฝึกส่วนนั้นซ้ำ ยังไม่ต้องขยับไปส่วนอื่น
