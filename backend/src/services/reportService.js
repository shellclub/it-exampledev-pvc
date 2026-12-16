const reportRepository = require('../repositories/reportRepository');
const indicatorRepository = require('../repositories/indicatorRepository');
const assignmentRepository = require('../repositories/assignmentRepository');
const userRepository = require('../repositories/userRepository');
const periodService = require('./periodService');
const { calculateWeightedScore, progressPercent, gradeOf, maxScoreOf } = require('../utils/score');
const AppError = require('../utils/AppError');

const round2 = (n) => Math.round(n * 100) / 100;

/** คำนวณผลรวมถ่วงน้ำหนัก จาก map { indicatorId: score } */
function resultFor(indicators, scoreByIndicator) {
  return calculateWeightedScore(
    indicators.map((i) => ({ weight: i.weight, evalType: i.evalType, score: scoreByIndicator.get(i.id) ?? null })),
    { skipInvalid: true },
  );
}

/** ผลสุดท้าย = ค่าเฉลี่ยของกรรมการที่ "ยืนยันผลแล้ว" เท่านั้น */
function finalResult(evaluatorResults) {
  const submitted = evaluatorResults.filter((r) => r.status === 'submitted');
  if (!submitted.length) return null;
  const percent = round2(submitted.reduce((s, r) => s + r.result.percent, 0) / submitted.length);
  const total = round2(submitted.reduce((s, r) => s + r.result.total, 0) / submitted.length);
  return { total, percent, grade: gradeOf(percent), evaluatorCount: submitted.length };
}

function groupScoresByAssignment(scoreRows) {
  const map = new Map();
  for (const row of scoreRows) {
    if (!map.has(row.assignment_id)) map.set(row.assignment_id, new Map());
    if (row.score !== null) map.get(row.assignment_id).set(row.indicator_id, row.score);
  }
  return map;
}

/**
 * ติดตามความคืบหน้า (เกณฑ์ 5.1.11, 5.1.12)
 * ผู้รับการประเมินแต่ละคน: ร้อยละการบันทึกข้อมูลตามตัวชี้วัด + สถานะของกรรมการแต่ละคน
 */
async function progress(periodId) {
  const period = await periodService.resolvePeriod(periodId);
  const [evaluatees, indicators, selfRows, assignments] = await Promise.all([
    reportRepository.findEvaluatees(),
    indicatorRepository.findByPeriod(period.id),
    reportRepository.findSelfAssessments(period.id),
    assignmentRepository.findAll({ periodId: period.id }),
  ]);
  const totalIndicators = indicators.length;

  const items = evaluatees.map((u) => {
    const mine = selfRows.filter((r) => r.evaluatee_id === u.id);
    const scored = mine.filter((r) => r.score !== null).length;
    const withEvidence = mine.filter((r) => Number(r.evidence_count) > 0).length;
    const committees = assignments
      .filter((a) => a.evaluateeId === u.id)
      .map((a) => ({
        assignmentId: a.id,
        evaluatorId: a.evaluatorId,
        evaluatorName: a.evaluatorName,
        committeeRole: a.committeeRole,
        status: a.status,
        submittedAt: a.submittedAt,
      }));
    return {
      evaluatee: { id: u.id, fullName: u.full_name, position: u.position, department: u.department },
      totalIndicators,
      scoredCount: scored,
      evidenceCount: withEvidence,
      progressPercent: progressPercent(scored, totalIndicators),
      committees,
      committeeSubmitted: committees.filter((c) => c.status === 'submitted').length,
    };
  });

  const statusCount = { pending: 0, draft: 0, submitted: 0 };
  assignments.forEach((a) => {
    statusCount[a.status] += 1;
  });

  return {
    period,
    summary: {
      evaluateeCount: items.length,
      totalIndicators,
      averageProgress: items.length ? round2(items.reduce((s, i) => s + i.progressPercent, 0) / items.length) : 0,
      unassignedCount: items.filter((i) => i.committees.length === 0).length,
      assignmentStatus: statusCount,
    },
    items,
  };
}

