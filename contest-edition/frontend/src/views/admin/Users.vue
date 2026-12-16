<template>
  <v-container>
    <div class="d-flex align-center mb-4">
      <h1 class="text-h5">จัดการผู้ใช้</h1>
      <v-spacer />
      <v-btn color="primary" prepend-icon="mdi-plus" @click="open()">เพิ่มผู้ใช้</v-btn>
    </div>
    <v-card>
      <div class="d-flex ga-3 pa-4">
        <v-text-field v-model="search" label="ค้นหาชื่อ / อีเมล" prepend-inner-icon="mdi-magnify" hide-details clearable @update:model-value="load" />
        <v-select v-model="role" :items="roleItems" label="บทบาท" hide-details clearable style="max-width: 240px" @update:model-value="load" />
      </div>
      <v-data-table :headers="headers" :items="users" :loading="loading">
        <template #item.role="{ item }"><v-chip size="small">{{ ROLES[item.role] }}</v-chip></template>
        <template #item.actions="{ item }">
          <v-btn icon="mdi-pencil" size="small" variant="text" title="แก้ไข" @click="open(item)" />
          <v-btn icon="mdi-lock-reset" size="small" variant="text" title="รีเซ็ตรหัสผ่าน" @click="reset(item)" />
          <v-btn icon="mdi-delete" size="small" variant="text" color="error" title="ลบ" @click="remove(item)" />
        </template>
      </v-data-table>
    </v-card>

    <v-dialog v-model="dialog" max-width="560">
      <v-card :title="f.id ? 'แก้ไขผู้ใช้' : 'เพิ่มผู้ใช้'">
        <v-form ref="form" class="px-6" @submit.prevent="save">
          <v-text-field v-model="f.email" label="อีเมล" :rules="[rules.required, rules.email]" />
          <v-text-field v-if="!f.id" v-model="f.password" label="รหัสผ่านเริ่มต้น" :rules="[rules.required, rules.password]" />
          <v-text-field v-model="f.fullName" label="ชื่อ-นามสกุล" :rules="[rules.required]" />
          <v-text-field v-model="f.position" label="ตำแหน่ง" />
          <v-text-field v-model="f.department" label="แผนก / ฝ่าย" />
          <v-select v-model="f.role" :items="roleItems" label="บทบาท" :rules="[rules.required]" />
        </v-form>
        <v-card-actions>
          <v-spacer />
          <v-btn @click="dialog = false">ยกเลิก</v-btn>
          <v-btn color="primary" variant="flat" @click="save">บันทึก</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-container>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import api, { rules, notify, ROLES } from '@/api';

const users = ref([]);
const loading = ref(false);
const search = ref('');
const role = ref(null);
const dialog = ref(false);
const form = ref();
const f = ref({});
const roleItems = Object.entries(ROLES).map(([value, title]) => ({ value, title }));
const headers = [
  { title: 'ชื่อ-นามสกุล', key: 'fullName' },
  { title: 'อีเมล', key: 'email' },
  { title: 'ตำแหน่ง', key: 'position' },
  { title: 'แผนก', key: 'department' },
  { title: 'บทบาท', key: 'role' },
  { title: '', key: 'actions', sortable: false, align: 'end' },
];

async function load() {
  loading.value = true;
  users.value = (await api.get('/users', { params: { search: search.value || '', role: role.value || '' } })).data;
  loading.value = false;
}
function open(item) {
  f.value = item ? { ...item } : { role: 'evaluatee' };
  dialog.value = true;
}
async function save() {
  if (!(await form.value.validate()).valid) return;
  const r = f.value.id ? await api.put(`/users/${f.value.id}`, f.value) : await api.post('/users', f.value);
  notify(r.message);
  dialog.value = false;
  load();
}
async function reset(item) {
  if (!confirm(`รีเซ็ตรหัสผ่านของ ${item.fullName}?`)) return;
  const r = await api.put(`/users/${item.id}/reset-password`);
  alert(`รหัสผ่านชั่วคราว: ${r.data.tempPassword}\n(ผู้ใช้ต้องเปลี่ยนรหัสเมื่อเข้าระบบ)`);
}
async function remove(item) {
  if (!confirm(`ลบผู้ใช้ ${item.fullName}? ข้อมูลการประเมินของผู้ใช้นี้จะถูกลบด้วย`)) return;
  notify((await api.delete(`/users/${item.id}`)).message);
  load();
}
onMounted(load);
</script>
