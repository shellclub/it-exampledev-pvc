<template>
  <v-container>
    <h1 class="text-h5 mb-4">มอบหมายกรรมการประเมิน</h1>
    <v-card class="pa-4 mb-4">
      <v-form ref="form" class="d-flex ga-3 align-start" @submit.prevent="add">
        <v-select v-model="f.periodId" :items="periods" item-title="name" item-value="id" label="รอบการประเมิน" :rules="[rules.required]" @update:model-value="load" />
        <v-select v-model="f.evaluateeId" :items="evaluatees" item-title="fullName" item-value="id" label="ผู้รับการประเมิน" :rules="[rules.required]" />
        <v-select v-model="f.evaluatorId" :items="evaluators" item-title="fullName" item-value="id" label="กรรมการ" :rules="[rules.required]" />
        <v-select v-model="f.committeeRole" :items="ROLE_ITEMS" label="ตำแหน่งในคณะกรรมการ" style="max-width: 200px" />
        <v-btn type="submit" color="primary" size="large" prepend-icon="mdi-plus">มอบหมาย</v-btn>
      </v-form>
    </v-card>
    <v-card>
      <v-data-table :headers="headers" :items="items">
        <template #item.committeeRole="{ item }">
          <v-select
            :model-value="item.committeeRole"
            :items="ROLE_ITEMS"
            density="compact"
            hide-details
            :disabled="item.status === 'submitted'"
            style="max-width: 180px"
            @update:model-value="(v) => changeRole(item, v)"
          />
        </template>
        <template #item.status="{ item }"><v-chip size="small" :color="STATUS[item.status].color">{{ STATUS[item.status].text }}</v-chip></template>
        <template #item.actions="{ item }">
          <v-btn icon="mdi-delete" size="small" variant="text" color="error" :disabled="item.status === 'submitted'" @click="remove(item)" />
        </template>
      </v-data-table>
    </v-card>
  </v-container>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import api, { rules, notify, STATUS } from '@/api';

const ROLE_ITEMS = [{ value: 'chair', title: 'ประธานกรรมการ' }, { value: 'member', title: 'กรรมการ' }];
const headers = [
  { title: 'ผู้รับการประเมิน', key: 'evaluateeName' },
  { title: 'กรรมการ', key: 'evaluatorName' },
  { title: 'ตำแหน่ง', key: 'committeeRole', sortable: false },
  { title: 'สถานะ', key: 'status' },
  { title: '', key: 'actions', sortable: false, align: 'end' },
];
const form = ref();
const f = ref({ committeeRole: 'member' });
const periods = ref([]);
const evaluatees = ref([]);
const evaluators = ref([]);
const items = ref([]);

async function load() {
  items.value = (await api.get('/assignments', { params: { periodId: f.value.periodId } })).data;
}
async function add() {
  if (!(await form.value.validate()).valid) return;
  notify((await api.post('/assignments', f.value)).message);
  load();
}
async function changeRole(item, committeeRole) {
  notify((await api.put(`/assignments/${item.id}`, { committeeRole })).message);
  load();
}
async function remove(item) {
  if (!confirm(`ยกเลิกการมอบหมาย ${item.evaluatorName} → ${item.evaluateeName}?`)) return;
  notify((await api.delete(`/assignments/${item.id}`)).message);
  load();
}
onMounted(async () => {
  periods.value = (await api.get('/periods')).data;
  f.value.periodId = periods.value.find((p) => p.isActive)?.id ?? periods.value[0]?.id;
  evaluatees.value = (await api.get('/users', { params: { role: 'evaluatee' } })).data;
  evaluators.value = (await api.get('/users', { params: { role: 'evaluator' } })).data;
  load();
});
</script>
