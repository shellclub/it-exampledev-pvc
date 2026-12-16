<template>
  <div>
    <v-row dense class="mb-2">
      <v-col cols="12" md="5"><PeriodSelect /></v-col>
      <v-col cols="12" md="7" class="d-flex align-center justify-md-end">
        <v-btn
          color="primary"
          variant="tonal"
          prepend-icon="mdi-file-pdf-box"
          :to="{ name: 'my-report', query: { periodId: periods.selectedId } }"
          :disabled="!data"
        >
          รายงานของฉัน / Export PDF
        </v-btn>
      </v-col>
    </v-row>

    <v-skeleton-loader v-if="loading && !data" type="card, article@2" />

    <template v-if="data">
      <v-alert
        v-if="!data.canEdit"
        type="warning"
        variant="tonal"
        class="mb-4"
        prepend-icon="mdi-lock"
      >
        {{ lockedMessage }} — ดูข้อมูลได้อย่างเดียว
      </v-alert>

      <!-- ความคืบหน้าภาพรวม (5.2.7) -->
      <v-row class="mb-2">
        <v-col cols="12" md="8">
          <v-card class="h-100">
            <v-card-text>
              <div class="d-flex justify-space-between align-center mb-1">
                <span class="text-subtitle-2">ความคืบหน้าการประเมินตนเอง</span>
                <b class="text-h6"
                  >{{ formatNumber(data.progress.percent) }}%</b
                >
              </div>
              <v-progress-linear
                :model-value="data.progress.percent"
                :color="progressColor(data.progress.percent)"
                height="12"
                rounded
              />
              <div class="d-flex flex-wrap ga-4 mt-3 text-body-2">
                <span
                  ><v-icon icon="mdi-star-check" size="small" color="primary" />
                  ให้คะแนนแล้ว {{ data.progress.scoredCount }}/{{
                    data.progress.totalIndicators
                  }}</span
                >
                <span
                  ><v-icon
                    icon="mdi-check-circle"
                    size="small"
                    color="success"
                  />
                  ครบถ้วน (คะแนน+หลักฐาน) {{ data.progress.completeCount }}</span
                >
                <span
                  ><v-icon icon="mdi-paperclip" size="small" /> หลักฐาน
                  {{ data.progress.evidenceCount }} รายการ</span
                >
              </div>
            </v-card-text>
          </v-card>
        </v-col>
        <v-col cols="12" md="4">
          <v-card class="h-100 text-center">
            <v-card-text>
              <div class="text-subtitle-2 text-medium-emphasis">
                คะแนนประเมินตนเอง (ถ่วงน้ำหนัก)
              </div>
              <div class="text-h4 font-weight-bold text-primary">
                {{ formatNumber(data.selfResult.total) }}
              </div>
              <div class="text-caption">
                จาก {{ formatNumber(data.selfResult.maxTotal) }} คะแนน
              </div>
            </v-card-text>
          </v-card>
        </v-col>
      </v-row>

      <!-- กรรมการและความคิดเห็น (5.2.9) -->
      <v-card class="mb-4">
        <v-card-title class="text-subtitle-1"
          ><v-icon
            icon="mdi-account-group"
            class="mr-2"
          />คณะกรรมการผู้ประเมิน</v-card-title
        >
        <v-card-text>
          <div v-if="!data.committees.length" class="text-medium-emphasis">
            ยังไม่ได้มอบหมายกรรมการ
          </div>
          <v-row dense>
            <v-col
              v-for="c in data.committees"
              :key="c.assignmentId"
              cols="12"
              md="6"
            >
              <v-sheet border rounded class="pa-3 h-100">
                <div class="d-flex align-center flex-wrap ga-1">
                  <b>{{ c.evaluatorName }}</b>
                  <v-chip
                    size="x-small"
                    :color="COMMITTEE_ROLES[c.committeeRole].color"
                    variant="tonal"
                    >{{ COMMITTEE_ROLES[c.committeeRole].short }}</v-chip
                  >
                  <v-spacer />
                  <v-chip
                    size="x-small"
                    :color="ASSIGNMENT_STATUS[c.status].color"
                    :prepend-icon="ASSIGNMENT_STATUS[c.status].icon"
                  >
                    {{ ASSIGNMENT_STATUS[c.status].label }}
                  </v-chip>
                </div>
                <div
                  v-if="c.status === 'submitted'"
                  class="text-body-2 mt-2"
                  style="white-space: pre-line"
                >
                  <v-icon
                    icon="mdi-comment-quote-outline"
                    size="small"
                    color="primary"
                  />
                  {{ c.overallComment || '(ไม่มีความคิดเห็น)' }}
                </div>
                <div v-else class="text-caption text-medium-emphasis mt-2">
                  ความคิดเห็นจะแสดงเมื่อกรรมการยืนยันผลแล้ว
                </div>
              </v-sheet>
            </v-col>
          </v-row>
        </v-card-text>
      </v-card>

      <!-- ตัวชี้วัด -->
      <div v-for="(topic, ti) in data.topics" :key="topic.id" class="mb-6">
        <h3 class="text-subtitle-1 font-weight-bold mb-2">
          {{ ti + 1 }}. {{ topic.name }}
        </h3>
        <v-card
          v-for="(ind, ii) in topic.indicators"
          :key="ind.id"
          class="mb-3"
        >
          <v-card-item>
            <v-card-title class="text-wrap text-subtitle-1"
              >{{ ti + 1 }}.{{ ii + 1 }} {{ ind.name }}</v-card-title
            >
            <v-card-subtitle class="text-wrap">
              น้ำหนัก {{ formatNumber(ind.weight) }} •
              {{ EVAL_TYPES[ind.evalType].label }} • หลักฐาน:
              {{ EVIDENCE_TYPES[ind.evidenceType].label }}
            </v-card-subtitle>
            <template #append>
              <v-chip
                :color="INDICATOR_STATUS[ind.status].color"
                :prepend-icon="INDICATOR_STATUS[ind.status].icon"
                size="small"
                variant="tonal"
              >
                {{ INDICATOR_STATUS[ind.status].label }}
              </v-chip>
            </template>
          </v-card-item>
          <v-card-text>
            <p v-if="ind.description" class="text-body-2 mb-3">
              {{ ind.description }}
            </p>

            <div class="text-subtitle-2 mb-2 d-flex align-center">
              คะแนนประเมินตนเอง
              <v-progress-circular
                v-if="saving[ind.id]"
                indeterminate
                size="16"
                width="2"
                class="ml-2"
              />
              <span
                v-else-if="ind.selfUpdatedAt"
                class="text-caption text-medium-emphasis ml-2"
                >บันทึกล่าสุด {{ formatDateTime(ind.selfUpdatedAt) }}</span
              >
            </div>
            <ScoreInput
              :model-value="ind.selfScore"
              :eval-type="ind.evalType"
              :disabled="!data.canEdit || saving[ind.id]"
              clearable
              @update:model-value="v => saveScore(ind, v)"
            />

            <v-divider class="my-4" />
            <div class="d-flex align-center mb-1">
              <span class="text-subtitle-2"
                >รายละเอียด / หลักฐานประกอบ ({{ ind.evidences.length }})</span
              >
              <v-spacer />
              <v-btn
                v-if="data.canEdit"
                size="small"
                color="primary"
                variant="tonal"
                prepend-icon="mdi-plus"
                @click="openEvidence(ind, null)"
                >เพิ่ม</v-btn
              >
            </div>
            <EvidenceList
              :evidences="ind.evidences"
              :editable="data.canEdit"
              @edit="e => openEvidence(ind, e)"
              @delete="e => askDelete(e)"
            />

            <!-- ความเห็นรายตัวชี้วัดจากกรรมการที่ยืนยันแล้ว -->
            <template v-if="commentsFor(ind.id).length">
              <v-divider class="my-3" />
              <div
                v-for="c in commentsFor(ind.id)"
                :key="c.name"
                class="text-body-2"
              >
                <v-icon
                  icon="mdi-comment-account-outline"
                  size="small"
                  color="primary"
                />
                <b>{{ c.name }}:</b> {{ c.comment }}
              </div>
            </template>
          </v-card-text>
        </v-card>
      </div>
      <v-alert v-if="!data.topics.length" type="info" variant="tonal"
        >รอบนี้ยังไม่มีตัวชี้วัด</v-alert
      >
    </template>

    <EvidenceFormDialog
      v-model="evidenceForm.open"
      :indicator="evidenceForm.indicator"
      :evidence="evidenceForm.evidence"
      @saved="load"
    />

    <ConfirmDialog
      v-model="confirm.open"
      title="ลบรายละเอียด/หลักฐาน"
      confirm-text="ลบ"
      :loading="confirm.loading"
      @confirm="doDelete"
    >
      ต้องการลบ "{{
        confirm.evidence?.description ||
        confirm.evidence?.originalName ||
        confirm.evidence?.url
      }}" ใช่หรือไม่?
    </ConfirmDialog>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue';
