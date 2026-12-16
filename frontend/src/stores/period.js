import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import api from '@/services/api';
import { storage } from '@/utils/storage';

/** รายการรอบการประเมิน + รอบที่เลือกอยู่ (จำค่าไว้ข้ามหน้า) */
export const usePeriodStore = defineStore('period', () => {
  const periods = ref([]);
  const selectedId = ref(storage.get('periodId'));
  const loading = ref(false);

  const selected = computed(
    () => periods.value.find(p => p.id === selectedId.value) || null
  );
  const options = computed(() =>
    periods.value.map(p => ({ value: p.id, title: p.name, status: p.status }))
  );

  async function load() {
    loading.value = true;
    try {
      const { data } = await api.get('/periods');
      periods.value = data.data;
      // ถ้ารอบที่จำไว้ไม่มีแล้ว → เลือกรอบที่เปิดอยู่ หรือรอบล่าสุด
      if (!periods.value.some(p => p.id === selectedId.value)) {
        const open = periods.value.find(p => p.status === 'open');
        select((open || periods.value[0])?.id ?? null);
      }
    } finally {
      loading.value = false;
    }
  }

  function select(id) {
    selectedId.value = id;
    storage.set('periodId', id);
  }

  return { periods, selectedId, selected, options, loading, load, select };
});
