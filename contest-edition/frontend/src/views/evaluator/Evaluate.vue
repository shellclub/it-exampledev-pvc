<template>
  <v-container v-if="d">
    <div class="d-flex align-center mb-2">
      <v-btn icon="mdi-arrow-left" variant="text" to="/evaluator" />
      <h1 class="text-h5">ประเมิน: {{ a.evaluateeName }}</h1>
      <v-chip class="ml-3" :color="STATUS[a.status].color">{{ STATUS[a.status].text }}</v-chip>
      <v-spacer />
      <v-chip color="primary" size="large">คะแนนรวม {{ result.total }} / {{ result.max }}</v-chip>
    </div>
    <p class="text-medium-emphasis mb-4">{{ a.position }} · {{ a.department }} · {{ a.committeeRole === 'chair' ? 'ประธานกรรมการ' : 'กรรมการ' }}</p>
    <v-alert v-if="!d.canEdit" type="info" variant="tonal" class="mb-4">
      {{ a.status === 'submitted' ? `ยืนยันผลแล้วเมื่อ ${a.submittedAt} — แก้ไขไม่ได้` : 'อยู่นอกช่วงเวลาการประเมิน' }}
    </v-alert>

    <v-card class="mb-4">
      <v-table>
        <thead><tr><th>ตัวชี้วัด</th><th width="80">น้ำหนัก</th><th width="110">ตนเอง</th><th>หลักฐาน</th><th width="190">คะแนน</th><th width="240">ความเห็น</th></tr></thead>
        <tbody>
          <tr v-for="i in d.indicators" :key="i.id">
            <td>{{ i.name }}<div class="text-caption text-medium-emphasis">{{ i.topicName }}</div></td>
            <td>{{ Number(i.weight) }}</td>
            <td>{{ i.selfScore ?? '-' }}</td>
            <td>
              <div v-for="e in i.evidences" :key="e.id"><a :href="e.filePath || e.url" target="_blank">{{ e.description || 'เปิดดู' }}</a></div>
              <span v-if="!i.evidences.length" class="text-medium-emphasis">ไม่มี</span>
            </td>
            <td class="py-2"><v-select v-model="i.score" :items="scoreOptions(i.evalType)" density="compact" hide-details :disabled="!d.canEdit" /></td>
            <td class="py-2"><v-text-field v-model="i.comment" density="compact" hide-details :disabled="!d.canEdit" /></td>
          </tr>
        </tbody>
      </v-table>
    </v-card>

    <v-row>
      <v-col cols="8">
        <v-textarea v-model="comment" label="ความเห็นโดยรวม *" rows="4" :disabled="!d.canEdit" />
      </v-col>
      <v-col cols="4">
        <v-card variant="outlined" class="pa-3 text-center">
          <div class="mb-2">ลายเซ็นกรรมการ *</div>
          <img v-if="a.signaturePath" :src="a.signaturePath" alt="ลายเซ็น" style="max-height: 70px; max-width: 100%" />
          <v-file-input v-if="d.canEdit" v-model="sig" accept="image/png,image/jpeg" label="อัปโหลดรูปลายเซ็น" density="compact" hide-details @update:model-value="uploadSig" />
        </v-card>
      </v-col>
    </v-row>
    <div v-if="d.canEdit" class="d-flex ga-2 justify-end">
      <v-btn variant="outlined" prepend-icon="mdi-content-save" :loading="busy" @click="save()">บันทึกร่าง</v-btn>
      <v-btn color="success" prepend-icon="mdi-check-decagram" :loading="busy" @click="submit">ยืนยันผลการประเมิน</v-btn>
    </div>
  </v-container>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import api, { notify, STATUS, scoreOptions } from '@/api';

const route = useRoute();
const d = ref(null);
const comment = ref('');
const sig = ref(null);
const busy = ref(false);
const a = computed(() => d.value.assignment);
// คำนวณคะแนนรวมสด ๆ ขณะเลือก: Σ (คะแนน ÷ เต็ม × น้ำหนัก)
const result = computed(() => {
  const max = { yes_no: 1, scale_4: 4 };
  const total = d.value.indicators.reduce((s, i) => s + (i.score === null ? 0 : (i.score / max[i.evalType]) * i.weight), 0);
  return { total: Math.round(total * 100) / 100, max: d.value.indicators.reduce((s, i) => s + Number(i.weight), 0) };
});

async function load() {
  d.value = (await api.get(`/evaluator/assignments/${route.params.id}`)).data;
  comment.value = d.value.assignment.overallComment || '';
}
async function save(silent = false) {
  busy.value = true;
  try {
    const scores = d.value.indicators.map((i) => ({ indicatorId: i.id, score: i.score, comment: i.comment }));
    const r = await api.put(`/evaluator/assignments/${route.params.id}`, { scores, comment: comment.value });
    if (!silent) notify(r.message);
  } finally {
    busy.value = false;
  }
}
async function uploadSig(f) {
  const file = Array.isArray(f) ? f[0] : f;
  if (!file) return;
  const fd = new FormData();
  fd.append('file', file);
  a.value.signaturePath = (await api.post(`/evaluator/assignments/${route.params.id}/signature`, fd)).data.signaturePath;
  notify('บันทึกลายเซ็นแล้ว');
}
async function submit() {
  if (!confirm('ยืนยันผลการประเมิน? หลังยืนยันจะแก้ไขไม่ได้')) return;
  await save(true);
  busy.value = true;
  try {
    notify((await api.post(`/evaluator/assignments/${route.params.id}/submit`)).message);
    load();
  } finally {
    busy.value = false;
  }
}
onMounted(load);
</script>
