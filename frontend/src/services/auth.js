// Authentication.
// - AWS mode: Amazon Cognito Hosted UI, OAuth Authorization Code + PKCE.
//   Passwords are only ever entered on Cognito's hosted pages, never here.
// - Demo mode: a clearly-labelled local sign-in (no password, no server).
import { reactive } from 'vue';
import { config } from './config.js';

const DEMO_USER_KEY = 'ledgerlens.demo.user.v1';
const TOKEN_KEY = 'ledgerlens.tokens.v1';
const PKCE_KEY = 'ledgerlens.pkce.v1';

export const authState = reactive({
  user: null, // { name, email }
  get isAuthenticated() { return Boolean(this.user); },
});

function loadInitialUser() {
  try {
    if (config.demoMode) {
      const raw = localStorage.getItem(DEMO_USER_KEY);
      if (raw) authState.user = JSON.parse(raw);
    } else {
      const raw = sessionStorage.getItem(TOKEN_KEY);
      if (raw) {
        const tokens = JSON.parse(raw);
        if (tokens.expiresAt > Date.now()) authState.user = tokens.user;
        else sessionStorage.removeItem(TOKEN_KEY);
      }
    }
  } catch { /* storage unavailable */ }
}
loadInitialUser();

export function loginDemo(name, email) {
  authState.user = { name: name || 'Demo User', email: email || 'demo@ledgerlens.local' };
  localStorage.setItem(DEMO_USER_KEY, JSON.stringify(authState.user));
}

function base64Url(buffer) {
  return btoa(String.fromCharCode(...new Uint8Array(buffer)))
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function pkcePair() {
  const verifier = base64Url(crypto.getRandomValues(new Uint8Array(32)).buffer);
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  return { verifier, challenge: base64Url(digest) };
}

// Redirects to Cognito Hosted UI. `screen` = 'login' | 'signup' | 'forgot'.
export async function signInWithCognito(screen = 'login', identityProvider = null) {
  const { verifier, challenge } = await pkcePair();
  const state = base64Url(crypto.getRandomValues(new Uint8Array(16)).buffer);
  sessionStorage.setItem(PKCE_KEY, JSON.stringify({ verifier, state }));
  const params = new URLSearchParams({
    client_id: config.cognitoClientId,
    response_type: 'code',
    scope: 'openid email profile',
    redirect_uri: config.redirectUri,
    code_challenge_method: 'S256',
    code_challenge: challenge,
    state,
  });
  if (identityProvider) params.set('identity_provider', identityProvider);
  const path = screen === 'signup' ? '/signup' : screen === 'forgot' ? '/forgotPassword' : '/login';
  window.location.assign(`${config.cognitoDomain}${path}?${params}`);
}

function decodeJwtPayload(token) {
  const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
  return JSON.parse(atob(payload));
}

export async function handleAuthCallback(code, state) {
  const saved = JSON.parse(sessionStorage.getItem(PKCE_KEY) || '{}');
  if (!saved.verifier || saved.state !== state) throw new Error('Invalid sign-in state. Please try again.');
  const res = await fetch(`${config.cognitoDomain}/oauth2/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      client_id: config.cognitoClientId,
      code,
      redirect_uri: config.redirectUri,
      code_verifier: saved.verifier,
    }),
  });
  if (!res.ok) throw new Error('Sign-in failed. Please try again.');
  const tokens = await res.json();
  const claims = decodeJwtPayload(tokens.id_token);
  const user = { name: claims.name || claims.email || 'User', email: claims.email || '' };
  sessionStorage.setItem(TOKEN_KEY, JSON.stringify({
    accessToken: tokens.access_token,
    expiresAt: Date.now() + (tokens.expires_in || 3600) * 1000,
    user,
  }));
  sessionStorage.removeItem(PKCE_KEY);
  authState.user = user;
  return user;
}

export function getAccessToken() {
  try {
    const tokens = JSON.parse(sessionStorage.getItem(TOKEN_KEY) || 'null');
    if (!tokens || tokens.expiresAt <= Date.now()) return null;
    return tokens.accessToken;
  } catch { return null; }
}

export function logout() {
  authState.user = null;
  localStorage.removeItem(DEMO_USER_KEY);
  sessionStorage.removeItem(TOKEN_KEY);
  if (!config.demoMode && config.cognitoDomain) {
    const params = new URLSearchParams({
      client_id: config.cognitoClientId,
      logout_uri: config.logoutUri,
    });
    window.location.assign(`${config.cognitoDomain}/logout?${params}`);
  }
}
