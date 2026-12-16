/**
 * โจทย์พิเศษ (ส่วนที่ 8): Dashboard (8.1), ตรวจสอบความถูกต้องของข้อมูล (8.2), รายงานสรุป (8.5)
 * คำนวณจากข้อมูลทั้งรอบในครั้งเดียว (โหลดทุกตารางที่เกี่ยวข้อง แล้วประมวลผลใน JS)
 */
const fs = require('fs');
const path = require('path');
const { query } = require('../config/db');
const periodService = require('./periodService');
const { finalResult } = require('./reportService');
const indicatorRepository = require('../repositories/indicatorRepository');
const topicRepository = require('../repositories/topicRepository');
const assignmentRepository = require('../repositories/assignmentRepository');
const reportRepository = require('../repositories/reportRepository');
const { calculateWeightedScore, progressPercent, isValidScore, maxScoreOf } = require('../utils/score');
const { UPLOAD_ROOT } = require('../utils/files');

const round2 = (n) => Math.round(n * 100) / 100;
const avg = (arr) => (arr.length ? round2(arr.reduce((s, x) => s + x, 0) / arr.length) : null);
const GRADES = ['ดีเยี่ยม', 'ดีมาก', 'ดี', 'พอใช้', 'ต้องปรับปรุง'];

/** โหลดข้อมูลทั้งรอบ + คำนวณผลของผู้รับการประเมินทุกคน */
async function periodFacts(periodId) {
  const period = await periodService.resolvePeriod(periodId);
  const [topics, indicators, evaluatees, evaluators, assignments, selfRows, scoreRows] = await Promise.all([
    topicRepository.findByPeriod(period.id),
    indicatorRepository.findByPeriod(period.id),
    reportRepository.findEvaluatees(),
    reportRepository.findEvaluators(),
    assignmentRepository.findAll({ periodId: period.id }),
    reportRepository.findSelfAssessments(period.id),
    reportRepository.findEvaluatorScores(period.id),
  ]);

  const scoreMap = (rows) => new Map(rows.filter((r) => r.score !== null).map((r) => [r.indicator_id, r.score]));
  const resultOf = (map) =>
    calculateWeightedScore(
      indicators.map((i) => ({ weight: i.weight, evalType: i.evalType, score: map.get(i.id) ?? null })),
      { skipInvalid: true },
    );

  const committeesOf = (evaluateeId) =>
    assignments
      .filter((a) => a.evaluateeId === evaluateeId)
      .map((a) => ({ ...a, result: resultOf(scoreMap(scoreRows.filter((r) => r.assignment_id === a.id))) }));

  const rows = evaluatees.map((u) => {
    const mine = selfRows.filter((r) => r.evaluatee_id === u.id);
    const self = scoreMap(mine);
    const committees = committeesOf(u.id);
    return {
      evaluatee: { id: u.id, fullName: u.full_name, position: u.position, department: u.department, email: u.email },
      scoredCount: self.size,
      evidenceCount: mine.reduce((s, r) => s + Number(r.evidence_count), 0),
      progressPercent: progressPercent(self.size, indicators.length),
      selfResult: resultOf(self),
      committees,
      final: finalResult(committees),
    };
  });

  return { period, topics, indicators, evaluatees, evaluators, assignments, selfRows, scoreRows, rows };
}

// ───────────────────────── 8.5 รายงานสรุปผลทั้งรอบ ─────────────────────────
async function summary(periodId) {
  const { period, indicators, rows } = await periodFacts(periodId);

  const items = rows
    .map((r) => ({
      evaluatee: r.evaluatee,
      progressPercent: r.progressPercent,
      selfTotal: r.selfResult.total,
      selfPercent: r.selfResult.percent,
      committeeTotal: r.committees.length,
      committeeSubmitted: r.committees.filter((c) => c.status === 'submitted').length,
      finalTotal: r.final?.total ?? null,
      finalPercent: r.final?.percent ?? null,
      grade: r.final?.grade ?? null,
    }))
    // เรียงคะแนนสุดท้ายมาก → น้อย (ยังไม่มีผลไว้ท้าย) แล้วตามชื่อ
    .sort((a, b) => (b.finalPercent ?? -1) - (a.finalPercent ?? -1) || a.evaluatee.fullName.localeCompare(b.evaluatee.fullName, 'th'));

  // อันดับแบบแข่งขัน: คะแนนเท่ากันได้อันดับเดียวกัน (1, 2, 2, 4)
  items.forEach((item, i) => {
    if (item.finalPercent === null) item.rank = null;
    else if (i > 0 && items[i - 1].finalPercent === item.finalPercent) item.rank = items[i - 1].rank;
    else item.rank = i + 1;
  });

  const finals = items.filter((i) => i.finalPercent !== null).map((i) => i.finalPercent);
  return {
    period,
    maxTotal: round2(indicators.reduce((s, i) => s + i.weight, 0)),
    stats: {
      evaluateeCount: items.length,
      finalizedCount: finals.length,
      averagePercent: avg(finals),
      maxPercent: finals.length ? Math.max(...finals) : null,
      minPercent: finals.length ? Math.min(...finals) : null,
    },
    items,
  };
}

