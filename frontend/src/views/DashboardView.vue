<template>
  <div>
    <v-card class="mb-6" color="primary" variant="flat">
      <v-card-text class="d-flex align-center ga-4 py-6">
        <v-avatar color="white" size="56">
          <v-icon :icon="roleInfo.icon" color="primary" size="32" />
        </v-avatar>
        <div>
          <div class="text-h6 text-white">สวัสดี, {{ auth.user?.fullName }}</div>
          <div class="text-body-2 text-white opacity-80">
            {{ roleInfo.label
            }}<span v-if="auth.user?.department">
              • {{ auth.user.department }}</span
            >
          </div>
        </div>
      </v-card-text>
    </v-card>

    <v-progress-linear
      v-if="loading"
      indeterminate
      color="primary"
      class="mb-4"
    />
    <v-alert v-if="error" type="info" variant="tonal" class="mb-4">{{
      error
    }}</v-alert>

    <!-- ฝ่ายบุคลากร -->
    <template v-if="auth.role === 'admin'">
      <v-row>
        <v-col
          v-for="card in adminCards"
          :key="card.label"
          cols="12"
          sm="6"
          md="3"
        >
          <v-card :to="card.to">
            <v-card-text class="d-flex align-center">
              <v-avatar
                :color="card.color"
                variant="tonal"
                size="48"
                class="mr-4"
                ><v-icon :icon="card.icon"
              /></v-avatar>
              <div>
                <div class="text-caption text-medium-emphasis">
                  {{ card.label }}
                </div>
                <div class="text-h5 font-weight-bold">{{ card.value }}</div>
              </div>
            </v-card-text>
          </v-card>
        </v-col>
      </v-row>
    </template>

    <!-- ผู้รับการประเมิน -->
    <template v-else-if="auth.role === 'evaluatee' && evaluatee">
      <v-card class="mb-4">
        <v-card-text>
          <div class="text-subtitle-2 text-medium-emphasis">
            {{ evaluatee.period.name }}
          </div>
          <div class="d-flex justify-space-between align-center mt-2 mb-1">
            <span>ความคืบหน้าการประเมินตนเอง</span>
            <b class="text-h6"
              >{{ formatNumber(evaluatee.progress.percent) }}%</b
            >
          </div>
          <v-progress-linear
            :model-value="evaluatee.progress.percent"
            :color="progressColor(evaluatee.progress.percent)"
            height="12"
            rounded
          />
          <div class="text-body-2 mt-2">
            ให้คะแนนแล้ว {{ evaluatee.progress.scoredCount }}/{{
              evaluatee.progress.totalIndicators
            }}
            ตัวชี้วัด • หลักฐาน {{ evaluatee.progress.evidenceCount }} รายการ
          </div>
        </v-card-text>
        <v-card-actions>
          <v-btn
            color="primary"
            variant="flat"
            prepend-icon="mdi-clipboard-account"
            :to="{ name: 'my-evaluation' }"
            >ประเมินตนเอง</v-btn
          >
          <v-btn
            variant="text"
            prepend-icon="mdi-file-chart"
            :to="{ name: 'my-report' }"
            >รายงานของฉัน</v-btn
          >
        </v-card-actions>
      </v-card>
      <v-card>
        <v-card-title class="text-subtitle-1"
          >สถานะการประเมินของกรรมการ</v-card-title
        >
        <v-list density="comfortable">
          <v-list-item
            v-if="!evaluatee.committees.length"
            title="ยังไม่ได้มอบหมายกรรมการ"
          />
          <v-list-item
            v-for="c in evaluatee.committees"
            :key="c.assignmentId"
            :title="c.evaluatorName"
            :subtitle="COMMITTEE_ROLES[c.committeeRole].label"
          >
            <template #append>
              <v-chip
                size="small"
                :color="ASSIGNMENT_STATUS[c.status].color"
                :prepend-icon="ASSIGNMENT_STATUS[c.status].icon"
              >
                {{ ASSIGNMENT_STATUS[c.status].label }}
              </v-chip>
            </template>
          </v-list-item>
        </v-list>
      </v-card>
    </template>

    <!-- กรรมการ -->
    <template v-else-if="auth.role === 'evaluator' && evaluator">
      <div class="text-subtitle-2 text-medium-emphasis mb-2">
        {{ evaluator.period.name }}
      </div>
      <v-row>
        <v-col
          v-for="(s, key) in ASSIGNMENT_STATUS"
          :key="key"
          cols="12"
          sm="4"
        >
          <v-card :to="{ name: 'evaluator-assignments' }">
            <v-card-text class="d-flex align-center">
              <v-avatar :color="s.color" variant="tonal" size="48" class="mr-4"
                ><v-icon :icon="s.icon"
              /></v-avatar>
              <div>
                <div class="text-caption text-medium-emphasis">
                  {{ s.label }}
                </div>
                <div class="text-h5 font-weight-bold">
                  {{ evaluator.summary[key] }} คน
                </div>
              </div>
            </v-card-text>
          </v-card>
        </v-col>
      </v-row>
      <v-btn
        class="mt-4"
        color="primary"
        prepend-icon="mdi-clipboard-check-multiple"
        :to="{ name: 'evaluator-assignments' }"
      >
        ไปหน้าประเมิน ({{ evaluator.summary.total }} คน)
      </v-btn>
    </template>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue';
