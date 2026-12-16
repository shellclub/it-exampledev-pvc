# ระบบประเมินบุคลากร — ฉบับแข่ง (6 ชั่วโมง / 3 คน)

โค้ดเฉลยขนาดที่ **ทีม 3 คนพิมพ์ทันใน 6 ชั่วโมง** ครอบคลุมทุกข้อในเกณฑ์รายการที่ 57 ที่ต้องเห็นในระบบ
ใช้เป็นเป้าหมายตอนซ้อม — ฉบับเต็มที่มีฟีเจอร์ครบกว่าอยู่ที่ root ของ repo นี้

> **ข้อแตกต่างจากฉบับเต็ม:** รองรับจอ Desktop อย่างเดียว · ไม่มีวาดลายเซ็นบนจอ (อัปโหลดรูปแทน) · ไม่มีหน้าตรวจความถูกต้องของข้อมูล / รายงานสรุปรวม / Export CSV · ฟอร์มตรวจด้วย `rules` ของ Vuetify (ไม่ใช้ vee-validate) · test 8 ข้อ · Backup เป็น JSON ไม่รวมไฟล์อัปโหลด

## เริ่มใช้งาน

```bash
# 1) ฐานข้อมูล
docker compose up -d mysql phpmyadmin          # phpMyAdmin: http://localhost:8081

# 2) back-end
cd backend && cp .env.example .env && npm install && npm run dev     # http://localhost:3000/api/health
npm test                                       # ⚠ ล้างฐานข้อมูลกลับเป็นข้อมูลตั้งต้นก่อนทดสอบ

# 3) front-end
cd frontend && npm install && npm run dev      # http://localhost:5173

# ทั้งระบบด้วย Docker
cp .env.example .env    # ใส่ JWT_SECRET
docker compose up -d --build                   # http://localhost:8080
```

| บัญชี | อีเมล | รหัสผ่าน |
|---|---|---|
| ฝ่ายบุคลากร | admin@hr.local | Admin@1234 |
| ผู้รับการประเมิน | teacher1@hr.local, teacher2@hr.local | Pass@1234 (ต้องเปลี่ยนครั้งแรก) |
| กรรมการ | committee1@hr.local, committee2@hr.local | Pass@1234 (ต้องเปลี่ยนครั้งแรก) |

รีเซ็ตข้อมูลกลับเป็นค่าเริ่มต้น: `cd backend && npm run db:reset`

## โครงสร้างและจำนวนบรรทัด (รวม ~2,400 บรรทัด รวม config)

```
database/init.sql              106   8 ตาราง + ข้อมูลตัวอย่าง
backend/src/
  db.js utils.js auth.js       119   pool, response, validate, รหัสผ่าน, สูตรคะแนน, JWT
  upload.js server.js           58   multer (PDF/JPG/PNG ≤ 5MB), error handler กลาง
  report.js                     89   ความคืบหน้า, รายงานรายบุคคล (ใช้ร่วมหลายหน้า)
  routes/auth.js                45   login, me, change-password
  routes/admin.js              298   users, periods, topics, indicators, assignments, dashboard, backup
  routes/me.js                 122   ประเมินตนเอง + หลักฐาน
  routes/evaluator.js          138   ให้คะแนน, ลายเซ็น, ยืนยันผล
backend/tests/api.test.js      107   8 test: login, 401/403, 400, CRUD+409, น้ำหนัก, ขั้นตอนเต็ม, calcScore
frontend/src/
  main.js api.js stores/       143   router + guard ตามบทบาท, axios + toast, Pinia
  App.vue                       64   เมนูตามบทบาท
  views/ Login ChangePassword Profile Report          212
  views/admin/ Dashboard Users Periods Assignments Progress Backup   468
  views/evaluatee/MyEvaluation 109   views/evaluator/List Evaluate   139
Dockerfile ×2, nginx.conf, docker-compose.yml, .gitlab-ci.yml       174
docs/API.md
```

## แบ่งงาน 3 คน (09:00–15:00)

| เวลา | A — Back-end | B — Front-end | C — ฐานข้อมูล / DevOps / เอกสาร |
|---|---|---|---|
| 09:00–09:30 | ตกลง API ร่วมกัน (เปิด docs/API.md) | ตกลงหน้าจอ + เมนู | `init.sql` + `docker compose up` |
| 09:30–10:30 | db, utils, auth, routes/auth | main.js, api.js, store, App, Login, ChangePassword | Flow / ER diagram (draw.io) |
| 10:30–12:00 | routes/admin (users → periods → indicators → assignments) | Users, Periods, Assignments | Wireframe, API.md, ช่วยทดสอบ API |
| 12:00–12:30 | พัก | พัก | พัก |
| 12:30–13:45 | me.js, evaluator.js, report.js | MyEvaluation, evaluator/List, Evaluate | Dockerfile ×2, nginx, compose, .gitlab-ci.yml |
| 13:45–14:30 | dashboard, backup/restore, test | Dashboard, Progress, Report, Backup, Profile | push GitLab, deploy, ตรวจ DevTools |
| 14:30–15:00 | แก้บั๊กร่วมกัน + ซ้อมนำเสนอ | | |

**ลำดับความสำคัญถ้าเวลาไม่พอ:** login/JWT → CRUD ผู้ใช้/ตัวชี้วัด → ประเมินตนเอง+อัปโหลด → กรรมการให้คะแนน → รายงาน → Docker/CI → Dashboard → Backup

## จุดที่กรรมการมักตรวจ (อยู่ตรงไหนในโค้ด)

| เกณฑ์ | ไฟล์ |
|---|---|
| JWT + ตรวจบทบาท (401/403) | `backend/src/auth.js` |
| Validation + HTTP status | `utils.js` (`validate`), `server.js` (error handler) |
| อัปโหลดไฟล์ตรวจชนิด/ขนาด | `backend/src/upload.js` |
| ล็อกช่วงเวลาประเมิน | `utils.js` (`assertOpen`) ใช้ใน `me.js`, `evaluator.js` |
| ยืนยันผลต้องครบ + ห้ามแก้หลังยืนยัน | `evaluator.js` (`submit`, `editable`) |
| สูตรคะแนน | `utils.js` (`calcScore`) + test |
| ป้องกัน SQL Injection | ทุก query ใช้ `?` placeholder |
| Route guard ตามบทบาท | `frontend/src/main.js` |

เอกสารออกแบบ (draw.io) ใช้ของฉบับเต็มใน `../docs/design/` ได้เลย — เป็นตาราง 8 ตารางชุดเดียวกัน (ฉบับแข่งตัดคอลัมน์เสริมบางส่วนออก)

## ตรวจหน้าเว็บอัตโนมัติ (DevTools ไม่มี error)

```bash
# จาก root ของ repo ขณะระบบรันอยู่
PROFILE=contest BASE_URL=http://localhost:5173 node tools/ui-check/check.mjs
```
