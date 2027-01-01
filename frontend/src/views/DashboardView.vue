<script setup>
import { ref, computed, onMounted, watch } from 'vue';
import { useRouter } from 'vue-router';
import {
  Wallet, Download, UploadCloud, BarChart3, PieChart, ReceiptText, TrendingUp, TrendingDown, Search,
} from 'lucide-vue-next';
import MonthSelect from '../components/MonthSelect.vue';
import TrendChart from '../components/TrendChart.vue';
import CategoryChart from '../components/CategoryChart.vue';
import ReceiptsTable from '../components/ReceiptsTable.vue';
import ConfirmDialog from '../components/ConfirmDialog.vue';
import { CATEGORY_META } from '../components/categoryMeta.js';
import { receiptsService, downloadCsv } from '../services/receipts.js';
import { currentMonth, monthLabel, formatINR } from '../utils/format.js';
import { toast } from '../composables/useToast.js';

const router = useRouter();
const month = ref(currentMonth());
const report = ref(null);
const receipts = ref([]);
const loading = ref(true);
const error = ref('');
const trendMode = ref('amount');
const search = ref('');
const toDelete = ref(null);

const filteredReceipts = computed(() => {
  const q = search.value.trim().toLowerCase();
  const confirmed = receipts.value.filter((r) => r.status === 'confirmed');
  if (!q) return confirmed.slice(0, 8);
  return confirmed.filter((r) => (r.vendor || '').toLowerCase().includes(q)).slice(0, 8);
});

async function load() {
  loading.value = true; error.value = '';
  try {
    [report.value, receipts.value] = await Promise.all([
      receiptsService.monthlyReport(month.value),
      receiptsService.listReceipts(month.value),
    ]);
  } catch (e) { error.value = e.message; } finally { loading.value = false; }
}
onMounted(load);
watch(month, load);

async function exportCsv() {
  try {
    downloadCsv(await receiptsService.exportCsv(month.value), month.value);
    toast(`CSV exported for ${monthLabel(month.value)}.`);
  } catch (e) { toast(e.message, 'error'); }
}
async function confirmDelete() {
  try {
    await receiptsService.deleteReceipt(toDelete.value.receiptId);
    toast('Receipt deleted. Dashboard updated.');
    toDelete.value = null;
    await load();
  } catch (e) { toast(e.message, 'error'); }
}
</script>

