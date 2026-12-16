<template>
  <v-app>
    <v-main>
      <v-container class="py-10">
        <h1 class="text-h4 mb-2">ระบบประเมินบุคลากร</h1>
        <p class="mb-6">Template ตั้งต้น (Vue 3 + Vuetify) — เริ่มพัฒนาได้เลย</p>
        <v-btn color="primary" prepend-icon="mdi-heart-pulse" :loading="loading" @click="checkApi">
          ทดสอบเรียก API
        </v-btn>
        <p class="mt-4">{{ result }}</p>
      </v-container>
    </v-main>
  </v-app>
</template>

<script setup>
import { ref } from 'vue';
import axios from 'axios';

const loading = ref(false);
const result = ref('');

async function checkApi() {
  loading.value = true;
  try {
    const { data } = await axios.get('/api/health');
    result.value = `เชื่อมต่อ back-end ได้: ${data.message}`;
  } catch {
    result.value = 'ยังเชื่อมต่อ back-end ไม่ได้ (รัน npm run dev ในโฟลเดอร์ backend หรือยัง?)';
  } finally {
    loading.value = false;
  }
}
</script>
