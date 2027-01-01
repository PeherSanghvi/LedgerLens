<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { UserRound, ScanText, LogOut, RotateCcw, ShieldCheck } from 'lucide-vue-next';
import { authState, logout } from '../services/auth.js';
import { config } from '../services/config.js';
import { demoStore } from '../services/demoStore.js';
import { initials } from '../utils/format.js';
import { toast } from '../composables/useToast.js';

const router = useRouter();
const resetting = ref(false);

function signOut() {
  logout();
  if (config.demoMode) router.push('/login');
}
function resetDemo() {
  resetting.value = true;
  demoStore.resetDemoData();
  resetting.value = false;
  toast('Demo data reset to the original sample receipts.');
}
</script>

<template>
  <div class="fade-up mx-auto max-w-3xl">
    <h1 class="text-[28px] font-extrabold tracking-tight">Settings</h1>
    <p class="mt-0.5 text-sm text-muted">Your account and OCR configuration.</p>

    <section class="card mt-6 p-6">
      <h2 class="flex items-center gap-2 text-[15px] font-extrabold">
        <UserRound class="h-5 w-5 text-primary" /> Signed-in User
      </h2>
      <div class="mt-4 flex items-center gap-4">
        <span class="grid h-14 w-14 place-items-center rounded-full bg-lavender text-lg font-extrabold text-primaryDark">
          {{ initials(authState.user?.name, authState.user?.email) }}
        </span>
        <div>
          <p class="font-bold">{{ authState.user?.name }}</p>
          <p class="text-sm text-muted">{{ authState.user?.email }}</p>
          <p class="mt-1 inline-flex rounded-full bg-lavender px-2.5 py-0.5 text-xs font-bold text-primaryDark">
            {{ config.demoMode ? 'Demo mode (local)' : 'Amazon Cognito' }}
          </p>
        </div>
      </div>
    </section>

    <section class="card mt-4 p-6">
      <h2 class="flex items-center gap-2 text-[15px] font-extrabold">
        <ScanText class="h-5 w-5 text-primary" /> OCR Mode
      </h2>
      <p class="mt-3 text-sm leading-relaxed text-muted">
        Current mode: <strong class="text-ink">{{ config.ocrMode === 'textract' ? 'Amazon Textract (AnalyzeExpense)' : 'Browser OCR (Tesseract.js)' }}</strong>.
        <template v-if="config.ocrMode !== 'textract'">
          Receipts are read directly in your browser — free, private, and no AWS charges.
          PDFs are read from the first page.
        </template>
        <template v-else>
          Textract runs in AWS after upload, capped at 90 pages/month by the backend counter.
        </template>
      </p>
      <p class="mt-3 flex items-start gap-2 text-sm leading-relaxed text-muted">
        <ShieldCheck class="mt-0.5 h-4 w-4 shrink-0 text-success" />
        GSTIN validation checks the 15-character format only; it does not verify government registration.
      </p>
    </section>

    <section v-if="config.demoMode" class="card mt-4 p-6">
      <h2 class="text-[15px] font-extrabold">Demo Data</h2>
      <p class="mt-2 text-sm text-muted">
        Sample receipts live only in this browser's local storage. Reset them any time.
      </p>
      <button class="btn-secondary mt-4" :disabled="resetting" @click="resetDemo">
        <RotateCcw class="h-4 w-4" /> Reset Demo Data
      </button>
    </section>

    <button class="btn-secondary mt-4 !text-danger hover:!border-red-200 hover:!bg-red-50" @click="signOut">
      <LogOut class="h-4 w-4" /> Sign Out
    </button>
  </div>
</template>
