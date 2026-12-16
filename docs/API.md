# RESTful API — ระบบประเมินบุคลากร

Base URL: `http://localhost:3000/api` (ผ่าน frontend/nginx ใช้ `/api`)

> สถานะเอกสาร: **เฟส 2** มี Auth, Users, รอบการประเมิน/หัวข้อ/ตัวชี้วัด, มอบหมายกรรมการ และรายงาน ส่วนอื่นจะเพิ่มตามแผนการพัฒนา (ดูท้ายไฟล์)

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

## 4. Endpoint ที่จะเพิ่มในเฟสถัดไป

| เฟส | Endpoint |
|---|---|
| 3 ผู้รับการประเมิน | `GET /me/indicators`, `PUT /me/self-assessments/{indicatorId}`, `POST /evidences` (multipart), `DELETE /evidences/{id}`, `GET /me/report` |
| 4 กรรมการ | `GET /evaluator/assignments`, `GET /evaluator/assignments/{id}`, `PUT .../scores`, `POST .../signature`, `POST .../submit` |
| 5 โจทย์พิเศษ | `GET /dashboard/stats`, `GET /backup`, `POST /restore` |
