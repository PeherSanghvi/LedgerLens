<script setup>
import { ref, onMounted, watch } from 'vue';
import { Download, BarChart3, PieChart, Trophy } from 'lucide-vue-next';
import MonthSelect from '../components/MonthSelect.vue';
import TrendChart from '../components/TrendChart.vue';
import CategoryChart from '../components/CategoryChart.vue';
import { CATEGORY_META } from '../components/categoryMeta.js';
import { receiptsService, downloadCsv } from '../services/receipts.js';
import { currentMonth, monthLabel, formatINR } from '../utils/format.js';
import { toast } from '../composables/useToast.js';

const month = ref(currentMonth());
const report = ref(null);
const loading = ref(true);

async function load() {
  loading.value = true;
  try { report.value = await receiptsService.monthlyReport(month.value); }
  catch (e) { toast(e.message, 'error'); } finally { loading.value = false; }
}
onMounted(load);
watch(month, load);

async function exportCsv() {
  try {
    downloadCsv(await receiptsService.exportCsv(month.value), month.value);
    toast(`CSV exported for ${monthLabel(month.value)}.`);
  } catch (e) { toast(e.message, 'error'); }
}
</script>

<template>
  <div class="fade-up mx-auto max-w-7xl">
    <header class="flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 class="text-[28px] font-extrabold tracking-tight">Reports</h1>
        <p class="mt-0.5 text-sm text-muted">
          Monthly totals from confirmed receipts, grouped by invoice date.
        </p>
      </div>
      <div class="flex items-center gap-2.5">
        <MonthSelect v-model="month" />
        <button class="btn-primary" @click="exportCsv"><Download class="h-4 w-4" /> Export CSV</button>
      </div>
    </header>

    <div v-if="loading" class="mt-6 grid gap-4 lg:grid-cols-2"><div class="skeleton h-72" /><div class="skeleton h-72" /></div>

    <template v-else-if="report">
      <section class="mt-6 grid gap-4 sm:grid-cols-3">
        <article class="card p-5">
          <p class="text-xs font-bold uppercase tracking-wide text-muted">Total — {{ monthLabel(month) }}</p>
          <p class="mt-2 text-3xl font-extrabold">{{ formatINR(report.totalPaise, { decimals: false }) }}</p>
          <p class="mt-1 text-sm text-muted">{{ report.receiptCount }} confirmed receipts</p>
        </article>
        <article class="card p-5">
          <p class="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-muted">
            <Trophy class="h-4 w-4 text-warn" /> Highest Category
          </p>
          <p class="mt-2 text-3xl font-extrabold">{{ report.highestCategory || '—' }}</p>
          <p class="mt-1 text-sm text-muted">
            {{ report.highestCategory ? formatINR(report.byCategory.find((c) => c.category === report.highestCategory).totalPaise, { decimals: false }) : 'No expenses yet' }}
          </p>
        </article>
        <article class="card p-5">
          <p class="text-xs font-bold uppercase tracking-wide text-muted">Previous Month</p>
          <p class="mt-2 text-3xl font-extrabold">{{ formatINR(report.previousMonthTotalPaise, { decimals: false }) }}</p>
          <p class="mt-1 text-sm text-muted">
            {{ report.changePercent === null ? 'No comparison available' : `${report.changePercent >= 0 ? '+' : ''}${report.changePercent}% change` }}
          </p>
        </article>
      </section>

      <section class="mt-4 grid gap-4 xl:grid-cols-5">
        <article class="card p-5 xl:col-span-3">
          <h2 class="mb-4 flex items-center gap-2 text-[15px] font-bold">
            <BarChart3 class="h-5 w-5 text-primary" /> 6-Month Trend
          </h2>
          <TrendChart :trend="report.trend" />
        </article>
        <article class="card p-5 xl:col-span-2">
          <h2 class="mb-2 flex items-center gap-2 text-[15px] font-bold">
            <PieChart class="h-5 w-5 text-primary" /> Category Breakdown
          </h2>
          <CategoryChart v-if="report.totalPaise > 0" :by-category="report.byCategory" :total-paise="report.totalPaise" />
          <p v-else class="py-10 text-center text-sm text-muted">No confirmed expenses in {{ monthLabel(month) }}.</p>
          <table class="mt-3 w-full text-sm">
            <tbody>
              <tr v-for="c in report.byCategory" :key="c.category" class="border-t border-line/60">
                <td class="py-2.5 font-semibold">
                  <span class="mr-2 inline-block h-2.5 w-2.5 rounded-full" :style="{ backgroundColor: CATEGORY_META[c.category].chart }" />
                  {{ c.category }}
                </td>
                <td class="py-2.5 text-muted">{{ c.count }} receipts</td>
                <td class="py-2.5 text-muted">{{ c.percentage }}%</td>
                <td class="py-2.5 text-right font-bold">{{ formatINR(c.totalPaise) }}</td>
              </tr>
            </tbody>
          </table>
        </article>
      </section>
    </template>
  </div>
</template>
