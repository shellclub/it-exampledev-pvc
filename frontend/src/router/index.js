import { createRouter, createWebHistory } from 'vue-router';
import { useAuthStore } from '@/stores/auth';

/**
 * meta:
 *   guest: true          → เฉพาะยังไม่ login (หน้า login)
 *   roles: ['admin']     → จำกัดบทบาท (ไม่ระบุ = ทุกบทบาทที่ login แล้ว)
 *   title                → ชื่อแท็บเบราว์เซอร์
 */
const routes = [
  {
    path: '/login',
    name: 'login',
    component: () => import('@/views/LoginView.vue'),
    meta: { guest: true, title: 'เข้าสู่ระบบ' },
  },
  {
    path: '/change-password',
    name: 'change-password',
    component: () => import('@/views/ChangePasswordView.vue'),
    meta: { title: 'เปลี่ยนรหัสผ่าน' },
  },
  {
    path: '/',
    component: () => import('@/layouts/AppLayout.vue'),
    children: [
      {
        path: '',
        name: 'dashboard',
        component: () => import('@/views/DashboardView.vue'),
        meta: { title: 'ภาพรวม' },
      },
      {
        path: 'profile',
        name: 'profile',
        component: () => import('@/views/ProfileView.vue'),
        meta: { title: 'ข้อมูลส่วนตัว' },
      },
      {
        path: 'admin/users',
        name: 'admin-users',
        component: () => import('@/views/admin/UsersView.vue'),
        meta: { title: 'จัดการผู้ใช้งาน', roles: ['admin'] },
      },
      {
        path: 'admin/periods',
        name: 'admin-periods',
        component: () => import('@/views/admin/PeriodsView.vue'),
        meta: { title: 'รอบการประเมิน', roles: ['admin'] },
      },
      {
        path: 'admin/periods/:id',
        name: 'admin-period-detail',
        component: () => import('@/views/admin/PeriodDetailView.vue'),
        meta: { title: 'หัวข้อและตัวชี้วัด', roles: ['admin'] },
      },
      {
        path: 'admin/assignments',
        name: 'admin-assignments',
        component: () => import('@/views/admin/AssignmentsView.vue'),
        meta: { title: 'มอบหมายกรรมการ', roles: ['admin'] },
      },
      {
        path: 'admin/progress',
        name: 'admin-progress',
        component: () => import('@/views/admin/ProgressView.vue'),
        meta: { title: 'ติดตามการประเมิน', roles: ['admin'] },
      },
      {
        path: 'admin/reports/evaluatees/:id',
        name: 'admin-evaluatee-report',
        component: () => import('@/views/ReportView.vue'),
        meta: { title: 'รายงานผลการประเมินรายบุคคล', roles: ['admin'] },
      },
      {
        path: 'admin/reports/summary',
        name: 'admin-summary',
        component: () => import('@/views/admin/SummaryReportView.vue'),
        meta: { title: 'รายงานสรุปผลการประเมิน', roles: ['admin'] },
      },
      {
        path: 'admin/validation',
        name: 'admin-validation',
        component: () => import('@/views/admin/ValidationView.vue'),
        meta: { title: 'ตรวจสอบความถูกต้องของข้อมูล', roles: ['admin'] },
      },
      {
        path: 'admin/backup',
        name: 'admin-backup',
        component: () => import('@/views/admin/BackupView.vue'),
        meta: { title: 'สำรองและกู้คืนข้อมูล', roles: ['admin'] },
      },
      // ───── ผู้รับการประเมิน ─────
      {
        path: 'my-evaluation',
        name: 'my-evaluation',
        component: () => import('@/views/evaluatee/MyEvaluationView.vue'),
        meta: { title: 'ประเมินตนเอง', roles: ['evaluatee'] },
      },
      {
        path: 'my-report',
        name: 'my-report',
        component: () => import('@/views/ReportView.vue'),
        meta: { title: 'รายงานผลการประเมินของฉัน', roles: ['evaluatee'] },
      },
      // ───── กรรมการ ─────
      {
        path: 'evaluator',
        name: 'evaluator-assignments',
        component: () => import('@/views/evaluator/MyAssignmentsView.vue'),
        meta: { title: 'รายชื่อผู้รับการประเมิน', roles: ['evaluator'] },
      },
      {
        path: 'evaluator/assignments/:id',
        name: 'evaluator-evaluate',
        component: () => import('@/views/evaluator/EvaluateView.vue'),
        meta: { title: 'ประเมินผู้รับการประเมิน', roles: ['evaluator'] },
      },
    ],
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'not-found',
    component: () => import('@/views/NotFoundView.vue'),
    meta: { public: true, title: 'ไม่พบหน้า' },
  },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
});

router.beforeEach(to => {
  const auth = useAuthStore();
  document.title = `${to.meta.title || ''} | ระบบประเมินบุคลากร`;

  if (to.meta.public) return true;
  if (to.meta.guest) return auth.isLoggedIn ? { name: 'dashboard' } : true;

  if (!auth.isLoggedIn) {
    auth.logout();
    return { name: 'login', query: { redirect: to.fullPath } };
  }
  // บังคับเปลี่ยนรหัสผ่านเมื่อเข้าใช้งานครั้งแรก
  if (auth.mustChangePassword && to.name !== 'change-password') {
    return { name: 'change-password' };
  }
  if (to.meta.roles && !to.meta.roles.includes(auth.role)) {
    return { name: 'dashboard' };
  }
  return true;
});

export default router;
