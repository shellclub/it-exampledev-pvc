# RESTful API — ระบบประเมินบุคลากร

Base URL: `http://localhost:3000/api` (ผ่าน frontend/nginx ใช้ `/api`)

> สถานะเอกสาร: **เฟส 5** ครบทั้ง 3 บทบาท และโจทย์พิเศษ (Dashboard, ตรวจสอบข้อมูล, รายงานสรุป/CSV, Backup/Restore)

## 1. หลักการออกแบบ

| หลัก | รายละเอียด |
|---|---|
| Resource เป็นคำนามพหูพจน์ | `/users`, `/periods`, `/indicators`, `/assignments` |
| HTTP Method ตามความหมาย | `GET` อ่าน, `POST` สร้าง, `PUT` แก้ไข, `DELETE` ลบ |
| Path parameter | ระบุ resource ตัวเดียว เช่น `/users/{id}` |
| Query parameter | กรอง ค้นหา แบ่งหน้า เช่น `/users?role=evaluator&page=1` |
| Body (JSON) | ข้อมูลที่จะสร้างหรือแก้ไข |

### รูปแบบ Response มาตรฐาน

สำเร็จ:
```json
{ "status": "success", "message": "สำเร็จ", "data": { } }
```

ผิดพลาด:
```json
{
  "status": "error",
  "message": "ข้อมูลไม่ครบหรือไม่ถูกต้อง",
  "errors": [{ "field": "email", "location": "body", "message": "รูปแบบอีเมลไม่ถูกต้อง" }]
}
```

### HTTP Status Code ที่ใช้

| Code | ความหมาย | ตัวอย่างกรณี |
|---|---|---|
| 200 | OK | อ่าน, แก้ไข, ลบสำเร็จ |
| 201 | Created | เพิ่มผู้ใช้สำเร็จ |
| 400 | Bad Request | ข้อมูลไม่ครบ, อีเมลผิดรูปแบบ, id ไม่ใช่ตัวเลข, JSON ผิด |
| 401 | Unauthorized | ไม่มี token, token ปลอมหรือหมดอายุ, login ผิด |
| 403 | Forbidden | บทบาทไม่มีสิทธิ์, ยังไม่เปลี่ยนรหัสผ่านครั้งแรก (`MUST_CHANGE_PASSWORD`) |
| 404 | Not Found | ไม่พบข้อมูล, ไม่พบ endpoint |
| 409 | Conflict | อีเมลซ้ำ |
| 500 | Internal Server Error | ข้อผิดพลาดที่ไม่คาดคิด (ไม่เปิดเผยรายละเอียดภายใน) |

## 2. ความปลอดภัย

1. **JWT (HS256)** ลงนามด้วย `JWT_SECRET` ฝั่งเซิร์ฟเวอร์ อายุตาม `JWT_EXPIRES_IN` (ค่าเริ่มต้น 8 ชั่วโมง)
   ส่งมากับทุก request ในรูป `Authorization: Bearer <token>`
2. **ตรวจสิทธิ์ตามบทบาท (RBAC)** ใช้ middleware `authorize('admin')` มี 3 บทบาท:
   `admin` (ฝ่ายบุคลากร), `evaluatee` (ผู้รับการประเมิน), `evaluator` (กรรมการ)
3. **บังคับเปลี่ยนรหัสผ่านครั้งแรก**: ถ้ายังไม่เปลี่ยน ทุก API (ยกเว้น `/auth/*`) จะตอบ 403
4. **รหัสผ่าน** เก็บเป็น hash ด้วย `scrypt` และ salt สุ่ม ไม่เก็บข้อความจริง
5. **Validation** ด้วย express-validator ทุก endpoint และใช้ SQL แบบ placeholder (`?`) เพื่อกัน SQL Injection
6. ข้อความเมื่อ login ผิดเป็นข้อความเดียวกัน ไม่ว่าอีเมลจะมีในระบบหรือไม่ เพื่อไม่บอกใบ้ผู้โจมตี

## 3. Endpoints

