import { createApp } from 'vue';
import { createPinia } from 'pinia';
import { createRouter, createWebHistory } from 'vue-router';
import App from './App.vue';
import vuetify from './plugins/vuetify';

// Template ตั้งต้น — ยังไม่มี route ใด ๆ เพิ่ม route และหน้าจอเอง
const router = createRouter({ history: createWebHistory(), routes: [] });

createApp(App).use(createPinia()).use(router).use(vuetify).mount('#app');
