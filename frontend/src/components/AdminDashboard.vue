<template>
  <!-- Dashboard ฝ่ายบุคลากร (โจทย์พิเศษ 8.1) -->
  <div>
    <v-row dense class="mb-2">
      <v-col cols="12" md="5"><PeriodSelect /></v-col>
      <v-col
        cols="12"
        md="7"
        class="d-flex flex-wrap align-center ga-2 justify-md-end"
      >
        <v-btn
          v-if="validation"
          :color="
            validation.summary.error
              ? 'error'
              : validation.summary.warning
                ? 'warning'
                : 'success'
          "
          variant="tonal"
          :prepend-icon="
            validation.summary.error
              ? 'mdi-alert-circle'
              : validation.summary.warning
                ? 'mdi-alert'
                : 'mdi-check-circle'
          "
          :to="{ name: 'admin-validation' }"
        >
          {{
            validation.summary.error
              ? `พบข้อผิดพลาด ${validation.summary.error} รายการ`
              : validation.summary.warning
                ? `ข้อควรตรวจสอบ ${validation.summary.warning} รายการ`
                : 'ข้อมูลพร้อมใช้งาน'
          }}
        </v-btn>
        <v-btn
          variant="text"
          prepend-icon="mdi-refresh"
          :loading="loading"
          @click="load"
          >รีเฟรช</v-btn
        >
      </v-col>
    </v-row>

    <v-skeleton-loader v-if="!data && loading" type="card@2" />
    <v-alert v-else-if="error" type="info" variant="tonal">{{ error }}</v-alert>

    <template v-if="data">
      <!-- hero + KPI -->
      <v-row class="mb-1">
        <v-col cols="12" md="4">
          <v-card class="h-100" :to="{ name: 'admin-summary' }">
            <v-card-text>
              <div class="text-body-2 text-medium-emphasis">
                คะแนนเฉลี่ยผลการประเมิน
              </div>
              <div class="hero">
                {{
                  data.results.averagePercent === null
                    ? '-'
                    : `${formatNumber(data.results.averagePercent)}%`
                }}
              </div>
              <div class="text-body-2 text-medium-emphasis">
                จากผู้ที่มีผลแล้ว {{ data.results.finalizedCount }}/{{
                  data.totals.evaluatees
                }}
                คน
              </div>
            </v-card-text>
          </v-card>
        </v-col>
        <v-col cols="12" md="8">
          <v-row dense class="h-100">
            <v-col v-for="t in tiles" :key="t.label" cols="6" sm="3">
              <v-card class="h-100" :to="t.to" variant="flat" border>
                <v-card-text>
                  <div class="text-caption text-medium-emphasis">
                    {{ t.label }}
                  </div>
                  <div class="text-h5 font-weight-bold my-1">{{ t.value }}</div>
                  <div class="text-caption text-medium-emphasis">
                    {{ t.note }}
                  </div>
                </v-card-text>
              </v-card>
            </v-col>
          </v-row>
        </v-col>
      </v-row>

      <v-row>
        <!-- สถานะการประเมินของกรรมการ: ส่วนรวม 1 ก้อน → แถบแบ่งส่วน -->
        <v-col cols="12" lg="6">
          <ChartCard
            title="สถานะการประเมินของกรรมการ"
            :subtitle="`การมอบหมายทั้งหมด ${data.totals.assignments} รายการ`"
          >
            <SegmentedBar :parts="statusParts" />
            <template #table>
              <v-table density="compact">
                <thead>
                  <tr>
                    <th>สถานะ</th>
                    <th class="text-end">จำนวน</th>
                    <th class="text-end">ร้อยละ</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="p in statusParts" :key="p.key">
                    <td>{{ p.label }}</td>
                    <td class="text-end">{{ p.value }}</td>
                    <td class="text-end">
                      {{ pct(p.value, data.totals.assignments) }}
                    </td>
                  </tr>
                </tbody>
              </v-table>
            </template>
          </ChartCard>
        </v-col>

        <!-- การกระจายระดับผล: เทียบจำนวน → แท่งแนวนอนสีเดียว เรียงตามระดับ -->
        <v-col cols="12" lg="6">
          <ChartCard
            title="การกระจายระดับผลการประเมิน"
            subtitle="จำนวนผู้รับการประเมินในแต่ละระดับ (เฉลี่ยจากกรรมการที่ยืนยันผลแล้ว)"
          >
            <HBarChart :items="gradeItems" />
            <template #table>
              <v-table density="compact">
                <thead>
                  <tr>
                    <th>ระดับผล</th>
                    <th class="text-end">จำนวน (คน)</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="g in data.gradeDistribution" :key="g.grade">
                    <td>{{ g.grade }}</td>
                    <td class="text-end">{{ g.count }}</td>
                  </tr>
                </tbody>
              </v-table>
            </template>
          </ChartCard>
        </v-col>

        <!-- คะแนนเฉลี่ยรายหัวข้อ -->
        <v-col cols="12" lg="6">
          <ChartCard
            title="คะแนนเฉลี่ยรายหัวข้อ (%)"
            subtitle="คะแนนที่ได้เทียบคะแนนเต็มของตัวชี้วัด จากกรรมการที่ยืนยันผลแล้ว"
          >
            <HBarChart :items="topicItems" :max="100" gridlines unit="" />
            <template #table>
              <v-table density="compact">
                <thead>
                  <tr>
                    <th>หัวข้อ</th>
                    <th class="text-end">ร้อยละเฉลี่ย</th>
                    <th class="text-end">จำนวนคะแนน</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="t in data.topicAverages" :key="t.topicId">
                    <td>{{ t.name }}</td>
                    <td class="text-end">
                      {{
                        t.averagePercent === null
                          ? '-'
                          : formatNumber(t.averagePercent)
                      }}
                    </td>
                    <td class="text-end">{{ t.scoreCount }}</td>
                  </tr>
                </tbody>
              </v-table>
            </template>
          </ChartCard>
        </v-col>

        <!-- ความคืบหน้ารายแผนก: อัตราส่วนต่อ 100% ต่อแถว → meter list -->
        <v-col cols="12" lg="6">
          <ChartCard
            title="ความคืบหน้าการประเมินตนเองรายแผนก"
            subtitle="ร้อยละเฉลี่ยของตัวชี้วัดที่ประเมินตนเองแล้ว"
          >
            <MeterList :items="departmentItems" />
            <template #table>
              <v-table density="compact">
                <thead>
                  <tr>
                    <th>แผนก</th>
                    <th class="text-end">คน</th>
                    <th class="text-end">บันทึกเฉลี่ย</th>
                    <th class="text-end">มีผลแล้ว</th>
                    <th class="text-end">คะแนนเฉลี่ย</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="d in data.departments" :key="d.department">
                    <td>{{ d.department }}</td>
                    <td class="text-end">{{ d.evaluateeCount }}</td>
                    <td class="text-end">
                      {{ formatNumber(d.averageProgress) }}%
                    </td>
                    <td class="text-end">{{ d.finalizedCount }}</td>
                    <td class="text-end">
                      {{
                        d.averageFinalPercent === null
                          ? '-'
                          : `${formatNumber(d.averageFinalPercent)}%`
                      }}
                    </td>
                  </tr>
                </tbody>
              </v-table>
            </template>
          </ChartCard>
        </v-col>

        <!-- ยืนยันผลล่าสุด -->
        <v-col cols="12">
          <v-card>
            <v-card-title class="text-subtitle-1"
              >กรรมการยืนยันผลล่าสุด</v-card-title
            >
            <v-table density="comfortable">
              <thead>
                <tr>
                  <th>เวลา</th>
                  <th>กรรมการ</th>
                  <th>ผู้รับการประเมิน</th>
                  <th class="text-end">ร้อยละ</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                <tr v-if="!data.recentSubmissions.length">
                  <td colspan="5" class="text-medium-emphasis text-center">
                    ยังไม่มีการยืนยันผล
                  </td>
                </tr>
                <tr v-for="r in data.recentSubmissions" :key="r.assignmentId">
                  <td class="text-no-wrap">
                    {{ formatDateTime(r.submittedAt) }}
                  </td>
                  <td>
                    {{ r.evaluatorName }}
                    <span class="text-caption text-medium-emphasis"
                      >({{ COMMITTEE_ROLES[r.committeeRole].short }})</span
                    >
                  </td>
                  <td>{{ r.evaluateeName }}</td>
                  <td class="text-end">
                    {{
                      r.percent === null ? '-' : `${formatNumber(r.percent)}%`
                    }}
                  </td>
                  <td class="text-end">
                    <v-btn
                      size="small"
                      variant="text"
                      icon="mdi-file-chart"
                      title="รายงาน"
                      :to="{
                        name: 'admin-evaluatee-report',
                        params: { id: r.evaluateeId },
                        query: { periodId: data.period.id },
                      }"
                    />
                  </td>
                </tr>
              </tbody>
            </v-table>
          </v-card>
        </v-col>
      </v-row>
    </template>
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue';
import api, { errorMessage } from '@/services/api';
import { usePeriodStore } from '@/stores/period';
import { COMMITTEE_ROLES } from '@/utils/labels';
import { formatDateTime, formatNumber } from '@/utils/format';
import PeriodSelect from '@/components/PeriodSelect.vue';
import ChartCard from '@/components/charts/ChartCard.vue';
import SegmentedBar from '@/components/charts/SegmentedBar.vue';
import HBarChart from '@/components/charts/HBarChart.vue';
import MeterList from '@/components/charts/MeterList.vue';

