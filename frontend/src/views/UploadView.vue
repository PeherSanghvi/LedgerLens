<script setup>
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import {
  CloudUpload, FileUp, Camera, FileText, X, Loader2, CheckCircle2, AlertTriangle, RotateCcw,
} from 'lucide-vue-next';
import { receiptsService } from '../services/receipts.js';
import { config } from '../services/config.js';
import { validateUpload } from '../utils/validation.js';
import { formatDate, formatINR } from '../utils/format.js';
import CategoryBadge from '../components/CategoryBadge.vue';
import { toast } from '../composables/useToast.js';

const router = useRouter();
const fileInput = ref(null);
const cameraInput = ref(null);
const dragOver = ref(false);
const selected = ref(null); // { file }
const stage = ref('idle'); // idle|queued|uploading|reading|done|error
const progress = ref(0);
const error = ref('');
const recent = ref([]);
const notice = ref('');

const stages = [
  { key: 'queued', label: 'Queued' },
  { key: 'uploading', label: config.demoMode ? 'Saving locally' : 'Uploading to S3' },
  { key: 'reading', label: 'Reading (OCR)' },
  { key: 'done', label: 'Done' },
];
function stageState(key) {
  const order = ['queued', 'uploading', 'reading', 'done'];
  const current = order.indexOf(stage.value);
  const mine = order.indexOf(key);
  if (stage.value === 'error') return mine === 0 ? 'done' : 'todo';
  if (mine < current) return 'done';
  if (mine === current) return stage.value === 'done' ? 'done' : 'active';
  return 'todo';
}

onMounted(async () => {
  try { recent.value = (await receiptsService.listReceipts()).slice(0, 5); } catch { /* ignore */ }
});

function pick(file) {
  error.value = ''; notice.value = '';
  if (!file) return;
  const errors = validateUpload({ fileName: file.name, contentType: file.type, fileSize: file.size });
  if (errors.length) { error.value = errors.join(' '); selected.value = null; return; }
  selected.value = file;
  stage.value = 'idle'; progress.value = 0;
}
function onDrop(e) {
  dragOver.value = false;
  pick(e.dataTransfer.files?.[0]);
}

async function startUpload() {
  if (!selected.value) return;
  error.value = ''; notice.value = '';
  try {
    const receipt = await receiptsService.uploadReceipt(selected.value, {
      onStage: (s, p) => { stage.value = s; progress.value = p; },
    });
    if (receipt.ocrPageCount > 1) {
      notice.value = 'Browser OCR reads the first page of a PDF. Please verify the extracted details.';
    }
    if (receipt.ocrError) {
      toast('OCR could not read this file — enter the details manually.', 'error');
    } else {
      toast('Receipt processed. Review the extracted details.');
    }
    router.push(`/review/${receipt.receiptId}`);
  } catch (e) {
    stage.value = 'error';
    error.value = e.message;
  }
}
function reset() {
  selected.value = null; stage.value = 'idle'; progress.value = 0; error.value = '';
}
const busy = () => ['queued', 'uploading', 'reading'].includes(stage.value);
</script>

