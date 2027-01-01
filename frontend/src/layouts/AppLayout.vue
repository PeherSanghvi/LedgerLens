<script setup>
import { ref } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import {
  LayoutDashboard, UploadCloud, ReceiptText, BarChart3, Shapes, Settings,
  LogOut, Menu, X, FlaskConical,
} from 'lucide-vue-next';
import Logo from '../components/Logo.vue';
import { authState, logout } from '../services/auth.js';
import { config } from '../services/config.js';
import { initials } from '../utils/format.js';

const router = useRouter();
const route = useRoute();
const mobileOpen = ref(false);

const nav = [
  { name: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, to: '/dashboard' },
  { name: 'upload', label: 'Upload Receipt', icon: UploadCloud, to: '/upload' },
  { name: 'receipts', label: 'Receipts', icon: ReceiptText, to: '/receipts' },
  { name: 'reports', label: 'Reports', icon: BarChart3, to: '/reports' },
  { name: 'categories', label: 'Categories', icon: Shapes, to: '/categories' },
  { name: 'settings', label: 'Settings', icon: Settings, to: '/settings' },
];

function isActive(item) {
  if (item.name === 'receipts' && route.name === 'review') return true;
  return route.name === item.name;
}
function signOut() {
  logout();
  if (config.demoMode) router.push('/login');
}
</script>

<template>
  <div class="flex min-h-screen">
    <!-- Mobile top bar -->
    <div class="fixed inset-x-0 top-0 z-40 flex items-center justify-between border-b border-line bg-sidebar px-4 py-3 lg:hidden">
      <Logo />
      <button class="rounded-lg p-2 hover:bg-lavender" aria-label="Toggle menu" @click="mobileOpen = !mobileOpen">
        <X v-if="mobileOpen" class="h-6 w-6" /><Menu v-else class="h-6 w-6" />
      </button>
    </div>

    <!-- Sidebar -->
    <aside
      class="fixed inset-y-0 left-0 z-30 flex w-64 flex-col border-r border-line bg-sidebar px-4 py-6 transition-transform lg:translate-x-0"
      :class="mobileOpen ? 'translate-x-0' : '-translate-x-full'"
    >
      <div class="px-2"><Logo /></div>

      <div
        v-if="config.demoMode"
        class="mt-5 flex items-center gap-2 rounded-xl border border-dashed border-secondary bg-white/70 px-3 py-2 text-xs font-semibold text-primaryDark"
      >
        <FlaskConical class="h-4 w-4 shrink-0" />
        Demo mode — local sample data
      </div>

      <nav class="mt-6 flex flex-col gap-1" aria-label="Main">
        <router-link
          v-for="item in nav" :key="item.name" :to="item.to"
          class="nav-item" :class="{ 'nav-item-active': isActive(item) }"
          @click="mobileOpen = false"
        >
          <component :is="item.icon" class="h-5 w-5 shrink-0" />
          {{ item.label }}
        </router-link>
      </nav>

      <div class="mt-auto border-t border-line pt-4">
        <div class="flex items-center gap-3 px-2">
          <span class="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-lavender text-sm font-bold text-primaryDark">
            {{ initials(authState.user?.name, authState.user?.email) }}
          </span>
          <span class="min-w-0 leading-tight">
            <span class="block truncate text-sm font-semibold">{{ authState.user?.name }}</span>
            <span class="block truncate text-xs text-muted">{{ authState.user?.email }}</span>
          </span>
        </div>
        <button class="nav-item mt-3 w-full text-left" @click="signOut">
          <LogOut class="h-5 w-5 shrink-0" /> Sign out
        </button>
      </div>
    </aside>
    <div v-if="mobileOpen" class="fixed inset-0 z-20 bg-ink/30 lg:hidden" @click="mobileOpen = false" />

    <main class="min-w-0 flex-1 px-4 pb-10 pt-20 sm:px-6 lg:ml-64 lg:px-8 lg:pt-8">
      <slot />
    </main>
  </div>
</template>
