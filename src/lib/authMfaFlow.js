import { localBackend } from '@/api/localClient';
export function signInWithProvider(provider, returnTo) {
  return localBackend.auth.loginWithProvider(provider, returnTo);
}
export function finishSignIn(_accessToken, returnTo) {
  window.location.href = returnTo || '/';
}
export function resumeMfa() { return Promise.resolve(null); }
export function loadSignInOptions() {
  return Promise.resolve({ auth_config: { enable_username_password: true, enable_email_code_login: false, enable_google_login: false }, password_policy: {} });
}
export function mfaSession() {
  throw new Error('Multi-factor authentication is not configured.');
}
