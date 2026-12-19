import { AdminSession } from '../types';

export interface AuthProviderConfig {
  googleClientId: string;
  firebaseApiKey: string;
  firebaseAuthDomain: string;
  firebaseProjectId: string;
  firebaseAppId: string;
  hasRealConfig: boolean;
}

/**
 * Reads optional Google OAuth / Firebase Auth configuration from Vite env vars.
 * When keys are omitted, the Admin Login tab defaults to the clearly labeled
 * `mockGoogleSignIn` fallback so preview sessions work immediately.
 */
export function getAuthProviderConfig(): AuthProviderConfig {
  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';
  const firebaseApiKey = import.meta.env.VITE_FIREBASE_API_KEY || '';
  const firebaseAuthDomain = import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '';
  const firebaseProjectId = import.meta.env.VITE_FIREBASE_PROJECT_ID || '';
  const firebaseAppId = import.meta.env.VITE_FIREBASE_APP_ID || '';

  const hasRealConfig = Boolean(
    googleClientId || (firebaseApiKey && firebaseAuthDomain && firebaseProjectId)
  );

  return {
    googleClientId,
    firebaseApiKey,
    firebaseAuthDomain,
    firebaseProjectId,
    firebaseAppId,
    hasRealConfig,
  };
}

export interface MockGoogleAccountOption {
  name: string;
  email: string;
}

export const MOCK_ADMIN_ACCOUNTS: MockGoogleAccountOption[] = [
  { name: 'Alex Morgan', email: 'alex.morgan@fuelvend.io' },
  { name: 'Rachel Chen', email: 'rachel.chen@fuelvend.io' },
];

/**
 * Preview-safe mock Google Sign-In fallback.
 * Swap this call for Firebase `signInWithPopup(auth, new GoogleAuthProvider())`
 * or Google Identity Services once real keys are provided in `.env`.
 */
export async function mockGoogleSignIn(
  account: MockGoogleAccountOption = MOCK_ADMIN_ACCOUNTS[0]
): Promise<AdminSession> {
  await new Promise((resolve) => setTimeout(resolve, 420));
  return {
    adminId: `ADM-${Math.abs(account.email.length * 417 + 1024) % 9000 + 1000}`,
    name: account.name,
    email: account.email,
    authMode: 'mock_google',
    loginAt: new Date().toISOString(),
  };
}

/**
 * Entry point for real Google OAuth / Firebase Auth flow.
 * Throws an actionable configuration error when credentials are not yet set,
 * prompting the UI to surface the `mockGoogleSignIn` fallback toggle.
 */
export async function signInAdminWithGoogle(options: {
  useMockFallback: boolean;
  mockAccount?: MockGoogleAccountOption;
}): Promise<AdminSession> {
  if (options.useMockFallback) {
    return mockGoogleSignIn(options.mockAccount);
  }

  const config = getAuthProviderConfig();
  if (!config.hasRealConfig) {
    throw new Error(
      'Google OAuth / Firebase keys are not configured. Enable the mockGoogleSignIn fallback toggle or add VITE_GOOGLE_CLIENT_ID / VITE_FIREBASE_* variables to .env.'
    );
  }

  // Real Google OAuth / Firebase Auth hook point:
  // When Firebase SDK is installed and configured:
  //   const app = initializeApp({ apiKey, authDomain, projectId, appId });
  //   const result = await signInWithPopup(getAuth(app), new GoogleAuthProvider());
  //   return { adminId: result.user.uid, name: ..., email: ..., authMode: 'google_oauth', loginAt: ... };
  throw new Error(
    'Real Google OAuth provider config detected. Wire Firebase signInWithPopup or GIS token handler inside src/config/authConfig.ts.'
  );
}
