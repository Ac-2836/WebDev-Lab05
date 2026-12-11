# TASK_DECOMPOSITION.md: Lab 05

Work Breakdown Structure. One row = one atomic subtask = one AI prompt = one
verified commit. Tick a task only after I have verified it.

**Level:** Core = must master and implement myself; Awareness = understand
for debugging/lookup (Lab 05 3-tier taxonomy). **Commit** messages are used
verbatim. Task IDs: `0.x` setup, `1.x`-`3.x` In-class Sprints 1-3,
`H0.x` homework setup, `H1.x` / `H2.x` / `H3.x` Homework 1-3.

## In-class Sprints

| Task | Level | Scope | Constraint | Commit | Deliverables |
|---|---|---|---|---|---|
| - [x] 0.1 Scaffold project | Awareness | build | React 19 + Vite; `createRoot` + `StrictMode`; Express 5, Mongoose 8, `pusher`, `pusher-js`, `firebase`, `firebase-admin`, `lucide-react` | `chore: init react19 vite scaffold for lab 5` | `package.json`, `vite.config.js`, `index.html`, `src/main.jsx`, `src/App.jsx`, `src/index.css`, `.gitignore`, `README.md` |
| - [x] 0.2 Spec documents | Core | docs | WBS, AI rules, audit template, and env template before any code | `docs(spec): task decomposition, project rules & failure audit initialization` | `docs/TASK_DECOMPOSITION.md`, `docs/project-rules.md`, `docs/AI_FAILURE_AUDIT.md`, `.env.example` |
| - [ ] 1.1 Fail test for app reducer | Core | sprint1 | Pure `appReducer`: theme toggle, page change, filter change resets page to 1, duplicate message `_id` ignored, unknown action returns the same state; red before 1.2 | `test(sprint1): add fail test for pure app reducer` | `src/context/app-reducer.test.js` |
| - [ ] 1.2 Pure reducer and split context | Core | sprint1 | `useReducer(appReducer, initialState)`; `AppStateContext` + `AppDispatchContext`; hooks throw outside the provider; `dataset.theme` synced on `[state.theme]` | `feat(sprint1): add pure app reducer with split state and dispatch contexts` | `src/context/app-reducer.js`, `src/context/AppProvider.jsx` |
| - [ ] 1.3 Fail test for derived pagination | Core | sprint1 | Pure `paginate(list, { filterTag, page, pageSize })` returns `{ items, totalPages, page }`; filter by tag, slice, at least 1 page, out-of-range page clamped; red before 1.4 | `test(sprint1): add fail test for derived pagination` | `src/components/paginate.test.js` |
| - [ ] 1.4 Evidence dashboard shell | Core | sprint1 | `EvidenceGrid` derives page during render (zero effects), `key={item._id}`; tag filter + pager dispatch actions; `memo` `ThemeToggle` never renders on page change; `100dvh`, `@container`, 44px targets | `feat(sprint1): add evidence dashboard with zero-effect pagination` | `src/components/paginate.js`, `EvidenceGrid.jsx`, `ThemeToggle.jsx`, `AppShell.jsx`, `src/data/evidence.js`, CSS Modules |
| - [ ] 2.1 Fail test for reels API | Awareness | sprint2 | `GET /api/v2/reels` 200; `PATCH /api/v2/reels/:id/endorse` 200 +1, 404 unknown id, 400 malformed id; 25 parallel endorsements raise the count by exactly 25; red before 2.2 | `test(sprint2): add fail test for atomic endorse api` | `server/reels/reels-api.test.js` |
| - [ ] 2.2 Reels model and atomic endorse | Awareness | sprint2 | Slide 25 schema + compound index; `findByIdAndUpdate` + `$inc`, `{ new: true, runValidators: true }`; no read-modify-write; seed reels; `MONGODB_URI` guard | `feat(sprint2): add evidence reel model and atomic endorse endpoint` | `server/reels/model.js`, `routes.js`, `seed.js`, `server/app.js`, `server/index.js`, `server/db-connect.js` |
| - [ ] 2.3 60fps reels feed | Core | sprint2 | `IntersectionObserver` 0.75 play/pause with `play().catch()` muted fallback and `disconnect()`; `100dvh` scroll-snap feed, `object-fit: cover`; `translate3d` marquee stopped by reduced motion; endorse button wired to the API with `aria-pressed` playback toggle | `feat(sprint2): add handcam reels feed with intersection observer autoplay` | `src/components/ReelCard.jsx`, `ReelsFeed.jsx`, `src/api/reels.js`, `public/reels/*`, CSS Module |
| - [ ] 3.1 Fail test for chat API | Awareness | sprint3 | `GET /api/rooms/:roomId/messages` 200; `POST` 401 without/invalid token (nothing written), 400 blank or over 500 chars, 201 with sender from the token and extra fields dropped; red before 3.2 | `test(sprint3): add fail test for token-guarded chat api` | `server/chat/chat-api.test.js` |
| - [ ] 3.2 Message model and token guard | Awareness | sprint3 | Slide 14 schema with `timestamps`; `verifyFirebaseToken` middleware with injectable verifier; whitelisted body | `feat(sprint3): add message model and firebase token guard` | `server/chat/model.js`, `routes.js`, `server/middleware/verify-firebase-token.js` |
| - [ ] 3.3 Change stream broadcast | Awareness | sprint3 | `Message.watch([$match insert])` -> `pusher.trigger('room-<id>', 'chat-message', { _id, ... })`; reopen after error; closed on shutdown | `feat(sprint3): broadcast new messages from mongodb change streams` | `server/chat/change-stream.js`, `server/index.js` |
| - [ ] 3.4 Fail test for realtime hook | Core | sprint3 | `useRealtimeRoom(roomId)`: one client per room; re-render with new messages keeps the same client; room change and unmount call `unbind_all`, `unsubscribe`, `disconnect`; event dispatches `APPEND_MESSAGE`; red before 3.5 | `test(sprint3): add fail test for leak-free realtime room hook` | `src/hooks/useRealtimeRoom.test.jsx` |
| - [ ] 3.5 Realtime chat workspace | Core | sprint3 | Hook deps `[roomId, dispatch]`; keys from `import.meta.env.VITE_PUSHER_*`; Firebase v10 modular auth (`signInWithPopup`), emulator in dev; room switcher, labelled composer, `aria-live="polite"` log | `feat(sprint3): add realtime chat workspace with firebase auth` | `src/hooks/useRealtimeRoom.js`, `src/lib/firebase.js`, `src/components/ChatWorkspace.jsx`, `src/api/chat.js`, CSS Module |
| - [ ] 3.6 Fail test for WebMCP tools | Core | sprint3 | No-op without `navigator.modelContext`; `searchEvidenceClips` registered with `readOnlyHint: true`; `sendSupportMessage` awaits `requestUserInteraction` before posting and throws without posting when declined; both unregistered on unmount; red before 3.7 | `test(sprint3): add fail test for webmcp tools and consent gate` | `src/hooks/useWebMcpTools.test.jsx` |
| - [ ] 3.7 WebMCP tools and llms.txt | Core | sprint3 | Slide 15/27 contracts; consent before any network write; `public/llms.txt` with API, rate limits and agent policy | `feat(sprint3): expose webmcp evidence and chat tools with consent gate` | `src/hooks/useWebMcpTools.js`, `public/llms.txt` |
| - [ ] 3.8 Sprint verification | Core | docs | ThemeToggle Profiler check; concurrent endorse; single WebSocket across 10+ messages; 375px no horizontal scroll | `docs(verify): record in-class sprint verification` | `docs/VERIFICATION.md` (screenshots stay in git-ignored `evidence/`) |

