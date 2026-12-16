# แข่งจำลอง — ระบบประเมินบุคลากร (6 ชั่วโมง)

repo นี้เป็น **โครงตั้งต้นแบบเดียวกับที่คณะกรรมการเตรียมให้ในวันแข่ง** มีแค่ template ที่ติดตั้ง package ไว้แล้วกับ Docker ของฐานข้อมูล ส่วนระบบทั้งหมดทีมต้องสร้างเองภายในเวลาที่กำหนด

- โจทย์และสิ่งที่ต้องส่ง → [MOCK-TASK.md](MOCK-TASK.md)
- เกณฑ์ให้คะแนน 100 คะแนน (ครูใช้ตรวจ) → [SCORESHEET.md](SCORESHEET.md)

## กติกา

1. เวลา **09:00–15:00** รวมพักกลางวัน
2. ห้ามเปิดโค้ดเฉลยหรือโปรเจคเก่า ห้ามใช้ AI ช่วยเขียนโค้ด (ให้เหมือนในสนาม) อ่านเอกสารทางการของเครื่องมือได้ตามที่สนามอนุญาต
3. ทีมละ 3 คน ใช้เครื่องได้ 2 เครื่อง
4. ส่งงานด้วยการ push ขึ้น GitLab และแสดงผลบนเครื่องแม่ข่ายที่ครูกำหนด

## สิ่งที่มีให้แล้ว

```
├── docker-compose.yml      # MariaDB + phpMyAdmin (http://localhost:8081)
├── database/init.sql       # ว่าง — เขียน schema และข้อมูลเริ่มต้นเอง
├── backend/                # Express (ติดตั้ง package ตามข้อ 3.4.2.11 แล้ว) มีแค่ GET /api/health
├── frontend/               # Vue 3 + Vite + Vuetify + Pinia + Router (ข้อ 3.4.2.12) มีแค่หน้าต้อนรับ
└── docs/
    ├── API.md              # หัวข้อเอกสาร API (เขียนเนื้อหาเอง)
    └── design/             # วางไฟล์ .drawio ที่นี่
```

**สิ่งที่ยังไม่มีและต้องทำเอง:** ตารางฐานข้อมูล, API ทั้งหมด, JWT, หน้าจอทุกหน้า, Dockerfile, `.gitlab-ci.yml`, unit test และเอกสารออกแบบทั้งหมด

## เริ่มต้น

```bash
# 1) ฐานข้อมูล
docker compose up -d
#    MariaDB: localhost:3306  user eval_user / eval_pass  database eval_db
#    phpMyAdmin: http://localhost:8081

# 2) Back-end → http://localhost:3000/api/health
cd backend
cp .env.example .env
npm install
npm run dev

# 3) Front-end → http://localhost:5173  (เรียก /api จะส่งต่อไป back-end ให้อัตโนมัติ)
cd frontend
npm install
npm run dev
```

ต้องใช้ Node.js 24 ขึ้นไป, Docker Desktop และ draw.io (offline)

## ส่งงาน

```bash
git add -A
git commit -m "feat: ..."
git push
```

commit บ่อย ๆ ทุก 20–30 นาที เพราะประวัติ commit คือหลักฐานการทำงานร่วมกัน (ข้อ 9.2)
