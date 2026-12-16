<template>
  <v-container>
    <div class="d-flex align-center mb-4">
      <h1 class="text-h5">รอบการประเมิน / หัวข้อ / ตัวชี้วัด</h1>
      <v-spacer />
      <v-btn color="primary" prepend-icon="mdi-plus" @click="openPeriod()">เพิ่มรอบ</v-btn>
    </div>
    <v-card class="mb-4">
      <v-table>
        <thead><tr><th>ชื่อรอบ</th><th>วันเริ่ม</th><th>วันสิ้นสุด</th><th>สถานะ</th><th></th></tr></thead>
        <tbody>
          <tr v-for="p in periods" :key="p.id" :class="{ 'bg-blue-lighten-5': p.id === periodId }" style="cursor: pointer" @click="select(p.id)">
            <td>{{ p.name }}</td><td>{{ p.startDate }}</td><td>{{ p.endDate }}</td>
            <td><v-chip size="small" :color="STATUS[p.status].color">{{ STATUS[p.status].text }}</v-chip></td>
            <td class="text-end">
              <v-btn icon="mdi-pencil" size="small" variant="text" @click.stop="openPeriod(p)" />
              <v-btn icon="mdi-delete" size="small" variant="text" color="error" @click.stop="remove('periods', p, loadPeriods)" />
            </td>
          </tr>
        </tbody>
      </v-table>
    </v-card>

    <template v-if="periodId">
      <div class="d-flex align-center mb-2">
        <h2 class="text-h6">หัวข้อและตัวชี้วัด</h2>
        <v-chip class="ml-3" :color="totalWeight === 100 ? 'green' : 'orange'">น้ำหนักรวม {{ totalWeight }} / 100</v-chip>
        <v-spacer />
        <v-btn variant="outlined" prepend-icon="mdi-plus" @click="openTopic()">เพิ่มหัวข้อ</v-btn>
      </div>
      <v-card v-for="t in topics" :key="t.id" class="mb-3">
        <v-card-title class="d-flex align-center bg-grey-lighten-3">
          {{ t.name }}
          <v-spacer />
          <v-btn size="small" variant="text" prepend-icon="mdi-plus" @click="openIndicator(t)">ตัวชี้วัด</v-btn>
          <v-btn icon="mdi-pencil" size="small" variant="text" @click="openTopic(t)" />
          <v-btn icon="mdi-delete" size="small" variant="text" color="error" @click="remove('topics', t, loadTopics)" />
        </v-card-title>
        <v-table density="compact">
          <thead><tr><th>ตัวชี้วัด</th><th width="90">น้ำหนัก</th><th width="140">รูปแบบ</th><th width="120">หลักฐาน</th><th width="100"></th></tr></thead>
          <tbody>
            <tr v-for="i in t.indicators" :key="i.id">
              <td>{{ i.name }}<div class="text-caption text-medium-emphasis">{{ i.description }}</div></td>
              <td>{{ Number(i.weight) }}</td>
              <td>{{ EVAL_TYPES[i.evalType] }}</td>
              <td>{{ i.evidenceType }}</td>
              <td class="text-end text-no-wrap">
                <v-btn icon="mdi-pencil" size="small" variant="text" @click="openIndicator(t, i)" />
                <v-btn icon="mdi-delete" size="small" variant="text" color="error" @click="remove('indicators', i, loadTopics)" />
              </td>
            </tr>
            <tr v-if="!t.indicators.length"><td colspan="5" class="text-medium-emphasis">ยังไม่มีตัวชี้วัด</td></tr>
          </tbody>
        </v-table>
      </v-card>
    </template>

    <!-- dialog เดียวใช้ทั้ง รอบ / หัวข้อ / ตัวชี้วัด -->
    <v-dialog v-model="dialog.show" max-width="560">
      <v-card :title="dialog.title">
        <v-form ref="form" class="px-6">
          <template v-if="dialog.kind === 'periods'">
            <v-text-field v-model="f.name" label="ชื่อรอบ" :rules="[rules.required]" />
            <div class="d-flex ga-3">
              <v-text-field v-model="f.startDate" type="date" label="วันเริ่ม" :rules="[rules.required]" />
              <v-text-field v-model="f.endDate" type="date" label="วันสิ้นสุด" :rules="[rules.required, (v) => v >= f.startDate || 'ต้องไม่ก่อนวันเริ่ม']" />
            </div>
            <v-switch v-model="f.isActive" label="เปิดใช้งาน" color="primary" />
          </template>
          <v-text-field v-else-if="dialog.kind === 'topics'" v-model="f.name" label="ชื่อหัวข้อ" :rules="[rules.required]" />
          <template v-else>
            <v-text-field v-model="f.name" label="ชื่อตัวชี้วัด" :rules="[rules.required]" />
            <v-textarea v-model="f.description" label="รายละเอียด" rows="2" />
            <div class="d-flex ga-3">
              <v-text-field v-model.number="f.weight" type="number" label="น้ำหนัก" :rules="[(v) => (v > 0 && v <= 100) || '1–100']" />
              <v-select v-model="f.evalType" :items="Object.entries(EVAL_TYPES).map(([value, title]) => ({ value, title }))" label="รูปแบบการประเมิน" />
            </div>
            <v-select v-model="f.evidenceType" :items="['any', 'pdf', 'image', 'url']" label="ประเภทหลักฐาน" />
          </template>
        </v-form>
        <v-card-actions>
          <v-spacer />
          <v-btn @click="dialog.show = false">ยกเลิก</v-btn>
          <v-btn color="primary" variant="flat" @click="save">บันทึก</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-container>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue';
