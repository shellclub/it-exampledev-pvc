<template>
  <v-container>
    <h1 class="text-h5 mb-4">โปรไฟล์ของฉัน</h1>
    <v-card max-width="600" class="pa-4">
      <v-form ref="form" @submit.prevent="save">
        <v-text-field :model-value="auth.user.email" label="อีเมล" disabled />
        <v-text-field v-model="f.fullName" label="ชื่อ-นามสกุล" :rules="[rules.required]" />
        <v-text-field v-model="f.position" label="ตำแหน่ง" />
        <v-text-field v-model="f.department" label="แผนก / ฝ่าย" />
        <div class="d-flex ga-2">
          <v-btn type="submit" color="primary" prepend-icon="mdi-content-save">บันทึก</v-btn>
          <v-btn to="/change-password" variant="outlined" prepend-icon="mdi-key">เปลี่ยนรหัสผ่าน</v-btn>
        </div>
      </v-form>
    </v-card>
  </v-container>
</template>

<script setup>
import { ref, reactive } from 'vue';
import { useAuth } from '@/stores/auth';
import api, { rules, notify } from '@/api';

const auth = useAuth();
const form = ref();
const { fullName, position, department } = auth.user;
const f = reactive({ fullName, position, department });

async function save() {
  if (!(await form.value.validate()).valid) return;
  const r = await api.put('/me/profile', f);
  await auth.refresh();
  notify(r.message);
}
</script>
