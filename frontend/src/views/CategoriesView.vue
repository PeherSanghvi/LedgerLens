<script setup>
import { ref, onMounted, watch } from 'vue';
import { useRouter } from 'vue-router';
import MonthSelect from '../components/MonthSelect.vue';
import { CATEGORY_META } from '../components/categoryMeta.js';
import { receiptsService } from '../services/receipts.js';
import { currentMonth, monthLabel, formatINR } from '../utils/format.js';
import { toast } from '../composables/useToast.js';

const router = useRouter();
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
</script>

<template>
  <div class="fade-up mx-auto max-w-7xl">
    <header class="flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 class="text-[28px] font-extrabold tracking-tight">Categories</h1>
        <p class="mt-0.5 text-sm text-muted">The five expense categories, with {{ monthLabel(month) }} totals.</p>
      </div>
      <MonthSelect v-model="month" />
    </header>

    <div v-if="loading" class="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      <div v-for="i in 5" :key="i" class="skeleton h-44" />
    </div>
    <section v-else-if="report" class="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      <article
        v-for="c in report.byCategory" :key="c.category"
        class="card cursor-pointer p-6 transition hover:-translate-y-0.5 hover:shadow-pop"
        @click="router.push('/receipts')"
      >
        <span class="grid h-12 w-12 place-items-center rounded-2xl" :style="{ backgroundColor: CATEGORY_META[c.category].bg, color: CATEGORY_META[c.category].color }">
          <component :is="CATEGORY_META[c.category].icon" class="h-6 w-6" />
        </span>
        <h2 class="mt-4 text-lg font-extrabold">{{ c.category }}</h2>
        <p class="mt-1 text-2xl font-extrabold">{{ formatINR(c.totalPaise, { decimals: false }) }}</p>
        <p class="mt-1 text-sm text-muted">{{ c.count }} receipts · {{ c.percentage }}% of month</p>
        <div class="mt-4 h-2 overflow-hidden rounded-full bg-lavender">
          <div class="h-full rounded-full transition-all" :style="{ width: `${c.percentage}%`, backgroundColor: CATEGORY_META[c.category].chart }" />
        </div>
      </article>
    </section>
  </div>
</template>
