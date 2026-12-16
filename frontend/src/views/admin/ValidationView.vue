<template>
  <!-- ตรวจสอบความถูกต้องของข้อมูล (โจทย์พิเศษ 8.2) -->
  <div>
    <v-row dense class="mb-2">
      <v-col cols="12" md="5"><PeriodSelect /></v-col>
      <v-col cols="12" md="7" class="d-flex align-center justify-md-end">
        <v-btn
          color="primary"
          prepend-icon="mdi-shield-check"
          :loading="loading"
          @click="load"
          >ตรวจสอบอีกครั้ง</v-btn
        >
      </v-col>
    </v-row>

    <template v-if="data">
      <v-alert
        :type="
          data.ok ? (data.summary.warning ? 'warning' : 'success') : 'error'
        "
        variant="tonal"
        class="mb-4"
      >
        <div class="font-weight-bold">
          {{
            data.ok
              ? data.summary.warning
                ? 'ไม่พบข้อผิดพลาด แต่มีข้อควรตรวจสอบ'
                : 'ข้อมูลถูกต้องครบถ้วน'
              : 'พบข้อผิดพลาดที่ต้องแก้ไข'
          }}
        </div>
        <div class="text-body-2">
          ข้อผิดพลาด {{ data.summary.error }} • ข้อควรตรวจสอบ
          {{ data.summary.warning }} • ข้อมูลทั่วไป {{ data.summary.info }} —
          ตรวจเมื่อ
          {{ formatDateTime(data.checkedAt) }}
        </div>
      </v-alert>

      <div v-for="level in LEVELS" :key="level.key" class="mb-4">
        <template v-if="byLevel(level.key).length">
          <h3 class="text-subtitle-1 font-weight-bold mb-2">
            <v-icon :icon="level.icon" :color="level.color" class="mr-1" />{{
              level.label
            }}
            ({{ byLevel(level.key).length }})
          </h3>
          <v-expansion-panels variant="accordion" multiple>
            <v-expansion-panel
              v-for="item in byLevel(level.key)"
              :key="item.code"
            >
              <v-expansion-panel-title>
                <div class="d-flex align-center flex-grow-1 ga-2 mr-2">
                  <v-icon
                    :icon="level.icon"
                    :color="level.color"
                    size="small"
                  />
                  <span>{{ item.message }}</span>
                  <v-spacer />
                  <v-chip v-if="item.count" size="small" variant="tonal">{{
                    item.count
                  }}</v-chip>
                </div>
              </v-expansion-panel-title>
              <v-expansion-panel-text>
                <ul v-if="item.items?.length" class="ml-4 text-body-2">
                  <li v-for="(line, i) in item.items" :key="i">{{ line }}</li>
                </ul>
                <div
                  v-if="item.count > item.items?.length"
                  class="text-caption text-medium-emphasis"
                >
                  แสดง {{ item.items.length }} จาก {{ item.count }} รายการ
                </div>
                <div class="mt-2">
                  <span class="text-caption text-medium-emphasis mr-2"
                    >วิธีแก้: {{ HOW_TO[item.code]?.text || '-' }}</span
                  >
                  <v-btn
                    v-if="HOW_TO[item.code]?.to"
                    size="small"
                    variant="tonal"
                    color="primary"
                    :to="HOW_TO[item.code].to(data.period.id)"
                  >
                    {{ HOW_TO[item.code].button }}
                  </v-btn>
                </div>
              </v-expansion-panel-text>
            </v-expansion-panel>
          </v-expansion-panels>
        </template>
      </div>
      <v-alert v-if="!data.issues.length" type="success" variant="tonal"
        >ไม่พบปัญหาใด ๆ</v-alert
      >
    </template>
    <v-skeleton-loader v-else-if="loading" type="list-item@4" />
  </div>
</template>

