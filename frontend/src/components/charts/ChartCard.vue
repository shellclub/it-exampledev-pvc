<template>
  <!-- การ์ดกราฟ: หัวข้อ + ปุ่มสลับ กราฟ/ตาราง (ทุกกราฟต้องอ่านค่าเป็นตารางได้ ไม่พึ่งสีหรือ tooltip อย่างเดียว) -->
  <v-card class="h-100">
    <v-card-item>
      <v-card-title class="text-subtitle-1">{{ title }}</v-card-title>
      <v-card-subtitle v-if="subtitle" class="text-wrap">{{
        subtitle
      }}</v-card-subtitle>
      <template #append>
        <v-btn-toggle
          v-model="mode"
          density="compact"
          variant="outlined"
          mandatory
          divided
        >
          <v-btn
            value="chart"
            icon="mdi-chart-bar"
            size="small"
            title="กราฟ"
            aria-label="แสดงเป็นกราฟ"
          />
          <v-btn
            value="table"
            icon="mdi-table"
            size="small"
            title="ตาราง"
            aria-label="แสดงเป็นตาราง"
          />
        </v-btn-toggle>
      </template>
    </v-card-item>
    <v-card-text>
      <slot v-if="mode === 'chart'" />
      <slot v-else name="table" />
    </v-card-text>
  </v-card>
</template>

<script setup>
import { ref } from 'vue';

defineProps({
  title: { type: String, required: true },
  subtitle: { type: String, default: '' },
});
const mode = ref('chart');
</script>
