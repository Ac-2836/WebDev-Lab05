import { initializeApp } from 'firebase-admin/app';
import { fileURLToPath } from 'node:url';
import Pusher from 'pusher';
import { createApp } from './app.js';
import { watchMessages } from './chat/change-stream.js';
import { createChatRouter } from './chat/routes.js';
import { connectMongo } from './db-connect.js';
import { createReelsRouter } from './reels/routes.js';
import { seedReels } from './reels/seed.js';
import { AppealSignature } from './reels/signature-model.js';

const { PORT, CLIENT_ORIGIN, MONGODB_URI } = process.env;
if (!PORT || !CLIENT_ORIGIN) {
  throw new Error('PORT and CLIENT_ORIGIN must be set (see .env.example)');
}
if (!MONGODB_URI) throw new Error('MONGODB_URI missing');

// Project id only: token checks need no service-account secret.
initializeApp({ projectId: process.env.FIREBASE_PROJECT_ID });

await connectMongo(MONGODB_URI);
await seedReels();
// Build the unique index before the first signature can race past it.
await AppealSignature.init();

const pusher = new Pusher({
  appId: process.env.PUSHER_APP_ID,
  key: process.env.PUSHER_KEY,
  secret: process.env.PUSHER_SECRET,
  cluster: process.env.PUSHER_CLUSTER ?? 'mt1',
  useTLS: process.env.PUSHER_USE_TLS !== 'false',
  // Host/port only for a local soketi; hosted Pusher uses the cluster.
  ...(process.env.PUSHER_HOST && {
    host: process.env.PUSHER_HOST,
    port: process.env.PUSHER_PORT,
  }),
});
const stopWatching = watchMessages({ pusher });

// SERVE_CLIENT=true (Render): the same service serves the Vite build.
const staticDir =
  process.env.SERVE_CLIENT === 'true'
    ? fileURLToPath(new URL('../dist', import.meta.url))
    : undefined;

const app = createApp({
  clientOrigin: CLIENT_ORIGIN,
  routers: [createReelsRouter(), createChatRouter()],
  staticDir,
});
const server = app.listen(Number(PORT), () => {
  console.log(`API listening on http://localhost:${PORT}`);
});

// Render sends SIGTERM on deploys and restarts; Ctrl+C sends SIGINT.
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, async () => {
    server.close();
    await stopWatching();
    process.exit(0);
  });
}
