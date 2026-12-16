<template>
  <v-dialog
    :model-value="modelValue"
    max-width="460"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <v-card>
      <v-card-title class="d-flex align-center">
        <v-icon :icon="icon" :color="color" class="mr-2" />{{ title }}
      </v-card-title>
      <v-card-text>
        <slot>{{ message }}</slot>
      </v-card-text>
      <v-card-actions>
        <v-spacer />
        <v-btn variant="text" @click="emit('update:modelValue', false)"
          >ยกเลิก</v-btn
        >
        <v-btn
          :color="color"
          variant="flat"
          :loading="loading"
          @click="emit('confirm')"
        >
          {{ confirmText }}
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script setup>
defineProps({
  modelValue: Boolean,
  title: { type: String, default: 'ยืนยันการทำรายการ' },
  message: { type: String, default: '' },
  confirmText: { type: String, default: 'ยืนยัน' },
  color: { type: String, default: 'error' },
  icon: { type: String, default: 'mdi-alert-circle-outline' },
  loading: Boolean,
});
const emit = defineEmits(['update:modelValue', 'confirm']);
</script>