<template>
  <div class="fade-up mx-auto max-w-7xl">
    <header class="flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 class="text-[28px] font-extrabold tracking-tight">Dashboard</h1>
        <p class="mt-0.5 text-sm text-muted">Track your expenses, analyze spending and export reports.</p>
      </div>
      <div class="flex flex-wrap items-center gap-2.5">
        <label class="relative hidden md:block">
          <Search class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input v-model="search" class="input w-56 py-2" style="padding-left:2.4rem" placeholder="Search receipts, vendors…" aria-label="Search receipts" />
        </label>
        <router-link to="/upload" class="btn-secondary"><UploadCloud class="h-4 w-4" /> Upload</router-link>
        <button class="btn-primary" @click="exportCsv"><Download class="h-4 w-4" /> Export CSV</button>
      </div>
    </header>

    <div class="mt-5"><MonthSelect v-model="month" /></div>

    <p v-if="error" class="mt-5 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-danger">{{ error }}</p>

    <div v-if="loading" class="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-6">
      <div v-for="i in 6" :key="i" class="skeleton h-28" />
    </div>

    <template v-else-if="report">
      <!-- Stat cards -->
      <section class="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-6" aria-label="Monthly totals">
        <article class="rounded-card bg-gradient-to-br from-primary to-primaryDark p-5 text-white shadow-card sm:col-span-2 xl:col-span-1">
          <p class="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-white/80">
            <Wallet class="h-4 w-4" /> Total Spent
          </p>
          <p class="mt-2 text-[26px] font-extrabold leading-none" data-testid="total-spent">
            {{ formatINR(report.totalPaise, { decimals: false }) }}
          </p>
          <p class="mt-2.5 flex items-center gap-1 text-xs font-medium text-white/85">
            <template v-if="report.changePercent !== null">
              <TrendingUp v-if="report.changePercent >= 0" class="h-3.5 w-3.5" />
              <TrendingDown v-else class="h-3.5 w-3.5" />
              {{ report.changePercent >= 0 ? '+' : '' }}{{ report.changePercent }}% vs previous month
            </template>
            <template v-else>{{ report.receiptCount }} confirmed receipts</template>
          </p>
        </article>

        <article
          v-for="c in report.byCategory" :key="c.category"
          class="card p-5" :style="{ backgroundColor: CATEGORY_META[c.category].bg }"
        >
          <p class="flex items-center gap-2 text-xs font-bold uppercase tracking-wide" :style="{ color: CATEGORY_META[c.category].color }">
            <component :is="CATEGORY_META[c.category].icon" class="h-4 w-4" /> {{ c.category }}
          </p>
          <p class="mt-2 text-[22px] font-extrabold leading-none">{{ formatINR(c.totalPaise, { decimals: false }) }}</p>
          <p class="mt-2 text-xs font-medium text-muted">{{ c.percentage }}% · {{ c.count }} receipts</p>
        </article>
      </section>

      <!-- Charts -->
      <section class="mt-4 grid gap-4 xl:grid-cols-5">
        <article class="card p-5 xl:col-span-3">
          <div class="mb-4 flex items-center justify-between">
            <h2 class="flex items-center gap-2 text-[15px] font-bold">
              <BarChart3 class="h-5 w-5 text-primary" /> Monthly Spending Trend
            </h2>
            <div class="flex rounded-full bg-lavender/70 p-1 text-xs font-semibold">
              <button class="rounded-full px-3 py-1 transition" :class="trendMode === 'amount' ? 'bg-primary text-white' : 'text-muted'" @click="trendMode = 'amount'">Amount</button>
              <button class="rounded-full px-3 py-1 transition" :class="trendMode === 'count' ? 'bg-primary text-white' : 'text-muted'" @click="trendMode = 'count'">Count</button>
            </div>
          </div>
          <TrendChart :trend="report.trend" :mode="trendMode" />
        </article>

        <article class="card p-5 xl:col-span-2">
          <h2 class="mb-2 flex items-center gap-2 text-[15px] font-bold">
            <PieChart class="h-5 w-5 text-primary" /> Spending by Category
          </h2>
          <div v-if="report.totalPaise > 0" class="flex flex-wrap items-center gap-4">
            <CategoryChart :by-category="report.byCategory" :total-paise="report.totalPaise" />
            <ul class="min-w-44 flex-1 space-y-2 text-sm">
              <li v-for="c in report.byCategory" :key="c.category" class="flex items-center gap-2">
                <span class="h-2.5 w-2.5 rounded-full" :style="{ backgroundColor: CATEGORY_META[c.category].chart }" />
                <span class="flex-1 font-medium">{{ c.category }}</span>
                <span class="text-muted">{{ c.percentage }}%</span>
                <span class="w-16 text-right font-semibold">{{ formatINR(c.totalPaise, { decimals: false }) }}</span>
              </li>
            </ul>
          </div>
          <p v-else class="py-10 text-center text-sm text-muted">
            No confirmed expenses in {{ monthLabel(month) }} yet.<br />
            <router-link to="/upload" class="font-bold text-primary hover:underline">Upload your first receipt</router-link>
          </p>
        </article>
      </section>

      <!-- Recent receipts -->
      <section class="card mt-4">
        <div class="flex items-center justify-between px-5 pt-5">
          <h2 class="flex items-center gap-2 text-[15px] font-bold">
            <ReceiptText class="h-5 w-5 text-primary" /> Recent Receipts ({{ monthLabel(month) }})
          </h2>
          <router-link to="/receipts" class="text-sm font-bold text-primary hover:underline">View All →</router-link>
        </div>
        <ReceiptsTable
          v-if="filteredReceipts.length"
          :receipts="filteredReceipts" class="mt-2"
          @view="(r) => router.push(`/review/${r.receiptId}`)"
          @edit="(r) => router.push(`/review/${r.receiptId}`)"
          @delete="(r) => (toDelete = r)"
        />
        <p v-else class="px-5 py-10 text-center text-sm text-muted">
          No confirmed receipts this month. Upload a receipt and confirm it to see it here.
        </p>
      </section>
    </template>

    <ConfirmDialog
      :open="Boolean(toDelete)" title="Delete receipt?"
      :message="`${toDelete?.vendor || 'This receipt'} (${toDelete?.receiptId}) will be permanently deleted and totals recalculated.`"
      confirm-label="Delete" @cancel="toDelete = null" @confirm="confirmDelete"
    />
  </div>
</template>