<template>
  <div class="fade-up mx-auto max-w-5xl">
    <header class="flex items-start gap-3.5">
      <span class="grid h-12 w-12 place-items-center rounded-2xl bg-lavender text-primary">
        <CloudUpload class="h-7 w-7" />
      </span>
      <div>
        <h1 class="text-[28px] font-extrabold tracking-tight">Upload Receipt or Invoice</h1>
        <p class="mt-0.5 text-sm text-muted">Add your bills, receipts or invoices and let OCR extract the key details.</p>
      </div>
    </header>

    <section
      class="mt-7 rounded-card border-2 border-dashed bg-white px-6 py-12 text-center transition"
      :class="dragOver ? 'border-primary bg-lavender/40' : 'border-secondary/60'"
      @dragover.prevent="dragOver = true" @dragleave="dragOver = false" @drop.prevent="onDrop"
    >
      <svg viewBox="0 0 120 90" class="mx-auto w-28" aria-hidden="true">
        <circle cx="82" cy="34" r="26" fill="#E8E3F8" />
        <rect x="42" y="14" width="44" height="58" rx="6" fill="#fff" stroke="#7665BD" stroke-width="3" />
        <path d="M64 52V30M54 40l10-10 10 10" fill="none" stroke="#7665BD" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" />
        <path d="M18 30l10 6M14 48h12M20 66l9-6" stroke="#A99BE0" stroke-width="4" stroke-linecap="round" />
      </svg>
      <h2 class="mt-4 text-xl font-extrabold">Drag &amp; drop your file here</h2>
      <p class="mt-1 text-sm text-muted">or</p>
      <div class="mt-4 flex flex-wrap justify-center gap-3">
        <button class="btn-primary px-6" @click="fileInput.click()">
          <FileUp class="h-5 w-5" /> Choose File
        </button>
        <button class="btn-secondary px-6" @click="cameraInput.click()">
          <Camera class="h-5 w-5" /> Capture from Camera
        </button>
      </div>
      <input ref="fileInput" type="file" accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf" class="hidden" data-testid="file-input" @change="pick($event.target.files[0])" />
      <input ref="cameraInput" type="file" accept="image/*" capture="environment" class="hidden" @change="pick($event.target.files[0])" />
      <p class="mt-5 text-sm text-muted">
        Supports: JPG, PNG, PDF &nbsp;•&nbsp; Max file size:
        <span class="rounded-md bg-lavender px-2 py-0.5 text-xs font-bold text-primaryDark">5 MB</span>
      </p>
      <p class="mt-2 text-xs text-muted">
        Browser OCR reads the first page of PDFs. Camera capture works on supported devices; file selection is the fallback.
      </p>
    </section>

    <p v-if="error" class="mt-4 flex items-center gap-2 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-danger" role="alert">
      <AlertTriangle class="h-5 w-5 shrink-0" /> {{ error }}
      <button v-if="selected" class="ml-auto inline-flex items-center gap-1 font-bold" @click="startUpload">
        <RotateCcw class="h-4 w-4" /> Retry
      </button>
    </p>
    <p v-if="notice" class="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-sm font-medium text-warn">{{ notice }}</p>

    <section v-if="selected" class="card mt-4 p-5">
      <div class="flex items-center gap-4">
        <span class="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-red-50 text-danger">
          <FileText class="h-6 w-6" />
        </span>
        <div class="min-w-0 flex-1">
          <p class="truncate text-sm font-bold">{{ selected.name }}</p>
          <p class="text-xs text-muted">
            {{ (selected.size / 1024).toFixed(0) }} KB
            <template v-if="stage === 'uploading'"> · {{ config.demoMode ? 'Saving locally…' : 'Uploading to S3…' }}</template>
            <template v-else-if="stage === 'reading'"> · Reading with OCR… {{ progress }}%</template>
            <template v-else-if="stage === 'done'"> · Done</template>
          </p>
          <div class="mt-2 h-2 overflow-hidden rounded-full bg-lavender">
            <div
              class="h-full rounded-full bg-primary transition-all duration-300"
              :style="{ width: `${stage === 'reading' ? progress : stage === 'done' ? 100 : progress}%` }"
            />
          </div>
        </div>
        <span class="text-lg font-extrabold text-primary">
          {{ stage === 'done' ? 100 : progress }}%
        </span>
        <button v-if="!busy()" class="rounded-full p-1.5 text-muted hover:bg-lavender" aria-label="Remove file" @click="reset">
          <X class="h-5 w-5" />
        </button>
      </div>

      <ol class="mt-5 flex flex-wrap gap-2" aria-label="Processing stages">
        <li
          v-for="s in stages" :key="s.key"
          class="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold"
          :class="stageState(s.key) === 'done' ? 'bg-lavender text-primaryDark'
            : stageState(s.key) === 'active' ? 'bg-primary text-white' : 'bg-appbg text-muted'"
        >
          <CheckCircle2 v-if="stageState(s.key) === 'done'" class="h-4 w-4" />
          <Loader2 v-else-if="stageState(s.key) === 'active'" class="h-4 w-4 animate-spin" />
          {{ s.label }}
        </li>
      </ol>

      <div class="mt-5 flex justify-end gap-2">
        <button class="btn-secondary" :disabled="busy()" @click="reset">Cancel</button>
        <button class="btn-primary" data-testid="start-upload" :disabled="busy()" @click="startUpload">
          <Loader2 v-if="busy()" class="h-4 w-4 animate-spin" />
          {{ stage === 'error' ? 'Retry Upload' : 'Upload & Extract' }}
        </button>
      </div>
    </section>

    <section v-if="recent.length" class="card mt-4">
      <h2 class="px-5 pt-5 text-[15px] font-bold">Recent Uploads</h2>
      <ul class="divide-y divide-line/60">
        <li v-for="r in recent" :key="r.receiptId">
          <button class="flex w-full items-center gap-3 px-5 py-3.5 text-left transition hover:bg-lavender/25" @click="router.push(`/review/${r.receiptId}`)">
            <FileText class="h-5 w-5 shrink-0 text-primary" />
            <span class="min-w-0 flex-1">
              <span class="block truncate text-sm font-semibold">{{ r.vendor || r.fileName }}</span>
              <span class="block text-xs text-muted">{{ formatDate(r.invoiceDate) }} · {{ r.status }}</span>
            </span>
            <CategoryBadge :category="r.category || 'Other'" />
            <span class="w-24 text-right text-sm font-bold">{{ formatINR(r.totalPaise) }}</span>
          </button>
        </li>
      </ul>
    </section>
  </div>
</template>
