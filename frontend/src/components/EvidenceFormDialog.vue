<template>
  <v-dialog
    :model-value="modelValue"
    max-width="600"
    persistent
    @update:model-value="close"
  >
    <v-card>
      <v-card-title class="d-flex align-center">
        <v-icon icon="mdi-paperclip" color="primary" class="mr-2" />
        {{ evidence ? 'แก้ไขรายละเอียด/หลักฐาน' : 'เพิ่มรายละเอียด/หลักฐาน' }}
      </v-card-title>
      <v-card-subtitle class="text-wrap">{{ indicator?.name }}</v-card-subtitle>
      <v-form @submit.prevent="onSubmit">
        <v-card-text>
          <v-alert type="info" variant="tonal" density="compact" class="mb-4">
            หลักฐานที่ใช้แนบ: <b>{{ EVIDENCE_TYPES[evidenceType].label }}</b> •
            กรอกอย่างน้อย 1 อย่าง
          </v-alert>
          <v-textarea
            v-model="description"
            v-bind="descriptionProps"
            label="รายละเอียดประกอบการประเมิน"
            rows="3"
            auto-grow
            counter="2000"
          />

          <!-- แก้ไข: เปลี่ยนไฟล์ไม่ได้ (ลบแล้วเพิ่มใหม่) -->
          <div v-if="evidence?.fileUrl" class="text-body-2 mb-4">
            <v-icon icon="mdi-paperclip" size="small" /> ไฟล์แนบ:
            {{ evidence.originalName }}
            <span class="text-medium-emphasis"
              >(ต้องการเปลี่ยนไฟล์ให้ลบรายการนี้แล้วเพิ่มใหม่)</span
            >
          </div>
          <v-file-input
            v-else-if="!evidence && evidenceType !== 'url'"
            v-model="file"
            :accept="EVIDENCE_ACCEPT[evidenceType]"
            :label="
              evidenceType === 'image'
                ? 'แนบรูปภาพ'
                : evidenceType === 'pdf'
                  ? 'แนบไฟล์ PDF'
                  : 'แนบไฟล์ PDF หรือรูปภาพ'
            "
            hint="ขนาดไม่เกิน 5 MB"
            persistent-hint
            prepend-icon=""
            prepend-inner-icon="mdi-upload"
            show-size
            :error-messages="fileError"
            class="mb-4"
          />

          <v-text-field
            v-if="evidenceType === 'url' || evidenceType === 'any'"
            v-model="url"
            v-bind="urlProps"
            label="ลิงก์ (URL)"
            placeholder="https://"
            prepend-inner-icon="mdi-link-variant"
          />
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
import { computed, ref, watch } from 'vue';
import { useForm } from 'vee-validate';
import api, { applyServerErrors, errorMessage } from '@/services/api';
import { evidenceSchema } from '@/schemas';
import { useUiStore } from '@/stores/ui';
import { EVIDENCE_ACCEPT, EVIDENCE_TYPES } from '@/utils/labels';

const MAX_MB = 5;
const props = defineProps({
  modelValue: Boolean,
  indicator: { type: Object, default: null },
  evidence: { type: Object, default: null }, // null = เพิ่มใหม่
});
const emit = defineEmits(['update:modelValue', 'saved']);
const ui = useUiStore();

const evidenceType = computed(() => props.indicator?.evidenceType || 'any');
const file = ref(null);
const fileError = ref('');

const { handleSubmit, defineField, isSubmitting, setFieldError, resetForm } =
  useForm({ validationSchema: evidenceSchema });
const vuetify = { props: state => ({ 'error-messages': state.errors }) };
const [description, descriptionProps] = defineField('description', vuetify);
const [url, urlProps] = defineField('url', vuetify);

watch(
  () => props.modelValue,
  open => {
    if (!open) return;
    file.value = null;
    fileError.value = '';
    resetForm({
      values: {
        description: props.evidence?.description || '',
        url: props.evidence?.url || '',
      },
    });
  }
);

// v-file-input อาจคืนเป็น File หรือ File[] แล้วแต่เวอร์ชัน
const selectedFile = () =>
  (Array.isArray(file.value) ? file.value[0] : file.value) || null;

const close = () => emit('update:modelValue', false);

const onSubmit = handleSubmit(async values => {
  const f = selectedFile();
  fileError.value = '';
  if (f && f.size > MAX_MB * 1024 * 1024) {
    fileError.value = `ไฟล์ต้องมีขนาดไม่เกิน ${MAX_MB} MB`;
    return;
  }
  if (!values.description && !values.url && !f && !props.evidence?.fileUrl) {
    setFieldError(
      'description',
      'กรุณากรอกรายละเอียด แนบไฟล์ หรือใส่ลิงก์อย่างน้อย 1 อย่าง'
    );
    return;
  }
  try {
    if (props.evidence) {
      await api.put(`/me/evidences/${props.evidence.id}`, values);
    } else {
      const form = new FormData();
      if (values.description) form.append('description', values.description);
      if (values.url) form.append('url', values.url);
      if (f) form.append('file', f);
      await api.post(`/me/indicators/${props.indicator.id}/evidences`, form);
    }
    ui.notify('บันทึกหลักฐานแล้ว');
    emit('saved');
    close();
  } catch (err) {
    if (!applyServerErrors(err, setFieldError))
      ui.notify(errorMessage(err), 'error');
  }
});
</script>
