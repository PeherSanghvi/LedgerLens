<script setup>
import { computed } from 'vue';
import { CATEGORY_META } from './categoryMeta.js';

const props = defineProps({ category: { type: String, default: 'Other' } });
const meta = computed(() => CATEGORY_META[props.category] || CATEGORY_META.Other);
</script>

<template>
  <span
    class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold"
    :style="{ backgroundColor: meta.bg, color: meta.color }"
  >
    <component :is="meta.icon" class="h-3.5 w-3.5" />
    {{ category }}
  </span>
</template>
