<template>
  <v-container class="fill-height bg-blue-grey-lighten-5" fluid>
    <v-card class="mx-auto pa-6" width="420" elevation="4">
      <div class="text-center mb-4">
        <v-icon icon="mdi-account-check" size="56" color="primary" />
        <h1 class="text-h5 mt-2">ระบบประเมินบุคลากร</h1>
        <p class="text-medium-emphasis">เข้าสู่ระบบด้วยอีเมลและรหัสผ่าน</p>
      </div>
      <v-form ref="form" @submit.prevent="submit">
        <v-text-field v-model="email" label="อีเมล" prepend-inner-icon="mdi-email" :rules="[rules.required, rules.email]" autofocus />
        <v-text-field
          v-model="password"
          label="รหัสผ่าน"
          prepend-inner-icon="mdi-lock"
          :type="show ? 'text' : 'password'"
          :append-inner-icon="show ? 'mdi-eye-off' : 'mdi-eye'"
          :rules="[rules.required]"
          @click:append-inner="show = !show"
        />
        <v-btn type="submit" color="primary" block size="large" :loading="loading">เข้าสู่ระบบ</v-btn>
      </v-form>
    </v-card>
  </v-container>
</template>

<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { useAuth } from '@/stores/auth';
import { rules, notify, HOME } from '@/api';

const auth = useAuth();
const router = useRouter();
const form = ref();
const email = ref('');
const password = ref('');
const show = ref(false);
const loading = ref(false);

async function submit() {
  if (!(await form.value.validate()).valid) return;
  loading.value = true;
  try {
    await auth.login(email.value, password.value);
    notify(`ยินดีต้อนรับ ${auth.user.fullName}`);
    router.push(auth.user.mustChangePassword ? '/change-password' : HOME[auth.user.role]);
  } catch {
    // interceptor แจ้งเตือนแล้ว
  } finally {
    loading.value = false;
  }
}
</script>
