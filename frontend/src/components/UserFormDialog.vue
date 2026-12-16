<template>
  <v-dialog
    :model-value="modelValue"
    max-width="640"
    persistent
    @update:model-value="emit('update:modelValue', $event)"
  >
    <v-card>
      <v-card-title class="d-flex align-center">
        <v-icon
          :icon="isCreate ? 'mdi-account-plus' : 'mdi-account-edit'"
          class="mr-2"
          color="primary"
        />
        {{ isCreate ? 'เพิ่มผู้ใช้งาน' : 'แก้ไขผู้ใช้งาน' }}
      </v-card-title>
      <v-form @submit.prevent="onSubmit">
        <v-card-text>
          <v-row dense>
            <v-col cols="12" sm="6">
              <v-text-field
                v-model="email"
                v-bind="emailProps"
                label="อีเมล *"
                type="email"
              />
            </v-col>
            <v-col cols="12" sm="6">
              <v-select
                v-model="role"
                v-bind="roleProps"
                :items="ROLE_OPTIONS"
                label="บทบาท *"
              />
            </v-col>
            <v-col v-if="isCreate" cols="12">
              <v-text-field
                v-model="password"
                v-bind="passwordProps"
                label="รหัสผ่านเริ่มต้น *"
                hint="ผู้ใช้จะถูกบังคับให้เปลี่ยนเมื่อเข้าใช้งานครั้งแรก"
                persistent-hint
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
        </v-card-text>
        <v-card-actions class="px-6 pb-4">
          <v-spacer />
          <v-btn variant="text" @click="emit('update:modelValue', false)"
            >ยกเลิก</v-btn
          >
          <v-btn
            type="submit"
            color="primary"
            variant="flat"
            :loading="isSubmitting"
            >บันทึก</v-btn
          >
        </v-card-actions>
      </v-form>
    </v-card>
  </v-dialog>
</template>

<script setup>
import { computed, watch } from 'vue';
import { useForm } from 'vee-validate';
import api, { applyServerErrors, errorMessage } from '@/services/api';
import { userSchema } from '@/schemas';
import { useUiStore } from '@/stores/ui';
import { ROLE_OPTIONS } from '@/utils/labels';

const props = defineProps({
  modelValue: Boolean,
  user: { type: Object, default: null }, // null = เพิ่มใหม่
});
const emit = defineEmits(['update:modelValue', 'saved']);
const ui = useUiStore();

const isCreate = computed(() => !props.user);

const { handleSubmit, defineField, isSubmitting, setFieldError, resetForm } =
  useForm({
    validationSchema: computed(() => userSchema(isCreate.value)),
  });
const vuetifyProps = { props: state => ({ 'error-messages': state.errors }) };
const [email, emailProps] = defineField('email', vuetifyProps);
const [role, roleProps] = defineField('role', vuetifyProps);
const [password, passwordProps] = defineField('password', vuetifyProps);
const [fullName, fullNameProps] = defineField('fullName', vuetifyProps);
const [position, positionProps] = defineField('position', vuetifyProps);
const [department, departmentProps] = defineField('department', vuetifyProps);

// เปิด dialog ใหม่ทุกครั้ง → เติมค่าจากผู้ใช้ที่เลือก หรือล้างฟอร์ม
watch(
  () => props.modelValue,
  open => {
    if (!open) return;
    const u = props.user;
    resetForm({
      values: {
        email: u?.email || '',
        role: u?.role || 'evaluatee',
        password: '',
        fullName: u?.fullName || '',
        position: u?.position || '',
        department: u?.department || '',
      },
    });
  }
);

const onSubmit = handleSubmit(async values => {
  try {
    if (isCreate.value) {
      await api.post('/users', values);
      ui.notify('เพิ่มผู้ใช้งานสำเร็จ');
    } else {
      await api.put(`/users/${props.user.id}`, values);
      ui.notify('แก้ไขข้อมูลสำเร็จ');
    }
    emit('saved');
    emit('update:modelValue', false);
  } catch (err) {
    if (err.response?.status === 409) setFieldError('email', errorMessage(err));
    else if (!applyServerErrors(err, setFieldError))
      ui.notify(errorMessage(err), 'error');
  }
});
</script>
