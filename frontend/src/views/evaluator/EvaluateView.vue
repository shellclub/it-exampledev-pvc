<template>
  <div class="pb-16">
    <v-btn
      variant="text"
      prepend-icon="mdi-arrow-left"
      :to="{ name: 'evaluator-assignments' }"
      class="mb-2"
      >รายชื่อผู้รับการประเมิน</v-btn
    >
    <v-skeleton-loader v-if="!data" type="card, article@2" />

    <template v-if="data">
      <!-- ข้อมูลผู้รับการประเมิน (5.3.1) -->
      <v-card class="mb-4">
        <v-card-text class="d-flex flex-wrap align-center ga-3">
          <v-avatar color="success" size="48"
            ><v-icon icon="mdi-account-school"
          /></v-avatar>
          <div class="flex-grow-1">
            <div class="text-h6">{{ data.evaluatee.fullName }}</div>
            <div class="text-body-2 text-medium-emphasis">
              {{ data.evaluatee.position }} • {{ data.evaluatee.department }} •
              {{ data.period.name }}
            </div>
          </div>
          <v-chip
            :color="COMMITTEE_ROLES[data.assignment.committeeRole].color"
            :prepend-icon="COMMITTEE_ROLES[data.assignment.committeeRole].icon"
            variant="tonal"
          >
            {{ COMMITTEE_ROLES[data.assignment.committeeRole].label }}
          </v-chip>
          <v-chip
            :color="ASSIGNMENT_STATUS[data.assignment.status].color"
            :prepend-icon="ASSIGNMENT_STATUS[data.assignment.status].icon"
          >
            {{ ASSIGNMENT_STATUS[data.assignment.status].label }}
          </v-chip>
        </v-card-text>
      </v-card>

      <v-alert
        v-if="data.assignment.status === 'submitted'"
        type="success"
        variant="tonal"
        class="mb-4"
      >
        ยืนยันและส่งผลการประเมินแล้วเมื่อ
        {{ formatDateTime(data.assignment.submittedAt) }} — ไม่สามารถแก้ไขได้
      </v-alert>
      <v-alert
        v-else-if="!data.canEdit"
        type="warning"
        variant="tonal"
        class="mb-4"
        >รอบการประเมินไม่ได้เปิดอยู่ — ดูข้อมูลได้อย่างเดียว</v-alert
      >

      <v-tabs v-model="tab" color="primary" class="mb-4">
        <v-tab value="score" prepend-icon="mdi-clipboard-edit">ให้คะแนน</v-tab>
        <v-tab value="summary" prepend-icon="mdi-table">สรุปผล</v-tab>
      </v-tabs>

      <v-window v-model="tab">
        <!-- ───── ให้คะแนนรายตัวชี้วัด ───── -->
        <v-window-item value="score">
          <div v-for="(topic, ti) in data.topics" :key="topic.id" class="mb-6">
            <h3 class="text-subtitle-1 font-weight-bold mb-2">
              {{ ti + 1 }}. {{ topic.name }}
            </h3>
            <v-card
              v-for="(ind, ii) in topic.indicators"
              :key="ind.id"
              class="mb-3"
              :class="{
                'border-warning': showMissing && form[ind.id].score === null,
              }"
            >
              <v-card-item>
                <v-card-title class="text-wrap text-subtitle-1"
                  >{{ ti + 1 }}.{{ ii + 1 }} {{ ind.name }}</v-card-title
                >
                <v-card-subtitle
                  >น้ำหนัก {{ formatNumber(ind.weight) }} •
                  {{ EVAL_TYPES[ind.evalType].label }}</v-card-subtitle
                >
                <template #append>
                  <v-icon
                    v-if="form[ind.id].score !== null"
                    icon="mdi-check-circle"
                    color="success"
                  />
                </template>
              </v-card-item>
              <v-card-text>
                <p v-if="ind.description" class="text-body-2 mb-3">
                  {{ ind.description }}
                </p>

                <!-- ข้อมูลจากผู้รับการประเมิน (5.3.2, 5.3.3) -->
                <v-sheet color="grey-lighten-4" rounded class="pa-3 mb-4">
                  <div class="d-flex align-center flex-wrap ga-2 mb-1">
                    <span class="text-subtitle-2"
                      >ผู้รับการประเมินประเมินตนเอง:</span
                    >
                    <v-chip
                      v-if="ind.selfScore !== null"
                      color="success"
                      size="small"
                      variant="flat"
                    >
                      {{
                        ind.evalType === 'yes_no'
                          ? scoreText(ind.selfScore, ind.evalType)
                          : `ระดับ ${ind.selfScore}`
                      }}
                    </v-chip>
                    <span v-else class="text-body-2 text-medium-emphasis"
                      >ยังไม่ประเมิน</span
                    >
                  </div>
                  <div class="text-subtitle-2 mt-2">รายละเอียด / หลักฐาน</div>
                  <EvidenceList
                    :evidences="ind.evidences"
                    empty-text="ผู้รับการประเมินยังไม่ได้แนบหลักฐาน"
                  />
                </v-sheet>

                <div class="text-subtitle-2 mb-2">คะแนนจากกรรมการ</div>
                <ScoreInput
                  v-model="form[ind.id].score"
                  :eval-type="ind.evalType"
                  :disabled="!data.canEdit"
                  color="deep-purple"
                  clearable
                />
                <v-text-field
                  v-model="form[ind.id].comment"
                  :disabled="!data.canEdit"
                  label="ความเห็นต่อตัวชี้วัดนี้ (ถ้ามี)"
                  density="compact"
                  class="mt-3"
                  hide-details="auto"
                  :rules="[v => !v || v.length <= 1000 || 'ยาวเกิน 1000 ตัวอักษร']"
                />
              </v-card-text>
            </v-card>
          </div>

          <!-- ความคิดเห็นสรุป (5.3.5) -->
          <v-card
            class="mb-4"
            :class="{ 'border-warning': showMissing && !overallComment.trim() }"
          >
            <v-card-title class="text-subtitle-1"
              ><v-icon
                icon="mdi-comment-text-multiple"
                class="mr-2"
              />ความคิดเห็นสรุปโดยภาพรวม *</v-card-title
            >
            <v-card-text>
              <v-textarea
                v-model="overallComment"
                :disabled="!data.canEdit"
                rows="4"
                auto-grow
                counter="3000"
                placeholder="จุดเด่น สิ่งที่ควรพัฒนา ข้อเสนอแนะ"
              />
            </v-card-text>
          </v-card>

          <!-- ลายเซ็น (5.3.7 / 5.3.9) -->
          <v-card
            class="mb-4"
            :class="{
              'border-warning': showMissing && !data.assignment.signatureUrl,
            }"
          >
            <v-card-title class="text-subtitle-1"
              ><v-icon icon="mdi-draw-pen" class="mr-2" />ลงนามการประเมิน
              *</v-card-title
            >
            <v-card-text>
              <div v-if="data.assignment.signatureUrl" class="mb-3">
                <div class="text-caption text-medium-emphasis">
                  ลายเซ็นที่แนบแล้ว
                </div>
                <img
                  :src="data.assignment.signatureUrl"
                  alt="ลายเซ็น"
                  class="signature-preview"
                />
              </div>
              <template v-if="data.canEdit">
                <v-tabs v-model="signMode" density="compact" class="mb-2">
                  <v-tab value="draw">เซ็นบนหน้าจอ</v-tab>
                  <v-tab value="upload">อัปโหลดรูปลายเซ็น</v-tab>
                </v-tabs>
                <div v-if="signMode === 'draw'">
                  <SignaturePad
                    ref="pad"
                    @change="empty => (padEmpty = empty)"
                  />
                </div>
                <v-file-input
                  v-else
                  v-model="signatureFile"
                  accept=".png,.jpg,.jpeg,.webp"
                  label="ไฟล์รูปลายเซ็น (PNG/JPG ไม่เกิน 2 MB)"
                  prepend-icon=""
                  prepend-inner-icon="mdi-image"
                />
                <v-btn
                  color="primary"
                  variant="tonal"
                  prepend-icon="mdi-content-save"
                  :loading="signing"
                  :disabled="!canSaveSignature"
                  @click="saveSignature"
                >
                  {{
                    data.assignment.signatureUrl ? 'เปลี่ยนลายเซ็น' : 'บันทึกลายเซ็น'
                  }}
                </v-btn>
              </template>
            </v-card-text>
          </v-card>
        </v-window-item>

        <!-- ───── สรุปผลในรูปแบบตาราง (5.3.6) ───── -->
        <v-window-item value="summary">
          <v-card>
            <v-card-text>
              <div class="table-wrap">
                <v-table density="compact" class="border rounded">
                  <thead>
                    <tr>
                      <th>ข้อ</th>
                      <th>ตัวชี้วัด</th>
                      <th class="text-center">น้ำหนัก</th>
                      <th class="text-center">ประเมินตนเอง</th>
                      <th class="text-center">คะแนนกรรมการ</th>
                      <th class="text-center">คะแนนถ่วงน้ำหนัก</th>
                    </tr>
                  </thead>
                  <tbody>
                    <template
                      v-for="(topic, ti) in data.topics"
                      :key="topic.id"
                    >
                      <tr class="bg-grey-lighten-4">
                        <td colspan="6" class="font-weight-bold">
                          {{ ti + 1 }}. {{ topic.name }}
                        </td>
                      </tr>
                      <tr v-for="(ind, ii) in topic.indicators" :key="ind.id">
                        <td>{{ ti + 1 }}.{{ ii + 1 }}</td>
                        <td>{{ ind.name }}</td>
                        <td class="text-center">
                          {{ formatNumber(ind.weight) }}
                        </td>
                        <td class="text-center">
                          {{ scoreText(ind.selfScore, ind.evalType) }}
                        </td>
                        <td class="text-center font-weight-bold">
                          {{ scoreText(form[ind.id].score, ind.evalType) }}
                        </td>
                        <td class="text-center">
                          {{
                            weighted(ind) === null
                              ? '-'
                              : formatNumber(weighted(ind))
                          }}
                        </td>
                      </tr>
                    </template>
                  </tbody>
                  <tfoot>
                    <tr class="font-weight-bold">
                      <td colspan="5" class="text-end">รวม</td>
                      <td class="text-center">
                        {{ formatNumber(liveTotal) }} /
                        {{ formatNumber(maxTotal) }}
                      </td>
                    </tr>
                  </tfoot>
                </v-table>
              </div>
              <v-row class="mt-4" dense>
                <v-col cols="6" md="3">
                  <v-sheet border rounded class="pa-3 text-center">
                    <div class="text-caption text-medium-emphasis">ร้อยละ</div>
                    <div class="text-h5 font-weight-bold">
                      {{ formatNumber(livePercent) }}%
                    </div>
                  </v-sheet>
                </v-col>
                <v-col cols="6" md="3">
                  <v-sheet border rounded class="pa-3 text-center">
                    <div class="text-caption text-medium-emphasis">ระดับผล</div>
                    <div class="text-h5 font-weight-bold">
                      {{ scoredCount ? gradeOf(livePercent) : '-' }}
                    </div>
                  </v-sheet>
                </v-col>
                <v-col cols="12" md="6">
                  <v-sheet border rounded class="pa-3">
                    <div class="text-caption text-medium-emphasis">
                      ความคิดเห็นสรุป
                    </div>
                    <div class="text-body-2" style="white-space: pre-line">
                      {{ overallComment || '-' }}
                    </div>
                  </v-sheet>
                </v-col>
              </v-row>
              <div class="text-caption text-medium-emphasis mt-2">
                ตารางนี้คำนวณจากคะแนนบนหน้าจอ (รวมที่ยังไม่บันทึก)
              </div>
            </v-card-text>
          </v-card>
        </v-window-item>
      </v-window>

      <!-- แถบปุ่มด้านล่าง -->
      <v-footer
        v-if="data.canEdit"
        app
        class="border-t d-flex flex-wrap ga-2 py-2"
      >
        <span class="text-body-2">
          ให้คะแนนแล้ว {{ scoredCount }}/{{ totalIndicators }}
          <span v-if="dirty" class="text-warning ml-2"
            ><v-icon icon="mdi-circle-medium" />มีการแก้ไขที่ยังไม่บันทึก</span
          >
        </span>
        <v-spacer />
        <!-- จอมือถือ: ปุ่มเต็มความกว้างในแถวเดียวกัน -->
        <div class="footer-actions">
          <v-btn
            variant="tonal"
            prepend-icon="mdi-content-save-edit"
            :loading="saving"
            :disabled="!dirty"
            @click="saveDraft()"
            >บันทึกร่าง</v-btn
          >
          <v-btn
            color="success"
            variant="flat"
            prepend-icon="mdi-send-check"
            @click="openSubmit"
            >ยืนยันและส่งผล</v-btn
          >
        </div>
      </v-footer>
    </template>

    <!-- ยืนยันส่งผล (5.3.10) -->
    <ConfirmDialog
      v-model="submitDialog.open"
      title="ยืนยันและส่งผลการประเมิน"
      confirm-text="ยืนยันส่งผล"
      color="success"
      icon="mdi-send-check"
      :loading="submitDialog.loading"
      @confirm="doSubmit"
    >
      <v-list density="compact" class="py-0">
        <v-list-item
          v-for="c in checklist"
          :key="c.label"
          :prepend-icon="c.ok ? 'mdi-check-circle' : 'mdi-close-circle'"
          :base-color="c.ok ? 'success' : 'error'"
          :title="c.label"
        />
      </v-list>
      <div class="mt-3">
        <template v-if="checklist.every(c => c.ok)">
          คะแนนรวม <b>{{ formatNumber(liveTotal) }}</b> ({{
            formatNumber(livePercent)
          }}% — {{ gradeOf(livePercent) }})
          <div class="text-warning mt-2">เมื่อยืนยันแล้วจะแก้ไขไม่ได้อีก</div>
        </template>
        <span v-else class="text-error">กรุณาดำเนินการให้ครบก่อนยืนยัน</span>
      </div>
    </ConfirmDialog>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { onBeforeRouteLeave, useRoute } from 'vue-router';
