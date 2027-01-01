<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import {
  ArrowLeft, Check, Store, CalendarDays, Hash, IndianRupee, Tags,
  ZoomIn, ZoomOut, RotateCw, Maximize2, Save, Trash2, Lightbulb,
  AlertTriangle, CheckCircle2, FileText, Loader2,
} from 'lucide-vue-next';
import { receiptsService } from '../services/receipts.js';
import { validateGstin, rupeesToPaise, CATEGORIES } from '../utils/validation.js';
import { paiseToRupeesInput, formatINR } from '../utils/format.js';
import { CATEGORY_META } from '../components/categoryMeta.js';
import ConfirmDialog from '../components/ConfirmDialog.vue';
import { toast } from '../composables/useToast.js';

const route = useRoute();
const router = useRouter();
const receipt = ref(null);
const loading = ref(true);
const saving = ref(false);
const error = ref('');
const showDelete = ref(false);
const zoom = ref(1);
const rotation = ref(0);

const form = ref({ vendor: '', invoiceDate: '', gstin: '', total: '', category: 'Other' });

const gstinCheck = computed(() => validateGstin(form.value.gstin));
const gstinError = computed(() => (form.value.gstin && !gstinCheck.value.valid
  ? gstinCheck.value.message : ''));
const totalPaise = computed(() => rupeesToPaise(form.value.total));
const totalError = computed(() => {
  if (form.value.total === '') return '';
  if (totalPaise.value === null) return 'Enter a valid amount, e.g. 735.00';
  if (totalPaise.value < 0) return 'Amount must not be negative.';
  return '';
});
const canConfirm = computed(() => form.value.vendor.trim()
  && form.value.invoiceDate && !gstinError.value
  && totalPaise.value !== null && totalPaise.value >= 0);

// Deterministic rule-based checks from the real field values (no AI claims).
const checks = computed(() => {
  const list = [];
  if (!form.value.gstin) {
    list.push({ type: 'warn', text: 'No GSTIN found on this receipt. You can confirm without one, or add it if printed.' });
  } else if (!gstinCheck.value.valid) {
    list.push({ type: 'warn', text: 'GSTIN may be incorrect. Check the characters against the receipt and update.' });
  } else {
    list.push({ type: 'ok', text: 'GSTIN format is valid (15-character pattern check).' });
  }
  const conf = receipt.value?.ocrConfidence;
  if (conf !== null && conf !== undefined && conf < 75) {
    list.push({ type: 'warn', text: `OCR confidence is ${Math.round(conf)}% — please verify every field carefully.` });
  }
  if (!form.value.vendor.trim()) list.push({ type: 'warn', text: 'Vendor name is missing — add it before confirming.' });
  if (!form.value.invoiceDate) list.push({ type: 'warn', text: 'Invoice date is missing — add it before confirming.' });
  if (totalPaise.value === null) list.push({ type: 'warn', text: 'Total amount is missing — add it before confirming.' });
  if (form.value.category && form.value.vendor) {
    list.push({ type: 'ok', text: `Category "${form.value.category}" selected for ${form.value.vendor}.` });
  }
  return list;
});

function fieldConfidence(field) {
  const fc = receipt.value?.fieldConfidence;
  return fc && Number.isFinite(fc[field]) ? fc[field] : null;
}

onMounted(async () => {
  try {
    receipt.value = await receiptsService.getReceipt(route.params.receiptId);
    if (!receipt.value) { error.value = 'Receipt not found.'; return; }
    form.value = {
      vendor: receipt.value.vendor || '',
      invoiceDate: receipt.value.invoiceDate || '',
      gstin: receipt.value.gstin || '',
      total: paiseToRupeesInput(receipt.value.totalPaise),
      category: receipt.value.category || 'Other',
    };
  } catch (e) { error.value = e.message; } finally { loading.value = false; }
});

