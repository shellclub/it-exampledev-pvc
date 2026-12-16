/** ส่วนที่ 2: การออกแบบฐานข้อมูล — ER Diagram (ตรงกับ database/init.sql) + Class Diagram */
import { node, edge } from './lib.mjs';

const HEADER = 28;

/** ตาราง/คลาส: rows = รายการบรรทัด ('---' = เส้นคั่นระหว่าง attribute กับ method) */
function table(x, y, w, title, rows, { rowH = 22, fill = '#dae8fc', stroke = '#6c8ebf' } = {}) {
  const h = HEADER + rows.reduce((s, r) => s + (r === '---' ? 8 : rowH), 0);
  const t = node('table', x, y, w, h, title, { fill, stroke, fontSize: 13 });
  t.rows = rows;
  t.rowH = rowH;
  return t;
}

/** สัดส่วนแนวตั้ง (0–1) ของแถวที่ index เพื่อให้เส้นชี้ตรงคอลัมน์ FK */
const rowAt = (t, index) => (HEADER + t.rowH * index + t.rowH / 2) / t.h;

// ─────────────────────────── 2.x ER Diagram ───────────────────────────
function erDiagram() {
  const X = [40, 500, 960];
  const W = 340;
  const pk = (name, type = 'INT UNSIGNED') => `**PK** ${name} : ${type} (AI)`;
  const fk = (name, ref) => `**FK** ${name} : INT UNSIGNED → ${ref}`;
  const col = (name, type, extra = '') => `${name} : ${type}${extra ? ` ${extra}` : ''}`;

  const users = table(X[0], 60, W, 'users (ผู้ใช้งาน)', [
    pk('id'),
    col('email', 'VARCHAR(100)', 'UNIQUE NOT NULL'),
    col('password_hash', 'VARCHAR(255)', 'NOT NULL'),
    col('full_name', 'VARCHAR(150)', 'NOT NULL'),
    col('position', 'VARCHAR(100)'),
    col('department', 'VARCHAR(100)'),
    col('role', "ENUM('admin','evaluatee','evaluator')"),
    col('must_change_password', 'TINYINT(1)', 'DEFAULT 1'),
    col('created_at', 'DATETIME'),
    col('updated_at', 'DATETIME'),
  ]);
  const assignments = table(X[1], 60, W, 'assignments (การมอบหมายกรรมการ)', [
    pk('id'),
    fk('period_id', 'evaluation_periods'),
    fk('evaluatee_id', 'users (ผู้รับการประเมิน)'),
    fk('evaluator_id', 'users (กรรมการ)'),
    col('committee_role', "ENUM('chair','member')"),
    col('status', "ENUM('pending','draft','submitted')"),
    col('overall_comment', 'TEXT'),
    col('signature_path', 'VARCHAR(255)'),
    col('submitted_at', 'DATETIME'),
    col('created_at', 'DATETIME'),
  ]);
  const periods = table(X[2], 60, W, 'evaluation_periods (รอบการประเมิน)', [
    pk('id'),
    col('name', 'VARCHAR(150)', 'NOT NULL'),
    col('start_date', 'DATE', 'NOT NULL'),
    col('end_date', 'DATE', 'NOT NULL (≥ start_date)'),
    col('is_active', 'TINYINT(1)', 'DEFAULT 1'),
    col('created_at', 'DATETIME'),
  ]);
  const selfA = table(X[0], 400, W, 'self_assessments (ประเมินตนเอง)', [
    pk('id'),
    fk('evaluatee_id', 'users'),
    fk('indicator_id', 'indicators'),
    col('score', 'TINYINT UNSIGNED', 'NULL'),
    col('updated_at', 'DATETIME'),
  ]);
  const scores = table(X[1], 400, W, 'evaluator_scores (คะแนนจากกรรมการ)', [
    pk('id'),
    fk('assignment_id', 'assignments'),
    fk('indicator_id', 'indicators'),
    col('score', 'TINYINT UNSIGNED', 'NULL'),
    col('comment', 'TEXT'),
    col('updated_at', 'DATETIME'),
  ]);
  const topics = table(X[2], 400, W, 'topics (หัวข้อการประเมิน)', [
    pk('id'),
    fk('period_id', 'evaluation_periods'),
    col('name', 'VARCHAR(255)', 'NOT NULL'),
    col('sort_order', 'INT'),
  ]);
  const evidences = table(X[0], 640, W, 'evidences (รายละเอียด/หลักฐาน)', [
    pk('id'),
    fk('self_assessment_id', 'self_assessments'),
    col('description', 'TEXT'),
    col('file_path', 'VARCHAR(255)'),
    col('original_name', 'VARCHAR(255)'),
    col('url', 'VARCHAR(500)'),
    col('created_at', 'DATETIME'),
  ]);
  const indicators = table(X[1], 640, W, 'indicators (ตัวชี้วัด)', [
    pk('id'),
    fk('topic_id', 'topics'),
    col('name', 'VARCHAR(255)', 'NOT NULL'),
    col('description', 'TEXT'),
    col('weight', 'DECIMAL(5,2)', '(รวมต่อรอบ = 100)'),
    col('eval_type', "ENUM('yes_no','scale_4')"),
    col('evidence_type', "ENUM('pdf','image','url','any')"),
    col('sort_order', 'INT'),
  ]);

  const note = node(
    'process',
    X[2],
    740,
    W,
    176,
    '**ข้อกำหนดเพิ่มเติม**\n' +
      'UNIQUE: users.email\n' +
      'UNIQUE: assignments (period_id, evaluatee_id, evaluator_id)\n' +
      'UNIQUE: self_assessments (evaluatee_id, indicator_id)\n' +
      'UNIQUE: evaluator_scores (assignment_id, indicator_id)\n' +
      'FK ทุกตัว ON DELETE CASCADE\n' +
      'utf8mb4_unicode_ci (รองรับภาษาไทย)\n\n' +
      '**สัญลักษณ์:**  ||— หนึ่ง (1)    —< หลาย (0..*)',
    { fill: '#fffbe6', stroke: '#c9b458', align: 'left', valign: 'top', fontSize: 12 },
  );

  const rel = (parent, child, opts) => edge(parent, child, { startArrow: 'ERone', endArrow: 'ERmany', ...opts });
  const gap0 = X[0] + W + (X[1] - X[0] - W) / 2; // เลนระหว่างคอลัมน์ 0–1
  const gap1 = X[1] + W + (X[2] - X[1] - W) / 2; // เลนระหว่างคอลัมน์ 1–2
  const yAt = (t, r) => t.y + t.h * rowAt(t, r);
  return {
    name: '2.1 ER Diagram',
    width: 1340,
    height: 940,
    cells: [
      users, assignments, periods, selfA, scores, topics, evidences, indicators, note,
      rel(users, assignments, { exit: [1, rowAt(users, 0)], entry: [0, rowAt(assignments, 2)], points: [[gap0 - 15, yAt(users, 0)], [gap0 - 15, yAt(assignments, 2)]] }),
      rel(users, assignments, { exit: [1, rowAt(users, 0)], entry: [0, rowAt(assignments, 3)], points: [[gap0 + 15, yAt(users, 0)], [gap0 + 15, yAt(assignments, 3)]] }),
      rel(periods, assignments, { exit: [0, rowAt(periods, 0)], entry: [1, rowAt(assignments, 1)], points: [[gap1, yAt(periods, 0)], [gap1, yAt(assignments, 1)]] }),
      rel(periods, topics, { exit: [0.5, 1], entry: [0.5, 0] }),
      rel(topics, indicators, { exit: [0.5, 1], entry: [1, rowAt(indicators, 1)], points: [[topics.x + W / 2, indicators.y + indicators.h * rowAt(indicators, 1)]] }),
      rel(users, selfA, { exit: [0.5, 1], entry: [0.5, 0] }),
      rel(indicators, selfA, {
        exit: [0, rowAt(indicators, 0)],
        entry: [1, rowAt(selfA, 2)],
        points: [[gap0, indicators.y + indicators.h * rowAt(indicators, 0)], [gap0, selfA.y + selfA.h * rowAt(selfA, 2)]],
      }),
      rel(selfA, evidences, { exit: [0.5, 1], entry: [0.5, 0] }),
      rel(assignments, scores, { exit: [0.5, 1], entry: [0.5, 0] }),
      rel(indicators, scores, { exit: [0.5, 0], entry: [0.5, 1] }),
    ],
  };
}