ช่อง "สิทธิ์": 🌐 = ไม่ต้อง login, 🔑 = login แล้วทุกบทบาท, 👤 = admin หรือเจ้าของข้อมูล, 🛡️ = admin

### 3.1 Health

| Method | Path | สิทธิ์ | คำอธิบาย |
|---|---|---|---|
| GET | `/health` | 🌐 | ตรวจว่า API และฐานข้อมูลพร้อม (200 หรือ 503) |

### 3.2 Auth

#### `POST /auth/login` 🌐 เข้าสู่ระบบ

| ที่มา | ชื่อ | ชนิด | บังคับ | กฎ |
|---|---|---|---|---|
| body | `email` | string | ✔ | รูปแบบอีเมล, ≤ 100 ตัว |
| body | `password` | string | ✔ | |

```json
// 200
{
  "status": "success",
  "message": "เข้าสู่ระบบสำเร็จ",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIs...",
    "user": { "id": 1, "email": "admin@hr.local", "fullName": "ผู้ดูแลฝ่ายบุคลากร",
              "position": "เจ้าหน้าที่บุคลากร", "department": "งานบุคลากร",
              "role": "admin", "mustChangePassword": false }
  }
}
// 401
{ "status": "error", "message": "อีเมลหรือรหัสผ่านไม่ถูกต้อง" }
```

#### `GET /auth/me` 🔑 ข้อมูลผู้ใช้ปัจจุบัน
ไม่มี parameter, ตอบ 200 พร้อม `data` เป็น user หรือ 401

#### `PUT /auth/change-password` 🔑 เปลี่ยนรหัสผ่าน

| ที่มา | ชื่อ | ชนิด | บังคับ | กฎ |
|---|---|---|---|---|
| body | `currentPassword` | string | ✔ | ต้องตรงกับรหัสเดิม |
| body | `newPassword` | string | ✔ | 8–64 ตัว, มีตัวอักษรอังกฤษและตัวเลข, ห้ามซ้ำรหัสเดิม |

ตอบ 200 พร้อม `data: { token, user }` ซึ่งเป็น **token ใหม่** ที่ปลดสถานะบังคับเปลี่ยนรหัสแล้ว หรือ 400 ถ้ารหัสเดิมผิด

### 3.3 Users (จัดการผู้ใช้)

#### `GET /users` 🛡️ รายชื่อผู้ใช้ (ค้นหาและแบ่งหน้า)

| ที่มา | ชื่อ | ชนิด | บังคับ | คำอธิบาย |
|---|---|---|---|---|
| query | `role` | string | | `admin` / `evaluatee` / `evaluator` |
| query | `search` | string | | ค้นจากชื่อ อีเมล หรือแผนก |
| query | `page` | int | | ค่าเริ่มต้น 1 |
| query | `limit` | int | | 1–100, ค่าเริ่มต้น 20 |

```json
// 200  GET /users?role=evaluator&limit=1
{ "status": "success", "message": "สำเร็จ",
  "data": { "items": [ { "id": 4, "email": "committee1@hr.local", "role": "evaluator", "...": "..." } ],
            "pagination": { "page": 1, "limit": 1, "total": 2, "totalPages": 2 } } }
```

#### `GET /users/{id}` 👤 ดูผู้ใช้ 1 คน

| ที่มา | ชื่อ | ชนิด | กฎ |
|---|---|---|---|
| path | `id` | int | ≥ 1 (ไม่ใช่ตัวเลขได้ 400) |

ตอบ 200, 403 (ดูข้อมูลของคนอื่นโดยไม่ใช่ admin) หรือ 404

#### `POST /users` 🛡️ เพิ่มผู้ใช้ (ผู้รับการประเมินหรือกรรมการ)

| ที่มา | ชื่อ | ชนิด | บังคับ | กฎ |
|---|---|---|---|---|
| body | `email` | string | ✔ | รูปแบบอีเมล, ไม่ซ้ำ |
| body | `password` | string | ✔ | รหัสผ่านเริ่มต้น (กฎเดียวกับ newPassword) |
| body | `fullName` | string | ✔ | ≤ 150 ตัว |
| body | `position` | string | | ≤ 100 ตัว |
| body | `department` | string | | ≤ 100 ตัว |
| body | `role` | string | ✔ | `admin` / `evaluatee` / `evaluator` |

