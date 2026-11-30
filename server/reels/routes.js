import { Router } from 'express';
import { EvidenceReel } from './model.js';

export function createReelsRouter() {
  const router = Router();

  router.get('/api/v2/reels', async (req, res) => {
    // insertMany gives equal createdAt values; _id breaks the tie so every
    // request returns the same order.
    const reels = await EvidenceReel.find()
      .sort({ createdAt: 1, _id: 1 })
      .lean();
    res.status(200).json(reels);
  });

  // Atomic $inc: no read-modify-write, so parallel clicks never lose a vote.
  // A malformed id throws a CastError, which the error middleware maps to 400.
  router.patch('/api/v2/reels/:id/endorse', async (req, res) => {
    const updated = await EvidenceReel.findByIdAndUpdate(
      req.params.id,
      { $inc: { endorsements: 1 } },
      { new: true, runValidators: true }
    );
    if (!updated) return res.status(404).json({ error: 'Reel not found' });
    res.status(200).json(updated);
  });

  return router;
}
