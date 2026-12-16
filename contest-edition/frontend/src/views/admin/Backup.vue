<template>
  <v-container>
    <h1 class="text-h5 mb-4">สำรอง / กู้คืนข้อมูล</h1>
    <v-row>
      <v-col cols="6">
        <v-card class="pa-4" height="100%">
          <h2 class="text-h6 mb-2"><v-icon icon="mdi-database-export" /> สำรองข้อมูล</h2>
          <p class="mb-4">ดาวน์โหลดข้อมูลทุกตารางเป็นไฟล์ JSON (ไม่รวมไฟล์หลักฐานในโฟลเดอร์ uploads)</p>
          <v-btn color="primary" prepend-icon="mdi-download" :loading="busy" @click="backup">ดาวน์โหลดไฟล์สำรอง</v-btn>
        </v-card>
      </v-col>
      <v-col cols="6">
        <v-card class="pa-4" height="100%">
          <h2 class="text-h6 mb-2"><v-icon icon="mdi-database-import" /> กู้คืนข้อมูล</h2>
          <v-alert type="warning" variant="tonal" density="compact" class="mb-3">ข้อมูลปัจจุบันทั้งหมดจะถูกแทนที่</v-alert>
          <v-file-input v-model="file" accept=".json" label="เลือกไฟล์สำรอง (.json)" />
          <v-btn color="error" prepend-icon="mdi-restore" :disabled="!file" :loading="busy" @click="restore">กู้คืน</v-btn>
        </v-card>
      </v-col>
    </v-row>
  </v-container>
</template>

<script setup>
import { ref } from 'vue';
import api, { notify } from '@/api';

const file = ref(null);
const busy = ref(false);

async function backup() {
  busy.value = true;
  const data = await api.get('/backup'); // interceptor คืน body ทั้งก้อน
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
  a.download = `backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  busy.value = false;
}
async function restore() {
  if (!confirm('ยืนยันกู้คืนข้อมูล? ข้อมูลปัจจุบันจะถูกแทนที่ทั้งหมด')) return;
  busy.value = true;
  try {
    const json = JSON.parse(await file.value.text());
    notify((await api.post('/restore', json)).message);
  } catch (e) {
    if (e instanceof SyntaxError) notify('ไฟล์ไม่ใช่ JSON', 'error');
  } finally {
    busy.value = false;
  }
}
</script>
