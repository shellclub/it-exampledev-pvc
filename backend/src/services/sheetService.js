/**
 * "แบบประเมิน" ของผู้รับการประเมิน 1 คน: หัวข้อ → ตัวชี้วัด → คะแนนตนเอง + หลักฐาน (+ คะแนนของกรรมการ 1 คน)
 * ใช้ร่วมกันทั้งหน้าผู้รับการประเมิน (เฟส 3) และหน้ากรรมการ (เฟส 4)
 */
const indicatorRepository = require('../repositories/indicatorRepository');
const selfAssessmentRepository = require('../repositories/selfAssessmentRepository');
const evaluatorScoreRepository = require('../repositories/evaluatorScoreRepository');
const { calculateWeightedScore, maxScoreOf, progressPercent } = require('../utils/score');

/** สถานะรายตัวชี้วัดของผู้รับการประเมิน: complete = มีคะแนน+หลักฐาน, partial = มีอย่างใดอย่างหนึ่ง */
function indicatorStatus(score, evidenceCount) {
  const hasScore = score !== null && score !== undefined;
  if (hasScore && evidenceCount > 0) return 'complete';
  if (hasScore || evidenceCount > 0) return 'partial';
  return 'empty';
}

async function buildSheet({ periodId, evaluateeId, assignmentId }) {
  const [indicators, selfRows, evidences, evaluatorRows] = await Promise.all([
    indicatorRepository.findByPeriod(periodId),
    selfAssessmentRepository.findScores(evaluateeId, periodId),
    selfAssessmentRepository.findEvidences(evaluateeId, periodId),
    assignmentId ? evaluatorScoreRepository.findByAssignment(assignmentId) : [],
  ]);
  const selfByIndicator = new Map(selfRows.map((r) => [r.indicator_id, r]));
  const evalByIndicator = new Map(evaluatorRows.map((r) => [r.indicator_id, r]));

  const topics = [];
  const flat = [];
  for (const ind of indicators) {
    let topic = topics.find((t) => t.id === ind.topicId);
    if (!topic) {
      topic = { id: ind.topicId, name: ind.topicName, indicators: [] };
      topics.push(topic);
    }
    const self = selfByIndicator.get(ind.id);
    const myEvidences = evidences.filter((e) => e.indicatorId === ind.id);
    const item = {
      id: ind.id,
      name: ind.name,
      description: ind.description,
      weight: ind.weight,
      evalType: ind.evalType,
      evidenceType: ind.evidenceType,
      maxScore: maxScoreOf(ind.evalType),
      selfScore: self?.score ?? null,
      selfUpdatedAt: self?.updated_at ?? null,
      evidences: myEvidences,
      status: indicatorStatus(self?.score ?? null, myEvidences.length),
    };
    if (assignmentId) {
      const ev = evalByIndicator.get(ind.id);
      item.evaluatorScore = ev?.score ?? null;
      item.evaluatorComment = ev?.comment ?? null;
    }
    topic.indicators.push(item);
    flat.push(item);
  }

  const scoredCount = flat.filter((i) => i.selfScore !== null).length;
  const completeCount = flat.filter((i) => i.status === 'complete').length;
  const toScoreInput = (key) => flat.map((i) => ({ weight: i.weight, evalType: i.evalType, score: i[key] }));

  const sheet = {
    topics,
    progress: {
      totalIndicators: flat.length,
      scoredCount,
      completeCount,
      evidenceCount: evidences.length,
      percent: progressPercent(scoredCount, flat.length),
      completePercent: progressPercent(completeCount, flat.length),
    },
    selfResult: calculateWeightedScore(toScoreInput('selfScore'), { skipInvalid: true }),
  };
  if (assignmentId) {
    sheet.evaluatorResult = calculateWeightedScore(toScoreInput('evaluatorScore'), { skipInvalid: true });
    sheet.evaluatorScoredCount = flat.filter((i) => i.evaluatorScore !== null).length;
  }
  return { sheet, indicators: flat };
}

module.exports = { buildSheet, indicatorStatus };
