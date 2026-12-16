// ข้อมูลที่หลายหน้าใช้ร่วมกัน: ตัวชี้วัดของรอบ, ความคืบหน้า, รายงานรายบุคคล
const { q } = require('./db');
const { HttpError, calcScore, grade, getPeriod } = require('./utils');

const indicatorsOf = (periodId) =>
  q(
    `SELECT i.id, i.topic_id topicId, t.name topicName, i.name, i.description, i.weight, i.eval_type evalType, i.evidence_type evidenceType
     FROM indicators i JOIN topics t ON t.id = i.topic_id WHERE t.period_id = ? ORDER BY t.sort_order, t.id, i.id`,
    [periodId]
  );

const assignmentsOf = (periodId, where = '', params = []) =>
  q(
    `SELECT a.id, a.evaluatee_id evaluateeId, ee.full_name evaluateeName, a.evaluator_id evaluatorId, ev.full_name evaluatorName,
       a.committee_role committeeRole, a.status, a.overall_comment overallComment, a.signature_path signaturePath, a.submitted_at submittedAt
     FROM assignments a JOIN users ee ON ee.id = a.evaluatee_id JOIN users ev ON ev.id = a.evaluator_id
     WHERE a.period_id = ? ${where} ORDER BY ee.full_name, a.committee_role = 'chair' DESC`,
    [periodId, ...params]
  );

// ความคืบหน้า: ผู้รับการประเมินทุกคน + ร้อยละการบันทึก + สถานะกรรมการ
async function progress(periodId) {
  const period = await getPeriod(periodId);
  const total = (await indicatorsOf(period.id)).length;
  const people = await q("SELECT id, full_name fullName, position, department FROM users WHERE role = 'evaluatee' ORDER BY full_name");
  const done = await q(
    `SELECT sa.evaluatee_id id, COUNT(*) n FROM self_assessments sa JOIN indicators i ON i.id = sa.indicator_id
     JOIN topics t ON t.id = i.topic_id WHERE t.period_id = ? AND sa.score IS NOT NULL GROUP BY sa.evaluatee_id`,
    [period.id]
  );
  const asg = await assignmentsOf(period.id);
  const items = people.map((p) => {
    const n = Number(done.find((d) => d.id === p.id)?.n || 0);
    return { ...p, done: n, total, percent: total ? Math.round((n / total) * 100) : 0, committees: asg.filter((a) => a.evaluateeId === p.id) };
  });
  return { period, items, assignments: asg };
}

// รายงานรายบุคคล: onlySubmitted = ผู้รับการประเมินเห็นเฉพาะกรรมการที่ยืนยันผลแล้ว
async function evaluateeReport(evaluateeId, periodId, onlySubmitted = false) {
  const period = await getPeriod(periodId);
  const [person] = await q("SELECT id, full_name fullName, position, department FROM users WHERE id = ? AND role = 'evaluatee'", [evaluateeId]);
  if (!person) throw new HttpError(404, 'ไม่พบผู้รับการประเมิน');
  const indicators = await indicatorsOf(period.id);
  const self = await q(
    'SELECT sa.indicator_id, sa.score, (SELECT COUNT(*) FROM evidences e WHERE e.self_assessment_id = sa.id) n FROM self_assessments sa WHERE sa.evaluatee_id = ?',
    [evaluateeId]
  );
  let evaluators = await assignmentsOf(period.id, 'AND a.evaluatee_id = ?', [evaluateeId]);
  if (onlySubmitted) evaluators = evaluators.filter((a) => a.status === 'submitted');
  const scores = evaluators.length
    ? await q('SELECT assignment_id, indicator_id, score, comment FROM evaluator_scores WHERE assignment_id IN (?)', [evaluators.map((a) => a.id)])
    : [];
  const scoreOf = (aId, iId) => scores.find((s) => s.assignment_id === aId && s.indicator_id === iId);

  const rows = indicators.map((i) => {
    const s = self.find((x) => x.indicator_id === i.id);
    return { ...i, selfScore: s?.score ?? null, evidenceCount: Number(s?.n || 0), scores: evaluators.map((a) => scoreOf(a.id, i.id)?.score ?? null) };
  });
  for (const a of evaluators) a.result = calcScore(rows.map((r) => ({ ...r, score: scoreOf(a.id, r.id)?.score ?? null })));
  const submitted = evaluators.filter((a) => a.status === 'submitted');
  const percent = submitted.length ? Math.round((submitted.reduce((s, a) => s + a.result.percent, 0) / submitted.length) * 100) / 100 : null;
  return {
    period,
    evaluatee: person,
    indicators: rows,
    evaluators,
    self: calcScore(rows.map((r) => ({ ...r, score: r.selfScore }))),
    final: percent === null ? null : { percent, grade: grade(percent) },
  };
}

// ตัวชี้วัด + คะแนนตนเอง + หลักฐาน ของผู้รับการประเมิน 1 คน (ใช้ทั้งหน้าประเมินตนเองและหน้ากรรมการ)
async function selfSheet(evaluateeId, periodId) {
  const indicators = await indicatorsOf(periodId);
  const self = await q('SELECT id, indicator_id, score FROM self_assessments WHERE evaluatee_id = ?', [evaluateeId]);
  const evidences = await q(
    `SELECT e.id, sa.indicator_id indicatorId, e.description, e.file_path filePath, e.url FROM evidences e
     JOIN self_assessments sa ON sa.id = e.self_assessment_id WHERE sa.evaluatee_id = ? ORDER BY e.id`,
    [evaluateeId]
  );
  return indicators.map((i) => ({
    ...i,
    selfScore: self.find((s) => s.indicator_id === i.id)?.score ?? null,
    evidences: evidences.filter((e) => e.indicatorId === i.id),
  }));
}

module.exports = { indicatorsOf, assignmentsOf, progress, evaluateeReport, selfSheet };
