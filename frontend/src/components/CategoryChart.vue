<script setup>
import { ref, watch, onMounted, onBeforeUnmount } from 'vue';
import { Chart, DoughnutController, ArcElement, Tooltip } from 'chart.js';
import { CATEGORY_META } from './categoryMeta.js';
import { formatINR } from '../utils/format.js';

Chart.register(DoughnutController, ArcElement, Tooltip);
const props = defineProps({
  byCategory: { type: Array, default: () => [] },
  totalPaise: { type: Number, default: 0 },
});
const canvas = ref(null);
let chart = null;

function render() {
  if (!canvas.value) return;
  const data = props.byCategory.filter((c) => c.totalPaise > 0);
  if (chart) chart.destroy();
  chart = new Chart(canvas.value, {
    type: 'doughnut',
    data: {
      labels: data.map((c) => c.category),
      datasets: [{
        data: data.map((c) => c.totalPaise / 100),
        backgroundColor: data.map((c) => CATEGORY_META[c.category].chart),
        borderColor: '#fff', borderWidth: 3, hoverOffset: 6,
      }],
    },
    options: {
      responsive: true, maintainAspectRatio: false, cutout: '68%',
      plugins: {
        tooltip: {
          callbacks: {
            label: (ctx) => ` ${ctx.label}: ${formatINR(data[ctx.dataIndex].totalPaise)} (${data[ctx.dataIndex].percentage}%)`,
          },
        },
      },
    },
  });
}
onMounted(render);
watch(() => props.byCategory, render, { deep: true });
onBeforeUnmount(() => chart && chart.destroy());
</script>

<template>
  <div class="relative mx-auto h-48 w-48">
    <canvas ref="canvas" aria-label="Spending by category chart" />
    <div class="pointer-events-none absolute inset-0 grid place-items-center text-center">
      <div>
        <p class="text-lg font-extrabold leading-none">{{ formatINR(totalPaise, { decimals: false }) }}</p>
        <p class="mt-1 text-[11px] font-medium text-muted">Total</p>
      </div>
    </div>
  </div>
</template>
