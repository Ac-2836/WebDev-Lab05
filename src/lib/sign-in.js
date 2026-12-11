import {
  getRedirectResult,
  signInWithPopup,
  signInWithRedirect,
} from 'firebase/auth';
import { auth, googleProvider } from './firebase.js';

// Popups are blocked or missing in in-app browsers (Zalo, Messenger) and
// some mobile browsers; there the whole page goes to Google and back.
const NO_POPUP = new Set([
  'auth/popup-blocked',
  'auth/operation-not-supported-in-environment',
]);

// Resolves with the user after a popup sign-in. After a redirect the page
// unloads, so the promise never settles; completeRedirectSignIn() picks the
// result up on the next load.
export async function signInWithGoogle() {
  try {
    return (await signInWithPopup(auth, googleProvider)).user;
  } catch (err) {
    if (!NO_POPUP.has(err.code)) throw err;
    await signInWithRedirect(auth, googleProvider);
    return new Promise(() => {});
  }
}

// Call once on load: null when no redirect sign-in was pending; throws the
// redirect's error so the page can show it instead of failing silently.
export async function completeRedirectSignIn() {
  const result = await getRedirectResult(auth);
  return result?.user ?? null;
}
