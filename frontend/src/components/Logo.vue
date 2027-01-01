<script setup>
defineProps({ compact: { type: Boolean, default: false } });
</script>

<template>
  <div class="flex items-center gap-2.5">
    <span class="relative grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-lavender text-primary">
      <svg viewBox="0 0 24 24" class="h-6 w-6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
        <path d="M7 3h7l4 4v14a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z" />
        <path d="M14 3v4h4" />
        <path d="M9.5 12h5M9.5 15.5h5M9.5 19h3" />
      </svg>
      <span class="absolute -left-1 -top-1 h-2.5 w-2.5 rounded-tl-md border-l-2 border-t-2 border-primary" />
      <span class="absolute -bottom-1 -right-1 h-2.5 w-2.5 rounded-br-md border-b-2 border-r-2 border-primary" />
    </span>
    <span v-if="!compact" class="leading-tight">
      <span class="block text-[17px] font-extrabold tracking-tight">Ledger<span class="text-primary">Lens</span></span>
      <span class="block text-[11px] font-medium text-muted">Receipt &amp; Invoice Scanner</span>
    </span>
  </div>
</template>