import api, { rules, notify, STATUS } from '@/api';

const EVAL_TYPES = { scale_4: 'ระดับ 1–4', yes_no: 'มี / ไม่มี' };
const periods = ref([]);
const periodId = ref(null);
const topics = ref([]);
const form = ref();
const f = ref({});
const dialog = reactive({ show: false, kind: '', title: '' });
const totalWeight = computed(() => topics.value.flatMap((t) => t.indicators).reduce((s, i) => s + Number(i.weight), 0));

async function loadPeriods() {
  periods.value = (await api.get('/periods')).data;
  if (!periods.value.some((p) => p.id === periodId.value)) select(periods.value[0]?.id);
}
async function loadTopics() {
  topics.value = (await api.get(`/periods/${periodId.value}/topics`)).data;
}
function select(id) {
  periodId.value = id;
  if (id) loadTopics();
}

const openDialog = (kind, title, data) => Object.assign(dialog, { show: true, kind, title }) && (f.value = data);
const openPeriod = (p) => openDialog('periods', p ? 'แก้ไขรอบ' : 'เพิ่มรอบ', p ? { ...p, isActive: Boolean(p.isActive) } : { isActive: true });
const openTopic = (t) => openDialog('topics', t ? 'แก้ไขหัวข้อ' : 'เพิ่มหัวข้อ', t ? { id: t.id, name: t.name } : { periodId: periodId.value });
const openIndicator = (t, i) =>
  openDialog('indicators', i ? 'แก้ไขตัวชี้วัด' : `เพิ่มตัวชี้วัด: ${t.name}`, i ? { ...i, weight: Number(i.weight) } : { topicId: t.id, evalType: 'scale_4', evidenceType: 'any' });

async function save() {
  if (!(await form.value.validate()).valid) return;
  const url = `/${dialog.kind}`;
  const r = f.value.id ? await api.put(`${url}/${f.value.id}`, f.value) : await api.post(url, f.value);
  notify(r.message);
  dialog.show = false;
  dialog.kind === 'periods' ? loadPeriods() : loadTopics();
}
async function remove(kind, item, reload) {
  if (!confirm(`ลบ "${item.name}"? ข้อมูลที่อยู่ภายใต้รายการนี้จะถูกลบด้วย`)) return;
  notify((await api.delete(`/${kind}/${item.id}`)).message);
  reload();
}
onMounted(loadPeriods);
</script>
