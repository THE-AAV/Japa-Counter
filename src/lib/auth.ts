import { Capacitor } from '@capacitor/core';
import { CapacitorNeon } from '@capgo/capacitor-neon';
import { createAuthClient } from '@neon/auth';
import { BetterAuthReactAdapter } from '@neon/auth/react/adapters';

export interface AuthUser {
  uid: string;
  email: string | null;
  name: string | null;
}

type AuthListener = (user: AuthUser | null) => void;

const configuredNeonAuthUrl =
  (import.meta.env.VITE_NEON_AUTH_URL as string | undefined)?.trim() ?? '';

function normalizeNeonAuthUrl(value: string): string {
  if (!value) return '';
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return '';
    return url.toString().replace(/\/+$/, '');
  } catch {
    return '';
  }
}

const neonAuthUrl = normalizeNeonAuthUrl(configuredNeonAuthUrl);

export const authClient = createAuthClient(neonAuthUrl, {
  adapter: BetterAuthReactAdapter({
    fetchOptions: {
      credentials: 'include',
    },
  }),
});

const listeners = new Set<AuthListener>();
let nativeInitialized = false;
let currentUser: AuthUser | null = null;

function getOAuthRedirectUrl(): string {
  const apiBase = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim();
  if (apiBase && /^https?:\/\//i.test(apiBase)) {
    const origin = apiBase.replace(/\/api\/?$/, '').replace(/\/+$/, '');
    return `${origin}/auth/callback`;
  }
  throw new Error('VITE_API_BASE_URL must be an absolute URL for native Google sign-in.');
}

function notifyListeners(user: AuthUser | null) {
  currentUser = user;
  listeners.forEach((cb) => cb(user));
}

function mapUser(
  raw: { id?: string; email?: string | null; name?: string | null } | null | undefined
): AuthUser | null {
  if (!raw?.id) return null;
  return {
    uid: raw.id,
    email: raw.email ?? null,
    name: raw.name ?? null,
  };
}

export async function initAuth(): Promise<AuthUser | null> {
  if (Capacitor.isNativePlatform()) {
    if (!nativeInitialized) {
      await CapacitorNeon.initialize({ authUrl: neonAuthUrl });
      nativeInitialized = true;

      await CapacitorNeon.addListener('authStateChange', (event) => {
        notifyListeners(mapUser(event.session?.user));
      });
    }

    const { session } = await CapacitorNeon.getSession();
    const mapped = session?.accessToken ? mapUser(session.user) : null;
    notifyListeners(mapped);
    return mapped;
  }

  try {
    const { data, error } = await authClient.getSession();
    if (error || !data?.user) {
      notifyListeners(null);
      return null;
    }
    const mapped = mapUser(data.user);
    notifyListeners(mapped);
    return mapped;
  } catch {
    notifyListeners(null);
    return null;
  }
}

export function onAuthStateChange(callback: AuthListener): () => void {
  listeners.add(callback);
  return () => {
    listeners.delete(callback);
  };
}

function ensureNeonAuthUrl(): string {
  if (!neonAuthUrl) {
    throw new Error(
      configuredNeonAuthUrl
        ? 'VITE_NEON_AUTH_URL must be a valid absolute HTTP or HTTPS URL. Check the deployment settings and redeploy.'
        : 'VITE_NEON_AUTH_URL is not set in this build. Add it in Vercel Environment Variables (Production) and redeploy.'
    );
  }
  return neonAuthUrl;
}

export function getFriendlyAuthError(error: unknown, fallback: string): string {
  if (!(error instanceof Error)) return fallback;
  const detail = `${error.name} ${error.message}`.toLowerCase();
  if (/network|fetch|dns|resolve|enotfound|eai_again|name_not_resolved|host|load failed/i.test(detail)) {
    return 'The sign-in service is unreachable right now. Check your internet connection and try again.';
  }
  return error.message || fallback;
}