/** แปลงรายงานสรุปเป็น CSV (มี BOM ให้ Excel อ่านภาษาไทยถูก) */
function summaryToCsv(report) {
  const esc = (v) => {
    if (v === null || v === undefined) return '';
    const s = String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const header = [
    'อันดับ', 'ชื่อ-นามสกุล', 'ตำแหน่ง', 'แผนก/หน่วยงาน', 'อีเมล', 'ร้อยละการบันทึกข้อมูล',
    'คะแนนประเมินตนเอง', 'กรรมการยืนยันผล', `คะแนนเฉลี่ยกรรมการ (เต็ม ${report.maxTotal})`, 'ร้อยละ', 'ระดับผล',
  ];
  const lines = report.items.map((i) =>
    [
      i.rank ?? '-', i.evaluatee.fullName, i.evaluatee.position, i.evaluatee.department, i.evaluatee.email,
      i.progressPercent, i.selfTotal, `${i.committeeSubmitted}/${i.committeeTotal}`,
      i.finalTotal ?? '', i.finalPercent ?? '', i.grade ?? 'รอผล',
    ].map(esc).join(','),
  );
  return `\uFEFF${[header.map(esc).join(','), ...lines].join('\r\n')}\r\n`;
}

// ───────────────────────── 8.1 Dashboard ─────────────────────────
async function dashboard(periodId) {
  const { period, topics, indicators, evaluators, assignments, scoreRows, rows } = await periodFacts(periodId);

  const status = { pending: 0, draft: 0, submitted: 0 };
  assignments.forEach((a) => {
    status[a.status] += 1;
  });

  const finals = rows.filter((r) => r.final);
  const gradeDistribution = [
    ...GRADES.map((grade) => ({ grade, count: finals.filter((r) => r.final.grade === grade).length })),
    { grade: 'รอผล', count: rows.length - finals.length },
  ];

  // ค่าเฉลี่ยรายหัวข้อ: (คะแนน ÷ คะแนนเต็ม × 100) จากกรรมการที่ยืนยันผลแล้ว
  const submittedIds = new Set(assignments.filter((a) => a.status === 'submitted').map((a) => a.id));
  const indicatorById = new Map(indicators.map((i) => [i.id, i]));
  const topicAverages = topics.map((t) => {
    const percents = scoreRows
      .filter((r) => submittedIds.has(r.assignment_id) && r.score !== null)
      .map((r) => ({ r, ind: indicatorById.get(r.indicator_id) }))
      .filter(({ r, ind }) => ind && ind.topicId === t.id && isValidScore(ind.evalType, r.score))
      .map(({ r, ind }) => (r.score / maxScoreOf(ind.evalType)) * 100);
    return { topicId: t.id, name: t.name, averagePercent: avg(percents), scoreCount: percents.length };
  });

  // รายแผนก
  const deptNames = [...new Set(rows.map((r) => r.evaluatee.department || 'ไม่ระบุแผนก'))].sort((a, b) => a.localeCompare(b, 'th'));
  const departments = deptNames.map((name) => {
    const inDept = rows.filter((r) => (r.evaluatee.department || 'ไม่ระบุแผนก') === name);
    const deptFinals = inDept.filter((r) => r.final).map((r) => r.final.percent);
    return {
      department: name,
      evaluateeCount: inDept.length,
      averageProgress: avg(inDept.map((r) => r.progressPercent)) ?? 0,
      finalizedCount: deptFinals.length,
      averageFinalPercent: avg(deptFinals),
    };
  });

  const recentSubmissions = assignments
    .filter((a) => a.status === 'submitted')
    .sort((a, b) => String(b.submittedAt).localeCompare(String(a.submittedAt)))
    .slice(0, 5)
    .map((a) => {
      const row = rows.find((r) => r.evaluatee.id === a.evaluateeId);
      const committee = row?.committees.find((c) => c.id === a.id);
      return {
        assignmentId: a.id,
        evaluatorName: a.evaluatorName,
        evaluateeId: a.evaluateeId,
        evaluateeName: a.evaluateeName,
        committeeRole: a.committeeRole,
        submittedAt: a.submittedAt,
        percent: committee?.result.percent ?? null,
      };
    });

  return {
    period,
    totals: {
      evaluatees: rows.length,
      evaluators: evaluators.length,
      topics: topics.length,
      indicators: indicators.length,
      assignments: assignments.length,
      totalWeight: round2(indicators.reduce((s, i) => s + i.weight, 0)),
    },
    assignmentStatus: status,
    selfAssessment: {
      averageProgress: avg(rows.map((r) => r.progressPercent)) ?? 0,
      completedCount: rows.filter((r) => indicators.length && r.scoredCount === indicators.length).length,
      notStartedCount: rows.filter((r) => r.scoredCount === 0).length,
    },
    results: {
      finalizedCount: finals.length,
      averagePercent: avg(finals.map((r) => r.final.percent)),
    },
    gradeDistribution,
    topicAverages,
    departments,
    recentSubmissions,
  };
}

// ───────────────────────── 8.2 ตรวจสอบความถูกต้องของข้อมูล ─────────────────────────
function issue(level, code, message, items = []) {
  return { level, code, message, count: items.length || undefined, items: items.slice(0, 50) };
}

async function validate(periodId) {
  const facts = await periodFacts(periodId);
  const { period, topics, indicators, evaluators, assignments, rows } = facts;
  const issues = [];

  // โครงสร้างแบบประเมิน
  const totalWeight = round2(indicators.reduce((s, i) => s + i.weight, 0));
  if (!indicators.length) issues.push(issue('error', 'NO_INDICATORS', 'รอบนี้ยังไม่มีตัวชี้วัด'));
  else if (totalWeight !== 100) issues.push(issue('error', 'WEIGHT_NOT_100', `น้ำหนักคะแนนรวม ${totalWeight} (ควรเท่ากับ 100)`));
  const emptyTopics = topics.filter((t) => !indicators.some((i) => i.topicId === t.id));
  if (emptyTopics.length) {
    issues.push(issue('warning', 'EMPTY_TOPIC', 'หัวข้อที่ยังไม่มีตัวชี้วัด', emptyTopics.map((t) => t.name)));
  }

  // คะแนนผิดช่วงตามรูปแบบตัวชี้วัด (เช่น ข้อมูลเก่า/กู้คืนจากไฟล์สำรอง)
  const invalid = await query(
    `SELECT 'ประเมินตนเอง' AS source, u.full_name AS who, i.name AS indicator, x.score
       FROM self_assessments x JOIN users u ON u.id = x.evaluatee_id
       JOIN indicators i ON i.id = x.indicator_id JOIN topics t ON t.id = i.topic_id
      WHERE t.period_id = ? AND x.score IS NOT NULL
        AND ((i.eval_type = 'yes_no' AND x.score NOT IN (0, 1)) OR (i.eval_type = 'scale_4' AND x.score NOT BETWEEN 1 AND 4))
     UNION ALL
     SELECT 'กรรมการ', u.full_name, i.name, x.score
       FROM evaluator_scores x JOIN assignments a ON a.id = x.assignment_id JOIN users u ON u.id = a.evaluator_id
       JOIN indicators i ON i.id = x.indicator_id
      WHERE a.period_id = ? AND x.score IS NOT NULL
        AND ((i.eval_type = 'yes_no' AND x.score NOT IN (0, 1)) OR (i.eval_type = 'scale_4' AND x.score NOT BETWEEN 1 AND 4))`,
    [period.id, period.id],
  );
  if (invalid.length) {
    issues.push(
      issue('error', 'INVALID_SCORE', 'คะแนนไม่ตรงกับรูปแบบตัวชี้วัด (ไม่ถูกนำไปคำนวณ)',
        invalid.map((r) => `${r.source}: ${r.who} — ${r.indicator} = ${r.score}`)),
    );
  }

  // การมอบหมายกรรมการ
  const unassigned = rows.filter((r) => !r.committees.length);
  if (unassigned.length) {
    issues.push(issue('error', 'NO_COMMITTEE', 'ผู้รับการประเมินที่ยังไม่มีกรรมการ', unassigned.map((r) => r.evaluatee.fullName)));
  }
  const noChair = rows.filter((r) => r.committees.length && !r.committees.some((c) => c.committeeRole === 'chair'));
  if (noChair.length) {
    issues.push(issue('warning', 'NO_CHAIR', 'ผู้รับการประเมินที่ยังไม่มีประธานกรรมการ', noChair.map((r) => r.evaluatee.fullName)));
  }
  const idleEvaluators = evaluators.filter((e) => !assignments.some((a) => a.evaluatorId === e.id));
  if (idleEvaluators.length) {
    issues.push(issue('info', 'IDLE_EVALUATOR', 'กรรมการที่ยังไม่ได้รับมอบหมายในรอบนี้', idleEvaluators.map((e) => e.full_name)));
  }

  // ผลที่ยืนยันแล้วแต่ข้อมูลไม่ครบ (เช่น เพิ่มตัวชี้วัดหลังกรรมการยืนยัน)
  const incomplete = rows.flatMap((r) =>
    r.committees
      .filter((c) => c.status === 'submitted' && (c.result.scoredCount < indicators.length || !c.signaturePath))
      .map((c) => {
        const missing = [];
        if (c.result.scoredCount < indicators.length) missing.push(`คะแนน ${c.result.scoredCount}/${indicators.length}`);
        if (!c.signaturePath) missing.push('ไม่มีลายเซ็น');
        return `${c.evaluatorName} → ${r.evaluatee.fullName} (${missing.join(', ')})`;
      }),
  );
  if (incomplete.length) issues.push(issue('warning', 'SUBMITTED_INCOMPLETE', 'ผลที่ยืนยันแล้วแต่ข้อมูลไม่ครบ', incomplete));

  // ช่วงเวลา
  const pending = assignments.filter((a) => a.status !== 'submitted');
  if (['closed', 'inactive'].includes(period.status) && pending.length) {
    issues.push(issue('warning', 'PERIOD_CLOSED_PENDING', `รอบปิดแล้วแต่กรรมการยังไม่ยืนยันผล ${pending.length} รายการ`,
      pending.map((a) => `${a.evaluatorName} → ${a.evaluateeName}`)));
  }
  const notDone = rows.filter((r) => indicators.length && r.scoredCount < indicators.length);
  if (notDone.length) {
    issues.push(issue('info', 'SELF_INCOMPLETE', 'ผู้รับการประเมินที่ยังประเมินตนเองไม่ครบ',
      notDone.map((r) => `${r.evaluatee.fullName} (${r.scoredCount}/${indicators.length})`)));
  }

  // ไฟล์หลักฐาน/ลายเซ็นที่อ้างอิงใน DB แต่ไม่มีบนเซิร์ฟเวอร์
  const fileRows = await query(
    `SELECT e.file_path AS file, u.full_name AS who FROM evidences e
       JOIN self_assessments sa ON sa.id = e.self_assessment_id JOIN users u ON u.id = sa.evaluatee_id
       JOIN indicators i ON i.id = sa.indicator_id JOIN topics t ON t.id = i.topic_id
      WHERE t.period_id = ? AND e.file_path IS NOT NULL
     UNION ALL
     SELECT a.signature_path, u.full_name FROM assignments a JOIN users u ON u.id = a.evaluator_id
      WHERE a.period_id = ? AND a.signature_path IS NOT NULL`,
    [period.id, period.id],
  );
  const missingFiles = fileRows.filter((r) => !fs.existsSync(path.join(UPLOAD_ROOT, r.file)));
  if (missingFiles.length) {
    issues.push(issue('error', 'MISSING_FILE', 'ไฟล์ที่อ้างอิงในระบบแต่ไม่พบบนเซิร์ฟเวอร์', missingFiles.map((r) => `${r.who}: ${r.file}`)));
  }

  // บัญชีผู้ใช้
  const [{ total: mustChange }] = await query('SELECT COUNT(*) AS total FROM users WHERE must_change_password = 1 AND role <> \'admin\'');
  if (Number(mustChange)) {
    issues.push(issue('info', 'MUST_CHANGE_PASSWORD', `ผู้ใช้ที่ยังไม่เคยเข้าสู่ระบบ/ยังไม่เปลี่ยนรหัสผ่าน ${mustChange} คน`));
  }

  const count = (level) => issues.filter((i) => i.level === level).length;
  return {
    period,
    checkedAt: new Date().toISOString(),
    ok: count('error') === 0,
    summary: { error: count('error'), warning: count('warning'), info: count('info') },
    issues,
  };
}

module.exports = { summary, summaryToCsv, dashboard, validate };
