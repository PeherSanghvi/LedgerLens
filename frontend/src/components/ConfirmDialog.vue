<script setup>
defineProps({
  open: Boolean,
  title: { type: String, default: 'Are you sure?' },
  message: { type: String, default: '' },
  confirmLabel: { type: String, default: 'Confirm' },
});
defineEmits(['confirm', 'cancel']);
</script>

<template>
  <div v-if="open" class="fixed inset-0 z-50 grid place-items-center bg-ink/40 p-4" role="dialog" aria-modal="true">
    <div class="card fade-up w-full max-w-sm p-6">
      <h3 class="text-base font-bold">{{ title }}</h3>
      <p class="mt-2 text-sm text-muted">{{ message }}</p>
      <div class="mt-5 flex justify-end gap-2">
        <button class="btn-secondary" @click="$emit('cancel')">Cancel</button>
        <button class="btn-primary !bg-danger hover:!bg-red-500" @click="$emit('confirm')">{{ confirmLabel }}</button>
      </div>
    </div>
  </div>
</template>
