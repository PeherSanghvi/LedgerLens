<script setup>
import { CheckCircle2, AlertTriangle } from 'lucide-vue-next';
import { toasts } from '../composables/useToast.js';
</script>

<template>
  <div class="fixed bottom-5 right-5 z-50 flex flex-col gap-2" aria-live="polite">
    <div
      v-for="t in toasts" :key="t.id"
      class="fade-up flex items-center gap-2.5 rounded-xl border border-line bg-white px-4 py-3 text-sm font-medium shadow-pop"
    >
      <CheckCircle2 v-if="t.type === 'success'" class="h-5 w-5 text-success" />
      <AlertTriangle v-else class="h-5 w-5 text-warn" />
      {{ t.message }}
    </div>
  </div>
</template>