import api, { errorMessage } from '@/services/api';
import { usePeriodStore } from '@/stores/period';
import { useUiStore } from '@/stores/ui';
import {
  ASSIGNMENT_STATUS,
  COMMITTEE_ROLES,
  EVAL_TYPES,
  EVIDENCE_TYPES,
  INDICATOR_STATUS,
} from '@/utils/labels';
import { formatDateTime, formatNumber, progressColor } from '@/utils/format';
import PeriodSelect from '@/components/PeriodSelect.vue';
import ScoreInput from '@/components/ScoreInput.vue';
import EvidenceList from '@/components/EvidenceList.vue';
import EvidenceFormDialog from '@/components/EvidenceFormDialog.vue';
import ConfirmDialog from '@/components/ConfirmDialog.vue';

const periods = usePeriodStore();
const ui = useUiStore();
const data = ref(null);
const loading = ref(false);
const saving = reactive({});

const lockedMessage = computed(
  () =>
    ({
      upcoming: 'ยังไม่ถึงช่วงเวลาการประเมิน',
      closed: 'หมดเวลาการประเมินแล้ว',
      inactive: 'ระบบปิดการประเมินแล้ว',
    })[data.value?.period.status] || 'ไม่สามารถแก้ไขได้'
);

/** ความเห็นรายตัวชี้วัด รวมจากกรรมการทุกคนที่ยืนยันผลแล้ว */
function commentsFor(indicatorId) {
  return (data.value?.committees || []).flatMap(c =>
    c.indicatorComments
      .filter(x => x.indicatorId === indicatorId)
      .map(x => ({ name: c.evaluatorName, comment: x.comment }))
  );
}