## Homework 0: Setup

| Task | Level | Scope | Constraint | Commit | Deliverables |
|---|---|---|---|---|---|
| - [ ] H0.1 Homework spec | Core | docs | Rules sections 7-10, homework WBS; In-class frozen at tag `inclass-submission`; branch-per-homework workflow | `docs(spec): add homework rules and task decomposition` | `docs/project-rules.md`, `docs/TASK_DECOMPOSITION.md` |

## Homework 1: #JusticeForHimassTanVuu Telemetry Reels Platform

Branch `hw1/telemetry-reels`, merged into `main` through one pull request.

| Task | Level | Scope | Constraint | Commit | Deliverables |
|---|---|---|---|---|---|
| - [ ] H1.1 Tab in the URL | Core | hw1 | `?tab=evidence\|reels\|chat` read on load and written on change; unknown value falls back to `evidence`; back/forward switch tabs; reducer stays pure | `feat(hw1): sync active tab with the url` | `src/context/AppProvider.jsx`, `src/components/AppShell.jsx`, test |
| - [ ] H1.2 Telemetry fields and case data | Awareness | hw1 | `EvidenceReel` gains `player`, `stage`, `zone`, `syncOffsetMs` with validators; seed is the fictional 2026-09-23 case and updates existing reels; UI notes the case is fictional | `feat(hw1): add stage and telemetry fields to evidence reels` | `server/reels/model.js`, `server/reels/seed.js` |
| - [ ] H1.3 Fail test for signatures | Awareness | hw1 | `POST /api/v2/reels/:id/signatures`: 401 without/forged token; 400 malformed id; 404 unknown reel with no signature stored; 201 and +1 first time; 409 and +0 on repeat; 20 parallel requests from one voter give 1 signature and +1; red before H1.4 | `test(hw1): add fail test for idempotent appeal signatures` | `server/reels/signatures-api.test.js` |
| - [ ] H1.4 Idempotent signatures | Awareness | hw1 | `AppealSignature` with unique `{ reelId, voterHash }`; `voterHash = sha256(req.ip + req.user.uid)`; insert then `$inc`; E11000 -> 409; `trust proxy`; remove `PATCH .../endorse` and its tests; Endorse button signs in first | `feat(hw1): add idempotent appeal signature endpoint` | `server/reels/signature-model.js`, `server/reels/routes.js`, `server/app.js`, `src/api/reels.js`, `src/components/ReelCard.jsx` |
| - [ ] H1.5 Fail test for HUD maths | Core | hw1 | Pure `telemetryBadge(fps)` (59.4 / 55 thresholds, boundaries included) and `calcZoneDelta(deg, zone)` (unknown zone handled); red before H1.6 | `test(hw1): add fail test for telemetry badge and zone delta` | `src/components/telemetry.test.js` |
| - [ ] H1.6 Recoil telemetry HUD | Core | hw1 | `RecoilTelemetryHud({ telemetry, zone })` per slide 30; badge as text and colour; `useMemo` for the delta; CSS `@keyframes` marquee with reduced-motion stop; 4.5:1 contrast on video | `feat(hw1): add recoil telemetry hud overlay` | `src/components/telemetry.js`, `RecoilTelemetryHud.jsx`, CSS Module |
| - [ ] H1.7 Player and stage filter | Core | hw1 | Filters in the URL; one fetch per tab visit with `AbortController`; filtered list derived in render; labelled selects; empty result message; stable `_id` keys | `feat(hw1): filter reels by player and stage` | `src/components/ReelsFeed.jsx`, `src/components/ReelFilters.jsx` |
| - [ ] H1.8 HW 1 verification | Core | docs | Duplicate and parallel signature checks against the real API; HUD badges; filters with deep links; autoplay still one video; Lighthouse and axe; 375 px | `docs(hw1): record telemetry reels verification` | `docs/VERIFICATION.md` (HW 1 section) |

