<template>
  <v-container v-if="d">
    <h1 class="text-h5">รายการที่ต้องประเมิน</h1>
    <p class="text-medium-emphasis mb-4">{{ d.period.name }} ({{ d.period.startDate }} ถึง {{ d.period.endDate }})</p>
    <v-card>
      <v-table>
        <thead><tr><th>ผู้รับการประเมิน</th><th>ตำแหน่ง / แผนก</th><th>บทบาทของฉัน</th><th>ให้คะแนนแล้ว</th><th>สถานะ</th><th></th></tr></thead>
        <tbody>
          <tr v-for="a in d.items" :key="a.id">
            <td>{{ a.evaluateeName }}</td>
            <td>{{ a.position }}<div class="text-caption">{{ a.department }}</div></td>
            <td>{{ a.committeeRole === 'chair' ? 'ประธานกรรมการ' : 'กรรมการ' }}</td>
            <td>{{ a.scored }} ตัวชี้วัด</td>
            <td><v-chip size="small" :color="STATUS[a.status].color">{{ STATUS[a.status].text }}</v-chip></td>
            <td class="text-end">
              <v-btn size="small" color="primary" :variant="a.status === 'submitted' ? 'outlined' : 'flat'" :to="`/evaluator/${a.id}`">
                {{ a.status === 'submitted' ? 'ดูผล' : 'ประเมิน' }}
              </v-btn>
            </td>
          </tr>
          <tr v-if="!d.items.length"><td colspan="6" class="text-center text-medium-emphasis">ยังไม่ได้รับมอบหมาย</td></tr>
        </tbody>
      </v-table>
    </v-card>
  </v-container>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import api, { STATUS } from '@/api';

const d = ref(null);
onMounted(async () => (d.value = (await api.get('/evaluator/assignments')).data));
</script>
