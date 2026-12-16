import { createApp } from 'vue';
import { createPinia } from 'pinia';
import { createRouter, createWebHistory } from 'vue-router';
import App from './App.vue';
import vuetify from './plugins/vuetify';
import { useAuth } from './stores/auth';
import { HOME } from './api';

// โหลดหน้าเมื่อเปิดใช้ (lazy) — v('admin/Users') → ./views/admin/Users.vue
const views = import.meta.glob('./views/**/*.vue');
const v = (p) => views[`./views/${p}.vue`];
// meta.roles = บทบาทที่เข้าได้ (ไม่ระบุ = ทุกบทบาทที่ล็อกอินแล้ว)
const routes = [
  { path: '/login', component: v('Login'), meta: { public: true } },
  { path: '/change-password', component: v('ChangePassword') },
  { path: '/profile', component: v('Profile') },
  { path: '/admin', component: v('admin/Dashboard'), meta: { roles: ['admin'] } },
  { path: '/admin/users', component: v('admin/Users'), meta: { roles: ['admin'] } },
  { path: '/admin/periods', component: v('admin/Periods'), meta: { roles: ['admin'] } },
  { path: '/admin/assignments', component: v('admin/Assignments'), meta: { roles: ['admin'] } },
  { path: '/admin/progress', component: v('admin/Progress'), meta: { roles: ['admin'] } },
  { path: '/admin/reports/:id', component: v('Report'), meta: { roles: ['admin'] } },
  { path: '/admin/backup', component: v('admin/Backup'), meta: { roles: ['admin'] } },
  { path: '/me', component: v('evaluatee/MyEvaluation'), meta: { roles: ['evaluatee'] } },
  { path: '/me/report', component: v('Report'), meta: { roles: ['evaluatee'] } },
  { path: '/evaluator', component: v('evaluator/List'), meta: { roles: ['evaluator'] } },
  { path: '/evaluator/:id', component: v('evaluator/Evaluate'), meta: { roles: ['evaluator'] } },
  { path: '/:any(.*)*', redirect: '/' },
];

const router = createRouter({ history: createWebHistory(), routes });

router.beforeEach((to) => {
  const auth = useAuth();
  if (to.meta.public) return auth.loggedIn && to.path === '/login' ? HOME[auth.user.role] : true;
  if (!auth.loggedIn) return '/login';
  if (auth.user.mustChangePassword && to.path !== '/change-password') return '/change-password';
  if (to.path === '/' || (to.meta.roles && !to.meta.roles.includes(auth.user.role))) return HOME[auth.user.role];
});

createApp(App).use(createPinia()).use(router).use(vuetify).mount('#app');
