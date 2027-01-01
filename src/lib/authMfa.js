import { localBackend } from '@/api/localClient';
export function loginWithMfa(email, password) { return localBackend.auth.login(email, password); }
export async function loginWithGoogle(returnTo) { return localBackend.auth.loginWithProvider('google', returnTo); }
export async function loginWithSocial(provider, returnTo) { return localBackend.auth.loginWithProvider(provider, returnTo); }
export async function signInToManageMfa() { throw new Error('Multi-factor authentication management is not configured in this version.'); }
