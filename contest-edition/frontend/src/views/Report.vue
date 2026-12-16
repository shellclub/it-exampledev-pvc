<!-- รายงานผลรายบุคคล: ใช้ทั้งฝ่ายบุคลากร (/admin/reports/:id) และผู้รับการประเมิน (/me/report) -->
<template>
  <v-container v-if="r">
    <div class="d-flex align-center mb-4 no-print">
      <v-btn v-if="isAdmin" icon="mdi-arrow-left" variant="text" @click="$router.back()" />
      <h1 class="text-h5">รายงานผลการประเมิน</h1>
      <v-spacer />
      <v-btn color="primary" prepend-icon="mdi-printer" @click="print">พิมพ์ / บันทึก PDF</v-btn>
    </div>
    <v-card class="pa-6">
      <div class="text-center mb-4">
        <h2 class="text-h6">แบบรายงานผลการประเมินบุคลากร</h2>
        <div>{{ r.period.name }} ({{ r.period.startDate }} ถึง {{ r.period.endDate }})</div>
      </div>
      <p><b>ผู้รับการประเมิน:</b> {{ r.evaluatee.fullName }} &nbsp; <b>ตำแหน่ง:</b> {{ r.evaluatee.position }} &nbsp; <b>แผนก:</b> {{ r.evaluatee.department }}</p>

      <v-table density="compact" class="my-4 border">
        <thead>
          <tr>
            <th>ตัวชี้วัด</th><th class="text-center">น้ำหนัก</th><th class="text-center">ประเมินตนเอง</th><th class="text-center">หลักฐาน</th>
            <th v-for="e in r.evaluators" :key="e.id" class="text-center">{{ e.evaluatorName }}<br /><small>{{ e.committeeRole === 'chair' ? 'ประธาน' : 'กรรมการ' }}</small></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="i in r.indicators" :key="i.id">
            <td>{{ i.name }}<div class="text-caption">{{ i.topicName }}</div></td>
            <td class="text-center">{{ Number(i.weight) }}</td>
            <td class="text-center">{{ i.selfScore ?? '-' }}</td>
            <td class="text-center">{{ i.evidenceCount }}</td>
            <td v-for="(s, k) in i.scores" :key="k" class="text-center">{{ s ?? '-' }}</td>
          </tr>
          <tr class="font-weight-bold bg-grey-lighten-4">
            <td>คะแนนรวม (เต็ม 100)</td><td class="text-center">100</td>
            <td class="text-center">{{ r.self.total }}</td><td></td>
            <td v-for="e in r.evaluators" :key="e.id" class="text-center">{{ e.result.total }}</td>
          </tr>
        </tbody>
      </v-table>

      <v-alert v-if="r.final" type="success" variant="tonal" class="mb-4">
        ผลการประเมินเฉลี่ยจากกรรมการที่ยืนยันแล้ว: <b>{{ r.final.percent }}%</b> — ระดับ <b>{{ r.final.grade }}</b>
      </v-alert>
      <v-alert v-else type="info" variant="tonal" class="mb-4">ยังไม่มีกรรมการยืนยันผลการประเมิน</v-alert>

      <h3 class="text-subtitle-1 font-weight-bold">ความเห็นกรรมการ</h3>
      <div v-for="e in r.evaluators" :key="e.id" class="d-flex align-end justify-space-between border-b py-3">
        <div>
          <b>{{ e.evaluatorName }}</b> ({{ e.committeeRole === 'chair' ? 'ประธานกรรมการ' : 'กรรมการ' }})
          <v-chip size="x-small" :color="STATUS[e.status].color" class="ml-1">{{ STATUS[e.status].text }}</v-chip>
          <div>{{ e.overallComment || '-' }}</div>
        </div>
        <div class="text-center" style="min-width: 180px">
          <img v-if="e.signaturePath" :src="e.signaturePath" alt="ลายเซ็น" style="max-height: 50px; max-width: 160px" />
          <div class="text-caption">ลงชื่อ {{ e.submittedAt || '' }}</div>
        </div>
      </div>
    </v-card>
  </v-container>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import api, { STATUS } from '@/api';

const route = useRoute();
const isAdmin = route.path.startsWith('/admin');
const r = ref(null);
const print = () => window.print();

onMounted(async () => {
  const url = isAdmin ? `/reports/evaluatees/${route.params.id}` : '/me/report';
  r.value = (await api.get(url, { params: { periodId: route.query.periodId } })).data;
});
</script>
