<script setup>
import { ref, watch, onMounted, onBeforeUnmount } from 'vue';
import { Chart, BarController, BarElement, CategoryScale, LinearScale, Tooltip } from 'chart.js';
import { monthShort, formatINR, formatINRCompact } from '../utils/format.js';

Chart.register(BarController, BarElement, CategoryScale, LinearScale, Tooltip);
const props = defineProps({
  trend: { type: Array, default: () => [] },
  mode: { type: String, default: 'amount' }, // amount | count
});
const canvas = ref(null);
let chart = null;

function render() {
  if (!canvas.value) return;
  const labels = props.trend.map((t) => monthShort(t.month));
  const values = props.trend.map((t) => (props.mode === 'amount' ? t.totalPaise / 100 : t.receiptCount));
  const colors = props.trend.map((_, i) => (i === props.trend.length - 1 ? '#7665BD' : '#CFC6EE'));
  if (chart) chart.destroy();
  chart = new Chart(canvas.value, {
    type: 'bar',
    data: { labels, datasets: [{ data: values, backgroundColor: colors, borderRadius: 8, maxBarThickness: 44 }] },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: {
        tooltip: {
          callbacks: {
            label: (ctx) => (props.mode === 'amount'
              ? ` ${formatINR(props.trend[ctx.dataIndex].totalPaise)}`
              : ` ${ctx.parsed.y} receipts`),
          },
        },
      },
      scales: {
        x: { grid: { display: false }, ticks: { color: '#74748A', font: { size: 11 } } },
        y: {
          beginAtZero: true, border: { display: false },
          grid: { color: '#EFEDF6' },
          ticks: {
            color: '#74748A', font: { size: 11 }, maxTicksLimit: 5,
            callback: (v) => (props.mode === 'amount' ? formatINRCompact(v * 100) : v),
          },
        },
      },
    },
  });
}
onMounted(render);
watch(() => [props.trend, props.mode], render, { deep: true });
onBeforeUnmount(() => chart && chart.destroy());
</script>

<template>
  <div class="relative h-56"><canvas ref="canvas" aria-label="Monthly spending trend chart" /></div>
</template>
