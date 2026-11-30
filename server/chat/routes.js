import { Router } from 'express';
import { createTokenGuard } from '../middleware/verify-firebase-token.js';
import { Message, ROOMS, TEXT_MAX } from './model.js';

const knownRoom = (req, res, next) =>
  ROOMS.includes(req.params.roomId)
    ? next()
    : res.status(404).json({ error: 'Unknown room' });

export function createChatRouter({ verifyToken } = {}) {
  const router = Router();
  const guard = createTokenGuard(verifyToken);

  router.get('/api/rooms/:roomId/messages', knownRoom, async (req, res) => {
    const messages = await Message.find({ roomId: req.params.roomId })
      .sort({ createdAt: 1 })
      .limit(200)
      .lean();
    res.status(200).json(messages);
  });

  router.post(
    '/api/rooms/:roomId/messages',
    knownRoom,
    guard,
    async (req, res) => {
      const text = req.body?.text;
      const trimmed = typeof text === 'string' ? text.trim() : '';
      if (!trimmed || trimmed.length > TEXT_MAX) {
        return res
          .status(400)
          .json({ error: `Text must be 1-${TEXT_MAX} characters` });
      }
      // Sender comes from the verified token, never from the body.
      const { uid, name, email } = req.user;
      const message = await Message.create({
        roomId: req.params.roomId,
        senderUid: uid,
        senderName: name ?? email ?? 'Anonymous',
        text: trimmed,
      });
      res.status(201).json(message);
    }
  );

  return router;
}
