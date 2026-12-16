<template>
  <v-dialog
    :model-value="modelValue"
    max-width="720"
    persistent
    scrollable
    @update:model-value="close"
  >
    <v-card>
      <v-card-title class="d-flex align-center">
        <v-icon icon="mdi-target" color="primary" class="mr-2" />
        {{ indicator ? 'แก้ไขตัวชี้วัด' : 'เพิ่มตัวชี้วัด' }}
      </v-card-title>
      <v-form @submit.prevent="onSubmit">
        <v-card-text>
          <v-row dense>
            <v-col cols="12">
              <v-select
                v-model="topicId"
                v-bind="topicProps"
                :items="topicOptions"
                label="หัวข้อการประเมิน *"
              />
            </v-col>
            <v-col cols="12">
              <v-text-field
                v-model="name"
                v-bind="nameProps"
                label="ชื่อตัวชี้วัด *"
              />
            </v-col>
            <v-col cols="12">
              <v-textarea
                v-model="description"
                v-bind="descriptionProps"
                label="รายละเอียด / เกณฑ์การพิจารณา"
                rows="2"
                auto-grow
              />
            </v-col>
            <v-col cols="12" sm="6">
              <v-text-field
                v-model.number="weight"
                v-bind="weightProps"
                type="number"
                step="0.5"
                label="น้ำหนักคะแนน *"
                :hint="`กำหนดได้อีกไม่เกิน ${formatNumber(maxWeight)}`"
                persistent-hint
              />
            </v-col>
            <v-col cols="12" sm="6">
              <v-select
                v-model="evidenceType"
                v-bind="evidenceProps"
                :items="evidenceOptions"
                label="หลักฐานที่ใช้แนบ"
              />
            </v-col>

            <v-col cols="12">
              <div class="text-subtitle-2 mb-2">รูปแบบการประเมิน *</div>
              <v-radio-group v-model="evalType" v-bind="evalTypeProps" inline>
                <v-radio
                  v-for="(t, key) in EVAL_TYPES"
                  :key="key"
                  :value="key"
                  :label="t.label"
                />
              </v-radio-group>

              <v-sheet border rounded class="pa-3">
                <div class="text-caption text-medium-emphasis mb-2">
                  ตัวเลือกที่ผู้ประเมินจะเห็น
                </div>
                <div
                  v-for="level in levels"
                  :key="level.value"
                  class="d-flex align-center ga-2 mb-1"
                >
                  <v-chip
                    size="small"
                    :color="evalType === 'yes_no' ? 'primary' : 'deep-purple'"
                    variant="tonal"
                    class="flex-shrink-0"
                  >
                    {{
                      evalType === 'yes_no'
                        ? level.label
                        : `ระดับ ${level.value}`
                    }}
                  </v-chip>
                  <span v-if="evalType !== 'yes_no'" class="text-body-2">{{
                    level.label
                  }}</span>
                  <span v-else class="text-body-2"
                    >ได้ {{ level.value }} คะแนน</span
                  >
                </div>
              </v-sheet>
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
import { computed, watch } from 'vue';
import { useForm } from 'vee-validate';
import api, { applyServerErrors, errorMessage } from '@/services/api';
import { indicatorSchema } from '@/schemas';
import { useUiStore } from '@/stores/ui';
import {
  EVAL_TYPES,
  EVIDENCE_TYPES,
  SCALE_LEVELS,
  YES_NO_LEVELS,
  toOptions,
} from '@/utils/labels';
import { formatNumber } from '@/utils/format';

const props = defineProps({
  modelValue: Boolean,
  indicator: { type: Object, default: null }, // null = เพิ่มใหม่
  topics: { type: Array, required: true },
  defaultTopicId: { type: Number, default: null },
  totalWeight: { type: Number, default: 0 }, // น้ำหนักรวมปัจจุบันของรอบ
});
const emit = defineEmits(['update:modelValue', 'saved']);
const ui = useUiStore();

const topicOptions = computed(() =>
  props.topics.map(t => ({ value: t.id, title: t.name }))
);
const evidenceOptions = toOptions(EVIDENCE_TYPES);
// น้ำหนักที่ยังเหลือ (ตอนแก้ไขให้คืนน้ำหนักเดิมของตัวเองก่อน)
const maxWeight = computed(
  () =>
    Math.round(
      (100 - props.totalWeight + (props.indicator?.weight || 0)) * 100
    ) / 100
);

const { handleSubmit, defineField, isSubmitting, setFieldError, resetForm } =
  useForm({
    validationSchema: computed(() => indicatorSchema(maxWeight.value)),
  });
const vuetify = { props: state => ({ 'error-messages': state.errors }) };
const [topicId, topicProps] = defineField('topicId', vuetify);
const [name, nameProps] = defineField('name', vuetify);
const [description, descriptionProps] = defineField('description', vuetify);
const [weight, weightProps] = defineField('weight', vuetify);
const [evalType, evalTypeProps] = defineField('evalType', vuetify);
const [evidenceType, evidenceProps] = defineField('evidenceType', vuetify);

const levels = computed(() =>
  evalType.value === 'yes_no' ? YES_NO_LEVELS : SCALE_LEVELS
);

watch(
  () => props.modelValue,
  open => {
    if (!open) return;
    const i = props.indicator;
    resetForm({
      values: {
        topicId: i?.topicId ?? props.defaultTopicId,
        name: i?.name || '',
        description: i?.description || '',
        weight: i?.weight ?? null,
        evalType: i?.evalType || 'scale_4',
        evidenceType: i?.evidenceType || 'any',
      },
    });
  }
);

const close = () => emit('update:modelValue', false);

const onSubmit = handleSubmit(async values => {
  try {
    const res = props.indicator
      ? await api.put(`/indicators/${props.indicator.id}`, values)
      : await api.post('/indicators', values);
    ui.notify(res.data.message);
    emit('saved');
    close();
  } catch (err) {
    if (!applyServerErrors(err, setFieldError))
      ui.notify(errorMessage(err), 'error');
  }
});
</script>