ตอบ 201 พร้อม user ใหม่ (`mustChangePassword: true`), 400 หรือ 409

#### `PUT /users/{id}` 👤 แก้ไขผู้ใช้
body เหมือน POST แต่ทุกช่องไม่บังคับ และไม่มี `password`
- admin แก้ได้ทุกช่อง (แต่เปลี่ยนบทบาทของตัวเองไม่ได้)
- ผู้ใช้ทั่วไปแก้ได้เฉพาะ `fullName`, `position`, `department` ของตัวเอง

ตอบ 200 พร้อมข้อมูลหลังแก้ไข, 400, 403, 404 หรือ 409

#### `PUT /users/{id}/reset-password` 🛡️ คืนค่ารหัสผ่าน

```json
// 200
{ "status": "success",
  "message": "รีเซ็ตรหัสผ่านสำเร็จ ผู้ใช้ต้องเปลี่ยนรหัสผ่านเมื่อเข้าสู่ระบบครั้งถัดไป",
  "data": { "userId": 2, "email": "teacher1@hr.local", "tempPassword": "q8Zk1_Lm3P" } }
```

#### `DELETE /users/{id}` 🛡️ ลบผู้ใช้
ตอบ 200, 400 (ลบตัวเอง) หรือ 404 ข้อมูลการประเมินที่เกี่ยวข้องจะถูกลบตาม (ON DELETE CASCADE)

### 3.4 รอบการประเมิน (Periods)

`status` คำนวณจากวันที่ปัจจุบัน (เวลาไทย): `open` = เปิดประเมิน, `upcoming` = ยังไม่ถึงวันเริ่ม, `closed` = เลยวันสิ้นสุด, `inactive` = ฝ่ายบุคลากรปิดระบบเอง

| Method | Path | สิทธิ์ | คำอธิบาย |
|---|---|---|---|
| GET | `/periods` | 🔑 | รายการรอบทั้งหมด พร้อม `topicCount`, `indicatorCount`, `totalWeight`, `assignmentCount` |
| GET | `/periods/{id}` | 🔑 | รอบเดียว พร้อม `topics[].indicators[]` และ `totalWeight` |
| POST | `/periods` | 🛡️ | เพิ่มรอบ |
| PUT | `/periods/{id}` | 🛡️ | แก้ไขรอบ (ส่งเฉพาะฟิลด์ที่ต้องการแก้) |
| DELETE | `/periods/{id}` | 🛡️ | ลบรอบ พร้อมหัวข้อ ตัวชี้วัด การมอบหมาย และคะแนนทั้งหมด |

| ที่มา | ชื่อ | ชนิด | บังคับ (POST) | กฎ |
|---|---|---|---|---|
| body | `name` | string | ✔ | ≤ 150 ตัว |
| body | `startDate` | string | ✔ | `YYYY-MM-DD` |
| body | `endDate` | string | ✔ | `YYYY-MM-DD` และต้องไม่ก่อน `startDate` |
| body | `isActive` | boolean | | ค่าเริ่มต้น `true` |

```json
// 201  POST /periods
{ "status": "success", "message": "เพิ่มรอบการประเมินสำเร็จ",
  "data": { "id": 2, "name": "ภาคเรียนที่ 1/2570", "startDate": "2027-05-15", "endDate": "2027-09-30",
            "isActive": true, "status": "upcoming" } }
// 400  วันสิ้นสุดก่อนวันเริ่ม
{ "status": "error", "message": "วันสิ้นสุดต้องไม่ก่อนวันเริ่มต้น",
  "errors": [{ "field": "endDate", "message": "วันสิ้นสุดต้องไม่ก่อนวันเริ่มต้น" }] }
```

### 3.5 หัวข้อการประเมิน (Topics)

