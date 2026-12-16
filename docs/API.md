# RESTful API — ระบบประเมินบุคลากร

Base URL: `http://localhost:3000/api` (ผ่าน frontend/nginx ใช้ `/api`)

> สถานะเอกสาร: **เฟส 1** มี Auth และ Users ส่วนอื่นจะเพิ่มตามแผนการพัฒนา (ดูท้ายไฟล์)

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

## 4. Endpoint ที่จะเพิ่มในเฟสถัดไป

| เฟส | Endpoint |
|---|---|
| 2 ฝ่ายบุคลากร | `GET/POST/PUT/DELETE /periods`, `/topics`, `/indicators`, `/assignments`, `GET /reports/evaluatees/{id}` |
| 3 ผู้รับการประเมิน | `GET /me/indicators`, `PUT /me/self-assessments/{indicatorId}`, `POST /evidences` (multipart), `DELETE /evidences/{id}` |
| 4 กรรมการ | `GET /evaluator/assignments`, `PUT /evaluator/assignments/{id}/scores`, `POST .../signature`, `POST .../submit` |
| 5 โจทย์พิเศษ | `GET /dashboard/stats`, `GET /backup`, `POST /restore` |
