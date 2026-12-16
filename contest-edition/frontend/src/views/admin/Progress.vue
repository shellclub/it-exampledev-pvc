<template>
  <v-container>
    <div class="d-flex align-center mb-4">
      <h1 class="text-h5">ติดตามความคืบหน้า / รายงาน</h1>
      <v-spacer />
      <v-select v-model="periodId" :items="periods" item-title="name" item-value="id" label="รอบการประเมิน" hide-details style="max-width: 300px" @update:model-value="load" />
    </div>
    <v-card>
      <v-table>
        <thead>
          <tr><th>ผู้รับการประเมิน</th><th>แผนก</th><th width="220">ประเมินตนเอง</th><th>กรรมการ</th><th></th></tr>
        </thead>
        <tbody>
          <tr v-for="p in items" :key="p.id">
            <td>{{ p.fullName }}<div class="text-caption text-medium-emphasis">{{ p.position }}</div></td>
            <td>{{ p.department }}</td>
            <td>
              <v-progress-linear :model-value="p.percent" :color="p.percent === 100 ? 'green' : 'primary'" height="16" rounded>
                <small>{{ p.done }}/{{ p.total }} ({{ p.percent }}%)</small>
              </v-progress-linear>
            </td>
            <td>
              <div v-for="c in p.committees" :key="c.id" class="my-1">
                <v-chip size="small" :color="STATUS[c.status].color" class="mr-1">{{ STATUS[c.status].text }}</v-chip>
                {{ c.evaluatorName }} <span v-if="c.committeeRole === 'chair'" class="text-caption">(ประธาน)</span>
              </div>
              <span v-if="!p.committees.length" class="text-medium-emphasis">ยังไม่มอบหมาย</span>
            </td>
            <td><v-btn size="small" variant="tonal" prepend-icon="mdi-file-chart" :to="`/admin/reports/${p.id}?periodId=${periodId}`">รายงาน</v-btn></td>
          </tr>
        </tbody>
      </v-table>
    </v-card>
  </v-container>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import api, { STATUS } from '@/api';

const periods = ref([]);
const periodId = ref(null);
const items = ref([]);

async function load() {
  const d = (await api.get('/reports/progress', { params: { periodId: periodId.value } })).data;
  periodId.value = d.period.id;
  items.value = d.items;
}
onMounted(async () => {
  periods.value = (await api.get('/periods')).data;
  load();
});
</script>
