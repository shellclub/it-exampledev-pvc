-- ระบบประเมินบุคลากร (ฉบับแข่ง) — MariaDB / MySQL
SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS evaluator_scores, evidences, self_assessments, assignments, indicators, topics, evaluation_periods, users;
SET FOREIGN_KEY_CHECKS = 1;

CREATE TABLE users (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(100) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  full_name VARCHAR(150) NOT NULL,
  position VARCHAR(100),
  department VARCHAR(100),
  role ENUM('admin','evaluatee','evaluator') NOT NULL,
  must_change_password TINYINT(1) NOT NULL DEFAULT 1
);

CREATE TABLE evaluation_periods (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1
);

CREATE TABLE topics (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  period_id INT UNSIGNED NOT NULL,
  name VARCHAR(255) NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  FOREIGN KEY (period_id) REFERENCES evaluation_periods(id) ON DELETE CASCADE
);

CREATE TABLE indicators (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  topic_id INT UNSIGNED NOT NULL,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  weight DECIMAL(5,2) NOT NULL,
  eval_type ENUM('yes_no','scale_4') NOT NULL DEFAULT 'scale_4',
  evidence_type ENUM('pdf','image','url','any') NOT NULL DEFAULT 'any',
  FOREIGN KEY (topic_id) REFERENCES topics(id) ON DELETE CASCADE
);

CREATE TABLE assignments (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  period_id INT UNSIGNED NOT NULL,
  evaluatee_id INT UNSIGNED NOT NULL,
  evaluator_id INT UNSIGNED NOT NULL,
  committee_role ENUM('chair','member') NOT NULL DEFAULT 'member',
  status ENUM('pending','draft','submitted') NOT NULL DEFAULT 'pending',
  overall_comment TEXT,
  signature_path VARCHAR(255),
  submitted_at DATETIME,
  UNIQUE (period_id, evaluatee_id, evaluator_id),
  FOREIGN KEY (period_id) REFERENCES evaluation_periods(id) ON DELETE CASCADE,
  FOREIGN KEY (evaluatee_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (evaluator_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE self_assessments (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  evaluatee_id INT UNSIGNED NOT NULL,
  indicator_id INT UNSIGNED NOT NULL,
  score TINYINT UNSIGNED,
  UNIQUE (evaluatee_id, indicator_id),
  FOREIGN KEY (evaluatee_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (indicator_id) REFERENCES indicators(id) ON DELETE CASCADE
);

CREATE TABLE evidences (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  self_assessment_id INT UNSIGNED NOT NULL,
  description TEXT,
  file_path VARCHAR(255),
  url VARCHAR(500),
  FOREIGN KEY (self_assessment_id) REFERENCES self_assessments(id) ON DELETE CASCADE
);

CREATE TABLE evaluator_scores (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  assignment_id INT UNSIGNED NOT NULL,
  indicator_id INT UNSIGNED NOT NULL,
  score TINYINT UNSIGNED,
  comment TEXT,
  UNIQUE (assignment_id, indicator_id),
  FOREIGN KEY (assignment_id) REFERENCES assignments(id) ON DELETE CASCADE,
  FOREIGN KEY (indicator_id) REFERENCES indicators(id) ON DELETE CASCADE
);

-- admin@hr.local / Admin@1234 · คนอื่น / Pass@1234 (ต้องเปลี่ยนรหัสครั้งแรก)
INSERT INTO users (email, password_hash, full_name, position, department, role, must_change_password) VALUES
('admin@hr.local', 'bbeee50de92fd50de56fc63d820198a9:7e32a8cde6da0553bd7086b401ebbe808d6cfe9d19f865f219813a6e401978ff2d838b49f84b2bcc7339e6917c0c63399cea1d7ad2526805e7acf15a6d7ee246', 'ผู้ดูแลฝ่ายบุคลากร', 'เจ้าหน้าที่บุคลากร', 'งานบุคลากร', 'admin', 0),
('teacher1@hr.local', 'e70fb3d3aeb87ec1354124a74af14311:48ab064aa27f60263d01534ffedc9315243defb17a2e6ee842a3e369cede640a072fe7ccc091b982412c2011ef6d2534c95a7f02911f862015a7a4fdf92cefca', 'สมชาย ใจดี', 'ครูชำนาญการ', 'แผนกเทคโนโลยีสารสนเทศ', 'evaluatee', 1),
('teacher2@hr.local', 'e70fb3d3aeb87ec1354124a74af14311:48ab064aa27f60263d01534ffedc9315243defb17a2e6ee842a3e369cede640a072fe7ccc091b982412c2011ef6d2534c95a7f02911f862015a7a4fdf92cefca', 'สมหญิง รักเรียน', 'ครู', 'แผนกคอมพิวเตอร์ธุรกิจ', 'evaluatee', 1),
('committee1@hr.local', 'e70fb3d3aeb87ec1354124a74af14311:48ab064aa27f60263d01534ffedc9315243defb17a2e6ee842a3e369cede640a072fe7ccc091b982412c2011ef6d2534c95a7f02911f862015a7a4fdf92cefca', 'ประเสริฐ มั่นคง', 'รองผู้อำนวยการ', 'ฝ่ายวิชาการ', 'evaluator', 1),
('committee2@hr.local', 'e70fb3d3aeb87ec1354124a74af14311:48ab064aa27f60263d01534ffedc9315243defb17a2e6ee842a3e369cede640a072fe7ccc091b982412c2011ef6d2534c95a7f02911f862015a7a4fdf92cefca', 'วิไลวรรณ ศรีสุข', 'หัวหน้าแผนก', 'แผนกเทคโนโลยีสารสนเทศ', 'evaluator', 1);

INSERT INTO evaluation_periods (name, start_date, end_date) VALUES ('ภาคเรียนที่ 2/2569', '2026-11-01', '2027-03-31');
INSERT INTO topics (period_id, name, sort_order) VALUES (1, 'ด้านการจัดการเรียนการสอน', 1), (1, 'ด้านการพัฒนาตนเอง', 2);
INSERT INTO indicators (topic_id, name, description, weight, eval_type, evidence_type) VALUES
(1, 'การจัดทำแผนการจัดการเรียนรู้', 'มีแผนครบทุกรายวิชา', 30, 'scale_4', 'pdf'),
(1, 'การใช้สื่อและเทคโนโลยีในการสอน', 'ใช้สื่อดิจิทัลอย่างเหมาะสม', 30, 'scale_4', 'any'),
(2, 'การเข้ารับการอบรม', 'อบรมอย่างน้อย 20 ชั่วโมง/ปี', 20, 'scale_4', 'pdf'),
(2, 'มีผลงานทางวิชาการเผยแพร่', 'บทความ/งานวิจัย/นวัตกรรม', 20, 'yes_no', 'url');
INSERT INTO assignments (period_id, evaluatee_id, evaluator_id, committee_role) VALUES (1, 2, 4, 'chair'), (1, 2, 5, 'member'), (1, 3, 4, 'chair');
