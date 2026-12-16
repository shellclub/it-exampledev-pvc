<template>
  <!-- รายงานสรุปผลการประเมินทั้งรอบ (โจทย์พิเศษ 8.5) -->
  <div>
    <v-row dense class="mb-2 no-print">
      <v-col cols="12" md="5"><PeriodSelect /></v-col>
      <v-col
        cols="12"
        md="7"
        class="d-flex flex-wrap align-center ga-2 justify-md-end"
      >
        <v-btn
          variant="tonal"
          color="success"
          prepend-icon="mdi-microsoft-excel"
          :loading="downloading"
          :disabled="!data"
          @click="downloadCsv"
        >
          ดาวน์โหลด CSV (Excel)
        </v-btn>
        <v-btn
          color="primary"
          prepend-icon="mdi-printer"
          :disabled="!data"
          @click="print"
          >พิมพ์ / PDF</v-btn
        >
      </v-col>
    </v-row>

    <v-skeleton-loader v-if="loading && !data" type="table" />

    <v-card v-if="data" class="pa-4 pa-md-6 print-flat">
      <div class="text-center mb-4">
        <div class="text-h6 font-weight-bold">
          รายงานสรุปผลการประเมินการปฏิบัติงาน
        </div>
        <div class="text-body-1">{{ data.period.name }}</div>
        <div class="text-body-2 text-medium-emphasis">
          ระหว่างวันที่ {{ formatDate(data.period.startDate, 'long') }} –
          {{ formatDate(data.period.endDate, 'long') }}
        </div>
      </div>

      <v-row dense class="mb-4">
        <v-col v-for="s in statCards" :key="s.label" cols="6" md="3">
          <v-sheet border rounded class="pa-3 text-center h-100">
            <div class="text-caption text-medium-emphasis">{{ s.label }}</div>
            <div class="text-h6 font-weight-bold">{{ s.value }}</div>
          </v-sheet>
        </v-col>
      </v-row>

      <div class="table-wrap">
        <v-table density="compact" class="border rounded">
          <thead>
            <tr>
              <th class="text-center">อันดับ</th>
              <th>ผู้รับการประเมิน</th>
              <th class="text-center">บันทึกข้อมูล</th>
              <th class="text-center">ประเมินตนเอง</th>
              <th class="text-center">กรรมการยืนยัน</th>
              <th class="text-center">
                คะแนน (เต็ม {{ formatNumber(data.maxTotal) }})
              </th>
              <th class="text-center">ร้อยละ</th>
              <th class="text-center">ระดับผล</th>
              <th class="no-print" />
            </tr>
          </thead>
          <tbody>
            <tr v-if="!data.items.length">
              <td colspan="9" class="text-center text-medium-emphasis py-4">
                ไม่มีผู้รับการประเมิน
              </td>
            </tr>
            <tr v-for="row in data.items" :key="row.evaluatee.id">
              <td class="text-center font-weight-bold">
                {{ row.rank ?? '-' }}
              </td>
              <td>
                <div class="font-weight-medium">
                  {{ row.evaluatee.fullName }}
                </div>
                <div class="text-caption text-medium-emphasis">
                  {{ row.evaluatee.position }} • {{ row.evaluatee.department }}
                </div>
              </td>
              <td class="text-center">
                {{ formatNumber(row.progressPercent) }}%
              </td>
              <td class="text-center">{{ formatNumber(row.selfTotal) }}</td>
              <td class="text-center">
                {{ row.committeeSubmitted }}/{{ row.committeeTotal }}
              </td>
              <td class="text-center font-weight-bold">
                {{
                  row.finalTotal === null ? '-' : formatNumber(row.finalTotal)
                }}
              </td>
              <td class="text-center">
                {{
                  row.finalPercent === null
                    ? '-'
                    : `${formatNumber(row.finalPercent)}%`
                }}
              </td>
              <td class="text-center">
                <span v-if="row.grade">{{ row.grade }}</span>
                <span v-else class="text-medium-emphasis">รอผล</span>
              </td>
              <td class="text-end no-print">
                <v-btn
                  size="small"
                  variant="text"
                  icon="mdi-file-chart"
                  title="รายงานรายบุคคล"
                  :to="{
                    name: 'admin-evaluatee-report',
                    params: { id: row.evaluatee.id },
                    query: { periodId: data.period.id },
                  }"
                />
              </td>
            </tr>
          </tbody>
        </v-table>
      </div>
      <div class="text-caption text-medium-emphasis mt-2">
        คะแนน = ค่าเฉลี่ยคะแนนถ่วงน้ำหนักจากกรรมการที่ยืนยันผลแล้ว • อันดับเท่ากันเมื่อคะแนนเท่ากัน
        • พิมพ์เมื่อ {{ printedAt }}
      </div>
    </v-card>
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue';
import api, { errorMessage } from '@/services/api';
import { usePeriodStore } from '@/stores/period';
import { useUiStore } from '@/stores/ui';
import { formatDate, formatNumber } from '@/utils/format';
import { blobErrorMessage, downloadFromApi } from '@/utils/download';
import PeriodSelect from '@/components/PeriodSelect.vue';

const periods = usePeriodStore();
const ui = useUiStore();
const data = ref(null);
const loading = ref(false);
const downloading = ref(false);
const printedAt = new Date().toLocaleString('th-TH', {
  dateStyle: 'medium',
  timeStyle: 'short',
});

const statCards = computed(() => {
  const s = data.value.stats;
  const p = v => (v === null ? '-' : `${formatNumber(v)}%`);
  return [
    {
      label: 'มีผลการประเมินแล้ว',
      value: `${s.finalizedCount}/${s.evaluateeCount} คน`,
    },
    { label: 'คะแนนเฉลี่ย', value: p(s.averagePercent) },
    { label: 'สูงสุด', value: p(s.maxPercent) },
    { label: 'ต่ำสุด', value: p(s.minPercent) },
  ];
});

async function load() {
  if (!periods.selectedId) return;
  loading.value = true;
  try {
    const res = await api.get('/reports/summary', {
      params: { periodId: periods.selectedId },
    });
    data.value = res.data.data;
  } catch (err) {
    ui.notify(errorMessage(err), 'error');
  } finally {
    loading.value = false;
  }
}

async function downloadCsv() {
  downloading.value = true;
  try {
    const name = await downloadFromApi('/reports/summary/export', {
      params: { periodId: periods.selectedId },
      fallbackName: 'summary.csv',
    });
    ui.notify(`ดาวน์โหลด ${name} แล้ว`);
  } catch (err) {
    ui.notify(await blobErrorMessage(err), 'error');
  } finally {
    downloading.value = false;
  }
}

const print = () => window.print();

onMounted(async () => {
  if (!periods.periods.length) await periods.load();
  load();
});
watch(() => periods.selectedId, load);
</script>

<style scoped>
.table-wrap {
  overflow-x: auto;
}
th {
  white-space: nowrap;
}
</style>
