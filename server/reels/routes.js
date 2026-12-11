import { createHash } from 'node:crypto';
import { Router } from 'express';
import { createTokenGuard } from '../middleware/verify-firebase-token.js';
import { EvidenceReel } from './model.js';
import { AppealSignature } from './signature-model.js';

const DUPLICATE_KEY = 11000;

// Slide 30: a SHA-256 fingerprint of the client address and the account.
export const voterHashOf = (ip, uid) =>
  createHash('sha256').update(`${ip}${uid}`).digest('hex');

export function createReelsRouter({ verifyToken } = {}) {
  const router = Router();
  const guard = createTokenGuard(verifyToken);

  router.get('/api/v2/reels', async (req, res) => {
    // insertMany gives equal createdAt values; _id breaks the tie so every
    // request returns the same order.
    const reels = await EvidenceReel.find()
      .sort({ createdAt: 1, _id: 1 })
      .lean();
    res.status(200).json(reels);
  });

  // Insert the signature first; only a new one may touch the counter.
  // A malformed id throws a CastError, which the error middleware maps to 400.
  router.post('/api/v2/reels/:id/signatures', guard, async (req, res) => {
    const { id } = req.params;
    if (!(await EvidenceReel.exists({ _id: id }))) {
      return res.status(404).json({ error: 'Reel not found' });
    }
    try {
      await AppealSignature.create({
        reelId: id,
        voterHash: voterHashOf(req.ip, req.user.uid),
      });
    } catch (err) {
      if (err.code === DUPLICATE_KEY) {
        return res.status(409).json({ error: 'Already signed' });
      }
      throw err;
    }
    const updated = await EvidenceReel.findByIdAndUpdate(
      id,
      { $inc: { endorsements: 1 } },
      { new: true, runValidators: true }
    );
    res.status(201).json(updated);
  });

  return router;
}
