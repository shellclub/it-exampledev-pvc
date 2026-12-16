<template>
  <div>
    <v-row dense class="mb-2">
      <v-col cols="12" md="5"><PeriodSelect /></v-col>
    </v-row>

    <!-- สรุปภาพรวม -->
    <v-row v-if="data" class="mb-2">
      <v-col v-for="card in summaryCards" :key="card.label" cols="6" md="3">
        <v-card>
          <v-card-text class="d-flex align-center">
            <v-avatar :color="card.color" variant="tonal" class="mr-3"
              ><v-icon :icon="card.icon"
            /></v-avatar>
            <div>
              <div class="text-caption text-medium-emphasis">
                {{ card.label }}
              </div>
              <div class="text-h6 font-weight-bold">{{ card.value }}</div>
            </div>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <v-card>
      <v-tabs v-model="tab" color="primary">
        <v-tab value="evaluatee" prepend-icon="mdi-account-school"
          >รายผู้รับการประเมิน</v-tab
        >
        <v-tab value="evaluator" prepend-icon="mdi-account-check"
          >รายกรรมการ</v-tab
        >
      </v-tabs>
      <v-divider />

      <v-window v-model="tab">
        <!-- ผู้รับการประเมิน: ร้อยละการบันทึก + สถานะกรรมการ -->
        <v-window-item value="evaluatee">
          <v-data-table
            mobile-breakpoint="sm"
            :headers="evaluateeHeaders"
            :items="data?.items || []"
            :loading="loading"
            :items-per-page="25"
            no-data-text="ไม่มีข้อมูล"
          >
            <template #[`item.evaluatee.fullName`]="{ item }">
              <div class="font-weight-medium">
                {{ item.evaluatee.fullName }}
              </div>
              <div class="text-caption text-medium-emphasis">
                {{ item.evaluatee.department }}
              </div>
            </template>
            <template #[`item.progressPercent`]="{ item }">
              <div style="min-width: 160px">
                <div class="d-flex justify-space-between text-caption">
                  <span
                    >{{ item.scoredCount }}/{{
                      item.totalIndicators
                    }}
                    ตัวชี้วัด</span
                  >
                  <b>{{ formatNumber(item.progressPercent) }}%</b>
                </div>
                <v-progress-linear
                  :model-value="item.progressPercent"
                  :color="progressColor(item.progressPercent)"
                  height="8"
                  rounded
                />
              </div>
            </template>
            <template #[`item.evidenceCount`]="{ item }">
              <v-chip
                size="small"
                variant="tonal"
                prepend-icon="mdi-paperclip"
                >{{ item.evidenceCount }}</v-chip
              >
            </template>
            <template #[`item.committees`]="{ item }">
              <div class="d-flex flex-wrap ga-1 py-2">
                <span
                  v-if="!item.committees.length"
                  class="text-caption text-warning"
                  >ยังไม่มอบหมายกรรมการ</span
                >
                <v-chip
                  v-for="c in item.committees"
                  :key="c.assignmentId"
                  :color="ASSIGNMENT_STATUS[c.status].color"
                  :prepend-icon="ASSIGNMENT_STATUS[c.status].icon"
                  size="small"
                  variant="tonal"
                  :title="ASSIGNMENT_STATUS[c.status].label"
                >
                  {{ c.evaluatorName
                  }}<span v-if="c.committeeRole === 'chair'"
                    >&nbsp;(ประธาน)</span
                  >
                </v-chip>
              </div>
            </template>
            <template #[`item.actions`]="{ item }">
              <v-btn
                size="small"
                variant="text"
                color="primary"
                prepend-icon="mdi-file-chart"
                :to="{
                  name: 'admin-evaluatee-report',
                  params: { id: item.evaluatee.id },
                  query: { periodId: periods.selectedId },
                }"
              >
                รายงาน
              </v-btn>
            </template>
          </v-data-table>
        </v-window-item>

        <!-- กรรมการ: ประเมินใครบ้าง สถานะ และคะแนน -->
        <v-window-item value="evaluator">
          <v-data-table
            mobile-breakpoint="sm"
            :headers="evaluatorHeaders"
            :items="evaluatorData?.items || []"
            :loading="loadingEvaluators"
            item-value="evaluator.id"
            show-expand
            :items-per-page="25"
            no-data-text="ไม่มีข้อมูล"
          >
            <template #[`item.evaluator.fullName`]="{ item }">
              <div class="font-weight-medium">
                {{ item.evaluator.fullName }}
              </div>
              <div class="text-caption text-medium-emphasis">
                {{ item.evaluator.position }}
              </div>
            </template>
            <template #[`item.submittedCount`]="{ item }">
              <div style="min-width: 140px">
                <div class="text-caption">
                  ยืนยันแล้ว {{ item.submittedCount }}/{{ item.assignedCount }} คน
                </div>
                <v-progress-linear
                  :model-value="
                    item.assignedCount
                      ? (item.submittedCount / item.assignedCount) * 100
                      : 0
                  "
                  :color="
                    item.assignedCount &&
                    item.submittedCount === item.assignedCount
                      ? 'success'
                      : 'primary'
                  "
                  height="8"
                  rounded
                />
              </div>
            </template>
            <template #expanded-row="{ columns, item }">
              <tr>
                <td :colspan="columns.length" class="bg-grey-lighten-5 pa-3">
                  <div
                    v-if="!item.assignments.length"
                    class="text-medium-emphasis"
                  >
                    ยังไม่ได้รับมอบหมาย
                  </div>
                  <v-table v-else density="compact" class="bg-transparent">
                    <thead>
                      <tr>
                        <th>ผู้รับการประเมิน</th>
                        <th>บทบาท</th>
                        <th>สถานะ</th>
                        <th class="text-end">คะแนนถ่วงน้ำหนัก</th>
                        <th class="text-end">ร้อยละ</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr v-for="a in item.assignments" :key="a.assignmentId">
                        <td>{{ a.evaluateeName }}</td>
                        <td>{{ COMMITTEE_ROLES[a.committeeRole].short }}</td>
                        <td>
                          <v-chip
                            :color="ASSIGNMENT_STATUS[a.status].color"
                            size="x-small"
                            variant="tonal"
                            >{{ ASSIGNMENT_STATUS[a.status].label }}</v-chip
                          >
                        </td>
                        <td class="text-end">
                          {{
                            a.result.scoredCount
                              ? `${formatNumber(a.result.total)} / ${formatNumber(a.result.maxTotal)}`
                              : '-'
                          }}
                        </td>
                        <td class="text-end">
                          {{
                            a.result.scoredCount
                              ? `${formatNumber(a.result.percent)}%`
                              : '-'
                          }}
                        </td>
                      </tr>
                    </tbody>
                  </v-table>
                </td>
              </tr>
            </template>
          </v-data-table>
        </v-window-item>
      </v-window>
    </v-card>
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue';
import api, { errorMessage } from '@/services/api';
import { usePeriodStore } from '@/stores/period';
import { useUiStore } from '@/stores/ui';
import { ASSIGNMENT_STATUS, COMMITTEE_ROLES } from '@/utils/labels';
import { formatNumber, progressColor } from '@/utils/format';
import PeriodSelect from '@/components/PeriodSelect.vue';

