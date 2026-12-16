# RESTful API — ระบบประเมินบุคลากร (ฉบับแข่ง)

Base URL: `http://<host>:3000/api` (ผ่าน nginx: `http://<host>:8080/api`)

## 1. หลักการ

- `GET` อ่าน · `POST` เพิ่ม · `PUT` แก้ไข · `DELETE` ลบ — ชื่อ endpoint เป็นคำนามพหูพจน์ เช่น `/users/:id`
- ส่งข้อมูลเป็น JSON (ยกเว้นอัปโหลดไฟล์ใช้ `multipart/form-data`)
- ทุก endpoint ยกเว้น `/auth/login` และ `/health` ต้องส่ง `Authorization: Bearer <token>`
- token เป็น JWT (HS256) อายุ 8 ชั่วโมง เก็บ `id`, `role`, `mcp` (ต้องเปลี่ยนรหัสผ่าน)

## 2. รูปแบบ Response และ Status Code

```json
{ "status": "success", "message": "เพิ่มผู้ใช้สำเร็จ", "data": { "id": 6 } }
{ "status": "error", "message": "ข้อมูลไม่ครบหรือไม่ถูกต้อง", "errors": [{ "field": "email", "message": "รูปแบบอีเมลไม่ถูกต้อง" }] }
```

| Code | ความหมาย |
|---|---|
| 200 / 201 | สำเร็จ / เพิ่มข้อมูลสำเร็จ |
| 400 | ข้อมูลไม่ถูกต้อง (validation, คะแนนเกินช่วง, ไฟล์ผิดประเภท/เกิน 5 MB) |
| 401 | ไม่มี token / token หมดอายุ / รหัสผ่านผิด |
| 403 | บทบาทไม่มีสิทธิ์, ยังไม่เปลี่ยนรหัสครั้งแรก, อยู่นอกช่วงเวลาประเมิน |
| 404 | ไม่พบข้อมูล |
| 409 | ข้อมูลซ้ำ (อีเมล, มอบหมายกรรมการซ้ำ) |
| 500 | ข้อผิดพลาดภายใน (ไม่ส่งรายละเอียดออกไป) |

## 3. Endpoints

### Auth — ทุกบทบาท
| Method | Path | Body | หมายเหตุ |
|---|---|---|---|
| POST | `/auth/login` | `{ email, password }` | คืน `{ token, user }` |
| GET | `/auth/me` | | ข้อมูลผู้ใช้ปัจจุบัน |
| PUT | `/auth/change-password` | `{ currentPassword, newPassword }` | ≥ 8 ตัวและมีตัวเลข · คืน token ใหม่ |
| PUT | `/me/profile` | `{ fullName, position, department }` | |
| GET | `/periods` | | ทุกรอบ พร้อม `status` (open/upcoming/closed/inactive) |
| GET | `/periods/:id/topics` | | หัวข้อพร้อม `indicators` |

### ฝ่ายบุคลากร (admin)
| Method | Path | Body / Query |
|---|---|---|
| GET | `/users` | `?role=&search=` |
| POST / PUT | `/users`, `/users/:id` | `{ email, password*, fullName, position, department, role }` (*เฉพาะ POST) |
| PUT | `/users/:id/reset-password` | คืน `tempPassword` และบังคับเปลี่ยนรหัส |
| DELETE | `/users/:id` | ลบตัวเองไม่ได้ |
| POST / PUT / DELETE | `/periods`, `/periods/:id` | `{ name, startDate, endDate, isActive }` |
| POST / PUT / DELETE | `/topics`, `/topics/:id` | `{ periodId, name }` |
| POST / PUT / DELETE | `/indicators`, `/indicators/:id` | `{ topicId, name, description, weight, evalType: scale_4\|yes_no, evidenceType }` · น้ำหนักรวมต่อรอบ ≤ 100 |
| GET | `/assignments` | `?periodId=` |
| POST | `/assignments` | `{ periodId, evaluateeId, evaluatorId, committeeRole: chair\|member }` |
| PUT / DELETE | `/assignments/:id` | `{ committeeRole }` · ยืนยันผลแล้วลบไม่ได้ |
| GET | `/dashboard` | `?periodId=` |
| GET | `/reports/progress` | `?periodId=` ร้อยละการประเมินตนเอง + สถานะกรรมการ |
| GET | `/reports/evaluatees/:id` | `?periodId=` รายงานรายบุคคล |
| GET / POST | `/backup`, `/restore` | ดาวน์โหลด JSON ทุกตาราง / ส่ง JSON เดิมกลับเพื่อกู้คืน |

### ผู้รับการประเมิน (evaluatee) — แก้ไขได้เฉพาะช่วงเวลาที่รอบเปิด
| Method | Path | Body |
|---|---|---|
| GET | `/me/sheet` | ตัวชี้วัด + คะแนนตนเอง + หลักฐาน + ความเห็นกรรมการที่ยืนยันแล้ว |
| PUT | `/me/scores/:indicatorId` | `{ score }` (scale_4: 1–4, yes_no: 0/1) |
| POST | `/me/evidences` | multipart: `indicatorId, description, url, file` (PDF/JPG/PNG ≤ 5 MB) |
| DELETE | `/me/evidences/:id` | |
| GET | `/me/report` | ผลการประเมินของตนเอง |

### กรรมการ (evaluator) — เข้าถึงได้เฉพาะรายการที่ได้รับมอบหมาย
| Method | Path | Body |
|---|---|---|
| GET | `/evaluator/assignments` | รายการที่ต้องประเมิน |
| GET | `/evaluator/assignments/:id` | ข้อมูล + หลักฐาน + คะแนนที่ให้ไว้ |
| PUT | `/evaluator/assignments/:id` | `{ scores: [{ indicatorId, score, comment }], comment }` → สถานะ draft |
| POST | `/evaluator/assignments/:id/signature` | multipart: `file` (JPG/PNG) |
| POST | `/evaluator/assignments/:id/submit` | ต้องครบทุกตัวชี้วัด + ความเห็น + ลายเซ็น → แก้ไขไม่ได้อีก |

## 4. สูตรคะแนน

คะแนนตัวชี้วัด = คะแนน ÷ คะแนนเต็ม (scale_4 = 4, yes_no = 1) × น้ำหนัก → รวมเต็ม 100
ผลสุดท้าย = ค่าเฉลี่ยร้อยละของกรรมการที่ยืนยันผลแล้ว · ระดับ: ≥90 ดีเยี่ยม, ≥80 ดีมาก, ≥70 ดี, ≥60 พอใช้, ต่ำกว่านั้น ต้องปรับปรุง
