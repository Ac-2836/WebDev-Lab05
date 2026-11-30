import { Message } from './model.js';

const toEvent = (doc) => ({
  _id: doc._id.toString(),
  roomId: doc.roomId,
  senderUid: doc.senderUid,
  senderName: doc.senderName,
  role: doc.role,
  text: doc.text,
  createdAt: doc.createdAt,
});

// Push, not poll: every insert into messages fans out to room-<roomId>.
// On error the stream reopens after retryMs and resumes after the last
// event it saw, so no insert is skipped. Returns a close function.
export function watchMessages({ pusher, retryMs = 2000 }) {
  let stream;
  let resumeAfter;
  let timer;
  let closed = false;

  const open = () => {
    stream = Message.watch([{ $match: { operationType: 'insert' } }], {
      ...(resumeAfter && { resumeAfter }),
    });
    stream.on('change', async (change) => {
      resumeAfter = change._id;
      const doc = change.fullDocument;
      try {
        const channel = `room-${doc.roomId}`;
        await pusher.trigger(channel, 'chat-message', toEvent(doc));
      } catch (err) {
        console.error('Pusher trigger failed:', err.message);
      }
    });
    stream.on('error', (err) => {
      console.error('Change stream error, reopening:', err.message);
      stream.close().catch(() => {});
      if (!closed) timer = setTimeout(open, retryMs);
    });
  };

  open();
  return () => {
    closed = true;
    clearTimeout(timer);
    return stream.close();
  };
}