import api, { errorMessage } from '@/services/api';
import { useUiStore } from '@/stores/ui';
import {
  ASSIGNMENT_STATUS,
  COMMITTEE_ROLES,
  EVAL_TYPES,
  scoreText,
} from '@/utils/labels';
import { formatDateTime, formatNumber } from '@/utils/format';
import ScoreInput from '@/components/ScoreInput.vue';
import EvidenceList from '@/components/EvidenceList.vue';
import SignaturePad from '@/components/SignaturePad.vue';
import ConfirmDialog from '@/components/ConfirmDialog.vue';

const route = useRoute();
const ui = useUiStore();

const data = ref(null);
const tab = ref('score');
const form = reactive({}); // { [indicatorId]: { score, comment } }
const overallComment = ref('');
const saving = ref(false);
const showMissing = ref(false);
let snapshot = '';

const indicators = computed(() =>
  data.value ? data.value.topics.flatMap(t => t.indicators) : []
);
const totalIndicators = computed(() => indicators.value.length);
const scoredCount = computed(
  () => indicators.value.filter(i => form[i.id]?.score !== null).length
);
const maxTotal = computed(() =>
  indicators.value.reduce((s, i) => s + i.weight, 0)
);

/** คะแนนถ่วงน้ำหนักของตัวชี้วัด = คะแนน ÷ คะแนนเต็ม × น้ำหนัก (สูตรเดียวกับ backend) */
function weighted(ind) {
  const score = form[ind.id]?.score;
  return score === null || score === undefined
    ? null
    : (score / ind.maxScore) * ind.weight;
}
const liveTotal = computed(
  () =>
    Math.round(
      indicators.value.reduce((s, i) => s + (weighted(i) || 0), 0) * 100
    ) / 100
);
const livePercent = computed(() =>
  maxTotal.value
    ? Math.round((liveTotal.value / maxTotal.value) * 10000) / 100
    : 0
);
function gradeOf(p) {
  if (p >= 90) return 'ดีเยี่ยม';
  if (p >= 80) return 'ดีมาก';
  if (p >= 70) return 'ดี';
  if (p >= 60) return 'พอใช้';
  return 'ต้องปรับปรุง';
}

