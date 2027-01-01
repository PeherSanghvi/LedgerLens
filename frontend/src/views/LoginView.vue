<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import {
  CheckCircle2, ArrowRight, ShieldCheck, FlaskConical, Loader2,
} from 'lucide-vue-next';
import Logo from '../components/Logo.vue';
import { config } from '../services/config.js';
import { loginDemo, signInWithCognito } from '../services/auth.js';

const router = useRouter();
const name = ref('');
const email = ref('');
const busy = ref(false);
const error = ref('');

const features = ['AI-Powered Extraction', 'GSTIN Validation', 'Monthly Spend Analytics'];

function enterDemo() {
  loginDemo(name.value.trim() || 'Demo User', email.value.trim() || 'demo@ledgerlens.local');
  router.push('/dashboard');
}
async function cognito(screen, idp = null) {
  busy.value = true; error.value = '';
  try { await signInWithCognito(screen, idp); } catch (e) { error.value = e.message; busy.value = false; }
}
</script>

<template>
  <div class="grid min-h-screen lg:grid-cols-2">
    <!-- Left: brand panel (Option 2 reference) -->
    <section class="relative overflow-hidden bg-gradient-to-br from-lavender/80 via-[#EFEAFB] to-softblue/70 px-8 py-10 sm:px-12">
      <Logo />
      <div class="relative z-10 mt-14 max-w-md">
        <h1 class="text-4xl font-extrabold leading-tight tracking-tight sm:text-[44px]">
          Turn Your Receipts into <span class="text-primary">Smart Insights</span>
        </h1>
        <p class="mt-4 text-[15px] leading-relaxed text-ink/70">
          Upload bills, extract key details with OCR, validate GSTIN and track
          your expenses by category — all in one place.
        </p>
        <ul class="mt-7 space-y-3">
          <li v-for="f in features" :key="f" class="flex items-center gap-2.5 text-sm font-semibold">
            <CheckCircle2 class="h-5 w-5 text-primary" /> {{ f }}
          </li>
        </ul>
      </div>
      <!-- Receipt illustration -->
      <svg viewBox="0 0 320 300" class="absolute -bottom-6 right-2 w-72 opacity-90 sm:w-80" aria-hidden="true">
        <circle cx="230" cy="90" r="86" fill="#E8E3F8" />
        <g transform="rotate(8 180 140)">
          <rect x="118" y="34" width="124" height="196" rx="10" fill="#fff" stroke="#A99BE0" stroke-width="3" />
          <rect x="136" y="58" width="88" height="10" rx="5" fill="#7665BD" />
          <rect x="136" y="84" width="64" height="8" rx="4" fill="#CFC6EE" />
          <rect x="136" y="104" width="88" height="8" rx="4" fill="#E8E3F8" />
          <rect x="136" y="124" width="76" height="8" rx="4" fill="#E8E3F8" />
          <rect x="136" y="156" width="88" height="12" rx="6" fill="#7665BD" opacity=".75" />
          <rect x="136" y="184" width="52" height="8" rx="4" fill="#CFC6EE" />
        </g>
        <path d="M96 66v-14a8 8 0 0 1 8-8h14M256 44h14a8 8 0 0 1 8 8v14M278 206v14a8 8 0 0 1-8 8h-14M118 228h-14a8 8 0 0 1-8-8v-14"
          fill="none" stroke="#7665BD" stroke-width="5" stroke-linecap="round" />
        <rect x="52" y="196" width="128" height="76" rx="14" fill="#fff" stroke="#E5E3ED" />
        <rect x="70" y="232" width="14" height="26" rx="3" fill="#CFC6EE" />
        <rect x="92" y="220" width="14" height="38" rx="3" fill="#A99BE0" />
        <rect x="114" y="208" width="14" height="50" rx="3" fill="#7665BD" />
        <circle cx="156" cy="234" r="17" fill="none" stroke="#E8E3F8" stroke-width="9" />
        <path d="M156 217a17 17 0 0 1 15 26" fill="none" stroke="#7665BD" stroke-width="9" stroke-linecap="round" />
      </svg>
      <svg viewBox="0 0 600 90" class="absolute bottom-0 left-0 w-full" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 55 C150 10 300 95 450 55 C520 38 570 45 600 55 L600 90 L0 90 Z" fill="#DCD2F5" opacity=".65" />
      </svg>
    </section>

    <!-- Right: sign-in -->
    <section class="flex items-center justify-center bg-white px-6 py-12">
      <div class="fade-up w-full max-w-md">
        <h2 class="text-center text-3xl font-extrabold tracking-tight">Welcome Back!</h2>
        <p class="mt-2 text-center text-sm text-muted">Sign in to your LedgerLens account</p>

        <div v-if="config.demoMode" class="mt-8">
          <div class="flex items-start gap-2.5 rounded-xl border border-dashed border-secondary bg-lavender/40 px-4 py-3 text-sm text-primaryDark">
            <FlaskConical class="mt-0.5 h-5 w-5 shrink-0" />
            <span><strong>Demo mode</strong> is on — explore the full app locally with sample data.
              No AWS account or password needed. OCR still runs for real in your browser.</span>
          </div>
          <label class="mt-6 block text-sm font-semibold" for="demo-name">Your name</label>
          <input id="demo-name" v-model="name" class="input mt-1.5" placeholder="e.g. Peher Sanghvi" autocomplete="name" />
          <label class="mt-4 block text-sm font-semibold" for="demo-email">Email address</label>
          <input id="demo-email" v-model="email" type="email" class="input mt-1.5" placeholder="you@example.com" autocomplete="email" @keyup.enter="enterDemo" />
          <button class="btn-primary mt-6 w-full py-3 text-[15px]" data-testid="demo-login" @click="enterDemo">
            Enter Demo <ArrowRight class="h-5 w-5" />
          </button>
          <p class="mt-4 text-center text-xs leading-relaxed text-muted">
            After AWS deployment, sign-in uses Amazon Cognito Hosted UI
            (set <code class="font-mono">VITE_DEMO_MODE=false</code>).
          </p>
        </div>

        <div v-else class="mt-8">
          <button class="btn-primary w-full py-3 text-[15px]" :disabled="busy" @click="cognito('login')">
            <Loader2 v-if="busy" class="h-5 w-5 animate-spin" />
            Sign In Securely <ArrowRight class="h-5 w-5" />
          </button>
          <div class="my-5 flex items-center gap-3 text-xs font-medium text-muted">
            <span class="h-px flex-1 bg-line" /> or <span class="h-px flex-1 bg-line" />
          </div>
          <button
            v-if="config.amazonLoginEnabled"
            class="btn-secondary w-full py-3" :disabled="busy" @click="cognito('login', 'LoginWithAmazon')"
          >
            Continue with Amazon account
          </button>
          <p v-if="error" class="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-danger">{{ error }}</p>
          <p class="mt-6 flex items-center justify-center gap-1.5 text-xs text-muted">
            <ShieldCheck class="h-4 w-4 text-primary" />
            Authentication is handled by Amazon Cognito — your password never touches this app.
          </p>
          <p class="mt-4 text-center text-sm text-muted">
            New to LedgerLens?
            <button class="font-bold text-primary hover:underline" @click="cognito('signup')">Sign up</button>
            <span class="mx-1">·</span>
            <button class="font-semibold text-primary hover:underline" @click="cognito('forgot')">Forgot password?</button>
          </p>
        </div>
      </div>
    </section>
  </div>
</template>
