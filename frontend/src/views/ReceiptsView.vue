<script setup>
import { ref, computed, onMounted, watch } from 'vue';
import { useRouter } from 'vue-router';
import { Search, UploadCloud, ReceiptText } from 'lucide-vue-next';
import MonthSelect from '../components/MonthSelect.vue';
import ReceiptsTable from '../components/ReceiptsTable.vue';
import ConfirmDialog from '../components/ConfirmDialog.vue';
import { receiptsService } from '../services/receipts.js';
import { currentMonth } from '../utils/format.js';
import { CATEGORIES } from '../utils/validation.js';
import { toast } from '../composables/useToast.js';

const router = useRouter();
const month = ref(currentMonth());
const allMonths = ref(false);
const receipts = ref([]);
const loading = ref(true);
const search = ref('');
const category = ref('All');
const toDelete = ref(null);

const filtered = computed(() => receipts.value.filter((r) => {
  if (category.value !== 'All' && r.category !== category.value) return false;
  const q = search.value.trim().toLowerCase();
  return !q || (r.vendor || '').toLowerCase().includes(q)
    || (r.gstin || '').toLowerCase().includes(q);
}));

async function load() {
  loading.value = true;
  try { receipts.value = await receiptsService.listReceipts(allMonths.value ? null : month.value); }
  catch (e) { toast(e.message, 'error'); } finally { loading.value = false; }
}
onMounted(load);
watch([month, allMonths], load);

async function confirmDelete() {
  try {
    await receiptsService.deleteReceipt(toDelete.value.receiptId);
    toast('Receipt deleted.');
    toDelete.value = null;
    await load();
  } catch (e) { toast(e.message, 'error'); }
}
</script>

<template>
  <div class="fade-up mx-auto max-w-7xl">
    <header class="flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 class="text-[28px] font-extrabold tracking-tight">Receipts</h1>
        <p class="mt-0.5 text-sm text-muted">Search, filter, review and manage all your receipts.</p>
      </div>
      <router-link to="/upload" class="btn-primary"><UploadCloud class="h-4 w-4" /> Upload Receipt</router-link>
    </header>

    <div class="mt-6 flex flex-wrap items-center gap-2.5">
      <MonthSelect v-model="month" />
      <label class="flex cursor-pointer items-center gap-2 text-sm font-medium text-muted">
        <input v-model="allMonths" type="checkbox" class="h-4 w-4 rounded accent-[#7665BD]" /> All months
      </label>
      <label class="relative">
        <Search class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
        <input v-model="search" class="input w-60 py-2" style="padding-left:2.4rem" placeholder="Search vendor or GSTIN…" aria-label="Search receipts" />
      </label>
      <div class="flex flex-wrap gap-1.5">
        <button
          v-for="cat in ['All', ...CATEGORIES]" :key="cat"
          class="rounded-full px-3.5 py-1.5 text-xs font-bold transition"
          :class="category === cat ? 'bg-primary text-white' : 'bg-white text-muted border border-line hover:border-secondary'"
          @click="category = cat"
        >{{ cat }}</button>
      </div>
    </div>

    <section class="card mt-4">
      <div v-if="loading" class="space-y-3 p-5"><div v-for="i in 5" :key="i" class="skeleton h-12" /></div>
      <ReceiptsTable
        v-else-if="filtered.length" :receipts="filtered"
        @view="(r) => router.push(`/review/${r.receiptId}`)"
        @edit="(r) => router.push(`/review/${r.receiptId}`)"
        @delete="(r) => (toDelete = r)"
      />
      <div v-else class="px-5 py-14 text-center">
        <ReceiptText class="mx-auto h-12 w-12 text-secondary" />
        <p class="mt-3 font-semibold">No receipts found</p>
        <p class="mt-1 text-sm text-muted">Try another month or filter, or upload a new receipt.</p>
        <router-link to="/upload" class="btn-primary mt-5"><UploadCloud class="h-4 w-4" /> Upload Receipt</router-link>
      </div>
    </section>

    <ConfirmDialog
      :open="Boolean(toDelete)" title="Delete receipt?"
      :message="`${toDelete?.vendor || 'This receipt'} (${toDelete?.receiptId}) will be permanently deleted.`"
      confirm-label="Delete" @cancel="toDelete = null" @confirm="confirmDelete"
    />
  </div>
</template>