## Homework 2: Agentic WebMCP Evidence & Chat Copilot

Branch `hw2/webmcp-copilot`, cut from `main` after HW 1 is merged.

| Task | Level | Scope | Constraint | Commit | Deliverables |
|---|---|---|---|---|---|
| - [ ] H2.1 Fail test for read APIs | Awareness | hw2 | `GET /api/v2/reels/:id/telemetry` returns sub-second samples (angle, desync, frame delta) and summary; `GET /api/v2/reels/:id/ban-timeline` returns ban log and handcam timestamps; 400 / 404; red before H2.2 | `test(hw2): add fail test for telemetry and ban timeline api` | `server/reels/telemetry-api.test.js` |
| - [ ] H2.2 Telemetry and ban timeline APIs | Awareness | hw2 | Deterministic seeded samples; fictional ban log for 2026-09-23; `.lean()` reads; no writes | `feat(hw2): add reel telemetry and ban timeline endpoints` | `server/reels/telemetry.js`, `server/reels/routes.js`, seed |
| - [ ] H2.3 Fail test for schema check and sanitiser | Core | hw2 | `validateInput(schema, value)` covers type, required, enum, string length, `additionalProperties: false`; `sanitizeAgentText` strips control characters and markup and caps length; injection strings stay inert; red before H2.4 | `test(hw2): add fail test for agent input validation and sanitiser` | `src/agent/validate-input.test.js` |
| - [ ] H2.4 Schema check and sanitiser | Core | hw2 | In-repo JSON Schema subset, no new dependency; pure functions; errors name the field | `feat(hw2): validate and sanitize agent input` | `src/agent/validate-input.js`, `src/agent/sanitize.js` |
| - [ ] H2.5 Fail test for copilot tools | Core | hw2 | Three tools registered only with `modelContext`; two `readOnlyHint: true`; invalid input rejected before any call; `draftCommunityAppeal` asks consent first and stages nothing when declined; read tools capped at 100 calls/min; all unregistered on unmount; red before H2.6 | `test(hw2): add fail test for webmcp copilot tools` | `src/agent/useCopilotTools.test.jsx` |
| - [ ] H2.6 WebMCP copilot toolkit | Core | hw2 | Slide 31 tools without `@webmcp/runtime` (not on npm); `client` from `execute`; agent-facing text marked untrusted; staged draft shown for the human to send | `feat(hw2): register webmcp copilot toolkit` | `src/agent/webmcp-registry.js`, `src/agent/useCopilotTools.js`, draft panel |
| - [ ] H2.7 Agent discovery files | Awareness | hw2 | `llms.txt` lists all tools, endpoints, limits and policy; `robots.txt` allows the site, disallows `/api/`, opts out of AI-training crawlers | `feat(hw2): publish llms.txt and robots.txt agent policy` | `public/llms.txt`, `public/robots.txt` |
| - [ ] H2.8 HW 2 verification | Core | docs | Tool calls through a `modelContext` test double: read tools, schema rejection, consent accept/decline, injection text inert, rate limit; Lighthouse and axe | `docs(hw2): record webmcp copilot verification` | `docs/VERIFICATION.md` (HW 2 section) |