/** สรุปผลรายกรรมการ (เกณฑ์ 5.1.10): กรรมการแต่ละคนประเมินใครบ้าง สถานะและคะแนนเท่าไร */
async function byEvaluator(periodId) {
  const period = await periodService.resolvePeriod(periodId);
  const [evaluators, indicators, assignments, scoreRows] = await Promise.all([
    reportRepository.findEvaluators(),
    indicatorRepository.findByPeriod(period.id),
    assignmentRepository.findAll({ periodId: period.id }),
    reportRepository.findEvaluatorScores(period.id),
  ]);
  const scoresByAssignment = groupScoresByAssignment(scoreRows);

  const items = evaluators.map((u) => {
    const mine = assignments
      .filter((a) => a.evaluatorId === u.id)
      .map((a) => ({
        assignmentId: a.id,
        evaluateeId: a.evaluateeId,
        evaluateeName: a.evaluateeName,
        evaluateeDepartment: a.evaluateeDepartment,
        committeeRole: a.committeeRole,
        status: a.status,
        submittedAt: a.submittedAt,
        result: resultFor(indicators, scoresByAssignment.get(a.id) || new Map()),
      }));
    return {
      evaluator: { id: u.id, fullName: u.full_name, position: u.position, department: u.department },
      assignedCount: mine.length,
      submittedCount: mine.filter((a) => a.status === 'submitted').length,
      assignments: mine,
    };
  });
  return { period, totalIndicators: indicators.length, items };
}

/**
 * รายงานผลการประเมินรายบุคคล (เกณฑ์ 5.1.10, 5.1.13)
 * onlySubmitted = true → แสดงเฉพาะกรรมการที่ยืนยันผลแล้ว (มุมมองของผู้รับการประเมิน ไม่ให้เห็นคะแนนร่าง)
 */
async function evaluateeReport(evaluateeId, periodId, { onlySubmitted = false } = {}) {
  const user = await userRepository.findById(evaluateeId);
  if (!user || user.role !== 'evaluatee') throw AppError.notFound('ไม่พบผู้รับการประเมิน');
  const period = await periodService.resolvePeriod(periodId);

  const [indicators, selfRows, allAssignments, scoreRows] = await Promise.all([
    indicatorRepository.findByPeriod(period.id),
    reportRepository.findSelfAssessments(period.id, evaluateeId),
    assignmentRepository.findAll({ periodId: period.id, evaluateeId }),
    reportRepository.findEvaluatorScores(period.id, evaluateeId),
  ]);
  const assignments = onlySubmitted ? allAssignments.filter((a) => a.status === 'submitted') : allAssignments;

  const selfByIndicator = new Map(selfRows.map((r) => [r.indicator_id, r]));
  const selfScores = new Map(selfRows.filter((r) => r.score !== null).map((r) => [r.indicator_id, r.score]));
  const scoresByAssignment = groupScoresByAssignment(scoreRows);
  const commentByKey = new Map(scoreRows.map((r) => [`${r.assignment_id}:${r.indicator_id}`, r.comment]));

  const evaluators = assignments.map((a) => ({
    assignmentId: a.id,
    evaluatorId: a.evaluatorId,
    evaluatorName: a.evaluatorName,
    evaluatorPosition: a.evaluatorPosition,
    committeeRole: a.committeeRole,
    status: a.status,
    overallComment: a.overallComment,
    signatureUrl: a.signatureUrl,
    submittedAt: a.submittedAt,
    result: resultFor(indicators, scoresByAssignment.get(a.id) || new Map()),
  }));
  const submittedIds = evaluators.filter((e) => e.status === 'submitted').map((e) => e.assignmentId);

  // จัดกลุ่มตามหัวข้อ (indicators เรียงตามหัวข้อมาแล้ว)
  const topics = [];
  for (const ind of indicators) {
    let topic = topics.find((t) => t.id === ind.topicId);
    if (!topic) {
      topic = { id: ind.topicId, name: ind.topicName, indicators: [] };
      topics.push(topic);
    }
    const self = selfByIndicator.get(ind.id);
    const scores = evaluators.map((e) => ({
      assignmentId: e.assignmentId,
      score: scoresByAssignment.get(e.assignmentId)?.get(ind.id) ?? null,
      comment: commentByKey.get(`${e.assignmentId}:${ind.id}`) || null,
    }));
    const submittedScores = scores.filter((s) => submittedIds.includes(s.assignmentId) && s.score !== null);
    topic.indicators.push({
      id: ind.id,
      name: ind.name,
      description: ind.description,
      weight: ind.weight,
      evalType: ind.evalType,
      maxScore: maxScoreOf(ind.evalType),
      selfScore: self?.score ?? null,
      evidenceCount: Number(self?.evidence_count || 0),
      scores,
      averageScore: submittedScores.length
        ? round2(submittedScores.reduce((s, x) => s + x.score, 0) / submittedScores.length)
        : null,
    });
  }

  const scoredCount = selfScores.size;
  return {
    period,
    evaluatee: user,
    progress: {
      totalIndicators: indicators.length,
      scoredCount,
      percent: progressPercent(scoredCount, indicators.length),
    },
    selfResult: resultFor(indicators, selfScores),
    evaluators,
    final: finalResult(evaluators),
    topics,
  };
}

module.exports = { progress, byEvaluator, evaluateeReport, finalResult };