async function save(confirm) {
  error.value = '';
  if (gstinError.value || totalError.value) { error.value = gstinError.value || totalError.value; return; }
  if (confirm && !canConfirm.value) {
    error.value = 'Vendor, invoice date and a valid total are required to confirm.';
    return;
  }
  saving.value = true;
  try {
    receipt.value = await receiptsService.updateReceipt(receipt.value.receiptId, {
      vendor: form.value.vendor.trim() || null,
      invoiceDate: form.value.invoiceDate || null,
      gstin: gstinCheck.value.gstin || null,
      totalPaise: totalPaise.value,
      category: form.value.category,
      ...(confirm ? { status: 'confirmed', confirm: true } : { status: 'done' }),
    });
    toast(confirm ? 'Receipt confirmed and saved. Dashboard updated.' : 'Changes saved.');
    if (confirm) router.push('/dashboard');
  } catch (e) { error.value = e.message; } finally { saving.value = false; }
}

async function deleteReceipt() {
  try {
    await receiptsService.deleteReceipt(receipt.value.receiptId);
    toast('Receipt deleted.');
    router.push('/receipts');
  } catch (e) { toast(e.message, 'error'); }
}

const steps = ['Upload', 'Process', 'Review & Correct', 'Done'];
</script>

<template>
  <div class="fade-up mx-auto max-w-7xl">
    <header class="flex flex-wrap items-center gap-4">
      <button class="rounded-full border border-line bg-white p-2.5 transition hover:bg-lavender" aria-label="Back" @click="router.back()">
        <ArrowLeft class="h-5 w-5" />
      </button>
      <div class="min-w-0 flex-1">
        <h1 class="text-[26px] font-extrabold tracking-tight">Review &amp; Correct</h1>
        <p class="text-sm text-muted">Verify and correct the extracted details from your receipt or invoice.</p>
      </div>
      <ol class="hidden items-center gap-0 md:flex" aria-label="Progress">
        <li v-for="(step, i) in steps" :key="step" class="flex items-center">
          <span class="flex flex-col items-center">
            <span
              class="grid h-8 w-8 place-items-center rounded-full text-xs font-bold"
              :class="i < 2 ? 'bg-primary text-white' : i === 2 ? 'bg-primary text-white ring-4 ring-lavender' : 'border border-line bg-white text-muted'"
            >
              <Check v-if="i < 2" class="h-4 w-4" /><template v-else>{{ i + 1 }}</template>
            </span>
            <span class="mt-1 whitespace-nowrap text-[11px] font-semibold" :class="i === 2 ? 'text-primaryDark' : 'text-muted'">{{ step }}</span>
          </span>
          <span v-if="i < steps.length - 1" class="mx-2 mb-5 h-0.5 w-10 rounded" :class="i < 2 ? 'bg-primary' : 'bg-line'" />
        </li>
      </ol>
    </header>

    <div v-if="loading" class="mt-8 grid gap-4 lg:grid-cols-2">
      <div class="skeleton h-[520px]" /><div class="skeleton h-[520px]" />
    </div>
    <p v-else-if="error && !receipt" class="mt-6 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-danger">{{ error }}</p>

    <div v-else-if="receipt" class="mt-6 grid items-start gap-4 xl:grid-cols-[minmax(320px,460px)_1fr_300px]">
      <!-- Receipt preview -->
      <section class="card overflow-hidden">
        <div class="relative grid max-h-[640px] min-h-[420px] place-items-center overflow-auto bg-[#FBF9F4] p-4">
          <span class="absolute left-3 top-3 z-10 rounded-md bg-ink/70 px-2 py-0.5 text-xs font-bold text-white">1 / 1</span>
          <img
            v-if="receipt.previewDataUrl || receipt.fileUrl"
            :src="receipt.previewDataUrl || receipt.fileUrl"
            alt="Uploaded receipt"
            class="max-w-full rounded-lg border border-[#E4DCC8] shadow-card transition-transform"
            :style="{ transform: `scale(${zoom}) rotate(${rotation}deg)` }"
          />
          <div v-else class="px-6 text-center text-muted">
            <FileText class="mx-auto h-14 w-14 text-secondary" />
            <p class="mt-3 text-sm font-semibold">{{ receipt.fileName }}</p>
            <p class="mt-1 text-xs">Preview is not stored for this receipt{{ receipt.demoSeed ? ' (demo seed data)' : '' }}.<br />Extracted details are on the right.</p>
          </div>
        </div>
        <div class="flex items-center justify-center gap-1 border-t border-line px-4 py-2.5">
          <button class="rounded-lg p-2 text-muted hover:bg-lavender" title="Zoom out" @click="zoom = Math.max(0.5, zoom - 0.25)"><ZoomOut class="h-5 w-5" /></button>
          <span class="w-14 text-center text-sm font-semibold">{{ Math.round(zoom * 100) }}%</span>
          <button class="rounded-lg p-2 text-muted hover:bg-lavender" title="Zoom in" @click="zoom = Math.min(3, zoom + 0.25)"><ZoomIn class="h-5 w-5" /></button>
          <button class="rounded-lg p-2 text-muted hover:bg-lavender" title="Rotate" @click="rotation = (rotation + 90) % 360"><RotateCw class="h-5 w-5" /></button>
          <button class="rounded-lg p-2 text-muted hover:bg-lavender" title="Reset view" @click="zoom = 1; rotation = 0"><Maximize2 class="h-5 w-5" /></button>
        </div>
      </section>

      <!-- Extracted details form -->
      <section class="card p-6">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h2 class="text-[17px] font-extrabold">Extracted Details</h2>
          <span v-if="receipt.ocrConfidence !== null && receipt.ocrConfidence !== undefined" class="rounded-full bg-lavender px-3 py-1 text-xs font-bold text-primaryDark">
            OCR Confidence: {{ Math.round(receipt.ocrConfidence) }}%
          </span>
          <span v-else class="rounded-full bg-appbg px-3 py-1 text-xs font-semibold text-muted">OCR confidence unavailable</span>
        </div>

        <div class="mt-5 space-y-4">
          <div>
            <label class="flex items-center gap-2 text-sm font-semibold" for="vendor">
              <Store class="h-4 w-4 text-muted" /> Vendor Name <span class="text-danger">*</span>
              <span v-if="fieldConfidence('vendor') !== null" class="ml-auto rounded-md bg-green-50 px-2 py-0.5 text-xs font-bold text-success">✓ {{ fieldConfidence('vendor') }}%</span>
            </label>
            <input id="vendor" v-model="form.vendor" class="input mt-1.5" placeholder="e.g. The Urban Cafe" />
          </div>

          <div>
            <label class="flex items-center gap-2 text-sm font-semibold" for="invoice-date">
              <CalendarDays class="h-4 w-4 text-muted" /> Invoice Date <span class="text-danger">*</span>
            </label>
            <input id="invoice-date" v-model="form.invoiceDate" type="date" class="input mt-1.5" />
          </div>

          <div>
            <label class="flex items-center gap-2 text-sm font-semibold" for="gstin">
              <Hash class="h-4 w-4 text-muted" /> GSTIN
              <span
                v-if="fieldConfidence('gstin') !== null"
                class="ml-auto rounded-md px-2 py-0.5 text-xs font-bold"
                :class="fieldConfidence('gstin') < 75 ? 'bg-amber-50 text-warn' : 'bg-green-50 text-success'"
              >{{ fieldConfidence('gstin') < 75 ? '⚠' : '✓' }} {{ fieldConfidence('gstin') }}%</span>
            </label>
            <input
              id="gstin" v-model="form.gstin" class="input mt-1.5 font-mono uppercase"
              :class="{ 'input-error': gstinError }"
              placeholder="27ABCDE1234F1Z5 (optional)" maxlength="15" data-testid="gstin-input"
            />
            <p v-if="gstinError" class="mt-1.5 text-xs font-semibold text-danger" role="alert">{{ gstinError }}</p>
            <p v-else-if="!form.gstin" class="mt-1.5 text-xs font-medium text-warn">
              No GSTIN on this receipt — you may confirm without one.
            </p>
          </div>

          <div>
            <label class="flex items-center gap-2 text-sm font-semibold" for="total">
              <IndianRupee class="h-4 w-4 text-muted" /> Total Amount <span class="text-danger">*</span>
            </label>
            <div class="relative mt-1.5">
              <span class="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 font-semibold text-muted">₹</span>
              <input id="total" v-model="form.total" inputmode="decimal" class="input" style="padding-left:2.4rem" :class="{ 'input-error': totalError }" placeholder="735.00" data-testid="total-input" />
            </div>
            <p v-if="totalError" class="mt-1.5 text-xs font-semibold text-danger">{{ totalError }}</p>
          </div>

          <div>
            <p class="flex items-center gap-2 text-sm font-semibold">
              <Tags class="h-4 w-4 text-muted" /> Category <span class="text-danger">*</span>
            </p>
            <div class="mt-2 flex flex-wrap gap-2" role="radiogroup" aria-label="Category">
              <button
                v-for="cat in CATEGORIES" :key="cat" type="button" role="radio"
                :aria-checked="form.category === cat"
                class="flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-sm font-semibold transition"
                :class="form.category === cat
                  ? 'border-primary bg-lavender text-primaryDark'
                  : 'border-line bg-white text-muted hover:border-secondary'"
                @click="form.category = cat"
              >
                <component :is="CATEGORY_META[cat].icon" class="h-4 w-4" /> {{ cat }}
              </button>
            </div>
          </div>
        </div>

        <p v-if="error" class="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-danger" role="alert">{{ error }}</p>

        <div class="mt-6 flex flex-wrap items-center gap-2.5 border-t border-line pt-5">
          <button class="btn-secondary !text-danger hover:!border-red-200 hover:!bg-red-50" @click="showDelete = true">
            <Trash2 class="h-4 w-4" /> Delete
          </button>
          <span class="flex-1" />
          <button class="btn-secondary" :disabled="saving" @click="save(false)">
            <Save class="h-4 w-4" /> Save Changes
          </button>
          <button class="btn-primary px-6" data-testid="confirm-save" :disabled="saving" @click="save(true)">
            <Loader2 v-if="saving" class="h-4 w-4 animate-spin" /><Check v-else class="h-4 w-4" />
            Confirm &amp; Save
          </button>
        </div>
      </section>

      <!-- Deterministic checks panel -->
      <aside class="space-y-4">
        <section class="card p-5">
          <h2 class="flex items-center gap-2 text-[15px] font-extrabold">
            <Lightbulb class="h-5 w-5 text-primary" /> Receipt Checks
          </h2>
          <dl class="mt-3 space-y-2 text-sm">
            <div class="flex justify-between gap-2"><dt class="text-muted">Receipt ID</dt><dd class="font-semibold">{{ receipt.receiptId }}</dd></div>
            <div class="flex justify-between gap-2"><dt class="text-muted">Status</dt><dd class="font-semibold capitalize">{{ receipt.status }}</dd></div>
            <div class="flex justify-between gap-2"><dt class="text-muted">OCR mode</dt><dd class="font-semibold capitalize">{{ receipt.ocrMode || 'browser' }}</dd></div>
            <div class="flex justify-between gap-2"><dt class="text-muted">Total</dt><dd class="font-semibold">{{ formatINR(totalPaise) }}</dd></div>
          </dl>
        </section>
        <section class="rounded-card border border-amber-100 bg-amber-50/70 p-5">
          <h3 class="text-sm font-extrabold">Suggestions</h3>
          <ul class="mt-2.5 space-y-2.5 text-[13px] leading-relaxed">
            <li v-for="(c, i) in checks" :key="i" class="flex gap-2">
              <AlertTriangle v-if="c.type === 'warn'" class="mt-0.5 h-4 w-4 shrink-0 text-warn" />
              <CheckCircle2 v-else class="mt-0.5 h-4 w-4 shrink-0 text-success" />
              <span>{{ c.text }}</span>
            </li>
          </ul>
          <p class="mt-3 text-[11px] text-muted">Rule-based checks from the extracted values — no AI service is used.</p>
        </section>
      </aside>
    </div>

    <ConfirmDialog
      :open="showDelete" title="Delete this receipt?"
      message="The receipt and its uploaded file will be permanently deleted."
      confirm-label="Delete" @cancel="showDelete = false" @confirm="deleteReceipt"
    />
  </div>
</template>
