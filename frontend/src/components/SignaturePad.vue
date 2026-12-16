<template>
  <!-- ช่องเซ็นชื่อด้วยเมาส์/นิ้ว — ใช้ <canvas> ล้วน ไม่ต้องติดตั้ง library -->
  <div>
    <div ref="wrap" class="pad-wrap" :class="{ disabled }">
      <canvas
        ref="canvas"
        @pointerdown="start"
        @pointermove="move"
        @pointerup="end"
        @pointerleave="end"
        @pointercancel="end"
      />
      <div v-if="isEmpty" class="placeholder text-medium-emphasis">
        เซ็นชื่อในกรอบนี้
      </div>
    </div>
    <div class="d-flex ga-2 mt-2">
      <v-btn
        size="small"
        variant="text"
        prepend-icon="mdi-eraser"
        :disabled="disabled || isEmpty"
        @click="clear"
        >ล้าง</v-btn
      >
    </div>
  </div>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue';

defineProps({ disabled: Boolean });
const emit = defineEmits(['change']);

const wrap = ref(null);
const canvas = ref(null);
const isEmpty = ref(true);
let ctx;
let drawing = false;

function resize() {
  // ปรับความละเอียดตามจอ (devicePixelRatio) ให้เส้นคมชัด
  const ratio = window.devicePixelRatio || 1;
  const width = wrap.value.clientWidth;
  const height = 180;
  canvas.value.width = width * ratio;
  canvas.value.height = height * ratio;
  canvas.value.style.width = `${width}px`;
  canvas.value.style.height = `${height}px`;
  ctx = canvas.value.getContext('2d');
  ctx.scale(ratio, ratio);
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#1a237e';
  isEmpty.value = true;
}

function point(e) {
  const rect = canvas.value.getBoundingClientRect();
  return { x: e.clientX - rect.left, y: e.clientY - rect.top };
}

function start(e) {
  if (canvas.value.closest('.disabled')) return;
  drawing = true;
  canvas.value.setPointerCapture(e.pointerId);
  const p = point(e);
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
}

function move(e) {
  if (!drawing) return;
  const p = point(e);
  ctx.lineTo(p.x, p.y);
  ctx.stroke();
  if (isEmpty.value) {
    isEmpty.value = false;
    emit('change', false);
  }
}

function end() {
  drawing = false;
}

function clear() {
  ctx.clearRect(0, 0, canvas.value.width, canvas.value.height);
  isEmpty.value = true;
  emit('change', true);
}

/** แปลงลายเซ็นเป็นไฟล์ PNG สำหรับอัปโหลด */
function toBlob() {
  return new Promise(resolve => canvas.value.toBlob(resolve, 'image/png'));
}

onMounted(() => {
  resize();
  window.addEventListener('resize', resize);
});
onBeforeUnmount(() => window.removeEventListener('resize', resize));

defineExpose({ clear, toBlob, isEmpty });
</script>

<style scoped>
.pad-wrap {
  position: relative;
  border: 2px dashed rgba(0, 0, 0, 0.25);
  border-radius: 8px;
  background: #fff;
  touch-action: none; /* กันหน้าเลื่อนขณะเซ็นบนมือถือ */
}
.pad-wrap.disabled {
  opacity: 0.5;
  pointer-events: none;
}
canvas {
  display: block;
  cursor: crosshair;
}
.placeholder {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  pointer-events: none;
}
</style>