| Method | Path | สิทธิ์ | Body |
|---|---|---|---|
| POST | `/topics` | 🛡️ | `periodId`* (int), `name`* (≤ 255), `sortOrder` (int, ไม่ส่ง = ต่อท้าย) |
| PUT | `/topics/{id}` | 🛡️ | `name`, `sortOrder` |
| DELETE | `/topics/{id}` | 🛡️ | ลบหัวข้อพร้อมตัวชี้วัดในหัวข้อ |

ดูรายการหัวข้อได้จาก `GET /periods/{id}`

### 3.6 ตัวชี้วัด (Indicators)

| Method | Path | สิทธิ์ | คำอธิบาย |
|---|---|---|---|
| GET | `/indicators?periodId=&topicId=` | 🔑 | ตัวชี้วัดของหัวข้อ หรือของรอบ (ไม่ระบุทั้งคู่ = รอบที่เปิดอยู่) |
| POST | `/indicators` | 🛡️ | เพิ่มตัวชี้วัด |
| PUT | `/indicators/{id}` | 🛡️ | แก้ไข (ย้ายหัวข้อได้เฉพาะภายในรอบเดียวกัน) |
| DELETE | `/indicators/{id}` | 🛡️ | ลบ |

| ที่มา | ชื่อ | ชนิด | บังคับ (POST) | กฎ |
|---|---|---|---|---|
| body | `topicId` | int | ✔ | ต้องมีหัวข้อนี้อยู่จริง (ไม่มีได้ 404) |
| body | `name` | string | ✔ | ≤ 255 ตัว |
| body | `description` | string | | ≤ 2000 ตัว |
| body | `weight` | number | ✔ | > 0 และ ≤ 100 **และน้ำหนักรวมทั้งรอบต้องไม่เกิน 100** |
| body | `evalType` | string | ✔ | `scale_4` (ระดับ 1–4) หรือ `yes_no` (มี = 1 / ไม่มี = 0) |
| body | `evidenceType` | string | | `any` (ค่าเริ่มต้น) / `pdf` / `image` / `url` |
| body | `sortOrder` | int | | ไม่ส่ง = ต่อท้าย |

```json
// 400  น้ำหนักรวมเกิน
{ "status": "error", "message": "น้ำหนักรวมเกิน 100 (กำหนดได้อีกไม่เกิน 10)",
  "errors": [{ "field": "weight", "message": "กำหนดได้ไม่เกิน 10" }] }
```

### 3.7 มอบหมายกรรมการ (Assignments) 🛡️

| Method | Path | คำอธิบาย |
|---|---|---|
| GET | `/assignments?periodId=&evaluateeId=&evaluatorId=&status=` | ค้นหาการมอบหมาย (ไม่ระบุ `periodId` = รอบที่เปิดอยู่) ประธานแสดงก่อนเสมอ |
| POST | `/assignments` | มอบหมาย: `periodId`*, `evaluateeId`*, `evaluatorId`*, `committeeRole`* (`chair` / `member`) |
| PUT | `/assignments/{id}` | เปลี่ยนบทบาท: `committeeRole`* |
| DELETE | `/assignments/{id}` | ยกเลิกการมอบหมาย |

กฎทางธุรกิจ:
- `evaluateeId` ต้องเป็นผู้ใช้บทบาท `evaluatee` และ `evaluatorId` ต้องเป็น `evaluator` (ไม่ตรงได้ 400 พร้อมชื่อ field)
- กรรมการคนเดิมถูกมอบหมายให้ผู้รับการประเมินคนเดิมซ้ำไม่ได้ (409)
- ผู้รับการประเมิน 1 คนมีประธานได้คนเดียวต่อรอบ (409)
- เมื่อกรรมการยืนยันผลแล้ว (`status = submitted`) จะเปลี่ยนบทบาทหรือยกเลิกไม่ได้ (400)

`status` ของการมอบหมาย: `pending` = ยังไม่ได้ประเมิน, `draft` = บันทึกร่างคะแนน, `submitted` = ยืนยันผลแล้ว

### 3.8 รายงาน (Reports) 🛡️

ทุก endpoint รับ `?periodId=` ถ้าไม่ระบุจะใช้รอบที่เปิดอยู่

