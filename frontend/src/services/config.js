// Runtime configuration from Vite env vars (see frontend/.env.example).
// Demo mode is ON unless explicitly disabled, so the app runs on Windows
// immediately after `npm install` with no AWS account.
const env = import.meta.env;

export const config = {
  demoMode: env.VITE_DEMO_MODE !== 'false',
  apiBaseUrl: (env.VITE_API_BASE_URL || '').replace(/\/$/, ''),
  cognitoDomain: (env.VITE_COGNITO_DOMAIN || '').replace(/\/$/, ''),
  cognitoClientId: env.VITE_COGNITO_CLIENT_ID || '',
  redirectUri: env.VITE_COGNITO_REDIRECT_URI || `${window.location.origin}/auth/callback`,
  logoutUri: env.VITE_COGNITO_LOGOUT_URI || `${window.location.origin}/login`,
  ocrMode: env.VITE_OCR_MODE || 'browser',
  // Login with Amazon is only shown if a real IdP is configured in Cognito.
  amazonLoginEnabled: env.VITE_ENABLE_AMAZON_LOGIN === 'true',
};
