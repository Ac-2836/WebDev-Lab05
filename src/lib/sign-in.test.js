import { beforeEach, describe, expect, it, vi } from 'vitest';
import { completeRedirectSignIn, signInWithGoogle } from './sign-in.js';

const popup = vi.fn();
const redirect = vi.fn();
const redirectResult = vi.fn();
vi.mock('firebase/auth', () => ({
  signInWithPopup: (...args) => popup(...args),
  signInWithRedirect: (...args) => redirect(...args),
  getRedirectResult: (...args) => redirectResult(...args),
}));
vi.mock('./firebase.js', () => ({ auth: { app: 'test' }, googleProvider: {} }));

const authError = (code) => Object.assign(new Error(code), { code });
const settled = (promise) =>
  Promise.race([
    promise.then(() => 'settled'),
    new Promise((resolve) => setTimeout(() => resolve('pending'), 20)),
  ]);

beforeEach(() => {
  popup.mockReset();
  redirect.mockReset().mockResolvedValue(undefined);
  redirectResult.mockReset();
});

describe('signInWithGoogle', () => {
  it('returns the user from the popup', async () => {
    popup.mockResolvedValue({ user: { uid: 'u1' } });
    await expect(signInWithGoogle()).resolves.toEqual({ uid: 'u1' });
    expect(redirect).not.toHaveBeenCalled();
  });

  it('falls back to a redirect when popups are unavailable', async () => {
    for (const code of [
      'auth/popup-blocked',
      'auth/operation-not-supported-in-environment',
    ]) {
      redirect.mockClear();
      popup.mockRejectedValueOnce(authError(code));
      // The page leaves for Google, so the promise is left pending.
      expect(await settled(signInWithGoogle())).toBe('pending');
      expect(redirect).toHaveBeenCalledTimes(1);
    }
  });

  it('rethrows other errors such as a closed popup', async () => {
    popup.mockRejectedValue(authError('auth/popup-closed-by-user'));
    await expect(signInWithGoogle()).rejects.toThrow(
      'auth/popup-closed-by-user'
    );
    expect(redirect).not.toHaveBeenCalled();
  });
});

describe('completeRedirectSignIn', () => {
  it('returns null when no redirect was pending', async () => {
    redirectResult.mockResolvedValue(null);
    await expect(completeRedirectSignIn()).resolves.toBeNull();
  });

  it('returns the user after a redirect and surfaces its errors', async () => {
    redirectResult.mockResolvedValueOnce({ user: { uid: 'u2' } });
    await expect(completeRedirectSignIn()).resolves.toEqual({ uid: 'u2' });
    redirectResult.mockRejectedValueOnce(authError('auth/unauthorized-domain'));
    await expect(completeRedirectSignIn()).rejects.toThrow(
      'auth/unauthorized-domain'
    );
  });
});
