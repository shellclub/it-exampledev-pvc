<template>
  <div>
    <div class="d-flex flex-wrap align-center ga-2 mb-4">
      <div>
        <h2 class="text-h6">รอบการประเมิน</h2>
        <div class="text-body-2 text-medium-emphasis">
          กำหนดช่วงเวลาเปิด–ปิด แล้วจัดการหัวข้อและตัวชี้วัดของแต่ละรอบ
        </div>
      </div>
      <v-spacer />
      <v-btn color="primary" prepend-icon="mdi-plus" @click="openForm(null)"
        >เพิ่มรอบการประเมิน</v-btn
      >
    </div>

    <v-progress-linear
      v-if="store.loading"
      indeterminate
      color="primary"
      class="mb-4"
    />

    <v-alert
      v-if="!store.loading && !store.periods.length"
      type="info"
      variant="tonal"
    >
      ยังไม่มีรอบการประเมิน กดปุ่ม "เพิ่มรอบการประเมิน" เพื่อเริ่มต้น
    </v-alert>

    <v-row>
      <v-col v-for="p in store.periods" :key="p.id" cols="12" md="6" xl="4">
        <v-card class="h-100 d-flex flex-column">
          <v-card-item>
            <template #prepend>
              <v-avatar :color="PERIOD_STATUS[p.status].color" variant="tonal">
                <v-icon :icon="PERIOD_STATUS[p.status].icon" />
              </v-avatar>
            </template>
            <v-card-title class="text-wrap">{{ p.name }}</v-card-title>
            <v-card-subtitle>
              {{ formatDate(p.startDate) }} – {{ formatDate(p.endDate) }}
            </v-card-subtitle>
            <template #append>
              <v-chip
                :color="PERIOD_STATUS[p.status].color"
                size="small"
                variant="flat"
              >
                {{ PERIOD_STATUS[p.status].label }}
              </v-chip>
            </template>
          </v-card-item>

          <v-card-text class="flex-grow-1">
            <v-row dense class="text-center">
              <v-col cols="4">
                <div class="text-h6">{{ p.topicCount }}</div>
                <div class="text-caption text-medium-emphasis">หัวข้อ</div>
              </v-col>
              <v-col cols="4">
                <div class="text-h6">{{ p.indicatorCount }}</div>
                <div class="text-caption text-medium-emphasis">ตัวชี้วัด</div>
              </v-col>
              <v-col cols="4">
                <div class="text-h6">{{ p.assignmentCount }}</div>
                <div class="text-caption text-medium-emphasis">การมอบหมาย</div>
              </v-col>
            </v-row>
            <div class="d-flex justify-space-between text-caption mt-3 mb-1">
              <span>น้ำหนักคะแนนรวม</span>
              <span
                :class="p.totalWeight === 100 ? 'text-success' : 'text-warning'"
              >
                {{ formatNumber(p.totalWeight) }} / 100
              </span>
            </div>
            <v-progress-linear
              :model-value="p.totalWeight"
              :color="p.totalWeight === 100 ? 'success' : 'warning'"
              rounded
              height="8"
            />
          </v-card-text>

          <v-divider />
          <v-card-actions>
            <v-btn
              color="primary"
              variant="tonal"
              prepend-icon="mdi-format-list-checks"
              :to="{ name: 'admin-period-detail', params: { id: p.id } }"
            >
              หัวข้อและตัวชี้วัด
            </v-btn>
            <v-spacer />
            <v-btn
              icon="mdi-pencil"
              variant="text"
              size="small"
              title="แก้ไข"
              @click="openForm(p)"
            />
            <v-btn
              icon="mdi-delete"
              variant="text"
              size="small"
              color="error"
              title="ลบ"
              @click="askDelete(p)"
            />
          </v-card-actions>
        </v-card>
      </v-col>
    </v-row>

    <PeriodFormDialog
      v-model="formOpen"
      :period="editing"
      @saved="store.load()"
    />

    <ConfirmDialog
      v-model="confirm.open"
      title="ลบรอบการประเมิน"
      confirm-text="ลบ"
      :loading="confirm.loading"
      @confirm="doDelete"
    >
      ต้องการลบ <b>{{ confirm.period?.name }}</b> ใช่หรือไม่?
      <v-alert type="warning" variant="tonal" density="compact" class="mt-3">
        หัวข้อ ตัวชี้วัด การมอบหมาย และคะแนนทั้งหมดของรอบนี้จะถูกลบด้วย
      </v-alert>
    </ConfirmDialog>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue';
import api, { errorMessage } from '@/services/api';
import { usePeriodStore } from '@/stores/period';
import { useUiStore } from '@/stores/ui';
import { PERIOD_STATUS } from '@/utils/labels';
import { formatDate, formatNumber } from '@/utils/format';
import PeriodFormDialog from '@/components/PeriodFormDialog.vue';
import ConfirmDialog from '@/components/ConfirmDialog.vue';

const store = usePeriodStore();
const ui = useUiStore();

onMounted(store.load);

const formOpen = ref(false);
const editing = ref(null);
function openForm(period) {
  editing.value = period;
  formOpen.value = true;
}

const confirm = reactive({ open: false, period: null, loading: false });
function askDelete(period) {
  Object.assign(confirm, { open: true, period, loading: false });
}
async function doDelete() {
  confirm.loading = true;
  try {
    await api.delete(`/periods/${confirm.period.id}`);
    ui.notify('ลบรอบการประเมินแล้ว');
    confirm.open = false;
    store.load();
  } catch (err) {
    ui.notify(errorMessage(err), 'error');
  } finally {
    confirm.loading = false;
  }
}
</script>
