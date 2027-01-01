<script setup>
import { onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { Loader2 } from 'lucide-vue-next';
import { handleAuthCallback } from '../services/auth.js';

const route = useRoute();
const router = useRouter();
const error = ref('');

onMounted(async () => {
  try {
    await handleAuthCallback(route.query.code, route.query.state);
    router.replace('/dashboard');
  } catch (e) {
    error.value = e.message;
  }
});
</script>

<template>
  <div class="grid min-h-screen place-items-center bg-appbg px-6">
    <div class="card max-w-sm p-8 text-center">
      <Loader2 v-if="!error" class="mx-auto h-8 w-8 animate-spin text-primary" />
      <p v-if="!error" class="mt-3 text-sm font-medium text-muted">Completing sign-in…</p>
      <template v-else>
        <p class="text-sm font-semibold text-danger">{{ error }}</p>
        <router-link to="/login" class="btn-primary mt-5">Back to sign in</router-link>
      </template>
    </div>
  </div>
</template>
