<template>
  <!-- เลือกคะแนนตามรูปแบบตัวชี้วัด: สเกล 1–4 (พร้อมคำอธิบายระดับ) หรือ มี/ไม่มี -->
  <div>
    <div
      :class="evalType === 'yes_no' ? 'd-flex ga-2' : 'levels'"
      role="radiogroup"
    >
      <v-card
        v-for="level in levels"
        :key="level.value"
        :color="modelValue === level.value ? color : undefined"
        :variant="modelValue === level.value ? 'flat' : 'outlined'"
        :disabled="disabled"
        class="pa-2 d-flex align-center ga-2 level"
        :class="{ 'flex-grow-1': evalType === 'yes_no' }"
        role="radio"
        :aria-checked="modelValue === level.value"
        @click="select(level.value)"
      >
        <v-avatar
          :color="modelValue === level.value ? 'white' : color"
          :variant="modelValue === level.value ? 'flat' : 'tonal'"
          size="28"
          class="flex-shrink-0"
        >
          <span
            :class="modelValue === level.value ? `text-${color}` : ''"
            class="font-weight-bold"
          >
            <v-icon
              v-if="evalType === 'yes_no'"
              :icon="level.value ? 'mdi-check' : 'mdi-close'"
              size="18"
            />
            <template v-else>{{ level.value }}</template>
          </span>
        </v-avatar>
        <span class="text-body-2">{{ level.label }}</span>
      </v-card>
    </div>
    <v-btn
      v-if="clearable && modelValue !== null && !disabled"
      size="x-small"
      variant="text"
      class="mt-1"
      @click="emit('update:modelValue', null)"
    >
      ล้างคะแนน
    </v-btn>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { SCALE_LEVELS, YES_NO_LEVELS } from '@/utils/labels';

const props = defineProps({
  modelValue: { type: Number, default: null },
  evalType: { type: String, required: true },
  disabled: Boolean,
  clearable: Boolean,
  color: { type: String, default: 'primary' },
});
const emit = defineEmits(['update:modelValue']);

const levels = computed(() =>
  props.evalType === 'yes_no' ? YES_NO_LEVELS : SCALE_LEVELS
);

function select(value) {
  if (!props.disabled && value !== props.modelValue)
    emit('update:modelValue', value);
}
</script>

<style scoped>
.levels {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 8px;
}
.level {
  cursor: pointer;
  min-height: 52px;
}
</style>
