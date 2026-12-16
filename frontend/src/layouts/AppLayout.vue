<template>
  <!-- จอใหญ่: เมนูค้างด้านซ้าย / จอมือถือ: เปิดจากปุ่ม ☰ -->
  <v-navigation-drawer
    v-model="drawer"
    :permanent="mdAndUp"
    :temporary="!mdAndUp"
    width="260"
  >
    <div class="pa-4 d-flex align-center ga-3">
      <v-avatar color="primary" size="40">
        <v-icon icon="mdi-clipboard-check-outline" />
      </v-avatar>
      <div>
        <div class="text-subtitle-1 font-weight-bold">ระบบประเมินบุคลากร</div>
        <div class="text-caption text-medium-emphasis">
          {{ roleInfo.label }}
        </div>
      </div>
    </div>
    <v-divider />

    <v-list nav density="comfortable" color="primary">
      <v-list-item
        v-for="item in menu"
        :key="item.to"
        :to="{ name: item.to }"
        :prepend-icon="item.icon"
        :title="item.title"
        exact
      />
    </v-list>
  </v-navigation-drawer>

  <v-app-bar flat border="b">
    <v-app-bar-nav-icon v-if="!mdAndUp" @click="drawer = !drawer" />
    <v-app-bar-title class="text-subtitle-1">{{
      route.meta.title
    }}</v-app-bar-title>

    <v-menu location="bottom end">
      <template #activator="{ props }">
        <v-btn v-bind="props" variant="text" class="text-none mr-2">
          <v-avatar :color="roleInfo.color" size="32" class="mr-2">
            <v-icon :icon="roleInfo.icon" size="20" />
          </v-avatar>
          <span class="d-none d-sm-inline">{{ auth.user?.fullName }}</span>
          <v-icon icon="mdi-chevron-down" end />
        </v-btn>
      </template>
      <v-list density="compact" min-width="220">
        <v-list-item
          :subtitle="auth.user?.email"
          :title="auth.user?.fullName"
        />
        <v-divider />
        <v-list-item
          :to="{ name: 'profile' }"
          prepend-icon="mdi-account-edit"
          title="ข้อมูลส่วนตัว"
        />
        <v-list-item
          :to="{ name: 'change-password' }"
          prepend-icon="mdi-lock-reset"
          title="เปลี่ยนรหัสผ่าน"
        />
        <v-list-item
          prepend-icon="mdi-logout"
          title="ออกจากระบบ"
          base-color="error"
          @click="logout"
        />
      </v-list>
    </v-menu>
  </v-app-bar>

  <v-main>
    <v-container fluid class="pa-4 pa-md-6">
      <router-view />
    </v-container>
  </v-main>
</template>

<script setup>
import { computed, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useDisplay } from 'vuetify';
import { useAuthStore } from '@/stores/auth';
import { ROLES } from '@/utils/labels';

const auth = useAuthStore();
const route = useRoute();
const router = useRouter();
const { mdAndUp } = useDisplay();
const drawer = ref(mdAndUp.value);

const roleInfo = computed(
  () => ROLES[auth.role] || { label: '', color: 'grey', icon: 'mdi-account' }
);

// เมนูตามบทบาท — เพิ่มรายการเมื่อทำหน้าใหม่ในเฟสถัดไป
const MENU = [
  {
    to: 'dashboard',
    title: 'ภาพรวม',
    icon: 'mdi-view-dashboard',
    roles: ['admin', 'evaluatee', 'evaluator'],
  },
  {
    to: 'admin-periods',
    title: 'รอบและตัวชี้วัด',
    icon: 'mdi-calendar-check',
    roles: ['admin'],
  },
  {
    to: 'admin-assignments',
    title: 'มอบหมายกรรมการ',
    icon: 'mdi-account-multiple-check',
    roles: ['admin'],
  },
  {
    to: 'admin-progress',
    title: 'ติดตามและรายงานผล',
    icon: 'mdi-chart-box-outline',
    roles: ['admin'],
  },
  {
    to: 'admin-summary',
    title: 'รายงานสรุปผล',
    icon: 'mdi-file-table',
    roles: ['admin'],
  },
  {
    to: 'admin-validation',
    title: 'ตรวจสอบข้อมูล',
    icon: 'mdi-shield-check',
    roles: ['admin'],
  },
  {
    to: 'admin-backup',
    title: 'สำรอง/กู้คืนข้อมูล',
    icon: 'mdi-database-sync',
    roles: ['admin'],
  },
  {
    to: 'admin-users',
    title: 'จัดการผู้ใช้งาน',
    icon: 'mdi-account-group',
    roles: ['admin'],
  },
  {
    to: 'my-evaluation',
    title: 'ประเมินตนเอง',
    icon: 'mdi-clipboard-account',
    roles: ['evaluatee'],
  },
  {
    to: 'my-report',
    title: 'รายงานของฉัน',
    icon: 'mdi-file-chart',
    roles: ['evaluatee'],
  },
  {
    to: 'evaluator-assignments',
    title: 'ประเมินผู้รับการประเมิน',
    icon: 'mdi-clipboard-check-multiple',
    roles: ['evaluator'],
  },
  {
    to: 'profile',
    title: 'ข้อมูลส่วนตัว',
    icon: 'mdi-account-circle',
    roles: ['admin', 'evaluatee', 'evaluator'],
  },
];
const menu = computed(() => MENU.filter(m => m.roles.includes(auth.role)));

function logout() {
  auth.logout();
  router.push({ name: 'login' });
}
</script>
