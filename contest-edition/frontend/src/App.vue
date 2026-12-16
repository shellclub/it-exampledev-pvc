<template>
  <v-app>
    <template v-if="showLayout">
      <v-navigation-drawer permanent width="250" color="grey-lighten-4">
        <v-list-item class="py-4" :title="auth.user.fullName" :subtitle="ROLES[auth.user.role]" prepend-icon="mdi-account-circle" />
        <v-divider />
        <v-list nav density="comfortable" color="primary">
          <v-list-item v-for="m in menu" :key="m.to" :to="m.to" :prepend-icon="m.icon" :title="m.title" :exact="m.exact" />
        </v-list>
      </v-navigation-drawer>
      <v-app-bar color="primary" density="comfortable" flat>
        <v-app-bar-title>ระบบประเมินบุคลากร</v-app-bar-title>
        <v-btn to="/profile" prepend-icon="mdi-account-edit">โปรไฟล์</v-btn>
        <v-btn prepend-icon="mdi-logout" @click="logout">ออกจากระบบ</v-btn>
      </v-app-bar>
    </template>
    <v-main :class="{ 'bg-grey-lighten-5': showLayout }">
      <router-view />
    </v-main>
    <v-snackbar v-model="toast.show" :color="toast.color" location="top right" timeout="3500">{{ toast.text }}</v-snackbar>
  </v-app>
</template>

<script setup>
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useAuth } from '@/stores/auth';
import { toast, ROLES } from '@/api';

const auth = useAuth();
const route = useRoute();
const router = useRouter();
const showLayout = computed(() => auth.user && !route.meta.public && route.path !== '/change-password');

const MENUS = {
  admin: [
    { to: '/admin', icon: 'mdi-view-dashboard', title: 'Dashboard', exact: true },
    { to: '/admin/users', icon: 'mdi-account-group', title: 'จัดการผู้ใช้' },
    { to: '/admin/periods', icon: 'mdi-format-list-checks', title: 'รอบ / ตัวชี้วัด' },
    { to: '/admin/assignments', icon: 'mdi-account-tie', title: 'มอบหมายกรรมการ' },
    { to: '/admin/progress', icon: 'mdi-chart-box', title: 'ติดตาม / รายงาน' },
    { to: '/admin/backup', icon: 'mdi-database-export', title: 'สำรอง / กู้คืน' },
  ],
  evaluatee: [
    { to: '/me', icon: 'mdi-clipboard-edit', title: 'ประเมินตนเอง', exact: true },
    { to: '/me/report', icon: 'mdi-file-chart', title: 'ผลการประเมิน' },
  ],
  evaluator: [{ to: '/evaluator', icon: 'mdi-clipboard-check', title: 'รายการที่ต้องประเมิน' }],
};
const menu = computed(() => MENUS[auth.user?.role] || []);

function logout() {
  auth.logout();
  router.push('/login');
}
</script>

<style>
/* พิมพ์รายงาน: ซ่อนเมนูและปุ่ม */
@media print {
  .v-navigation-drawer, .v-app-bar, .no-print { display: none !important; }
  .v-main { padding: 0 !important; }
}
</style>
