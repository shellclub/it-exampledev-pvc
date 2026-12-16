<template>
  <div>
    <v-row dense class="mb-2">
      <v-col cols="12" md="5"><PeriodSelect /></v-col>
      <v-col
        v-if="data"
        cols="12"
        md="7"
        class="d-flex flex-wrap align-center ga-2 justify-md-end"
      >
        <v-chip
          v-for="(s, key) in ASSIGNMENT_STATUS"
          :key="key"
          :color="s.color"
          :prepend-icon="s.icon"
          variant="tonal"
        >
          {{ s.label }} {{ data.summary[key] }}
        </v-chip>
      </v-col>
    </v-row>

    <v-skeleton-loader v-if="loading && !data" type="card@2" />
    <v-alert v-else-if="data && !data.items.length" type="info" variant="tonal"
      >ยังไม่ได้รับมอบหมายให้ประเมินในรอบนี้</v-alert
    >

    <!-- ผู้รับการประเมินที่ต้องประเมิน (5.3.1) -->
    <v-row v-if="data">
      <v-col v-for="a in data.items" :key="a.id" cols="12" md="6" xl="4">
        <v-card class="h-100 d-flex flex-column">
          <v-card-item>
            <template #prepend>
              <v-avatar color="success" variant="tonal"
                ><v-icon icon="mdi-account-school"
              /></v-avatar>
            </template>
            <v-card-title>{{ a.evaluateeName }}</v-card-title>
            <v-card-subtitle>{{ a.evaluateeDepartment }}</v-card-subtitle>
            <template #append>
              <v-chip
                size="small"
                :color="COMMITTEE_ROLES[a.committeeRole].color"
                :prepend-icon="COMMITTEE_ROLES[a.committeeRole].icon"
                variant="tonal"
              >
                {{ COMMITTEE_ROLES[a.committeeRole].short }}
              </v-chip>
            </template>
          </v-card-item>
          <v-card-text class="flex-grow-1">
            <div class="d-flex justify-space-between text-caption mb-1">
              <span
                >ให้คะแนนแล้ว {{ a.scoredCount }}/{{
                  a.totalIndicators
                }}
                ตัวชี้วัด</span
              >
              <span v-if="a.result.scoredCount"
                >คะแนน {{ formatNumber(a.result.total) }} /
                {{ formatNumber(a.result.maxTotal) }}</span
              >
            </div>
            <v-progress-linear
              :model-value="a.progressPercent"
              :color="progressColor(a.progressPercent)"
              height="8"
              rounded
            />
            <v-chip
              class="mt-3"
              size="small"
              :color="ASSIGNMENT_STATUS[a.status].color"
              :prepend-icon="ASSIGNMENT_STATUS[a.status].icon"
            >
              {{ ASSIGNMENT_STATUS[a.status].label }}
            </v-chip>
            <span
              v-if="a.submittedAt"
              class="text-caption text-medium-emphasis ml-2"
              >{{ formatDateTime(a.submittedAt) }}</span
            >
          </v-card-text>
          <v-divider />
          <v-card-actions>
            <v-spacer />
            <v-btn
              :color="a.status === 'submitted' ? undefined : 'primary'"
              :variant="a.status === 'submitted' ? 'text' : 'flat'"
              :prepend-icon="
                a.status === 'submitted' ? 'mdi-eye' : 'mdi-clipboard-edit'
              "
              :to="{ name: 'evaluator-evaluate', params: { id: a.id } }"
            >
              {{
                a.status === 'submitted'
                  ? 'ดูผลการประเมิน'
                  : a.status === 'draft'
                    ? 'ประเมินต่อ'
                    : 'เริ่มประเมิน'
              }}
            </v-btn>
          </v-card-actions>
        </v-card>
      </v-col>
    </v-row>
  </div>
</template>

<script setup>
import { onMounted, ref, watch } from 'vue';
import api, { errorMessage } from '@/services/api';
import { usePeriodStore } from '@/stores/period';
import { useUiStore } from '@/stores/ui';
import { ASSIGNMENT_STATUS, COMMITTEE_ROLES } from '@/utils/labels';
import { formatDateTime, formatNumber, progressColor } from '@/utils/format';
import PeriodSelect from '@/components/PeriodSelect.vue';

const periods = usePeriodStore();
const ui = useUiStore();
const data = ref(null);
const loading = ref(false);

async function load() {
  if (!periods.selectedId) return;
  loading.value = true;
  try {
    const res = await api.get('/evaluator/assignments', {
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
