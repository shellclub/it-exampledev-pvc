import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vuetify from 'vite-plugin-vuetify'
import { fileURLToPath, URL } from 'node:url'

export default defineConfig({
  plugins: [
    vue(),
    // import component ของ Vuetify อัตโนมัติ (ไม่ต้อง import VBtn, VCard ... เอง)
    vuetify({ autoImport: true }),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  // ไม่ pre-bundle Vuetify: autoImport ทำให้ Vite เจอ component ใหม่ระหว่างใช้งาน แล้ว optimize + reload ซ้ำ ๆ
  // (หน้าเว็บรีเฟรชเอง และมี Vue warning จากโมดูลซ้อนกัน) — ตั้งค่าตาม template ของ create-vuetify
  optimizeDeps: {
    exclude: ['vuetify'],
  },
  server: {
    port: 5173,
    // dev: ส่ง /api และ /uploads ไปที่ backend
    proxy: {
      '/api': 'http://localhost:3000',
      '/uploads': 'http://localhost:3000',
    },
  },
  build: {
    outDir: 'dist',
  },
})
