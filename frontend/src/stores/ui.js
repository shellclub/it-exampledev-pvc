import { defineStore } from 'pinia';
import { reactive } from 'vue';

/** แจ้งเตือนแบบ snackbar ใช้ได้ทุกหน้า: ui.notify('บันทึกแล้ว') */
export const useUiStore = defineStore('ui', () => {
  const snackbar = reactive({ show: false, text: '', color: 'success' });

  function notify(text, color = 'success') {
    snackbar.text = text;
    snackbar.color = color;
    snackbar.show = true;
  }

  return { snackbar, notify };
});