const periods = usePeriodStore();
const data = ref(null);
const validation = ref(null);
const loading = ref(false);
const error = ref('');

const pct = (n, total) => (total ? `${Math.round((n / total) * 100)}%` : '-');

const tiles = computed(() => {
  const d = data.value;
  const st = d.assignmentStatus;
  return [
    {
      label: 'ผู้รับการประเมิน',
      value: d.totals.evaluatees,
      note: `กรรมการ ${d.totals.evaluators} คน`,
      to: { name: 'admin-users' },
    },
    {
      label: 'ตัวชี้วัด',
      value: d.totals.indicators,
      note: `${d.totals.topics} หัวข้อ • น้ำหนัก ${formatNumber(d.totals.totalWeight)}`,
      to: { name: 'admin-periods' },
    },
    {
      label: 'ประเมินตนเองเฉลี่ย',
      value: `${formatNumber(d.selfAssessment.averageProgress)}%`,
      note: `ครบแล้ว ${d.selfAssessment.completedCount} คน`,
      to: { name: 'admin-progress' },
    },
    {
      label: 'กรรมการยืนยันผล',
      value: `${st.submitted}/${d.totals.assignments}`,
      note: `ร่าง ${st.draft} • ยังไม่ประเมิน ${st.pending}`,
      to: { name: 'admin-progress' },
    },
  ];
});