**สูตรคำนวณ**
- คะแนนถ่วงน้ำหนัก = Σ (คะแนนที่ได้ ÷ คะแนนเต็มของตัวชี้วัด × น้ำหนัก) โดยคะแนนเต็มของ `scale_4` = 4 และ `yes_no` = 1
- ผลสุดท้าย = ค่าเฉลี่ยคะแนนจากกรรมการที่ **ยืนยันผลแล้ว** เท่านั้น
- ระดับผล: ≥ 90 ดีเยี่ยม, ≥ 80 ดีมาก, ≥ 70 ดี, ≥ 60 พอใช้, ต่ำกว่านั้น ต้องปรับปรุง
- ร้อยละการบันทึกข้อมูล = จำนวนตัวชี้วัดที่ประเมินตนเองแล้ว ÷ จำนวนตัวชี้วัดทั้งหมด × 100

| Method | Path | คำอธิบาย |
|---|---|---|
| GET | `/reports/progress` | ผู้รับการประเมินทุกคน: `progressPercent`, จำนวนหลักฐาน, สถานะของกรรมการแต่ละคน และ `summary` ภาพรวม |
| GET | `/reports/evaluators` | กรรมการทุกคน: ได้รับมอบหมายกี่คน ยืนยันแล้วกี่คน และคะแนนที่ให้แต่ละคน |
| GET | `/reports/evaluatees/{id}` | รายงานรายบุคคล: คะแนนตนเองและคะแนนจากกรรมการรายตัวชี้วัด (จัดกลุ่มตามหัวข้อ), ผลรวม, ความคิดเห็น และลายเซ็น |

```json
// 200  GET /reports/evaluatees/2  (ตัดให้สั้น)
{ "status": "success", "message": "สำเร็จ",
  "data": {
    "evaluatee": { "id": 2, "fullName": "สมชาย ใจดี" },
    "progress": { "totalIndicators": 4, "scoredCount": 3, "percent": 75 },
    "selfResult": { "total": 67.5, "maxTotal": 100, "percent": 67.5, "scoredCount": 3 },
    "evaluators": [
      { "assignmentId": 1, "evaluatorName": "ประเสริฐ มั่นคง", "committeeRole": "chair", "status": "submitted",
        "result": { "total": 67.5, "maxTotal": 100, "percent": 67.5, "scoredCount": 4 } }
    ],
    "final": { "total": 67.5, "percent": 67.5, "grade": "พอใช้", "evaluatorCount": 1 },
    "topics": [ { "id": 1, "name": "ด้านการจัดการเรียนการสอน",
      "indicators": [ { "id": 1, "name": "การจัดทำแผนการจัดการเรียนรู้", "weight": 30, "evalType": "scale_4",
                        "maxScore": 4, "selfScore": 4, "evidenceCount": 2,
                        "scores": [ { "assignmentId": 1, "score": 4, "comment": "แผนครบถ้วนทุกรายวิชา" } ],
                        "averageScore": 4 } ] } ]
  } }
// 404  id ไม่ใช่ผู้รับการประเมิน
{ "status": "error", "message": "ไม่พบผู้รับการประเมิน" }
```

### 3.9 ผู้รับการประเมิน (Me) — บทบาท `evaluatee` เท่านั้น

ทำงานกับข้อมูลของผู้ที่ login อยู่เท่านั้น ไม่มี id ของผู้ใช้ใน URL จึงเข้าถึงข้อมูลคนอื่นไม่ได้
การบันทึกและแก้ไขทำได้เฉพาะเมื่อรอบมีสถานะ `open` ถ้าไม่ใช่จะตอบ **403** พร้อมเหตุผล