<script setup>
import { onMounted, ref, watch } from 'vue';
import api, { errorMessage } from '@/services/api';
import { usePeriodStore } from '@/stores/period';
import { useUiStore } from '@/stores/ui';
import { formatDateTime } from '@/utils/format';
import PeriodSelect from '@/components/PeriodSelect.vue';

const periods = usePeriodStore();
const ui = useUiStore();
const data = ref(null);
const loading = ref(false);

const LEVELS = [
  {
    key: 'error',
    label: 'ข้อผิดพลาด (ต้องแก้ไข)',
    icon: 'mdi-alert-circle',
    color: 'error',
  },
  {
    key: 'warning',
    label: 'ข้อควรตรวจสอบ',
    icon: 'mdi-alert',
    color: 'warning',
  },
  { key: 'info', label: 'ข้อมูลทั่วไป', icon: 'mdi-information', color: 'info' },
];

const periodDetail = id => ({ name: 'admin-period-detail', params: { id } });
const assignments = () => ({ name: 'admin-assignments' });
const HOW_TO = {
  NO_INDICATORS: {
    text: 'เพิ่มหัวข้อและตัวชี้วัด',
    button: 'ไปที่ตัวชี้วัด',
    to: periodDetail,
  },
  WEIGHT_NOT_100: {
    text: 'ปรับน้ำหนักตัวชี้วัดให้รวมเท่ากับ 100',
    button: 'ไปที่ตัวชี้วัด',
    to: periodDetail,
  },
  EMPTY_TOPIC: {
    text: 'เพิ่มตัวชี้วัดในหัวข้อ หรือลบหัวข้อที่ไม่ใช้',
    button: 'ไปที่ตัวชี้วัด',
    to: periodDetail,
  },
  INVALID_SCORE: { text: 'ให้ผู้ประเมินบันทึกคะแนนใหม่ หรือแก้ไขข้อมูลในฐานข้อมูล' },
  NO_COMMITTEE: {
    text: 'มอบหมายกรรมการให้ผู้รับการประเมิน',
    button: 'มอบหมายกรรมการ',
    to: assignments,
  },
  NO_CHAIR: {
    text: 'กำหนดประธานกรรมการ 1 คน',
    button: 'มอบหมายกรรมการ',
    to: assignments,
  },
  IDLE_EVALUATOR: {
    text: 'มอบหมายงาน หรือไม่ต้องดำเนินการถ้าไม่ได้ใช้ในรอบนี้',
    button: 'มอบหมายกรรมการ',
    to: assignments,
  },
  SUBMITTED_INCOMPLETE: {
    text: 'ตรวจสอบกับกรรมการ (เช่น เพิ่มตัวชี้วัดหลังยืนยันผล)',
    button: 'ดูความคืบหน้า',
    to: () => ({ name: 'admin-progress' }),
  },
  PERIOD_CLOSED_PENDING: {
    text: 'ขยายวันสิ้นสุด หรือติดตามกรรมการ',
    button: 'ดูความคืบหน้า',
    to: () => ({ name: 'admin-progress' }),
  },
  SELF_INCOMPLETE: {
    text: 'ติดตามผู้รับการประเมิน',
    button: 'ดูความคืบหน้า',
    to: () => ({ name: 'admin-progress' }),
  },
  MISSING_FILE: {
    text: 'กู้คืนไฟล์จากไฟล์สำรอง หรือให้ผู้ใช้แนบไฟล์ใหม่',
    button: 'สำรอง/กู้คืน',
    to: () => ({ name: 'admin-backup' }),
  },
  MUST_CHANGE_PASSWORD: {
    text: 'แจ้งผู้ใช้ให้เข้าสู่ระบบและเปลี่ยนรหัสผ่าน',
    button: 'จัดการผู้ใช้',
    to: () => ({ name: 'admin-users' }),
  },
};

const byLevel = level =>
  (data.value?.issues || []).filter(i => i.level === level);

async function load() {
  if (!periods.selectedId) return;
  loading.value = true;
  try {
    const res = await api.get('/reports/validation', {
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
</script>
