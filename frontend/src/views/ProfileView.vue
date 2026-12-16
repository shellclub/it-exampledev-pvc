<template>
  <v-row justify="center">
    <v-col cols="12" md="8" lg="6">
      <v-card>
        <v-card-title class="d-flex align-center">
          <v-icon
            icon="mdi-account-edit"
            class="mr-2"
            color="primary"
          />แก้ไขข้อมูลส่วนตัว
        </v-card-title>
        <v-card-text>
          <v-form @submit.prevent="onSubmit">
            <v-row>
              <v-col cols="12" sm="6">
                <v-text-field
                  :model-value="auth.user?.email"
                  label="อีเมล"
                  readonly
                  disabled
                />
              </v-col>
              <v-col cols="12" sm="6">
                <v-text-field
                  :model-value="roleLabel"
                  label="บทบาท"
                  readonly
                  disabled
                />
              </v-col>
              <v-col cols="12">
                <v-text-field
                  v-model="fullName"
                  v-bind="fullNameProps"
                  label="ชื่อ-นามสกุล *"
                />
              </v-col>
              <v-col cols="12" sm="6">
                <v-text-field
                  v-model="position"
                  v-bind="positionProps"
                  label="ตำแหน่ง"
                />
              </v-col>
              <v-col cols="12" sm="6">
                <v-text-field
                  v-model="department"
                  v-bind="departmentProps"
                  label="แผนก/หน่วยงาน"
                />
              </v-col>
            </v-row>
            <div class="d-flex">
              <v-spacer />
              <v-btn
                type="submit"
                color="primary"
                prepend-icon="mdi-content-save"
                :loading="isSubmitting"
              >
                บันทึก
              </v-btn>
            </div>
          </v-form>
        </v-card-text>
      </v-card>
    </v-col>
  </v-row>
</template>

<script setup>
import { computed } from 'vue';
import { useForm } from 'vee-validate';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import { profileSchema } from '@/schemas';
import { errorMessage, applyServerErrors } from '@/services/api';
import { ROLES } from '@/utils/labels';

const auth = useAuthStore();
const ui = useUiStore();
const roleLabel = computed(() => ROLES[auth.role]?.label);

const { handleSubmit, defineField, isSubmitting, setFieldError } = useForm({
  validationSchema: profileSchema,
  initialValues: {
    fullName: auth.user?.fullName,
    position: auth.user?.position,
    department: auth.user?.department,
  },
});
const vuetifyProps = { props: state => ({ 'error-messages': state.errors }) };
const [fullName, fullNameProps] = defineField('fullName', vuetifyProps);
const [position, positionProps] = defineField('position', vuetifyProps);
const [department, departmentProps] = defineField('department', vuetifyProps);

const onSubmit = handleSubmit(async values => {
  try {
    await auth.updateProfile(values);
    ui.notify('บันทึกข้อมูลส่วนตัวแล้ว');
  } catch (err) {
    if (!applyServerErrors(err, setFieldError))
      ui.notify(errorMessage(err), 'error');
  }
});
</script>