| Method | Path | คำอธิบาย |
|---|---|---|
| GET | `/me/evaluation?periodId=` | แบบประเมินของฉัน: หัวข้อ → ตัวชี้วัด (`selfScore`, `evidences[]`, `status`), `progress`, `selfResult`, `committees[]` (ความเห็นแสดงเฉพาะกรรมการที่ยืนยันผลแล้ว), `canEdit` |
| PUT | `/me/self-assessments/{indicatorId}` | กรอกหรือแก้คะแนนตนเอง body: `{ "score": 3 }` (`null` = ล้างคะแนน) |
| POST | `/me/indicators/{indicatorId}/evidences` | เพิ่มรายละเอียดหรือหลักฐาน (**multipart/form-data**) |
| PUT | `/me/evidences/{id}` | แก้ `description`, `url` (ถ้าต้องการเปลี่ยนไฟล์ให้ลบแล้วเพิ่มใหม่) |
| DELETE | `/me/evidences/{id}` | ลบหลักฐาน พร้อมไฟล์บนเซิร์ฟเวอร์ |
| GET | `/me/report?periodId=` | รายงานของฉัน (รูปแบบเดียวกับ 3.8 แต่แสดงเฉพาะกรรมการที่ยืนยันผลแล้ว) ใช้สำหรับ Export PDF |

**สถานะรายตัวชี้วัด (`status`)**: `complete` = มีคะแนนและหลักฐาน, `partial` = มีอย่างใดอย่างหนึ่ง, `empty` = ยังไม่บันทึก

**POST `/me/indicators/{indicatorId}/evidences`** (multipart/form-data)

| ที่มา | ชื่อ | ชนิด | กฎ |
|---|---|---|---|
| path | `indicatorId` | int | |
| form | `description` | text | ≤ 2000 ตัว |
| form | `url` | text | ขึ้นต้นด้วย `http://` หรือ `https://`, ≤ 500 ตัว |
| form | `file` | file | `.pdf .jpg .jpeg .png .webp` ไม่เกิน 5 MB |

- ต้องส่งอย่างน้อย 1 อย่าง และ 1 ตัวชี้วัดมีได้หลายรายการ
- ไฟล์หรือลิงก์ต้องตรงกับ `evidenceType` ของตัวชี้วัด (`pdf`, `image`, `url`, `any`) ถ้าไม่ตรงได้ 400 และไฟล์ที่อัปโหลดจะถูกลบทิ้ง

```bash
curl -X POST http://localhost:3000/api/me/indicators/1/evidences \
  -H "Authorization: Bearer <token>" \
  -F "description=แผนการสอนวิชาเว็บ" \
  -F "file=@lesson-plan.pdf;type=application/pdf"
```
```json
// 201
{ "status": "success", "message": "เพิ่มหลักฐานแล้ว",
  "data": { "id": 5, "indicatorId": 1, "description": "แผนการสอนวิชาเว็บ", "url": null,
            "fileUrl": "/uploads/evidences/1797393278253-07fbcdcbabe07e9d.pdf", "fileType": "pdf",
            "originalName": "lesson-plan.pdf" } }
// 400
{ "status": "error", "message": "ตัวชี้วัดนี้กำหนดให้แนบไฟล์ PDF เท่านั้น" }
// 403
{ "status": "error", "message": "หมดเวลาการประเมินแล้ว — ไม่สามารถบันทึกข้อมูลได้" }
```

### 3.10 กรรมการผู้ประเมิน (Evaluator) — บทบาท `evaluator` เท่านั้น

เข้าถึงได้เฉพาะการมอบหมายของตนเอง ถ้าเปิดของกรรมการคนอื่นจะได้ **403**

| Method | Path | คำอธิบาย |
|---|---|---|
| GET | `/evaluator/assignments?periodId=` | ผู้รับการประเมินที่ต้องประเมิน พร้อมสถานะ ความคืบหน้า คะแนน และ `summary` แยกตามสถานะ |
| GET | `/evaluator/assignments/{id}` | ข้อมูลผู้รับการประเมิน, ตัวชี้วัด (`selfScore`, `evidences[]`, `evaluatorScore`, `evaluatorComment`), `evaluatorResult`, `grade`, `missing[]`, `readyToSubmit`, `canEdit` |
| PUT | `/evaluator/assignments/{id}` | ให้คะแนน, เขียนความเห็น และบันทึกร่าง (สถานะเปลี่ยนเป็น `draft`) แก้ไขซ้ำได้จนกว่าจะยืนยัน |
| POST | `/evaluator/assignments/{id}/signature` | แนบลายเซ็น (multipart, ฟิลด์ `signature`, รูป PNG/JPG/WEBP ไม่เกิน 2 MB) แทนที่ลายเซ็นเดิม |
| POST | `/evaluator/assignments/{id}/submit` | ยืนยันและส่งผล หลังจากนี้แก้ไขไม่ได้ |

