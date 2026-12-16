<template>
  <!--
    แถบแบ่งส่วน (ส่วนรวม 1 ก้อน แบ่งเป็นส่วนย่อย) — ใช้แทน donut
    สูง 28px, มุม 4px, ช่องว่าง 2px ระหว่างส่วน, ตัวเลขอยู่ในแถบเมื่อพื้นที่พอ, legend มีไอคอน+ชื่อ+จำนวน
  -->
  <div class="viz-root">
    <div class="seg-bar" role="img" :aria-label="ariaLabel">
      <div v-if="!total" class="seg-empty">ไม่มีข้อมูล</div>
      <template v-for="part in visibleParts" :key="part.key">
        <v-tooltip location="top">
          <template #activator="{ props: tip }">
            <div
              v-bind="tip"
              class="seg"
              :style="{
                flexGrow: part.value,
                background: part.color,
                color: part.ink,
              }"
              tabindex="0"
              :aria-label="`${part.label} ${part.value} (${share(part)}%)`"
            >
              <span v-if="share(part) >= minLabelShare" class="seg-label">{{
                part.value
              }}</span>
            </div>
          </template>
          {{ part.label }}: {{ part.value }} ({{ share(part) }}%)
        </v-tooltip>
      </template>
    </div>
    <div class="legend">
      <span v-for="part in parts" :key="part.key" class="legend-item">
        <span class="swatch" :style="{ background: part.color }" />
        <v-icon
          v-if="part.icon"
          :icon="part.icon"
          size="14"
          class="legend-icon"
        />
        {{ part.label }} <b>{{ part.value }}</b>
      </span>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue';

const props = defineProps({
  // [{ key, label, value, color, ink, icon }]
  parts: { type: Array, required: true },
  minLabelShare: { type: Number, default: 8 }, // ส่วนที่แคบกว่านี้ (%) ไม่พิมพ์ตัวเลข — ดูใน tooltip/ตาราง
});

const total = computed(() => props.parts.reduce((s, p) => s + p.value, 0));
const visibleParts = computed(() => props.parts.filter(p => p.value > 0));
const share = part =>
  total.value ? Math.round((part.value / total.value) * 100) : 0;
const ariaLabel = computed(() =>
  props.parts.map(p => `${p.label} ${p.value}`).join(', ')
);
</script>

<style scoped>
.viz-root {
  --viz-surface: #ffffff;
  --viz-ink-secondary: #52514e;
  --viz-track: #f0efec;
}
.seg-bar {
  display: flex;
  gap: 2px; /* surface gap */
  height: 28px;
}
.seg {
  min-width: 4px;
  border-radius: 4px;
  display: flex;
  align-items: center;
  padding-left: 8px;
  outline-offset: 2px;
  cursor: default;
}
.seg-label {
  font-size: 13px;
  font-weight: 600;
  white-space: nowrap;
}
.seg-empty {
  flex: 1;
  border-radius: 4px;
  background: var(--viz-track);
  color: var(--viz-ink-secondary);
  font-size: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.legend {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 16px;
  margin-top: 10px;
  font-size: 13px;
  color: var(--viz-ink-secondary);
}
.legend-item {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.legend-item b {
  color: #0b0b0b;
}
.swatch {
  width: 10px;
  height: 10px;
  border-radius: 2px;
}
.legend-icon {
  color: var(--viz-ink-secondary);
}
</style>
