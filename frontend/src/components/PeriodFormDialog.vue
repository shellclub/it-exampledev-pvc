<template>
  <v-dialog
    :model-value="modelValue"
    max-width="560"
    persistent
    @update:model-value="close"
  >
    <v-card>
      <v-card-title class="d-flex align-center">
        <v-icon icon="mdi-calendar-range" color="primary" class="mr-2" />
        {{ period ? 'แก้ไขรอบการประเมิน' : 'เพิ่มรอบการประเมิน' }}
      </v-card-title>
      <v-form @submit.prevent="onSubmit">
        <v-card-text>
          <v-row dense>
            <v-col cols="12">
              <v-text-field
                v-model="name"
                v-bind="nameProps"
                label="ชื่อรอบการประเมิน *"
                placeholder="เช่น ภาคเรียนที่ 2/2569"
              />
            </v-col>
            <v-col cols="12" sm="6">
              <v-text-field
                v-model="startDate"
                v-bind="startProps"
                type="date"
                label="วันเริ่มต้น (เปิดระบบ) *"
              />
            </v-col>
            <v-col cols="12" sm="6">
              <v-text-field
                v-model="endDate"
                v-bind="endProps"
                type="date"
                label="วันสิ้นสุด (ปิดระบบ) *"
              />
            </v-col>
            <v-col cols="12">
              <v-switch
                v-model="isActive"
                color="success"
                inset
                hide-details
                :label="
                  isActive
                    ? 'เปิดใช้งาน (ระบบเปิดตามช่วงวันที่)'
                    : 'ปิดระบบ (ไม่ให้ประเมินแม้อยู่ในช่วงวันที่)'
                "
              />
            </v-col>
          </v-row>
        </v-card-text>
        <v-card-actions class="px-6 pb-4">
          <v-spacer />
          <v-btn variant="text" @click="close">ยกเลิก</v-btn>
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
import { watch } from 'vue';
import { useForm } from 'vee-validate';
import api, { applyServerErrors, errorMessage } from '@/services/api';
import { periodSchema } from '@/schemas';
import { useUiStore } from '@/stores/ui';

const props = defineProps({
  modelValue: Boolean,
  period: { type: Object, default: null },
});
const emit = defineEmits(['update:modelValue', 'saved']);
const ui = useUiStore();

const { handleSubmit, defineField, isSubmitting, setFieldError, resetForm } =
  useForm({ validationSchema: periodSchema });
const vuetify = { props: state => ({ 'error-messages': state.errors }) };
const [name, nameProps] = defineField('name', vuetify);
const [startDate, startProps] = defineField('startDate', vuetify);
const [endDate, endProps] = defineField('endDate', vuetify);
const [isActive] = defineField('isActive');

watch(
  () => props.modelValue,
  open => {
    if (!open) return;
    const p = props.period;
    resetForm({
      values: {
        name: p?.name || '',
        startDate: p?.startDate || '',
        endDate: p?.endDate || '',
        isActive: p?.isActive ?? true,
      },
    });
  }
);

const close = () => emit('update:modelValue', false);

const onSubmit = handleSubmit(async values => {
  try {
    const res = props.period
      ? await api.put(`/periods/${props.period.id}`, values)
      : await api.post('/periods', values);
    ui.notify(res.data.message);
    emit('saved', res.data.data);
    close();
  } catch (err) {
    if (!applyServerErrors(err, setFieldError))
      ui.notify(errorMessage(err), 'error');
  }
});
</script>
