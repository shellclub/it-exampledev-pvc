# ระบบประเมินบุคลากร (Personnel Evaluation System)

โปรเจคสำหรับฝึกซ้อมการแข่งขันทักษะวิชาชีพ **รายการที่ 57: ทักษะการพัฒนาระบบประเมินบุคลากรด้วยระบบเทคโนโลยีสารสนเทศสมัยใหม่** (ปวช. ปีการศึกษา 2569–2572)

เครื่องมือทุกตัวเลือกให้ตรงกับรายการที่คณะกรรมการเตรียมให้ในวันแข่ง (ข้อ 3.4.2)

| ส่วน | เทคโนโลยี |
|---|---|
| Backend | Node.js 24, Express, mysql2, jsonwebtoken, express-validator, multer, dotenv, cors |
| Frontend | Vue 3, Vite, Vuetify 3, Pinia, Vue Router, Axios, vee-validate + yup, jwt-decode, @mdi/font |
| Database | MariaDB 11.4 (เข้ากันได้กับ MySQL) + phpMyAdmin |
| DevOps | Docker / Docker Compose, GitLab CI/CD, Docker Registry |
| Test | `node:test` ที่มากับ Node.js (ไม่ต้องติดตั้งเพิ่ม) |

> ระบบจัดการรหัสผ่านใช้ `crypto.scrypt` ที่มากับ Node.js จึงไม่ต้องพึ่ง package เพิ่ม ช่วยลดความเสี่ยงในสนามแข่งที่อาจไม่มีอินเทอร์เน็ต

---

## เริ่มต้นใช้งาน

### วิธีที่ 1: Docker (รันทั้งระบบ)

```bash
cp .env.example .env
# ใส่ค่า JWT_SECRET ใน .env (สร้างด้วยคำสั่งด้านล่าง)
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

docker compose up -d --build
```

| บริการ | URL |
|---|---|
| เว็บแอป | http://localhost:8080 |
| API | http://localhost:3000/api/health |
| phpMyAdmin | http://localhost:8081 (user `eval_user` / `eval_pass`) |

### วิธีที่ 2: โหมดพัฒนา (แก้โค้ดแล้วเห็นผลทันที)

```bash
# 1) ฐานข้อมูล
cd database && docker compose up -d && cd ..

# 2) Backend  → http://localhost:3000/api
cd backend
cp .env.example .env          # ใส่ JWT_SECRET
npm install
npm run dev

# 3) Frontend → http://localhost:5173  (proxy /api ไป backend ให้อัตโนมัติ)
cd frontend
npm install
npm run dev
```

### บัญชีทดสอบ

| บทบาท | อีเมล | รหัสผ่าน |
|---|---|---|
| ฝ่ายบุคลากร | `admin@hr.local` | `Admin@1234` |
| ผู้รับการประเมิน | `teacher1@hr.local`, `teacher2@hr.local` | `Pass@1234` |
| กรรมการผู้ประเมิน | `committee1@hr.local`, `committee2@hr.local` | `Pass@1234` |

ข้อมูลตัวอย่าง: `teacher1` ประเมินตนเองแล้ว 3/4 ข้อ, `committee1` (ประธาน) ยืนยันผลแล้ว, `committee2` บันทึกร่างไว้ และ `teacher2` ยังไม่เริ่ม (ใช้ซ้อมขั้นตอนทั้งหมดตั้งแต่ต้นด้วย `teacher2` + `committee1`)

บัญชีที่ไม่ใช่ admin จะถูก **บังคับเปลี่ยนรหัสผ่าน** เมื่อเข้าใช้ครั้งแรก
ถ้าต้องการคืนข้อมูลเริ่มต้น ให้รัน `cd backend && npm run db:reset` (ข้อมูลเดิมจะหายทั้งหมด)

---

## โครงสร้างโปรเจค