**PUT `/evaluator/assignments/{id}`** body (JSON):

```json
{
  "scores": [
    { "indicatorId": 1, "score": 4, "comment": "แผนครบถ้วน" },
    { "indicatorId": 4, "score": 1 }
  ],
  "overallComment": "ปฏิบัติงานได้ดี ควรเพิ่มการเผยแพร่ผลงาน"
}
```
- `score`: `scale_4` ใช้ 1–4, `yes_no` ใช้ 0 หรือ 1, `null` = ยังไม่ให้คะแนน
- ส่งเฉพาะตัวชี้วัดที่ต้องการบันทึกก็ได้ ระบบใช้ upsert
- บันทึกคะแนนทั้งชุดใน transaction เดียว ถ้าข้อใดผิดจะไม่บันทึกเลยสักข้อ

**เงื่อนไขการยืนยันผล** (ถ้าไม่ครบได้ 400 และ `errors` บอกสิ่งที่ขาด):
1. ให้คะแนนครบทุกตัวชี้วัด
2. มีความคิดเห็นสรุป
3. แนบลายเซ็นแล้ว
4. รอบอยู่ในสถานะเปิด

```json
// 400  POST /evaluator/assignments/3/submit
{ "status": "error", "message": "ข้อมูลยังไม่ครบ ไม่สามารถยืนยันผลได้",
  "errors": [ { "field": "scores", "message": "ยังไม่ได้ให้คะแนน 2 ตัวชี้วัด" },
              { "field": "signature", "message": "ยังไม่ได้แนบลายเซ็น" } ] }
```

> **หมายเหตุด้านความปลอดภัยของไฟล์**: ไฟล์ใน `/uploads` เปิดได้โดยไม่ต้องใช้ token เพราะลิงก์ในหน้าเว็บแนบ header ไม่ได้
> แต่ชื่อไฟล์ถูกสุ่มใหม่ (เวลา + 16 hex) จึงเดา URL ไม่ได้ ถ้าต้องการปลอดภัยกว่านี้ให้ทำ endpoint ดาวน์โหลดที่ตรวจ JWT แทน

### 3.11 โจทย์พิเศษ (ส่วนที่ 8) 🛡️

ทุก endpoint รับ `?periodId=` ถ้าไม่ระบุจะใช้รอบที่เปิดอยู่

| Method | Path | เกณฑ์ | คำอธิบาย |
|---|---|---|---|
| GET | `/dashboard` | 8.1 | `totals`, `assignmentStatus`, `selfAssessment`, `results`, `gradeDistribution`, `topicAverages`, `departments`, `recentSubmissions` |
| GET | `/reports/validation` | 8.2 | ตรวจความถูกต้องของข้อมูลทั้งรอบ: `ok`, `summary` {error, warning, info}, `issues[]` {level, code, message, count, items} |
| GET | `/reports/summary` | 8.5 | รายงานสรุปผลทุกคน เรียงตามคะแนนพร้อม `rank` (คะแนนเท่ากันได้อันดับเดียวกัน) และ `stats` |
| GET | `/reports/summary/export` | 8.5 | **ดาวน์โหลด CSV** (`text/csv`, มี BOM ให้ Excel อ่านภาษาไทยได้) |
| GET | `/backup?files=0\|1` | 8.3 | **ดาวน์โหลดไฟล์สำรอง** JSON ทุกตาราง + ไฟล์อัปโหลด (base64) ส่ง `files=0` ถ้าไม่ต้องการรวมไฟล์ |
| POST | `/backup/restore` | 8.4 | กู้คืนจากไฟล์ (multipart, ฟิลด์ `file`, `.json` ≤ 100 MB) |
| GET | `/backup/snapshots` | 8.3 | รายการไฟล์สำรองบนเซิร์ฟเวอร์ |
| POST | `/backup/snapshots` | 8.3 | สำรองเก็บไว้บนเซิร์ฟเวอร์ |
| GET | `/backup/snapshots/{name}` | 8.3 | ดาวน์โหลดไฟล์สำรองบนเซิร์ฟเวอร์ |
| POST | `/backup/snapshots/{name}/restore` | 8.4 | กู้คืนจากไฟล์บนเซิร์ฟเวอร์ |
| DELETE | `/backup/snapshots/{name}` | | ลบไฟล์สำรอง |

