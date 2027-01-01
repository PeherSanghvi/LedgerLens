<script setup>
import { CalendarDays } from 'lucide-vue-next';
import { recentMonths, monthLabel } from '../utils/format.js';

defineProps({ modelValue: { type: String, required: true } });
defineEmits(['update:modelValue']);
const months = recentMonths(12);
</script>

<template>
  <label class="relative inline-flex items-center">
    <CalendarDays class="pointer-events-none absolute left-3 h-4 w-4 text-muted" />
    <select
      :value="modelValue"
      class="input w-auto cursor-pointer appearance-none py-2 font-semibold" style="padding-left:2.4rem;padding-right:2rem"
      aria-label="Select month"
      @change="$emit('update:modelValue', $event.target.value)"
    >
      <option v-for="m in months" :key="m" :value="m">{{ monthLabel(m) }}</option>
    </select>
    <span class="pointer-events-none absolute right-3 text-xs text-muted">▾</span>
  </label>
</template>