const periods = usePeriodStore();
const ui = useUiStore();

const tab = ref('evaluatee');
const data = ref(null);
const evaluatorData = ref(null);
const loading = ref(false);
const loadingEvaluators = ref(false);

const evaluateeHeaders = [
  { title: 'ผู้รับการประเมิน', key: 'evaluatee.fullName' },
  { title: 'ร้อยละการบันทึกข้อมูล', key: 'progressPercent' },
  { title: 'หลักฐาน', key: 'evidenceCount', align: 'center' },
  { title: 'สถานะการประเมินของกรรมการ', key: 'committees', sortable: false },
  { title: '', key: 'actions', sortable: false, align: 'end' },
];
const evaluatorHeaders = [
  { title: 'กรรมการ', key: 'evaluator.fullName' },
  { title: 'ได้รับมอบหมาย', key: 'assignedCount', align: 'center' },
  { title: 'ความคืบหน้า', key: 'submittedCount' },
  { title: '', key: 'data-table-expand' },
];

const summaryCards = computed(() => {
  const s = data.value.summary;
  const st = s.assignmentStatus;
  const totalAssign = st.pending + st.draft + st.submitted;
  return [
    {
      label: 'ผู้รับการประเมิน',
      value: `${s.evaluateeCount} คน`,
      icon: 'mdi-account-school',
      color: 'primary',
    },
    {
      label: 'บันทึกข้อมูลเฉลี่ย',
      value: `${formatNumber(s.averageProgress)}%`,
      icon: 'mdi-progress-check',
      color: 'info',
    },
    {
      label: 'กรรมการยืนยันผลแล้ว',
      value: `${st.submitted}/${totalAssign}`,
      icon: 'mdi-check-decagram',
      color: 'success',
    },
    {
      label: 'ยังไม่มีกรรมการ',
      value: `${s.unassignedCount} คน`,
      icon: 'mdi-account-alert',
      color: s.unassignedCount ? 'warning' : 'grey',
    },
  ];
});

async function load() {
  if (!periods.selectedId) return;
  const params = { periodId: periods.selectedId };
  loading.value = true;
  loadingEvaluators.value = true;
  try {
    const [progress, byEvaluator] = await Promise.all([
      api.get('/reports/progress', { params }),
      api.get('/reports/evaluators', { params }),
    ]);
    data.value = progress.data.data;
    evaluatorData.value = byEvaluator.data.data;
  } catch (err) {
    ui.notify(errorMessage(err), 'error');
  } finally {
    loading.value = false;
    loadingEvaluators.value = false;
  }
}

onMounted(async () => {
  if (!periods.periods.length) await periods.load();
  load();
});
watch(() => periods.selectedId, load);
</script>
