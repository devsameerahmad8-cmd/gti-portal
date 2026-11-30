import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";
import { getAuth, signInAnonymously, type Auth } from "firebase/auth";
import { getFirestore, type Firestore } from "firebase/firestore";

/**
 * Firebase client for the GTI portal.
 *
 * Config comes only from NEXT_PUBLIC_FIREBASE_* env vars — never from code
 * and never committed. When any required var is missing the portal runs
 * exactly as before, on browser-local storage (see src/lib/store.tsx).
 * That keeps the live site working before the Firebase project exists and
 * before the Netlify env vars are set.
 *
 * Auth: the portal keeps its own desk-code gate (manager / demo). Firestore
 * access uses Firebase Anonymous sign-in, so the locked rules
 * (firestore.rules: request.auth != null) are satisfied without a second
 * login screen, and the public /verify page works the same way. Anonymous
 * sign-in must be enabled in the Firebase console (Authentication >
 * Sign-in method > Anonymous), alongside Email/Password.
 */

export type FirebaseClients = {
  app: FirebaseApp;
  db: Firestore;
  auth: Auth;
};

function readConfig() {
  return {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY ?? "",
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ?? "",
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? "",
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ?? "",
    messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? "",
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID ?? "",
  };
}

export function isFirebaseConfigured(): boolean {
  const config = readConfig();
  return Boolean(config.apiKey && config.authDomain && config.projectId && config.appId);
}

export function getFirebase(): FirebaseClients | null {
  if (!isFirebaseConfigured()) return null;
  const config = readConfig();
  const app = getApps().length > 0 ? getApp() : initializeApp(config);
  return { app, db: getFirestore(app), auth: getAuth(app) };
}

/** Sign in anonymously so Firestore rules (auth-only) allow the portal. No-op when already signed in. */
export async function ensureFirebaseAuth(auth: Auth): Promise<void> {
  if (auth.currentUser) return;
  await signInAnonymously(auth);
}
