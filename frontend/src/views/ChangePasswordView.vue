<template>
  <v-main>
    <v-container class="fill-height" fluid>
      <v-row justify="center" align="center">
        <v-col cols="12" sm="8" md="5" lg="4">
          <v-card class="pa-6">
            <v-card-title class="text-h6 px-0">
              <v-icon
                icon="mdi-lock-reset"
                class="mr-2"
                color="primary"
              />เปลี่ยนรหัสผ่าน
            </v-card-title>

            <v-alert
              v-if="auth.mustChangePassword"
              type="info"
              variant="tonal"
              class="mb-4"
              density="compact"
            >
              เข้าใช้งานครั้งแรก/รหัสผ่านถูกรีเซ็ต กรุณาตั้งรหัสผ่านใหม่ก่อนใช้งานระบบ
            </v-alert>
            <v-alert
              v-if="serverError"
              type="error"
              variant="tonal"
              class="mb-4"
              density="compact"
            >
              {{ serverError }}
            </v-alert>

            <v-form @submit.prevent="onSubmit">
              <v-text-field
                v-model="currentPassword"
                v-bind="currentProps"
                label="รหัสผ่านเดิม"
                type="password"
                autocomplete="current-password"
                class="mb-2"
              />
              <v-text-field
                v-model="newPassword"
                v-bind="newProps"
                label="รหัสผ่านใหม่"
                type="password"
                hint="อย่างน้อย 8 ตัว มีทั้งตัวอักษรภาษาอังกฤษและตัวเลข"
                persistent-hint
                autocomplete="new-password"
                class="mb-4"
              />
              <v-text-field
                v-model="confirmPassword"
                v-bind="confirmProps"
                label="ยืนยันรหัสผ่านใหม่"
                type="password"
                autocomplete="new-password"
                class="mb-4"
              />
              <div class="d-flex ga-2">
                <v-btn
                  v-if="!auth.mustChangePassword"
                  variant="text"
                  @click="router.back()"
                  >ยกเลิก</v-btn
                >
                <v-btn v-else variant="text" @click="logout">ออกจากระบบ</v-btn>
                <v-spacer />
                <v-btn type="submit" color="primary" :loading="isSubmitting"
                  >บันทึก</v-btn
                >
              </div>
            </v-form>
          </v-card>
        </v-col>
      </v-row>
    </v-container>
  </v-main>
</template>

<script setup>
import { ref } from 'vue';
import { useForm } from 'vee-validate';
import { useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import { changePasswordSchema } from '@/schemas';
import { errorMessage, applyServerErrors } from '@/services/api';

const auth = useAuthStore();
const ui = useUiStore();
const router = useRouter();
const serverError = ref('');

const { handleSubmit, defineField, isSubmitting, setFieldError } = useForm({
  validationSchema: changePasswordSchema,
});
const vuetifyProps = { props: state => ({ 'error-messages': state.errors }) };
const [currentPassword, currentProps] = defineField(
  'currentPassword',
  vuetifyProps
);
const [newPassword, newProps] = defineField('newPassword', vuetifyProps);
const [confirmPassword, confirmProps] = defineField(
  'confirmPassword',
  vuetifyProps
);

const onSubmit = handleSubmit(async values => {
  serverError.value = '';
  try {
    await auth.changePassword(values.currentPassword, values.newPassword);
    ui.notify('เปลี่ยนรหัสผ่านสำเร็จ');
    router.push({ name: 'dashboard' });
  } catch (err) {
    if (!applyServerErrors(err, setFieldError))
      serverError.value = errorMessage(err);
  }
});

function logout() {
  auth.logout();
  router.push({ name: 'login' });
}
</script>