## Homework 3: Multi-Room Real-Time Chat & Production Deploy

Branch `hw3/multiroom-deploy`, cut from `main` after HW 2 is merged.

| Task | Level | Scope | Constraint | Commit | Deliverables |
|---|---|---|---|---|---|
| - [ ] H3.1 Room drawer | Core | hw3 | `@container chatWorkspace (max-width: 600px)` drawer per slide 32; toggle with `aria-expanded` + `aria-controls`; closes on pick and Escape, focus back to the toggle | `feat(hw3): add container query room drawer` | `src/components/ChatWorkspace.jsx`, CSS Module |
| - [ ] H3.2 Bubble contrast and targets | Core | hw3 | Bubbles at least 4.5:1 in both themes; toggle and send at least 44 px; axe 0 violations | `style(hw3): polish chat bubbles and touch targets` | `src/components/ChatWorkspace.module.css` |
| - [ ] H3.3 Production build and config | Awareness | hw3 | Express serves `dist/` with SPA fallback; `trust proxy`; health route; `.env.example` gains the production variables with placeholders; start script for Render | `chore(hw3): serve the client build and add production config` | `server/app.js`, `server/index.js`, `package.json`, `.env.example` |
| - [ ] H3.4 Deployment guide | Awareness | hw3 | Steps for Atlas, Pusher, Firebase (authorized domain) and Render; which variables are secret; I create the accounts and enter the secrets | `docs(hw3): add deployment guide` | `docs/DEPLOYMENT.md`, `README.md` |
| - [ ] H3.5 Production verification | Core | docs | On the deployed URL: 1 WebSocket across 20 messages, 401 for missing/forged tokens, Change Stream delivery, Lighthouse Accessibility at least 95, no secret in git history; HW 3 post-mortem in the audit | `docs(hw3): record production verification` | `docs/VERIFICATION.md` (HW 3 section), `docs/AI_FAILURE_AUDIT.md` |
