import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export const OperationType = {
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  LIST: 'list',
  GET: 'get',
  WRITE: 'write',
};

export function handleFirestoreError(error, operationType, path) {
  const u = auth.currentUser;
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo: {
      userId: u?.uid ?? null,
      email: u?.email ?? null,
      emailVerified: u?.emailVerified ?? null,
      isAnonymous: u?.isAnonymous ?? null,
      tenantId: u?.tenantId ?? null,
      providerInfo:
        u?.providerData?.map((p) => ({
          providerId: p.providerId ?? null,
          email: p.email ?? null,
        })) || [],
    },
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function isEmbeddedPreview() {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export function getStandaloneUrl() {
  if (typeof window === 'undefined') return '';
  const url = new URL(window.location.href);
  if (url.hostname === '127.0.0.1') {
    url.hostname = 'localhost';
  }
  return url.toString();
}

const POPUP_FALLBACK_CODES = new Set([
  'auth/popup-blocked',
  'auth/popup-closed-by-user',
  'auth/cancelled-popup-request',
  'auth/unauthorized-domain',
]);

export async function signInWithGoogle() {
  if (typeof window === 'undefined') {
    return { user: null, error: 'Sign-in is only available in the browser.', fallbackUrl: '' };
  }

  const standaloneUrl = new URL(window.location.href);
  if (standaloneUrl.hostname === '127.0.0.1') {
    standaloneUrl.hostname = 'localhost';
    window.location.replace(standaloneUrl.toString());
    return { user: null, error: '', fallbackUrl: standaloneUrl.toString() };
  }

  try {
    const result = await signInWithPopup(auth, googleProvider);
    return { user: result.user, error: '', fallbackUrl: '' };
  } catch (err) {
    const code = err?.code || '';
    const showFallback = isEmbeddedPreview() || POPUP_FALLBACK_CODES.has(code);
    let message = 'Could not complete Google sign-in. Please try again.';
    if (code === 'auth/popup-blocked') {
      message = 'The sign-in popup was blocked by your browser.';
    } else if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
      message = 'Sign-in popup was closed before completing.';
    } else if (code === 'auth/unauthorized-domain') {
      message = 'This domain is not yet authorized for sign-in.';
    } else if (err?.message) {
      message = err.message;
    }
    return {
      user: null,
      error: message,
      code,
      fallbackUrl: showFallback ? getStandaloneUrl() : '',
    };
  }
}

export async function signOutUser() {
  await signOut(auth);
}
