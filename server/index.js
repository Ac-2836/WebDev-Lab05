import { initializeApp } from 'firebase-admin/app';
import { createApp } from './app.js';
import { createChatRouter } from './chat/routes.js';
import { connectMongo } from './db-connect.js';
import { createReelsRouter } from './reels/routes.js';
import { seedReels } from './reels/seed.js';

const { PORT, CLIENT_ORIGIN, MONGODB_URI } = process.env;
if (!PORT || !CLIENT_ORIGIN) {
  throw new Error('PORT and CLIENT_ORIGIN must be set (see .env.example)');
}
if (!MONGODB_URI) throw new Error('MONGODB_URI missing');

// Project id only: token checks need no service-account secret.
initializeApp({ projectId: process.env.FIREBASE_PROJECT_ID });

await connectMongo(MONGODB_URI);
await seedReels();

const app = createApp({
  clientOrigin: CLIENT_ORIGIN,
  routers: [createReelsRouter(), createChatRouter()],
});
app.listen(Number(PORT), () => {
  console.log(`API listening on http://localhost:${PORT}`);
});
