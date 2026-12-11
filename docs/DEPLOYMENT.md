# DEPLOYMENT.md: Lab 05 on Render

One Render web service runs Express and serves the built client from the
same origin. Real-time chat needs MongoDB Atlas (Change Streams), Pusher
Channels, and a Firebase project for Google sign-in. I create every account
and type every secret into the dashboards myself; none of them goes into
git.

Secret values are marked **(secret)**. Firebase web config values are
public by design (they ship inside every Firebase web app), but they are
still set as environment variables, not committed.

## 1. MongoDB Atlas

1. Create a free **M0** cluster (it is a replica set, so Change Streams
   work).
2. Database Access: add a database user with a generated password.
3. Network Access: add `0.0.0.0/0`. Render's free plan has no fixed outbound
   IP; the database user and password are what protect the data.
4. Connect -> Drivers: copy the `mongodb+srv://...` string and put the
   database name `lab5` before the `?`. This is `MONGODB_URI` **(secret)**.

## 2. Pusher Channels

1. Create a Channels app (free Sandbox plan) and pick a cluster close to
   the users (for example `ap1`).
2. App Keys: note `app_id`, `key`, `secret` **(secret)** and `cluster`.

## 3. Firebase

1. Create a project; note its **project id**.
2. Project settings -> Your apps -> add a **Web** app; note `apiKey`,
   `authDomain`, `appId`.
3. Authentication -> Sign-in method: enable **Google**.
4. Authentication -> Settings -> Authorized domains: add the Render host,
   for example `webdev-lab05.onrender.com` (after step 4.1 gives the name).

No service-account key is needed: `firebase-admin` verifies ID tokens with
the project id and Google's public certificates.

## 4. Render web service

1. New -> Web Service -> connect `Ac-2836/WebDev-Lab05`, branch `main`.
2. Runtime **Node**; Build command `npm ci --include=dev && npm run build`;
   Start command `npm start`; Health check path `/api/health`; plan Free.
3. Environment variables (Render -> Environment). The `VITE_*` values are
   read at build time, so set them before the first build.

| Variable | Value |
|---|---|
| `NODE_VERSION` | `22` |
| `SERVE_CLIENT` | `true` |
| `CLIENT_ORIGIN` | `https://<service>.onrender.com` |
| `MONGODB_URI` | Atlas string from 1.4 **(secret)** |
| `PUSHER_APP_ID` | from 2.2 |
| `PUSHER_KEY` | from 2.2 |
| `PUSHER_SECRET` | from 2.2 **(secret)** |
| `PUSHER_CLUSTER` | from 2.2 |
| `FIREBASE_PROJECT_ID` | from 3.1 |
| `VITE_API_URL` | do not add it: unset means same origin |
| `VITE_PUSHER_KEY` | same as `PUSHER_KEY` |
| `VITE_PUSHER_CLUSTER` | same as `PUSHER_CLUSTER` |
| `VITE_FIREBASE_API_KEY` | from 3.2 |
| `VITE_FIREBASE_AUTH_DOMAIN` | from 3.2 |
| `VITE_FIREBASE_PROJECT_ID` | from 3.1 |
| `VITE_FIREBASE_APP_ID` | from 3.2 |

Leave the local-only variables unset in production: `PUSHER_HOST`,
`PUSHER_PORT`, `PUSHER_USE_TLS`, `FIREBASE_AUTH_EMULATOR_HOST`,
`VITE_PUSHER_HOST`, `VITE_PUSHER_PORT`, `VITE_FIREBASE_AUTH_EMULATOR_URL`.
`PORT` is provided by Render.

4. Deploy. The log should end with `API listening on ...`; on first start
   the server seeds the four case reels and builds the signature index.
5. If the service name changed `CLIENT_ORIGIN` or the authorized domain,
   fix them and redeploy.

## 5. After deploying

- Check `https://<service>.onrender.com/api/health` returns
  `{"status":"ok"}`.
- Run the production checklist in `docs/project-rules.md` section 10 and
  record it in `docs/VERIFICATION.md` (Task H3.5).
- Free plan: the service sleeps after about 15 minutes without traffic and
  the first request then takes up to about a minute; the Change Stream is
  reopened at every start.

## Local stack (for comparison)

`.env.example` documents the local equivalents: MongoDB replica set and
soketi in Docker, the Firebase Auth Emulator with project `demo-lab5`.
