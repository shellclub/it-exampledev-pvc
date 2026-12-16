<template>
  <!-- รายการ meter: ชื่อ · แถบ (ราง = สีอ่อนของสีเดียวกัน) · ตัวเลข ต่อแถว — จอแคบแถบจะลงไปอยู่ใต้ชื่อ -->
  <div class="viz-root">
    <div v-if="!items.length" class="text-body-2 text-medium-emphasis">
      ไม่มีข้อมูล
    </div>
    <v-tooltip v-for="item in items" :key="item.label" location="top">
      <template #activator="{ props: tip }">
        <div
          class="meter-row"
          v-bind="tip"
          tabindex="0"
          :aria-label="`${item.label}: ${item.display}`"
        >
          <div class="name">
            {{ item.label }}
            <span v-if="item.caption" class="caption">{{ item.caption }}</span>
          </div>
          <div
            class="track"
            role="meter"
            :aria-valuenow="item.value"
            aria-valuemin="0"
            aria-valuemax="100"
          >
            <div
              class="fill"
              :style="{ width: `${Math.min(100, item.value)}%` }"
            />
          </div>
          <div class="figure">{{ item.display }}</div>
        </div>
      </template>
      {{ item.tooltip || `${item.label}: ${item.display}` }}
    </v-tooltip>
  </div>
</template>

<script setup>
defineProps({
  // [{ label, value (0–100), display, caption?, tooltip? }]
  items: { type: Array, required: true },
});
</script>

<style scoped>
.viz-root {
  --viz-fill: #2a78d6;
  --viz-track: #cde2fb; /* สีอ่อนของ ramp เดียวกัน */
  --viz-ink: #0b0b0b;
  --viz-ink-secondary: #52514e;
}
.meter-row {
  display: grid;
  grid-template-columns: minmax(100px, 36%) 1fr 64px;
  align-items: center;
  gap: 12px;
  padding: 6px 0;
}
.name {
  font-size: 13px;
  color: var(--viz-ink-secondary);
}
.caption {
  display: block;
  font-size: 11px;
}
.track {
  height: 8px;
  border-radius: 4px;
  background: var(--viz-track);
  overflow: hidden;
}
.fill {
  height: 100%;
  border-radius: 4px;
  background: var(--viz-fill);
}
.figure {
  text-align: right;
  font-size: 13px;
  font-weight: 600;
  color: var(--viz-ink);
  font-variant-numeric: tabular-nums;
}
@media (max-width: 600px) {
  .meter-row {
    grid-template-columns: 1fr 64px;
  }
  .track {
    grid-column: 1 / -1;
    grid-row: 2;
  }
}
</style>