```
├── database/
│   ├── init.sql              # schema 8 ตาราง + ข้อมูลตัวอย่าง
│   ├── Dockerfile            # MariaDB + init.sql
│   └── docker-compose.yml    # DB + phpMyAdmin (โหมดพัฒนา)
├── backend/
│   ├── src/
│   │   ├── app.js            # ประกอบ express app (ใช้ทั้ง server และ test)
│   │   ├── server.js         # จุดเริ่มโปรแกรม (รอ DB พร้อมแล้วค่อย listen)
│   │   ├── config/db.js      # mysql2 connection pool
│   │   ├── routes/           # กำหนด URL + middleware ของแต่ละ endpoint
│   │   ├── validators/       # กฎ express-validator
│   │   ├── controllers/      # อ่าน req แล้วส่ง res
│   │   ├── services/         # business logic + ตรวจสิทธิ์ระดับข้อมูล
│   │   ├── repositories/     # คำสั่ง SQL
│   │   ├── middleware/       # auth (JWT/role), validate, errorHandler
│   │   └── utils/            # response, AppError, password, score
│   └── tests/
│       ├── unit/             # ทดสอบฟังก์ชันเฉพาะจุด (รหัสผ่าน, คำนวณคะแนน)
│       └── api/              # ทดสอบ API จริงกับฐานข้อมูล
├── frontend/
│   └── src/
│       ├── plugins/vuetify.js
│       ├── router/           # route + guard (login, บทบาท, บังคับเปลี่ยนรหัส)
│       ├── stores/           # Pinia: auth, ui (snackbar)
│       ├── services/api.js   # axios + แนบ JWT + จัดการ 401/403
│       ├── schemas/          # yup schema สำหรับ validate ฟอร์ม
│       ├── layouts/          # เมนูข้าง + แถบบน (responsive)
│       ├── components/
│       └── views/
├── docs/
│   ├── training/             # คู่มือฝึกซ้อม: แผน 6 ชม., drills, นำเสนอ, คลังคำถาม, ตารางคะแนน
│   ├── design/               # ผังงาน, ER/Class Diagram, Wireframe (.drawio + ภาพตัวอย่าง) — ส่วนที่ 1–3
│   ├── API.md                # เอกสาร RESTful API (เกณฑ์ส่วนที่ 4 และข้อ 6.9–6.10)
│   └── DEPLOY.md             # Registry, GitLab CI/CD, SSH
├── contest-edition/          # ฉบับแข่ง ~2,000 บรรทัด ที่ทีม 3 คนทำทันใน 6 ชม. (Desktop อย่างเดียว) — ดู contest-edition/README.md
├── starter/                  # โครงตั้งต้นสำหรับแข่งจำลอง (ไม่มีโค้ดเฉลย) — สร้าง repo ด้วย tools/new-mock-repo.sh
├── tools/                    # ui-check (ตรวจ DevTools/Responsive), new-mock-repo.sh
├── docker-compose.yml        # รันทั้งระบบ
└── .gitlab-ci.yml
```

**ลำดับการทำงานของ 1 request ใน backend:**
`routes` → `authenticate` → `authorize(role)` → `validate(rules)` → `controller` → `service` → `repository` → MariaDB
ถ้ามี error ที่จุดไหน จะถูกส่งไปที่ `errorHandler` และตอบกลับเป็น `{ status: 'error', message, errors? }` เสมอ

---

## การทดสอบ

```bash
cd backend
npm test          # unit + API test — ใช้ฐานข้อมูล eval_test แยกต่างหาก (รีเซ็ตอัตโนมัติ ไม่กระทบข้อมูลที่ใช้งาน)
npm run test:unit # เฉพาะ unit test ไม่ต้องใช้ฐานข้อมูล
npm run lint

cd ../frontend
npm run lint
npm run build
```

### ตรวจหน้าเว็บอัตโนมัติ: DevTools + Responsive (เกณฑ์ 7.7, 7.10)

```bash
docker compose up -d                      # หรือรัน backend + frontend โหมดพัฒนา
node tools/ui-check/check.mjs             # ตรวจ http://localhost:8080
BASE_URL=http://localhost:5173 node tools/ui-check/check.mjs   # ตรวจกับ vite dev server (เห็น warning ของ Vue ด้วย)
```

สคริปต์ใช้ Chrome แบบ headless (ถ้าเป็น Windows/Linux ให้ตั้งค่า `CHROME_PATH`) เปิดทุกหน้าของทั้ง 3 บทบาท ทั้งจอ Desktop 1440px และมือถือ 390px แล้วรายงานว่า:
- Console มี error หรือ warning หรือไม่
- Network มี request ที่ล้มเหลว (HTTP ≥ 400) หรือไม่
- หน้ากว้างเกินจอจนต้องเลื่อนแนวนอนหรือไม่

ผลอยู่ที่ `ui-check-output/report.md` พร้อมภาพหน้าจอทุกหน้า ใช้เป็นหลักฐานตอนนำเสนอได้
สคริปต์จะสร้างผู้ใช้ทดสอบชั่วคราวแล้วลบทิ้งเอง จึงไม่กระทบข้อมูลที่ใช้งานอยู่

ถ้าจะสาธิตใน DevTools ด้วยมือ ให้กด `F12` → ดูแท็บ Console / Network แล้วกด `Ctrl+Shift+M` เพื่อสลับเป็นจอมือถือ

เคสที่ทดสอบแล้ว (85 tests): login ถูก/ผิด/ไม่กรอก (7.1), เพิ่มผู้ใช้/รอบ/ตัวชี้วัด/มอบหมาย (7.2), แก้ไขแล้วอ่านกลับ (7.3), validate ช่องว่าง/อีเมล/ความยาว/วันที่/น้ำหนักรวม (7.4), คำนวณคะแนนถ่วงน้ำหนัก/ร้อยละ/สถานะรอบ (7.5), GET/POST/PUT/DELETE (7.6), อัปโหลดไฟล์ถูก/ผิดประเภท, ขั้นตอนประเมินตนเอง → กรรมการให้คะแนน → ลายเซ็น → ยืนยันผล, สิทธิ์ 401/403/404/409, ปิดรอบแล้วบันทึกไม่ได้, Dashboard/รายงานสรุป/CSV, ตรวจพบข้อมูลเสีย, สำรอง → ลบ → กู้คืนได้ครบ, ไฟล์สำรองเสียถูกปฏิเสธ

