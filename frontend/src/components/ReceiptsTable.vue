<script setup>
import { Eye, Pencil, Trash2 } from 'lucide-vue-next';
import CategoryBadge from './CategoryBadge.vue';
import { formatINR, formatDate } from '../utils/format.js';

defineProps({ receipts: { type: Array, default: () => [] } });
defineEmits(['view', 'edit', 'delete']);
</script>

<template>
  <div class="overflow-x-auto">
    <table class="w-full min-w-[820px] text-left text-sm">
      <thead>
        <tr class="border-b border-line text-xs uppercase tracking-wide text-muted">
          <th class="px-4 py-3 font-semibold">#</th>
          <th class="px-4 py-3 font-semibold">Vendor</th>
          <th class="px-4 py-3 font-semibold">Date</th>
          <th class="px-4 py-3 font-semibold">GSTIN</th>
          <th class="px-4 py-3 font-semibold">Amount</th>
          <th class="px-4 py-3 font-semibold">Category</th>
          <th class="px-4 py-3 font-semibold">Confidence</th>
          <th class="px-4 py-3 text-right font-semibold">Actions</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="r in receipts" :key="r.receiptId" class="border-b border-line/60 transition hover:bg-lavender/25">
          <td class="px-4 py-3 font-medium text-muted">{{ r.receiptId }}</td>
          <td class="px-4 py-3 font-semibold">{{ r.vendor || '—' }}</td>
          <td class="px-4 py-3 text-muted">{{ formatDate(r.invoiceDate) }}</td>
          <td class="px-4 py-3 font-mono text-xs text-muted">{{ r.gstin || '—' }}</td>
          <td class="px-4 py-3 font-semibold">{{ formatINR(r.totalPaise) }}</td>
          <td class="px-4 py-3"><CategoryBadge :category="r.category || 'Other'" /></td>
          <td class="px-4 py-3">
            <span v-if="r.ocrConfidence !== null && r.ocrConfidence !== undefined" class="flex items-center gap-2">
              <span class="w-9 text-xs font-semibold">{{ Math.round(r.ocrConfidence) }}%</span>
              <span class="h-1.5 w-16 overflow-hidden rounded-full bg-lavender">
                <span class="block h-full rounded-full bg-primary" :style="{ width: `${Math.min(100, r.ocrConfidence)}%` }" />
              </span>
            </span>
            <span v-else class="text-muted">—</span>
          </td>
          <td class="px-4 py-3">
            <span class="flex justify-end gap-1">
              <button class="rounded-lg p-1.5 text-muted transition hover:bg-lavender hover:text-primaryDark" title="View" @click="$emit('view', r)"><Eye class="h-4.5 w-4.5 h-[18px] w-[18px]" /></button>
              <button class="rounded-lg p-1.5 text-muted transition hover:bg-lavender hover:text-primaryDark" title="Edit" @click="$emit('edit', r)"><Pencil class="h-[18px] w-[18px]" /></button>
              <button class="rounded-lg p-1.5 text-muted transition hover:bg-red-50 hover:text-danger" title="Delete" @click="$emit('delete', r)"><Trash2 class="h-[18px] w-[18px]" /></button>
            </span>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