// สีสถานะ (สงวนไว้สำหรับสถานะเท่านั้น) + ไอคอน/ชื่อ ไม่ใช้สีอย่างเดียว
const statusParts = computed(() => {
  const st = data.value.assignmentStatus;
  return [
    {
      key: 'submitted',
      label: 'ยืนยันผลแล้ว',
      value: st.submitted,
      color: '#0ca30c',
      ink: '#ffffff',
      icon: 'mdi-check-decagram',
    },
    {
      key: 'draft',
      label: 'บันทึกร่าง',
      value: st.draft,
      color: '#fab219',
      ink: '#0b0b0b',
      icon: 'mdi-content-save-edit',
    },
    {
      key: 'pending',
      label: 'ยังไม่ได้ประเมิน',
      value: st.pending,
      color: '#c3c2b7',
      ink: '#0b0b0b',
      icon: 'mdi-clock-outline',
    },
  ];
});

const gradeItems = computed(() =>
  data.value.gradeDistribution.map(g => ({
    label: g.grade,
    value: g.count,
    display: `${g.count} คน`,
    muted: g.grade === 'รอผล', // ยังไม่มีผล = สีเทา แยกจากระดับผลจริง
  }))
);

const topicItems = computed(() =>
  data.value.topicAverages.map(t => ({
    label: t.name,
    value: t.averagePercent,
    display:
      t.averagePercent === null ? '-' : `${formatNumber(t.averagePercent)}%`,
    tooltip:
      t.averagePercent === null
        ? 'ยังไม่มีคะแนนที่ยืนยันแล้ว'
        : `${formatNumber(t.averagePercent)}% จาก ${t.scoreCount} คะแนน`,
  }))
);

const departmentItems = computed(() =>
  data.value.departments.map(d => ({
    label: d.department,
    caption: `${d.evaluateeCount} คน`,
    value: d.averageProgress,
    display: `${formatNumber(d.averageProgress)}%`,
    tooltip: `${d.department}: บันทึกเฉลี่ย ${formatNumber(d.averageProgress)}% • มีผลแล้ว ${d.finalizedCount}/${d.evaluateeCount} คน`,
  }))
);

async function load() {
  if (!periods.selectedId) return;
  loading.value = true;
  error.value = '';
  try {
    const params = { periodId: periods.selectedId };
    const [dash, check] = await Promise.all([
      api.get('/dashboard', { params }),
      api.get('/reports/validation', { params }),
    ]);
    data.value = dash.data.data;
    validation.value = check.data.data;
  } catch (err) {
    error.value = errorMessage(err);
  } finally {
    loading.value = false;
  }
}

onMounted(async () => {
  if (!periods.periods.length) await periods.load();
  if (!periods.selectedId)
    error.value = 'ยังไม่มีรอบการประเมิน — เริ่มจากเมนู "รอบและตัวชี้วัด"';
  load();
});
watch(() => periods.selectedId, load);
</script>

<style scoped>
.hero {
  font-size: 52px;
  font-weight: 600;
  line-height: 1.1;
  margin: 4px 0;
}
</style>
