-- =====================================================================
-- ระบบประเมินบุคลากร (Personnel Evaluation System) — MariaDB 11 / MySQL 8
-- ไฟล์นี้ถูกรันอัตโนมัติเมื่อสร้าง container ครั้งแรก (docker-entrypoint-initdb.d)
-- และใช้กับคำสั่ง `npm run db:reset` ใน backend (ล้างข้อมูลทั้งหมด!)
-- =====================================================================
SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS evaluator_scores;
DROP TABLE IF EXISTS evidences;
DROP TABLE IF EXISTS self_assessments;
DROP TABLE IF EXISTS assignments;
DROP TABLE IF EXISTS indicators;
DROP TABLE IF EXISTS topics;
DROP TABLE IF EXISTS evaluation_periods;
DROP TABLE IF EXISTS users;

SET FOREIGN_KEY_CHECKS = 1;

-- ---------------------------------------------------------------------
-- ผู้ใช้งาน: ฝ่ายบุคลากร (admin) / ผู้รับการประเมิน (evaluatee) / กรรมการ (evaluator)
-- ---------------------------------------------------------------------
CREATE TABLE users (
  id                   INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  email                VARCHAR(100) NOT NULL UNIQUE,
  password_hash        VARCHAR(255) NOT NULL,
  full_name            VARCHAR(150) NOT NULL,
  position             VARCHAR(100) NULL,
  department           VARCHAR(100) NULL,
  role                 ENUM('admin', 'evaluatee', 'evaluator') NOT NULL,
  must_change_password TINYINT(1) NOT NULL DEFAULT 1,
  created_at           DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at           DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_users_role (role)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- รอบการประเมิน (กำหนดช่วงเวลาเปิด–ปิด)
-- ---------------------------------------------------------------------
CREATE TABLE evaluation_periods (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(150) NOT NULL,
  start_date  DATE NOT NULL,
  end_date    DATE NOT NULL,
  is_active   TINYINT(1) NOT NULL DEFAULT 1,
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT chk_period_dates CHECK (end_date >= start_date)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- หัวข้อการประเมิน
-- ---------------------------------------------------------------------
CREATE TABLE topics (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  period_id   INT UNSIGNED NOT NULL,
  name        VARCHAR(255) NOT NULL,
  sort_order  INT NOT NULL DEFAULT 0,
  CONSTRAINT fk_topics_period FOREIGN KEY (period_id)
    REFERENCES evaluation_periods (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- ตัวชี้วัด: yes_no = มี/ไม่มี (เต็ม 1), scale_4 = สเกล 1–4 (เต็ม 4)
-- ---------------------------------------------------------------------
CREATE TABLE indicators (
  id             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  topic_id       INT UNSIGNED NOT NULL,
  name           VARCHAR(255) NOT NULL,
  description    TEXT NULL,
  weight         DECIMAL(5, 2) NOT NULL DEFAULT 0,
  eval_type      ENUM('yes_no', 'scale_4') NOT NULL DEFAULT 'scale_4',
  evidence_type  ENUM('pdf', 'image', 'url', 'any') NOT NULL DEFAULT 'any',
  sort_order     INT NOT NULL DEFAULT 0,
  CONSTRAINT fk_indicators_topic FOREIGN KEY (topic_id)
    REFERENCES topics (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- การมอบหมายกรรมการ ↔ ผู้รับการประเมิน (1 แถว = กรรมการ 1 คน ต่อ ผู้รับการประเมิน 1 คน)
-- status: pending = ยังไม่ประเมิน, draft = บันทึกร่าง, submitted = ยืนยันผลแล้ว
-- ---------------------------------------------------------------------
CREATE TABLE assignments (
  id               INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  period_id        INT UNSIGNED NOT NULL,
  evaluatee_id     INT UNSIGNED NOT NULL,
  evaluator_id     INT UNSIGNED NOT NULL,
  committee_role   ENUM('chair', 'member') NOT NULL DEFAULT 'member',
  status           ENUM('pending', 'draft', 'submitted') NOT NULL DEFAULT 'pending',
  overall_comment  TEXT NULL,
  signature_path   VARCHAR(255) NULL,
  submitted_at     DATETIME NULL,
  created_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_assignment (period_id, evaluatee_id, evaluator_id),
  CONSTRAINT fk_assign_period    FOREIGN KEY (period_id)    REFERENCES evaluation_periods (id) ON DELETE CASCADE,
  CONSTRAINT fk_assign_evaluatee FOREIGN KEY (evaluatee_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_assign_evaluator FOREIGN KEY (evaluator_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- การประเมินตนเอง (1 แถว ต่อ ผู้รับการประเมิน ต่อ ตัวชี้วัด)
-- ---------------------------------------------------------------------
CREATE TABLE self_assessments (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  evaluatee_id  INT UNSIGNED NOT NULL,
  indicator_id  INT UNSIGNED NOT NULL,
  score         TINYINT UNSIGNED NULL,
  updated_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_self (evaluatee_id, indicator_id),
  CONSTRAINT fk_self_user      FOREIGN KEY (evaluatee_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_self_indicator FOREIGN KEY (indicator_id) REFERENCES indicators (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- รายละเอียด/หลักฐานประกอบ (หลายรายการต่อ 1 ตัวชี้วัด)
-- ---------------------------------------------------------------------
CREATE TABLE evidences (
  id                  INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  self_assessment_id  INT UNSIGNED NOT NULL,
  description         TEXT NULL,
  file_path           VARCHAR(255) NULL,
  original_name       VARCHAR(255) NULL,
  url                 VARCHAR(500) NULL,
  created_at          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_evidence_self FOREIGN KEY (self_assessment_id)
    REFERENCES self_assessments (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- คะแนนที่กรรมการให้ (1 แถว ต่อ การมอบหมาย ต่อ ตัวชี้วัด)
-- ---------------------------------------------------------------------
CREATE TABLE evaluator_scores (
  id             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  assignment_id  INT UNSIGNED NOT NULL,
  indicator_id   INT UNSIGNED NOT NULL,
  score          TINYINT UNSIGNED NULL,
  comment        TEXT NULL,
  updated_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_eval_score (assignment_id, indicator_id),
  CONSTRAINT fk_score_assignment FOREIGN KEY (assignment_id) REFERENCES assignments (id) ON DELETE CASCADE,
  CONSTRAINT fk_score_indicator  FOREIGN KEY (indicator_id)  REFERENCES indicators (id)  ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

-- =====================================================================
-- ข้อมูลตัวอย่าง
-- admin@hr.local / Admin@1234   (ไม่บังคับเปลี่ยนรหัส)
-- อื่น ๆ ทั้งหมด  / Pass@1234    (บังคับเปลี่ยนรหัสเมื่อเข้าใช้ครั้งแรก)
-- =====================================================================
INSERT INTO users (email, password_hash, full_name, position, department, role, must_change_password) VALUES
('admin@hr.local',
 'bbeee50de92fd50de56fc63d820198a9:7e32a8cde6da0553bd7086b401ebbe808d6cfe9d19f865f219813a6e401978ff2d838b49f84b2bcc7339e6917c0c63399cea1d7ad2526805e7acf15a6d7ee246',
 'ผู้ดูแลฝ่ายบุคลากร', 'เจ้าหน้าที่บุคลากร', 'งานบุคลากร', 'admin', 0),
('teacher1@hr.local',
 'e70fb3d3aeb87ec1354124a74af14311:48ab064aa27f60263d01534ffedc9315243defb17a2e6ee842a3e369cede640a072fe7ccc091b982412c2011ef6d2534c95a7f02911f862015a7a4fdf92cefca',
 'สมชาย ใจดี', 'ครูชำนาญการ', 'แผนกเทคโนโลยีสารสนเทศ', 'evaluatee', 1),
('teacher2@hr.local',
 'e70fb3d3aeb87ec1354124a74af14311:48ab064aa27f60263d01534ffedc9315243defb17a2e6ee842a3e369cede640a072fe7ccc091b982412c2011ef6d2534c95a7f02911f862015a7a4fdf92cefca',
 'สมหญิง รักเรียน', 'ครู', 'แผนกคอมพิวเตอร์ธุรกิจ', 'evaluatee', 1),
('committee1@hr.local',
 'e70fb3d3aeb87ec1354124a74af14311:48ab064aa27f60263d01534ffedc9315243defb17a2e6ee842a3e369cede640a072fe7ccc091b982412c2011ef6d2534c95a7f02911f862015a7a4fdf92cefca',
 'ประเสริฐ มั่นคง', 'รองผู้อำนวยการ', 'ฝ่ายวิชาการ', 'evaluator', 1),
('committee2@hr.local',
 'e70fb3d3aeb87ec1354124a74af14311:48ab064aa27f60263d01534ffedc9315243defb17a2e6ee842a3e369cede640a072fe7ccc091b982412c2011ef6d2534c95a7f02911f862015a7a4fdf92cefca',
 'วิไลวรรณ ศรีสุข', 'หัวหน้าแผนก', 'แผนกเทคโนโลยีสารสนเทศ', 'evaluator', 1);

INSERT INTO evaluation_periods (name, start_date, end_date, is_active) VALUES
('การประเมินผลการปฏิบัติงาน ภาคเรียนที่ 2/2569', '2026-11-01', '2027-03-31', 1);

INSERT INTO topics (period_id, name, sort_order) VALUES
(1, 'ด้านการจัดการเรียนการสอน', 1),
(1, 'ด้านการพัฒนาตนเองและวิชาชีพ', 2);

INSERT INTO indicators (topic_id, name, description, weight, eval_type, evidence_type, sort_order) VALUES
(1, 'การจัดทำแผนการจัดการเรียนรู้', 'มีแผนการจัดการเรียนรู้ครบทุกรายวิชาที่สอน', 30, 'scale_4', 'pdf', 1),
(1, 'การใช้สื่อและเทคโนโลยีในการสอน', 'ใช้สื่อดิจิทัลประกอบการสอนอย่างเหมาะสม', 30, 'scale_4', 'any', 2),
(2, 'การเข้ารับการอบรมพัฒนาตนเอง', 'เข้าอบรมอย่างน้อย 20 ชั่วโมง/ปี', 20, 'scale_4', 'pdf', 1),
(2, 'มีผลงานทางวิชาการเผยแพร่', 'มีบทความ/งานวิจัย/นวัตกรรมเผยแพร่', 20, 'yes_no', 'url', 2);

-- teacher1: ประธาน (committee1) ยืนยันผลแล้ว, กรรมการร่วม (committee2) บันทึกร่าง
-- teacher2: ประธาน (committee1) ยังไม่ประเมิน
INSERT INTO assignments (period_id, evaluatee_id, evaluator_id, committee_role, status, overall_comment, submitted_at) VALUES
(1, 2, 4, 'chair',  'submitted', 'ปฏิบัติงานได้ดี มีความตั้งใจ ควรเพิ่มการเผยแพร่ผลงานทางวิชาการ', '2026-12-10 14:30:00'),
(1, 2, 5, 'member', 'draft',     NULL, NULL),
(1, 3, 4, 'chair',  'pending',   NULL, NULL);

-- การประเมินตนเองของ teacher1 (ทำแล้ว 3 จาก 4 ตัวชี้วัด)
INSERT INTO self_assessments (evaluatee_id, indicator_id, score) VALUES
(2, 1, 4),
(2, 2, 3),
(2, 3, 3);

INSERT INTO evidences (self_assessment_id, description, url) VALUES
(1, 'แผนการจัดการเรียนรู้รายวิชาการเขียนโปรแกรมเว็บ', 'https://example.com/lesson-plan-web'),
(1, 'แผนการจัดการเรียนรู้รายวิชาฐานข้อมูลเบื้องต้น', 'https://example.com/lesson-plan-db'),
(2, 'คลิปการสอนผ่าน Google Classroom', 'https://example.com/classroom'),
(3, 'เกียรติบัตรอบรม Docker สำหรับครู 24 ชั่วโมง', 'https://example.com/cert-docker');

-- คะแนนจากกรรมการ
INSERT INTO evaluator_scores (assignment_id, indicator_id, score, comment) VALUES
(1, 1, 4, 'แผนครบถ้วนทุกรายวิชา'),
(1, 2, 3, NULL),
(1, 3, 3, NULL),
(1, 4, 0, 'ยังไม่พบผลงานเผยแพร่'),
(2, 1, 3, NULL),
(2, 2, 3, NULL);