> ฐานข้อมูล `eval_test` ถูกสร้างอัตโนมัติเมื่อสร้าง container ฐานข้อมูลครั้งแรก ถ้าใช้ volume เดิมที่สร้างก่อนหน้านี้ ให้สร้างเองครั้งเดียว:
> `docker exec eval-mysql mariadb -uroot -prootpass -e "CREATE DATABASE IF NOT EXISTS eval_test; GRANT ALL ON eval_test.* TO 'eval_user'@'%';"`

---

## ความคืบหน้าตามเกณฑ์การให้คะแนน

- [x] **เฟส 0** ปรับโครงสร้าง: MariaDB, Node 24, Docker Compose, GitLab CI ที่ deploy ได้จริง (7.8, 7.9)
- [x] **เฟส 1** Auth + โครง API: JWT, RBAC, validation, response มาตรฐาน, จัดการผู้ใช้, reset password, บังคับเปลี่ยนรหัสครั้งแรก (6.1–6.12, 5.1.5–5.1.7, 5.2.1–5.2.2)
- [x] **เฟส 2** ฝ่ายบุคลากร: รอบประเมิน (เปิด–ปิด), หัวข้อ, ตัวชี้วัด (มี/ไม่มี, สเกล 1–4 + คำอธิบายระดับ, น้ำหนักรวม ≤ 100), มอบหมายกรรมการ + บทบาทประธาน/กรรมการร่วม, ติดตามสถานะกรรมการ, ร้อยละการบันทึก, สรุปรายกรรมการ/รายบุคคล, รายงานรายบุคคลพิมพ์เป็น PDF ได้ (5.1.1–5.1.13)
- [x] **เฟส 3** ผู้รับการประเมิน: ประเมินตนเอง (บันทึกทันทีเมื่อเลือก), รายละเอียด/หลักฐานหลายรายการ, upload PDF/รูป/URL ตามที่ตัวชี้วัดกำหนด, สถานะรายตัวชี้วัด, Export PDF, ดูความเห็นกรรมการ (5.2.1–5.2.9, 6.5)
- [x] **เฟส 4** กรรมการ: รายชื่อที่ต้องประเมิน, ดูหลักฐาน/คะแนนตนเอง, ให้คะแนน + ความเห็นรายตัวชี้วัด, บันทึก/แก้ไขร่าง, ความเห็นสรุป, ตารางสรุปผล, ลายเซ็น (วาดบนจอ/อัปโหลด), ยืนยันส่งผล (5.3.1–5.3.10)
- [x] **เฟส 5** โจทย์พิเศษ: Dashboard พร้อมกราฟ (สลับเป็นตารางได้), ตรวจสอบความถูกต้องของข้อมูล 12 รายการ, รายงานสรุปผล + จัดอันดับ + CSV/พิมพ์, สำรอง/กู้คืนข้อมูล (ดาวน์โหลด, เก็บบนเซิร์ฟเวอร์, สำรองอัตโนมัติก่อนกู้คืน) (8.1–8.5)
- [x] **เฟส 6** ตรวจ DevTools (Console/Network) และ Responsive ทุกหน้าอัตโนมัติด้วย `tools/ui-check` และปรับหน้าจอมือถือ (7.7, 7.10)
- [x] **เฟส 7** เอกสารออกแบบ draw.io: ผังงาน 4 แผ่น + Use Case, ER + Class Diagram, Wireframe 5 หน้าจอ พร้อมภาพตัวอย่างและเหตุผลการออกแบบ — [docs/design](docs/design/README.md) (ส่วนที่ 1–3)
- [x] **เฟส 8** คู่มือฝึกซ้อม: แผน 6 ชั่วโมง, แบบฝึกจับเวลา, โครงนำเสนอ 20 นาที, คลังคำถามกรรมการ, ตารางเกณฑ์คะแนน — [docs/training](docs/training/README.md) (ส่วนที่ 9)

---

## หมายเหตุสำหรับนักศึกษา

👉 เริ่มฝึกที่ **[docs/training/README.md](docs/training/README.md)**

- วันแข่ง **นำโค้ดเข้าห้องไม่ได้** (ข้อ 3.3.6) เป้าหมายจึงเป็นการ *เข้าใจและเขียนเองได้* ไม่ใช่การจำไฟล์นี้ไปคัดลอก
- ลองซ้อมโดยลบโฟลเดอร์ `backend/src` แล้วเขียนใหม่ จับเวลาดูว่าใช้กี่นาที
- ทุกไฟล์มีคอมเมนต์ภาษาไทยอธิบายว่า *ทำไม* ถึงเขียนแบบนั้น ใช้เตรียมตอบคำถามกรรมการ (ข้อ 9.1)