import { useAuthStore } from '@/stores/auth';
import api, { errorMessage } from '@/services/api';
import { ASSIGNMENT_STATUS, COMMITTEE_ROLES, ROLES } from '@/utils/labels';
import { formatNumber, progressColor } from '@/utils/format';

const auth = useAuthStore();
const roleInfo = computed(() => ROLES[auth.role] || {});
const loading = ref(false);
const error = ref('');

const admin = ref(null);
const evaluatee = ref(null);
const evaluator = ref(null);

const adminCards = computed(() => {
  if (!admin.value) return [];
  const { users, progress } = admin.value;
  const st = progress?.summary.assignmentStatus;
  return [
    {
      label: 'ผู้รับการประเมิน',
      value: users.evaluatee,
      icon: 'mdi-account-school',
      color: 'success',
      to: { name: 'admin-users' },
    },
    {
      label: 'กรรมการผู้ประเมิน',
      value: users.evaluator,
      icon: 'mdi-account-check',
      color: 'warning',
      to: { name: 'admin-users' },
    },
    {
      label: 'บันทึกข้อมูลเฉลี่ย',
      value: progress
        ? `${formatNumber(progress.summary.averageProgress)}%`
        : '-',
      icon: 'mdi-progress-check',
      color: 'info',
      to: { name: 'admin-progress' },
    },
    {
      label: 'กรรมการยืนยันผลแล้ว',
      value: st
        ? `${st.submitted}/${st.pending + st.draft + st.submitted}`
        : '-',
      icon: 'mdi-check-decagram',
      color: 'primary',
      to: { name: 'admin-progress' },
    },
  ];
});

async function loadAdmin() {
  const roles = ['evaluatee', 'evaluator'];
  const [ee, ev, progress] = await Promise.all([
    ...roles.map(role => api.get('/users', { params: { role, limit: 1 } })),
    api.get('/reports/progress').catch(() => null), // ยังไม่มีรอบการประเมิน
  ]);
  admin.value = {
    users: {
      evaluatee: ee.data.data.pagination.total,
      evaluator: ev.data.data.pagination.total,
    },
    progress: progress?.data.data || null,
  };
}

onMounted(async () => {
  loading.value = true;
  try {
    if (auth.role === 'admin') await loadAdmin();
    if (auth.role === 'evaluatee')
      evaluatee.value = (await api.get('/me/evaluation')).data.data;
    if (auth.role === 'evaluator')
      evaluator.value = (await api.get('/evaluator/assignments')).data.data;
  } catch (err) {
    error.value = errorMessage(err);
  } finally {
    loading.value = false;
  }
});
</script>
