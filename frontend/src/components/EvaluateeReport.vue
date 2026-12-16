<template>
  <!-- รายงานผลการประเมินรายบุคคล — ใช้ได้ทั้งบนจอและตอนสั่งพิมพ์/บันทึกเป็น PDF -->
  <div class="report">
    <div class="text-center mb-4">
      <div class="text-h6 font-weight-bold">
        รายงานผลการประเมินการปฏิบัติงานรายบุคคล
      </div>
      <div class="text-body-1">{{ report.period.name }}</div>
      <div class="text-body-2 text-medium-emphasis">
        ระหว่างวันที่ {{ formatDate(report.period.startDate, 'long') }} –
        {{ formatDate(report.period.endDate, 'long') }}
      </div>
    </div>

    <!-- ข้อมูลผู้รับการประเมิน + สรุปผล -->
    <v-row dense class="mb-3">
      <v-col cols="12" md="6">
        <v-sheet border rounded class="pa-3 h-100">
          <div class="text-caption text-medium-emphasis">ผู้รับการประเมิน</div>
          <div class="text-subtitle-1 font-weight-bold">
            {{ report.evaluatee.fullName }}
          </div>
          <div class="text-body-2">
            ตำแหน่ง: {{ report.evaluatee.position || '-' }}
          </div>
          <div class="text-body-2">
            หน่วยงาน: {{ report.evaluatee.department || '-' }}
          </div>
          <div class="text-body-2 mt-2">
            บันทึกข้อมูลแล้ว {{ report.progress.scoredCount }}/{{
              report.progress.totalIndicators
            }}
            ตัวชี้วัด ({{ formatNumber(report.progress.percent) }}%)
          </div>
        </v-sheet>
      </v-col>
      <v-col cols="6" md="3">
        <v-sheet border rounded class="pa-3 h-100 text-center">
          <div class="text-caption text-medium-emphasis">ประเมินตนเอง</div>
          <div class="text-h5 font-weight-bold">
            {{ formatNumber(report.selfResult.total) }}
          </div>
          <div class="text-caption">
            จาก {{ formatNumber(report.selfResult.maxTotal) }} คะแนน
          </div>
        </v-sheet>
      </v-col>
      <v-col cols="6" md="3">
        <v-sheet
          border
          rounded
          class="pa-3 h-100 text-center"
          :color="report.final ? 'green-lighten-5' : undefined"
        >
          <div class="text-caption text-medium-emphasis">
            ผลการประเมินจากกรรมการ
          </div>
          <template v-if="report.final">
            <div class="text-h5 font-weight-bold text-success">
              {{ formatNumber(report.final.percent) }}%
            </div>
            <div class="text-body-2 font-weight-medium">
              ระดับ {{ report.final.grade }}
            </div>
            <div class="text-caption">
              เฉลี่ยจากกรรมการ {{ report.final.evaluatorCount }} คน
            </div>
          </template>
          <div v-else class="text-body-2 text-medium-emphasis mt-2">
            รอกรรมการยืนยันผล
          </div>
        </v-sheet>
      </v-col>
    </v-row>

    <!-- ตารางคะแนนรายตัวชี้วัด -->
    <div class="table-wrap">
      <v-table density="compact" class="border rounded report-table">
        <thead>
          <tr>
            <th style="width: 48px">ข้อ</th>
            <th>ตัวชี้วัด</th>
            <th class="text-center">น้ำหนัก</th>
            <th class="text-center">ตนเอง</th>
            <th
              v-for="e in report.evaluators"
              :key="e.assignmentId"
              class="text-center"
            >
              {{ e.evaluatorName }}
              <div class="text-caption">
                {{ COMMITTEE_ROLES[e.committeeRole].short }}
                <v-icon
                  :icon="ASSIGNMENT_STATUS[e.status].icon"
                  :color="ASSIGNMENT_STATUS[e.status].color"
                  size="x-small"
                />
              </div>
            </th>
            <th class="text-center">เฉลี่ยกรรมการ</th>
          </tr>
        </thead>
        <tbody>
          <template v-for="(topic, ti) in report.topics" :key="topic.id">
            <tr class="bg-grey-lighten-4">
              <td
                :colspan="5 + report.evaluators.length"
                class="font-weight-bold"
              >
                {{ ti + 1 }}. {{ topic.name }}
              </td>
            </tr>
            <tr v-for="(ind, ii) in topic.indicators" :key="ind.id">
              <td>{{ ti + 1 }}.{{ ii + 1 }}</td>
              <td>
                {{ ind.name }}
                <div class="text-caption text-medium-emphasis">
                  {{ EVAL_TYPES[ind.evalType].label }} • หลักฐาน
                  {{ ind.evidenceCount }} รายการ
                </div>
              </td>
              <td class="text-center">{{ formatNumber(ind.weight) }}</td>
              <td class="text-center">
                {{ scoreText(ind.selfScore, ind.evalType) }}
              </td>
              <td
                v-for="s in ind.scores"
                :key="s.assignmentId"
                class="text-center"
                :title="s.comment || ''"
              >
                {{ scoreText(s.score, ind.evalType) }}
                <v-icon
                  v-if="s.comment"
                  icon="mdi-comment-text-outline"
                  size="x-small"
                  class="no-print"
                />
              </td>
              <td class="text-center font-weight-medium">
                {{
                  ind.averageScore === null
                    ? '-'
                    : formatNumber(ind.averageScore)
                }}
              </td>
            </tr>
          </template>
          <tr v-if="!report.topics.length">
            <td
              :colspan="5 + report.evaluators.length"
              class="text-center text-medium-emphasis py-4"
            >
              รอบนี้ยังไม่มีตัวชี้วัด
            </td>
          </tr>
        </tbody>
        <tfoot>
          <tr class="font-weight-bold">
            <td colspan="2" class="text-end">คะแนนรวมถ่วงน้ำหนัก</td>
            <td class="text-center">
              {{ formatNumber(report.selfResult.maxTotal) }}
            </td>
            <td class="text-center">
              {{ formatNumber(report.selfResult.total) }}
            </td>
            <td
              v-for="e in report.evaluators"
              :key="e.assignmentId"
              class="text-center"
            >
              {{ e.result.scoredCount ? formatNumber(e.result.total) : '-' }}
            </td>
            <td class="text-center text-success">
              {{ report.final ? formatNumber(report.final.total) : '-' }}
            </td>
          </tr>
        </tfoot>
      </v-table>
    </div>
    <div class="text-caption text-medium-emphasis mt-1">
      คะแนนถ่วงน้ำหนัก = Σ (คะแนนที่ได้ ÷ คะแนนเต็มของตัวชี้วัด × น้ำหนัก) •
      ผลสุดท้ายเฉลี่ยจากกรรมการที่ยืนยันผลแล้วเท่านั้น
    </div>

    <!-- ความคิดเห็นและการลงนามของกรรมการ -->
    <div class="text-subtitle-1 font-weight-bold mt-5 mb-2">
      ความคิดเห็นของคณะกรรมการ
    </div>
    <v-row dense>
      <v-col
        v-for="e in report.evaluators"
        :key="e.assignmentId"
        cols="12"
        md="6"
      >
        <v-sheet border rounded class="pa-3 h-100 signature-box">
          <div class="d-flex align-center">
            <b>{{ e.evaluatorName }}</b>
            <v-spacer />
            <v-chip
              :color="ASSIGNMENT_STATUS[e.status].color"
              size="x-small"
              variant="tonal"
              >{{ ASSIGNMENT_STATUS[e.status].label }}</v-chip
            >
          </div>
          <div class="text-caption text-medium-emphasis">
            {{ COMMITTEE_ROLES[e.committeeRole].label }} •
            {{ e.evaluatorPosition }}
          </div>
          <div class="text-body-2 my-2" style="white-space: pre-line">
            {{ e.overallComment || '— ยังไม่มีความคิดเห็น —' }}
          </div>
          <div class="text-center mt-4">
            <img
              v-if="e.signaturePath"
              :src="e.signaturePath"
              alt="ลายเซ็น"
              class="signature"
            />
            <div v-else class="signature-line" />
            <div class="text-body-2">({{ e.evaluatorName }})</div>
            <div class="text-caption">
              {{
                e.submittedAt
                  ? `ยืนยันผลเมื่อ ${formatDateTime(e.submittedAt)}`
                  : 'ยังไม่ยืนยันผล'
              }}
            </div>
          </div>
        </v-sheet>
      </v-col>
      <v-col v-if="!report.evaluators.length" cols="12">
        <div class="text-medium-emphasis">ยังไม่ได้มอบหมายกรรมการ</div>
      </v-col>
    </v-row>
  </div>
</template>

<script setup>
import {
  ASSIGNMENT_STATUS,
  COMMITTEE_ROLES,
  EVAL_TYPES,
  scoreText,
} from '@/utils/labels';
import { formatDate, formatDateTime, formatNumber } from '@/utils/format';

defineProps({ report: { type: Object, required: true } });
</script>

<style scoped>
.table-wrap {
  overflow-x: auto;
}
.report-table th {
  white-space: nowrap;
}
.signature {
  max-height: 60px;
  max-width: 200px;
}
.signature-line {
  height: 48px;
  border-bottom: 1px dotted #999;
  width: 200px;
  margin: 0 auto 4px;
}
@media print {
  .signature-box {
    break-inside: avoid;
  }
}
</style>
