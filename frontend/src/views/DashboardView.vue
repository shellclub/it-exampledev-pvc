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
            {{ roleInfo.label }}
            <span v-if="auth.user?.department">
              • {{ auth.user.department }}</span
            >
          </div>
        </div>
      </v-card-text>
    </v-card>

    <!-- ฝ่ายบุคลากร: สรุปจำนวนผู้ใช้ตามบทบาท -->
    <v-row v-if="auth.role === 'admin'">
      <v-col v-for="card in statCards" :key="card.role" cols="12" sm="4">
        <v-card :loading="loading">
          <v-card-text class="d-flex align-center">
            <v-avatar
              :color="card.color"
              variant="tonal"
              size="48"
              class="mr-4"
            >
              <v-icon :icon="card.icon" />
            </v-avatar>
            <div>
              <div class="text-caption text-medium-emphasis">
                {{ card.label }}
              </div>
              <div class="text-h5 font-weight-bold">
                {{ counts[card.role] ?? '-' }}
              </div>
            </div>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <v-alert v-else type="info" variant="tonal" class="mt-2">
      ฟังก์ชันของ{{ roleInfo.label }}จะเพิ่มในเฟสถัดไปของแผนการพัฒนา
    </v-alert>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { useAuthStore } from '@/stores/auth';
import api from '@/services/api';
import { ROLES } from '@/utils/labels';

const auth = useAuthStore();
const roleInfo = computed(() => ROLES[auth.role] || {});

const statCards = Object.entries(ROLES).map(([role, r]) => ({ role, ...r }));
const counts = reactive({});
const loading = ref(false);

onMounted(async () => {
  if (auth.role !== 'admin') return;
  loading.value = true;
  try {
    // ใช้ limit=1 เพื่อเอาเฉพาะจำนวนรวมจาก pagination.total
    const results = await Promise.all(
      statCards.map(c =>
        api.get('/users', { params: { role: c.role, limit: 1 } })
      )
    );
    results.forEach((res, i) => {
      counts[statCards[i].role] = res.data.data.pagination.total;
    });
  } finally {
    loading.value = false;
  }
});
</script>
