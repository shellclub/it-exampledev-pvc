<template>
  <v-select
    :model-value="store.selectedId"
    :items="store.options"
    :loading="store.loading"
    label="รอบการประเมิน"
    prepend-inner-icon="mdi-calendar-range"
    hide-details
    no-data-text="ยังไม่มีรอบการประเมิน"
    @update:model-value="store.select"
  >
    <template #item="{ props, item }">
      <v-list-item v-bind="props">
        <template #append>
          <v-chip
            :color="PERIOD_STATUS[item.raw.status]?.color"
            size="x-small"
            variant="tonal"
          >
            {{ PERIOD_STATUS[item.raw.status]?.label }}
          </v-chip>
        </template>
      </v-list-item>
    </template>
  </v-select>
</template>

<script setup>
import { onMounted } from 'vue';
import { usePeriodStore } from '@/stores/period';
import { PERIOD_STATUS } from '@/utils/labels';

const store = usePeriodStore();

onMounted(() => {
  if (!store.periods.length) store.load();
});
</script>