const payload = () => ({
  scores: indicators.value.map(i => ({
    indicatorId: i.id,
    score: form[i.id].score,
    comment: form[i.id].comment || null,
  })),
  overallComment: overallComment.value,
});
const dirty = computed(
  () => data.value && JSON.stringify(payload()) !== snapshot
);

function apply(result) {
  data.value = result;
  for (const ind of result.topics.flatMap(t => t.indicators)) {
    form[ind.id] = {
      score: ind.evaluatorScore,
      comment: ind.evaluatorComment || '',
    };
  }
  overallComment.value = result.assignment.overallComment || '';
  snapshot = JSON.stringify(payload());
}

async function load() {
  try {
    const res = await api.get(`/evaluator/assignments/${route.params.id}`);
    apply(res.data.data);
  } catch (err) {
    ui.notify(errorMessage(err), 'error');
  }
}
onMounted(load);

// บันทึกร่าง / แก้ไขร่าง (5.3.4, 5.3.5, 5.3.8)
async function saveDraft({ silent = false } = {}) {
  saving.value = true;
  try {
    const res = await api.put(
      `/evaluator/assignments/${route.params.id}`,
      payload()
    );
    apply(res.data.data);
    if (!silent) ui.notify('บันทึกร่างแล้ว');
    return true;
  } catch (err) {
    ui.notify(errorMessage(err), 'error');
    return false;
  } finally {
    saving.value = false;
  }
}

