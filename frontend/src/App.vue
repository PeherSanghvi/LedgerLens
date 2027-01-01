<script setup>
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import AppLayout from './layouts/AppLayout.vue';
import ToastHost from './components/ToastHost.vue';

const route = useRoute();
const isPublic = computed(() => route.meta.public);
</script>

<template>
  <router-view v-if="isPublic" />
  <AppLayout v-else>
    <router-view />
  </AppLayout>
  <ToastHost />
</template>