**สิ่งที่ตรวจในหน้าตรวจสอบข้อมูล (`code`)**

| ระดับ | code | ความหมาย |
|---|---|---|
| error | `NO_INDICATORS` / `WEIGHT_NOT_100` | ยังไม่มีตัวชี้วัด หรือน้ำหนักรวมไม่เท่ากับ 100 |
| error | `INVALID_SCORE` | คะแนนไม่ตรงกับรูปแบบตัวชี้วัด (ไม่ถูกนำไปคำนวณ) |
| error | `NO_COMMITTEE` | ผู้รับการประเมินที่ยังไม่มีกรรมการ |
| error | `MISSING_FILE` | ไฟล์หลักฐานหรือลายเซ็นที่อ้างอิงใน DB แต่ไม่มีบนเซิร์ฟเวอร์ |
| warning | `EMPTY_TOPIC` / `NO_CHAIR` | หัวข้อที่ไม่มีตัวชี้วัด / ผู้รับการประเมินที่ไม่มีประธาน |
| warning | `SUBMITTED_INCOMPLETE` | ยืนยันผลแล้วแต่คะแนนไม่ครบหรือไม่มีลายเซ็น |
| warning | `PERIOD_CLOSED_PENDING` | รอบปิดแล้วแต่ยังมีกรรมการไม่ยืนยันผล |
| info | `IDLE_EVALUATOR` / `SELF_INCOMPLETE` / `MUST_CHANGE_PASSWORD` | ข้อมูลประกอบการติดตาม |

**ขั้นตอนการกู้คืน (ปลอดภัยไว้ก่อน)**
1. ตรวจไฟล์: `app`, `version`, มีครบทุกตาราง, id ไม่ซ้ำ, ต้องมี admin อย่างน้อย 1 คน, **foreign key ทุกคู่อ้างถึงข้อมูลที่มีอยู่จริง**, path ไฟล์ปลอดภัย ถ้าไม่ผ่านได้ 400 และข้อมูลเดิมไม่ถูกแตะ
2. สำรองข้อมูลปัจจุบันอัตโนมัติ (`auto-before-restore-*.json`)
3. ล้างและใส่ข้อมูลใหม่ใน **transaction เดียว** ถ้าผิดพลาดกลางทางจะ rollback ทั้งหมด
4. เขียนไฟล์อัปโหลดกลับ

```json
// 200  POST /backup/restore
{ "status": "success", "message": "กู้คืนข้อมูลเรียบร้อย",
  "data": { "restoredFrom": "2026-12-16T04:12:30.000Z",
            "counts": { "users": 5, "evaluation_periods": 1, "topics": 2, "indicators": 4, "assignments": 3,
                        "self_assessments": 3, "evidences": 4, "evaluator_scores": 6 },
            "files": 0, "safetySnapshot": "auto-before-restore-2026-12-16T04-12-35.json" } }
// 400  ความสัมพันธ์ในไฟล์ไม่ถูกต้อง
{ "status": "error", "message": "ไฟล์สำรองไม่ถูกต้อง ยกเลิกการกู้คืน",
  "errors": [{ "field": "tables.topics.period_id", "message": "topics.period_id อ้างถึง evaluation_periods ที่ไม่มีอยู่ 1 รายการ (id: 1)" }] }
```

## 4. ข้อจำกัดที่ทราบ

- ไฟล์ใน `/uploads` เปิดได้โดยไม่ต้องใช้ token (ดูหมายเหตุใน 3.10)
- ไฟล์สำรองมี hash รหัสผ่านของผู้ใช้ทุกคน จึงควรเก็บไฟล์ไว้ในที่ปลอดภัย
