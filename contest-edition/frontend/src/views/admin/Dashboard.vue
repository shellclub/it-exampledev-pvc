<template>
  <v-container v-if="d">
    <h1 class="text-h5">Dashboard</h1>
    <p class="text-medium-emphasis mb-4">
      {{ d.period.name }} ({{ d.period.startDate }} ถึง {{ d.period.endDate }})
      <v-chip size="small" :color="STATUS[d.period.status].color">{{ STATUS[d.period.status].text }}</v-chip>
    </p>
    <v-row>
      <v-col v-for="c in cards" :key="c.title" cols="3">
        <v-card class="pa-4" :color="c.color" variant="tonal">
          <div class="d-flex align-center">
            <v-icon :icon="c.icon" size="40" class="mr-3" />
            <div>
              <div class="text-h4 font-weight-bold">{{ c.value }}</div>
              <div>{{ c.title }}</div>
            </div>
          </div>
        </v-card>
      </v-col>
    </v-row>
    <v-row>
      <v-col cols="5">
        <v-card class="pa-4" height="100%">
          <h2 class="text-h6 mb-3">สถานะการประเมินของกรรมการ</h2>
          <div v-for="(n, s) in d.status" :key="s" class="mb-3">
            <div class="d-flex justify-space-between"><span>{{ STATUS[s].text }}</span><b>{{ n }} รายการ</b></div>
            <v-progress-linear :model-value="totalAsg ? (n / totalAsg) * 100 : 0" :color="STATUS[s].color" height="10" rounded />
          </div>
        </v-card>
      </v-col>
      <v-col cols="7">
        <v-card class="pa-4" height="100%">
          <h2 class="text-h6 mb-3">ความคืบหน้าการประเมินตนเอง (เฉลี่ย {{ d.avgProgress }}%)</h2>
          <div v-for="p in d.people" :key="p.fullName" class="mb-3">
            <div class="d-flex justify-space-between"><span>{{ p.fullName }}</span><b>{{ p.percent }}%</b></div>
            <v-progress-linear :model-value="p.percent" color="primary" height="10" rounded />
          </div>
        </v-card>
      </v-col>
    </v-row>
  </v-container>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import api, { STATUS } from '@/api';

const d = ref(null);
const totalAsg = computed(() => Object.values(d.value.status).reduce((a, b) => a + b, 0));
const cards = computed(() => [
  { title: 'ผู้รับการประเมิน', value: d.value.evaluatees, icon: 'mdi-account-multiple', color: 'primary' },
  { title: 'กรรมการ', value: d.value.evaluators, icon: 'mdi-account-tie', color: 'indigo' },
  { title: 'ตัวชี้วัด', value: d.value.indicators, icon: 'mdi-format-list-numbered', color: 'teal' },
  { title: 'ยืนยันผลแล้ว', value: `${d.value.status.submitted}/${totalAsg.value}`, icon: 'mdi-check-decagram', color: 'green' },
]);
onMounted(async () => (d.value = (await api.get('/dashboard')).data));
</script>