// ─────────────────────────── 2.4 Class Diagram ───────────────────────────
function classDiagram() {
  const X = [40, 500, 960];
  const W = 340;
  const opt = { rowH: 20, fill: '#f5f5f5', stroke: '#666666' };
  const enumOpt = { rowH: 20, fill: '#fff2cc', stroke: '#d6b656' };

  const User = table(X[0], 40, W, 'User', [
    '- id : number',
    '- email : string',
    '- passwordHash : string',
    '- fullName : string',
    '- position : string',
    '- department : string',
    '- role : Role',
    '- mustChangePassword : boolean',
    '---',
    '+ login(email, password) : Token',
    '+ changePassword(current, next) : void',
    '+ updateProfile(data) : User',
  ], opt);
  const Assignment = table(X[1], 40, W, 'Assignment', [
    '- id : number',
    '- periodId : number',
    '- evaluateeId : number',
    '- evaluatorId : number',
    '- committeeRole : CommitteeRole',
    '- status : AssignmentStatus',
    '- overallComment : string',
    '- signaturePath : string',
    '- submittedAt : Date',
    '---',
    '+ saveDraft(scores, comment) : void',
    '+ attachSignature(file) : void',
    '+ submit() : void',
    '+ result() : WeightedResult',
  ], opt);
  const Period = table(X[2], 40, W, 'EvaluationPeriod', [
    '- id : number',
    '- name : string',
    '- startDate : Date',
    '- endDate : Date',
    '- isActive : boolean',
    '---',
    '+ status() : open | upcoming | closed | inactive',
    '+ isOpen() : boolean',
    '+ totalWeight() : number',
  ], opt);
  const SelfAssessment = table(X[0], 420, W, 'SelfAssessment', [
    '- id : number',
    '- evaluateeId : number',
    '- indicatorId : number',
    '- score : number | null',
    '---',
    '+ setScore(score) : void',
    '+ addEvidence(data) : Evidence',
    '+ status() : complete | partial | empty',
  ], opt);
  const EvaluatorScore = table(X[1], 420, W, 'EvaluatorScore', [
    '- id : number',
    '- assignmentId : number',
    '- indicatorId : number',
    '- score : number | null',
    '- comment : string',
    '---',
    '+ weighted(indicator) : number',
  ], opt);
  const Topic = table(X[2], 420, W, 'Topic', [
    '- id : number',
    '- periodId : number',
    '- name : string',
    '- sortOrder : number',
    '---',
    '+ addIndicator(data) : Indicator',
  ], opt);
  const Evidence = table(X[0], 680, W, 'Evidence', [
    '- id : number',
    '- selfAssessmentId : number',
    '- description : string',
    '- filePath : string',
    '- url : string',
    '---',
    '+ fileUrl() : string',
  ], opt);
  const Indicator = table(X[1], 680, W, 'Indicator', [
    '- id : number',
    '- topicId : number',
    '- name : string',
    '- description : string',
    '- weight : number',
    '- evalType : EvalType',
    '- evidenceType : EvidenceType',
    '---',
    '+ maxScore() : number',
    '+ isValidScore(score) : boolean',
  ], opt);

  // enumeration: แถวล่างสุด ไม่ขวางเส้นความสัมพันธ์
  const EW = 290;
  const EY = 940;
  const ex = (i) => 40 + i * (EW + 40);
  const Role = table(ex(0), EY, EW, '«enumeration» Role', ['admin', 'evaluatee', 'evaluator'], enumOpt);
  const EvalType = table(ex(1), EY, EW, '«enumeration» EvalType', ['yes_no  (มี = 1 / ไม่มี = 0)', 'scale_4  (ระดับ 1–4)'], enumOpt);
  const Status = table(ex(2), EY, EW, '«enumeration» AssignmentStatus', ['pending', 'draft', 'submitted'], enumOpt);
  const CRole = table(ex(3), EY, EW, '«enumeration» CommitteeRole', ['chair', 'member'], enumOpt);

  const compose = (whole, part, opts) => edge(whole, part, { startArrow: 'diamond', endArrow: 'none', startLabel: '1', endLabel: '0..*', ...opts });
  const assoc = (a, b, opts) => edge(a, b, { endArrow: 'open', startLabel: '1', endLabel: '0..*', ...opts });
  const gap0 = X[0] + W + (X[1] - X[0] - W) / 2;
  const gap1 = X[1] + W + (X[2] - X[1] - W) / 2;
  const yAt = (t, r) => t.y + t.h * rowAt(t, r);

  return {
    name: '2.2 Class Diagram',
    width: 1340,
    height: 1060,
    cells: [
      User, Assignment, Period, SelfAssessment, EvaluatorScore, Topic, Evidence, Indicator, Role, EvalType, Status, CRole,
      compose(Period, Topic, { exit: [0.5, 1], entry: [0.5, 0] }),
      compose(Topic, Indicator, { exit: [0.5, 1], entry: [1, 0.3], points: [[Topic.x + W / 2, Indicator.y + Indicator.h * 0.3]] }),
      assoc(Period, Assignment, { exit: [0, rowAt(Period, 0)], entry: [1, rowAt(Assignment, 1)], points: [[gap1, yAt(Period, 0)], [gap1, yAt(Assignment, 1)]] }),
      assoc(User, Assignment, { exit: [1, rowAt(User, 1)], entry: [0, rowAt(Assignment, 2)], points: [[gap0 + 20, yAt(User, 1)], [gap0 + 20, yAt(Assignment, 2)]], label: 'ผู้รับการประเมิน', labelAt: -0.15 }),
      assoc(User, Assignment, { exit: [1, rowAt(User, 4)], entry: [0, rowAt(Assignment, 3)], points: [[gap0 + 40, yAt(User, 4)], [gap0 + 40, yAt(Assignment, 3)]], label: 'กรรมการ', labelAt: -0.3 }),
      assoc(User, SelfAssessment, { exit: [0.5, 1], entry: [0.5, 0] }),
      compose(SelfAssessment, Evidence, { exit: [0.5, 1], entry: [0.5, 0] }),
      compose(Assignment, EvaluatorScore, { exit: [0.5, 1], entry: [0.5, 0] }),
      assoc(Indicator, EvaluatorScore, { exit: [0.5, 0], entry: [0.5, 1] }),
      assoc(Indicator, SelfAssessment, {
        exit: [0, rowAt(Indicator, 0)],
        entry: [1, rowAt(SelfAssessment, 2)],
        points: [[gap0, yAt(Indicator, 0)], [gap0, yAt(SelfAssessment, 2)]],
      }),
    ],
  };
}

export function databasePages() {
  return [erDiagram(), classDiagram()];
}