// ───── ลายเซ็น ─────
const signMode = ref('draw');
const pad = ref(null);
const padEmpty = ref(true);
const signatureFile = ref(null);
const signing = ref(false);
const pickedFile = () =>
  (Array.isArray(signatureFile.value)
    ? signatureFile.value[0]
    : signatureFile.value) || null;
const canSaveSignature = computed(() =>
  signMode.value === 'draw' ? !padEmpty.value : Boolean(pickedFile())
);

async function saveSignature() {
  signing.value = true;
  try {
    const blob =
      signMode.value === 'draw' ? await pad.value.toBlob() : pickedFile();
    if (blob.size > 2 * 1024 * 1024) throw new Error('ไฟล์ลายเซ็นต้องไม่เกิน 2 MB');
    const body = new FormData();
    body.append(
      'signature',
      blob,
      signMode.value === 'draw' ? 'signature.png' : blob.name
    );
    const res = await api.post(
      `/evaluator/assignments/${route.params.id}/signature`,
      body
    );
    // คงคะแนนที่ยังไม่ได้บันทึกไว้ อัปเดตเฉพาะข้อมูลลายเซ็น
    data.value.assignment = res.data.data.assignment;
    data.value.missing = res.data.data.missing;
    pad.value?.clear();
    signatureFile.value = null;
    ui.notify('บันทึกลายเซ็นแล้ว');
  } catch (err) {
    ui.notify(err.response ? errorMessage(err) : err.message, 'error');
  } finally {
    signing.value = false;
  }
}

