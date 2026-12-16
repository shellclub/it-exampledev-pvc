<template>
  <v-dialog
    :model-value="modelValue"
    max-width="560"
    persistent
    @update:model-value="close"
  >
    <v-card>
      <v-card-title class="d-flex align-center">
        <v-icon
          icon="mdi-account-arrow-right"
          color="primary"
          class="mr-2"
        />มอบหมายกรรมการผู้ประเมิน
      </v-card-title>
      <v-form @submit.prevent="onSubmit">
        <v-card-text>
          <v-autocomplete
            v-model="evaluateeId"
            v-bind="evaluateeProps"
            :items="evaluatees"
            item-title="fullName"
            item-value="id"
            label="ผู้รับการประเมิน *"
            prepend-inner-icon="mdi-account-school"
            class="mb-2"
          >
            <template #item="{ props: itemProps, item }">
              <v-list-item v-bind="itemProps" :subtitle="item.raw.department" />
            </template>
          </v-autocomplete>
          <v-autocomplete
            v-model="evaluatorId"
            v-bind="evaluatorProps"
            :items="evaluatorOptions"
            item-title="fullName"
            item-value="id"
            label="กรรมการผู้ประเมิน *"
            prepend-inner-icon="mdi-account-check"
            class="mb-2"
          >
            <template #item="{ props: itemProps, item }">
              <v-list-item
                v-bind="itemProps"
                :subtitle="item.raw.position"
                :disabled="item.raw.assigned"
              >
                <template v-if="item.raw.assigned" #append>
                  <v-chip size="x-small">มอบหมายแล้ว</v-chip>
                </template>
              </v-list-item>
            </template>
          </v-autocomplete>
          <div class="text-subtitle-2 mb-1">บทบาทในคณะกรรมการ *</div>
          <v-radio-group v-model="committeeRole" v-bind="roleProps" inline>
            <v-radio
              v-for="(r, key) in COMMITTEE_ROLES"
              :key="key"
              :value="key"
              :label="r.label"
              :disabled="key === 'chair' && hasChair"
            />
          </v-radio-group>
          <div v-if="hasChair" class="text-caption text-medium-emphasis">
            ผู้รับการประเมินคนนี้มีประธานกรรมการแล้ว
          </div>
        </v-card-text>
        <v-card-actions class="px-6 pb-4">
          <v-spacer />
          <v-btn variant="text" @click="close">ยกเลิก</v-btn>
          <v-btn
            type="submit"
            color="primary"
            variant="flat"
            :loading="isSubmitting"
            >มอบหมาย</v-btn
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
import { assignmentSchema } from '@/schemas';
import { useUiStore } from '@/stores/ui';
import { COMMITTEE_ROLES } from '@/utils/labels';

const props = defineProps({
  modelValue: Boolean,
  periodId: { type: Number, default: null },
  evaluatees: { type: Array, required: true },
  evaluators: { type: Array, required: true },
  rows: { type: Array, required: true }, // ข้อมูลความคืบหน้า (มี committees ของแต่ละคน)
  defaultEvaluateeId: { type: Number, default: null },
});
const emit = defineEmits(['update:modelValue', 'saved']);
const ui = useUiStore();

const { handleSubmit, defineField, isSubmitting, setFieldError, resetForm } =
  useForm({ validationSchema: assignmentSchema });
const vuetify = { props: state => ({ 'error-messages': state.errors }) };
const [evaluateeId, evaluateeProps] = defineField('evaluateeId', vuetify);
const [evaluatorId, evaluatorProps] = defineField('evaluatorId', vuetify);
const [committeeRole, roleProps] = defineField('committeeRole', vuetify);

const committeesOf = id =>
  props.rows.find(r => r.evaluatee.id === id)?.committees || [];
const hasChair = computed(() =>
  committeesOf(evaluateeId.value).some(c => c.committeeRole === 'chair')
);
// ทำเครื่องหมายกรรมการที่ถูกมอบหมายให้คนนี้แล้ว (เลือกซ้ำไม่ได้)
const evaluatorOptions = computed(() => {
  const assigned = new Set(
    committeesOf(evaluateeId.value).map(c => c.evaluatorId)
  );
  return props.evaluators.map(e => ({ ...e, assigned: assigned.has(e.id) }));
});

watch(hasChair, has => {
  if (has && committeeRole.value === 'chair') committeeRole.value = 'member';
});

watch(
  () => props.modelValue,
  open => {
    if (!open) return;
    const evaluatee = props.defaultEvaluateeId;
    const chairTaken = committeesOf(evaluatee).some(
      c => c.committeeRole === 'chair'
    );
    resetForm({
      values: {
        evaluateeId: evaluatee,
        evaluatorId: null,
        committeeRole: chairTaken ? 'member' : 'chair',
      },
    });
  }
);

const close = () => emit('update:modelValue', false);

const onSubmit = handleSubmit(async values => {
  try {
    await api.post('/assignments', { ...values, periodId: props.periodId });
    ui.notify('มอบหมายกรรมการสำเร็จ');
    emit('saved');
    close();
  } catch (err) {
    if (!applyServerErrors(err, setFieldError))
      ui.notify(errorMessage(err), 'error');
  }
});
</script>