export async function signInWithEmail(email: string, password: string): Promise<AuthUser> {
  ensureNeonAuthUrl();
  if (Capacitor.isNativePlatform()) {
    const { user } = await CapacitorNeon.signInWithPassword({ email, password });
    const mapped = mapUser(user);
    if (!mapped) throw new Error('Sign-in failed.');
    notifyListeners(mapped);
    return mapped;
  }

  const { data, error } = await authClient.signIn.email({ email, password });
  if (error) {
    throw new Error(error.message ?? 'Sign-in failed.');
  }
  const mapped = mapUser(data?.user);
  if (!mapped) throw new Error('Invalid session returned.');
  notifyListeners(mapped);
  return mapped;
}

export async function signUpWithEmail(email: string, password: string): Promise<AuthUser> {
  ensureNeonAuthUrl();
  const defaultName = email.split('@')[0];

  if (Capacitor.isNativePlatform()) {
    const { user } = await CapacitorNeon.signUp({
      email,
      password,
      name: defaultName,
    });
    const mapped = mapUser(user);
    if (!mapped) throw new Error('Sign-up succeeded; please verify your email or sign in.');
    notifyListeners(mapped);
    return mapped;
  }

  const { data, error } = await authClient.signUp.email({
    email,
    password,
    name: defaultName,
  });
  if (error) {
    throw new Error(error.message ?? 'Account creation failed.');
  }
  const mapped = mapUser(data?.user);
  if (!mapped) throw new Error('Account created; please sign in.');
  notifyListeners(mapped);
  return mapped;
}

export async function signInWithGoogle(): Promise<void> {
  ensureNeonAuthUrl();
  if (Capacitor.isNativePlatform()) {
    await CapacitorNeon.signInWithOAuth({
      provider: 'google',
      redirectTo: getOAuthRedirectUrl(),
    });
    return;
  }

  const { error } = await authClient.signIn.social({
    provider: 'google',
    callbackURL: window.location.origin,
  });
  if (error) {
    throw new Error(error.message ?? 'Google sign-in failed.');
  }
}

export async function signOutUser(): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    await CapacitorNeon.signOut();
  } else {
    await authClient.signOut().catch(() => {});
  }
  notifyListeners(null);
}

async function getBearerToken(): Promise<string> {
  if (Capacitor.isNativePlatform()) {
    const { session } = await CapacitorNeon.getSession();
    if (!session?.accessToken) {
      throw new Error('User is not authenticated.');
    }
    return session.accessToken;
  }

  const { data, error } = await authClient.getSession();
  const token = (data?.session as { token?: string } | undefined)?.token;
  if (error || !token) {
    throw new Error('User is not authenticated.');
  }
  return token;
}

export async function authFetch(path: string, options: RequestInit = {}): Promise<Response> {
  if (!currentUser) {
    throw new Error('User is not authenticated.');
  }

  const token = await getBearerToken();
  const configuredApiBase = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim();
  if (
    Capacitor.isNativePlatform() &&
    (!configuredApiBase || !/^https?:\/\//i.test(configuredApiBase))
  ) {
    throw new Error('VITE_API_BASE_URL must be an absolute URL for native API requests.');
  }
  let baseUrl = (configuredApiBase ?? '/api').replace(/\/+$/, '');

  // Guard against a localhost VITE_API_BASE_URL leaking into a deployed web origin
  if (
    !Capacitor.isNativePlatform() &&
    typeof window !== 'undefined' &&
    window.location.hostname !== 'localhost' &&
    window.location.hostname !== '127.0.0.1' &&
    /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i.test(baseUrl)
  ) {
    baseUrl = '/api';
  }

  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const finalPath =
    baseUrl.endsWith('/api') && normalizedPath.startsWith('/api/')
      ? normalizedPath.slice(4)
      : normalizedPath;

  const headers = new Headers(options.headers);
  headers.set('Authorization', `Bearer ${token}`);
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  return fetch(`${baseUrl}${finalPath}`, {
    ...options,
    headers,
  });
}
