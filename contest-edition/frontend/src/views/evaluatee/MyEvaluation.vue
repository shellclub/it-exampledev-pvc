<template>
  <v-container v-if="d">
    <h1 class="text-h5">แบบประเมินตนเอง</h1>
    <p class="text-medium-emphasis mb-2">{{ d.period.name }} ({{ d.period.startDate }} ถึง {{ d.period.endDate }})</p>
    <v-alert v-if="!d.canEdit" type="warning" variant="tonal" class="mb-4">อยู่นอกช่วงเวลาการประเมิน — ดูข้อมูลได้อย่างเดียว</v-alert>
    <v-progress-linear :model-value="(done / d.indicators.length) * 100" color="primary" height="20" rounded class="mb-4">
      บันทึกแล้ว {{ done }}/{{ d.indicators.length }} ตัวชี้วัด
    </v-progress-linear>

    <v-card v-for="(i, n) in d.indicators" :key="i.id" class="mb-3">
      <v-card-text>
        <div class="d-flex">
          <div class="flex-grow-1">
            <div class="text-caption text-primary">{{ i.topicName }}</div>
            <div class="text-subtitle-1 font-weight-bold">{{ n + 1 }}. {{ i.name }} <v-chip size="x-small">น้ำหนัก {{ Number(i.weight) }}</v-chip></div>
            <div class="text-medium-emphasis">{{ i.description }}</div>
          </div>
          <v-select
            :model-value="i.selfScore"
            :items="scoreOptions(i.evalType)"
            label="คะแนนตนเอง"
            :disabled="!d.canEdit"
            hide-details
            style="max-width: 200px"
            @update:model-value="(v) => saveScore(i, v)"
          />
        </div>

        <div class="mt-3">
          <b>หลักฐาน</b> <small class="text-medium-emphasis">(ประเภทที่แนะนำ: {{ i.evidenceType }})</small>
          <div v-for="e in i.evidences" :key="e.id" class="d-flex align-center">
            <v-icon :icon="e.filePath ? 'mdi-paperclip' : 'mdi-link'" size="small" class="mr-1" />
            <a :href="e.filePath || e.url" target="_blank">{{ e.description || e.filePath || e.url }}</a>
            <v-btn v-if="d.canEdit" icon="mdi-close" size="x-small" variant="text" color="error" @click="removeEvidence(e)" />
          </div>
          <v-btn v-if="d.canEdit" size="small" variant="tonal" prepend-icon="mdi-upload" class="mt-1" @click="openUpload(i)">แนบหลักฐาน</v-btn>
        </div>
      </v-card-text>
    </v-card>

    <v-card v-if="d.committees.length" class="pa-4">
      <h2 class="text-h6">ความเห็นจากกรรมการ</h2>
      <p v-for="c in d.committees" :key="c.evaluatorName"><b>{{ c.evaluatorName }}:</b> {{ c.overallComment }}</p>
    </v-card>

    <v-dialog v-model="upload.show" max-width="520">
      <v-card :title="`แนบหลักฐาน: ${upload.indicator?.name}`">
        <v-form ref="form" class="px-6">
          <v-text-field v-model="upload.description" label="คำอธิบาย" />
          <v-file-input v-model="upload.file" label="ไฟล์ (PDF / JPG / PNG ไม่เกิน 5 MB)" accept=".pdf,.jpg,.jpeg,.png" :rules="[fileRule]" />
          <v-text-field v-model="upload.url" label="หรือ ลิงก์ (https://...)" :rules="[(v) => !v || /^https?:\/\/\S+$/.test(v) || 'ลิงก์ไม่ถูกต้อง']" />
        </v-form>
        <v-card-actions>
          <v-spacer />
          <v-btn @click="upload.show = false">ยกเลิก</v-btn>
          <v-btn color="primary" variant="flat" :loading="upload.busy" @click="sendEvidence">อัปโหลด</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-container>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue';
import api, { notify, scoreOptions } from '@/api';

const d = ref(null);
const form = ref();
const upload = reactive({ show: false, busy: false });
const done = computed(() => d.value.indicators.filter((i) => i.selfScore !== null).length);
const fileRule = (f) => {
  const file = Array.isArray(f) ? f[0] : f;
  if (!file) return Boolean(upload.url) || 'กรุณาแนบไฟล์หรือใส่ลิงก์';
  return file.size <= 5 * 1024 * 1024 || 'ไฟล์ต้องไม่เกิน 5 MB';
};

const load = async () => (d.value = (await api.get('/me/sheet')).data);
async function saveScore(i, score) {
  await api.put(`/me/scores/${i.id}`, { score });
  i.selfScore = score;
  notify('บันทึกคะแนนแล้ว');
}
function openUpload(indicator) {
  Object.assign(upload, { show: true, indicator, description: '', url: '', file: null });
}
async function sendEvidence() {
  if (!(await form.value.validate()).valid) return;
  const fd = new FormData();
  fd.append('indicatorId', upload.indicator.id);
  fd.append('description', upload.description);
  fd.append('url', upload.url);
  const file = Array.isArray(upload.file) ? upload.file[0] : upload.file;
  if (file) fd.append('file', file);
  upload.busy = true;
  try {
    notify((await api.post('/me/evidences', fd)).message);
    upload.show = false;
    load();
  } finally {
    upload.busy = false;
  }
}
async function removeEvidence(e) {
  if (!confirm('ลบหลักฐานนี้?')) return;
  notify((await api.delete(`/me/evidences/${e.id}`)).message);
  load();
}
onMounted(load);
</script>
