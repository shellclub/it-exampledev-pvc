import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import vuetify from 'vite-plugin-vuetify';
import { fileURLToPath, URL } from 'node:url';

// back-end ที่ dev server ส่งต่อให้ (เปลี่ยนได้ด้วย API_TARGET=http://...)
const target = process.env.API_TARGET || 'http://localhost:3000';

export default defineConfig({
  plugins: [vue(), vuetify({ autoImport: true })],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  optimizeDeps: { exclude: ['vuetify'] },
  server: { port: 5173, proxy: { '/api': target, '/uploads': target } },
});
