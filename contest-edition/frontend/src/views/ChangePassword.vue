<template>
  <v-container class="fill-height bg-blue-grey-lighten-5" fluid>
    <v-card class="mx-auto pa-6" width="440" elevation="4">
      <h1 class="text-h5 mb-1">เปลี่ยนรหัสผ่าน</h1>
      <v-alert v-if="auth.user?.mustChangePassword" type="warning" variant="tonal" density="compact" class="my-3">
        เข้าใช้งานครั้งแรก กรุณาเปลี่ยนรหัสผ่านก่อน
      </v-alert>
      <v-form ref="form" @submit.prevent="submit">
        <v-text-field v-model="current" label="รหัสผ่านเดิม" type="password" :rules="[rules.required]" />
        <v-text-field v-model="next" label="รหัสผ่านใหม่" type="password" :rules="[rules.required, rules.password]" />
        <v-text-field v-model="confirm" label="ยืนยันรหัสผ่านใหม่" type="password" :rules="[(v) => v === next || 'รหัสผ่านไม่ตรงกัน']" />
        <v-btn type="submit" color="primary" block :loading="loading">บันทึก</v-btn>
        <v-btn variant="text" block class="mt-2" @click="back">{{ auth.user?.mustChangePassword ? 'ออกจากระบบ' : 'ยกเลิก' }}</v-btn>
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
const [current, next, confirm, loading] = [ref(''), ref(''), ref(''), ref(false)];

async function submit() {
  if (!(await form.value.validate()).valid) return;
  loading.value = true;
  try {
    await auth.changePassword(current.value, next.value);
    notify('เปลี่ยนรหัสผ่านสำเร็จ');
    router.push(HOME[auth.user.role]);
  } catch {
    // interceptor แจ้งเตือนแล้ว
  } finally {
    loading.value = false;
  }
}
function back() {
  if (auth.user?.mustChangePassword) {
    auth.logout();
    router.push('/login');
  } else router.back();
}
</script>