// ───── ยืนยันส่งผล ─────
const submitDialog = reactive({ open: false, loading: false });
const checklist = computed(() => [
  {
    label: `ให้คะแนนครบทุกตัวชี้วัด (${scoredCount.value}/${totalIndicators.value})`,
    ok:
      totalIndicators.value > 0 && scoredCount.value === totalIndicators.value,
  },
  {
    label: 'ให้ความคิดเห็นสรุปโดยภาพรวม',
    ok: Boolean(overallComment.value.trim()),
  },
  { label: 'แนบลายเซ็นแล้ว', ok: Boolean(data.value?.assignment.signatureUrl) },
]);

function openSubmit() {
  showMissing.value = true;
  submitDialog.open = true;
}

async function doSubmit() {
  if (!checklist.value.every(c => c.ok)) return;
  submitDialog.loading = true;
  try {
    if (dirty.value && !(await saveDraft({ silent: true }))) return;
    const res = await api.post(
      `/evaluator/assignments/${route.params.id}/submit`
    );
    apply(res.data.data);
    submitDialog.open = false;
    showMissing.value = false;
    ui.notify('ยืนยันและส่งผลการประเมินเรียบร้อย');
  } catch (err) {
    ui.notify(errorMessage(err), 'error');
  } finally {
    submitDialog.loading = false;
  }
}

// เตือนก่อนออกจากหน้าถ้ายังไม่ได้บันทึก
onBeforeRouteLeave(
  () =>
    !dirty.value || window.confirm('มีการแก้ไขที่ยังไม่บันทึก ต้องการออกจากหน้านี้หรือไม่?')
);
</script>

<style scoped>
.table-wrap {
  overflow-x: auto;
}
.signature-preview {
  max-height: 90px;
  max-width: 260px;
  border-bottom: 1px dotted #999;
}
.footer-actions {
  display: flex;
  gap: 8px;
}
@media (max-width: 599px) {
  .footer-actions {
    width: 100%;
  }
  .footer-actions .v-btn {
    flex: 1;
  }
}
.border-warning {
  border: 2px solid rgb(var(--v-theme-warning)) !important;
}
</style>
