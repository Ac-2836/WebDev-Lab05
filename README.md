# WebDev Lab 05

Pure reducer architecture, short-video reels, real-time chat and the agentic
web (React 19 + Vite, Express 5 + Mongoose 8).

## Local development

Needs Docker (MongoDB replica set and soketi) and the Firebase CLI for the
Auth Emulator; the commands are in `.env.example`.

```
npm install
cp .env.example .env
firebase emulators:start --only auth --project demo-lab5
npm run server   # API on http://localhost:3001
npm run dev      # client on http://localhost:5173
npm test
```

## Production

One Render web service: `npm ci --include=dev && npm run build`, then
`npm start` with `SERVE_CLIENT=true` serves the API and the client from one
origin. Step-by-step setup (MongoDB Atlas, Pusher, Firebase, Render) is in
[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

Each part has its own link on the deployed site:

| Part | Path |
|---|---|
| In-class evidence dashboard | `/?tab=evidence` |
| HW 1 telemetry reels | `/?tab=reels` |
| HW 2 agent directory | `/llms.txt`, `/robots.txt` (tools register on every tab) |
| HW 3 multi-room chat | `/?tab=chat` |

## Docs

`docs/project-rules.md`, `docs/TASK_DECOMPOSITION.md`,
`docs/AI_FAILURE_AUDIT.md`, `docs/VERIFICATION.md`, `docs/DEPLOYMENT.md`.
