import { getAuth } from 'firebase-admin/auth';

// Default verifier: firebase-admin checks signature, expiry and project.
// FIREBASE_AUTH_EMULATOR_HOST makes it accept Auth Emulator tokens in dev.
export const verifyWithFirebase = (token) => getAuth().verifyIdToken(token);

// Runs before any MongoDB write: no valid token, no write.
export function createTokenGuard(verifyToken = verifyWithFirebase) {
  return async function verifyFirebaseToken(req, res, next) {
    const authHeader = req.headers.authorization ?? '';
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Missing token' });
    }
    try {
      req.user = await verifyToken(authHeader.slice('Bearer '.length));
    } catch {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    next();
  };
}
