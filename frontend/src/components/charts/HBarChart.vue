<template>
  <!--
    แท่งแนวนอน สีเดียว (เทียบขนาด) — ชื่ออยู่ซ้าย, แท่งหนา ≤ 24px ปลายมน 4px เริ่มจากเส้นฐานเดียวกัน,
    ค่าอยู่ปลายแท่ง, เส้นกริดบาง (hairline) 0/25/50/75/100 เมื่อมี max คงที่
  -->
  <div class="viz-root">
    <div v-if="!items.length" class="text-body-2 text-medium-emphasis">
      ไม่มีข้อมูล
    </div>
    <div v-for="item in items" :key="item.label" class="row">
      <div class="name" :title="item.label">{{ item.label }}</div>
      <div class="plot">
        <div v-if="gridlines" class="grid">
          <span
            v-for="g in 5"
            :key="g"
            class="gridline"
            :style="{ left: `${(g - 1) * 25}%` }"
          />
        </div>
        <v-tooltip location="top">
          <template #activator="{ props: tip }">
            <div
              class="hit"
              v-bind="tip"
              tabindex="0"
              :aria-label="`${item.label}: ${item.display ?? item.value}`"
            >
              <div
                class="bar"
                :style="{
                  width: `${widthOf(item)}%`,
                  background: item.muted ? mutedColor : color,
                }"
              />
              <span class="value">{{
                item.value === null ? '-' : (item.display ?? item.value)
              }}</span>
            </div>
          </template>
          {{ item.label }}:
          {{
            item.value === null
              ? 'ยังไม่มีข้อมูล'
              : (item.tooltip ?? item.display ?? item.value)
          }}
        </v-tooltip>
      </div>
    </div>
    <div v-if="gridlines && items.length" class="row axis">
      <div class="name" />
      <div class="plot ticks">
        <span v-for="g in 5" :key="g" :style="{ left: `${(g - 1) * 25}%` }"
          >{{ ((g - 1) * scaleMax) / 4 }}{{ unit }}</span
        >
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue';

const props = defineProps({
  // [{ label, value, display?, tooltip?, muted? }]
  items: { type: Array, required: true },
  max: { type: Number, default: null }, // null = ใช้ค่ามากสุดของข้อมูล
  color: { type: String, default: '#2a78d6' },
  mutedColor: { type: String, default: '#c3c2b7' },
  gridlines: Boolean,
  unit: { type: String, default: '' },
});

const scaleMax = computed(
  () => props.max ?? Math.max(1, ...props.items.map(i => i.value || 0))
);
const widthOf = item =>
  item.value ? Math.min(100, (item.value / scaleMax.value) * 100) : 0;
</script>

<style scoped>
.viz-root {
  --viz-ink: #0b0b0b;
  --viz-ink-secondary: #52514e;
  --viz-muted: #898781;
  --viz-grid: #e1e0d9;
}
.row {
  display: grid;
  grid-template-columns: minmax(80px, 34%) 1fr;
  align-items: center;
  gap: 12px;
  min-height: 34px;
}
.name {
  font-size: 13px;
  color: var(--viz-ink-secondary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.plot {
  position: relative;
  height: 100%;
  min-height: 34px;
}
.grid {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
.gridline {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 1px;
  background: var(--viz-grid);
}
.hit {
  position: relative;
  display: flex;
  align-items: center;
  gap: 6px;
  height: 100%;
  min-height: 34px; /* พื้นที่ชี้ใหญ่กว่าตัวแท่ง */
  padding-right: 48px;
}
.bar {
  height: 20px; /* ≤ 24px */
  border-radius: 0 4px 4px 0; /* เหลี่ยมที่ฐาน มนที่ปลาย */
  flex-shrink: 0;
}
.value {
  font-size: 13px;
  font-weight: 600;
  color: var(--viz-ink);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.axis {
  min-height: 18px;
}
.ticks {
  min-height: 18px;
}
.ticks span {
  position: absolute;
  transform: translateX(-50%);
  font-size: 11px;
  color: var(--viz-muted);
  font-variant-numeric: tabular-nums;
}
.ticks span:first-child {
  transform: none;
}
.ticks span:last-child {
  transform: translateX(-100%);
}
</style>