async function load() {
  if (!periods.selectedId) return;
  loading.value = true;
  try {
    const res = await api.get('/me/evaluation', {
      params: { periodId: periods.selectedId },
    });
    data.value = res.data.data;
  } catch (err) {
    ui.notify(errorMessage(err), 'error');
  } finally {
    loading.value = false;
  }
}

onMounted(async () => {
  if (!periods.periods.length) await periods.load();
  load();
});
watch(() => periods.selectedId, load);

// บันทึกคะแนนทันทีเมื่อเลือก (5.2.5) — เลือกใหม่ = แก้ไข (5.2.6)
async function saveScore(indicator, score) {
  saving[indicator.id] = true;
  try {
    await api.put(`/me/self-assessments/${indicator.id}`, { score });
    ui.notify(score === null ? 'ล้างคะแนนแล้ว' : 'บันทึกคะแนนแล้ว');
    await load();
  } catch (err) {
    ui.notify(errorMessage(err), 'error');
  } finally {
    saving[indicator.id] = false;
  }
}

const evidenceForm = reactive({ open: false, indicator: null, evidence: null });
function openEvidence(indicator, evidence) {
  Object.assign(evidenceForm, { open: true, indicator, evidence });
}

const confirm = reactive({ open: false, evidence: null, loading: false });
function askDelete(evidence) {
  Object.assign(confirm, { open: true, evidence, loading: false });
}
async function doDelete() {
  confirm.loading = true;
  try {
    await api.delete(`/me/evidences/${confirm.evidence.id}`);
    ui.notify('ลบแล้ว');
    confirm.open = false;
    load();
  } catch (err) {
    ui.notify(errorMessage(err), 'error');
  } finally {
    confirm.loading = false;
  }
}
</script>
