<template>
  <v-main class="login-bg">
    <v-container class="fill-height" fluid>
      <v-row justify="center" align="center">
        <v-col cols="12" sm="8" md="5" lg="4">
          <v-card class="pa-6 pa-sm-8" elevation="8">
            <div class="text-center mb-6">
              <v-avatar color="primary" size="64" class="mb-3">
                <v-icon icon="mdi-clipboard-check-outline" size="36" />
              </v-avatar>
              <h1 class="text-h5 font-weight-bold">ระบบประเมินบุคลากร</h1>
              <p class="text-body-2 text-medium-emphasis">
                กรุณาเข้าสู่ระบบด้วยอีเมลและรหัสผ่าน
              </p>
            </div>

            <v-alert
              v-if="route.query.expired"
              type="warning"
              variant="tonal"
              class="mb-4"
              density="compact"
            >
              หมดเวลาการใช้งาน กรุณาเข้าสู่ระบบใหม่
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
                v-model="email"
                v-bind="emailProps"
                label="อีเมล"
                type="email"
                prepend-inner-icon="mdi-email-outline"
                autocomplete="username"
                class="mb-2"
              />
              <v-text-field
                v-model="password"
                v-bind="passwordProps"
                label="รหัสผ่าน"
                :type="showPassword ? 'text' : 'password'"
                prepend-inner-icon="mdi-lock-outline"
                :append-inner-icon="showPassword ? 'mdi-eye-off' : 'mdi-eye'"
                autocomplete="current-password"
                class="mb-4"
                @click:append-inner="showPassword = !showPassword"
              />
              <v-btn
                type="submit"
                color="primary"
                size="large"
                block
                :loading="isSubmitting"
              >
                เข้าสู่ระบบ
              </v-btn>
            </v-form>

            <!-- บัญชีทดสอบ: แสดงเฉพาะโหมดพัฒนา -->
            <v-expansion-panels v-if="isDev" class="mt-6" variant="accordion">
              <v-expansion-panel title="บัญชีทดสอบ (เฉพาะโหมดพัฒนา)">
                <v-expansion-panel-text>
                  <v-list density="compact">
                    <v-list-item
                      v-for="acc in demoAccounts"
                      :key="acc.email"
                      :title="acc.email"
                      :subtitle="`${acc.label} • ${acc.password}`"
                      @click="fill(acc)"
                    />
                  </v-list>
                </v-expansion-panel-text>
              </v-expansion-panel>
            </v-expansion-panels>
          </v-card>
        </v-col>
      </v-row>
    </v-container>
  </v-main>
</template>

<script setup>
import { ref } from 'vue';
import { useForm } from 'vee-validate';
import { useRoute, useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/auth';
import { loginSchema } from '@/schemas';
import { errorMessage, applyServerErrors } from '@/services/api';

const auth = useAuthStore();
const route = useRoute();
const router = useRouter();
const isDev = import.meta.env.DEV;

const showPassword = ref(false);
const serverError = ref('');

const { handleSubmit, defineField, isSubmitting, setFieldError, setValues } =
  useForm({
    validationSchema: loginSchema,
  });
const vuetifyProps = { props: state => ({ 'error-messages': state.errors }) };
const [email, emailProps] = defineField('email', vuetifyProps);
const [password, passwordProps] = defineField('password', vuetifyProps);

const onSubmit = handleSubmit(async values => {
  serverError.value = '';
  try {
    const user = await auth.login(values.email, values.password);
    if (user.mustChangePassword)
      return router.push({ name: 'change-password' });
    return router.push(route.query.redirect || { name: 'dashboard' });
  } catch (err) {
    if (!applyServerErrors(err, setFieldError))
      serverError.value = errorMessage(err);
  }
});

const demoAccounts = [
  { email: 'admin@hr.local', password: 'Admin@1234', label: 'ฝ่ายบุคลากร' },
  { email: 'teacher1@hr.local', password: 'Pass@1234', label: 'ผู้รับการประเมิน' },
  { email: 'committee1@hr.local', password: 'Pass@1234', label: 'กรรมการ' },
];
function fill(acc) {
  setValues({ email: acc.email, password: acc.password });
}
</script>

<style scoped>
.login-bg {
  background: linear-gradient(135deg, #1e5aa8 0%, #3f7fd1 50%, #e8eef7 50%);
}
</style>
