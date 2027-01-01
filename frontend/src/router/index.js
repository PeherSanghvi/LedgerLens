import { createRouter, createWebHistory } from 'vue-router';
import { authState } from '../services/auth.js';

const routes = [
  { path: '/', redirect: '/dashboard' },
  { path: '/login', name: 'login', component: () => import('../views/LoginView.vue'), meta: { public: true } },
  { path: '/auth/callback', name: 'auth-callback', component: () => import('../views/AuthCallbackView.vue'), meta: { public: true } },
  { path: '/dashboard', name: 'dashboard', component: () => import('../views/DashboardView.vue') },
  { path: '/upload', name: 'upload', component: () => import('../views/UploadView.vue') },
  { path: '/review/:receiptId', name: 'review', component: () => import('../views/ReviewView.vue') },
  { path: '/receipts', name: 'receipts', component: () => import('../views/ReceiptsView.vue') },
  { path: '/reports', name: 'reports', component: () => import('../views/ReportsView.vue') },
  { path: '/categories', name: 'categories', component: () => import('../views/CategoriesView.vue') },
  { path: '/settings', name: 'settings', component: () => import('../views/SettingsView.vue') },
  { path: '/:pathMatch(.*)*', redirect: '/dashboard' },
];

const router = createRouter({ history: createWebHistory(), routes });

router.beforeEach((to) => {
  if (!to.meta.public && !authState.isAuthenticated) return { name: 'login' };
  if (to.name === 'login' && authState.isAuthenticated) return { name: 'dashboard' };
  return true;
});

export default router;
