# project-rules.md

My working contract with AI for Lab 05 (In-class sprints and homeworks, one repo). The AI must read and follow this file in full before starting any task. Sections 1-4 are my standing way of working with AI (copied from the master rules); section 5 holds the Lab 05 global rules; section 6 holds the rules specific to the In-class sprints; section 7 holds the rules shared by all homeworks; sections 8-10 hold the rules specific to Homework 1-3.

---

## 1. Mandatory Workflow Contract

### Pipeline: who owns which stage

1. **Functional Slicing** (me): break requirements into small, isolated subtasks in `TASK_DECOMPOSITION.md`.
2. **Contract-First** (me): define interfaces, types, or JSDoc before asking AI to generate code.
3. **Atomic Generation** (AI): generate exactly one function or module for exactly one subtask.
4. **Independent Verification** (me): verify the output with tests, debugging tools, and `git diff`.

### Before generating

- Read `project-rules.md` first. Work only on the subtask named in the prompt; never pick up other subtasks.
- If the task is ambiguous or conflicts with these rules, stop and ask. Do not guess.
- Never change a contract I have provided.

### While generating

- Return only the requested function or module. No extra files, features, dependencies, optimizations, or refactors outside the scope.
- Do not modify code from earlier verified subtasks unless I ask.
- Follow the Code Conventions and Banned Patterns below.
- Never invent APIs. If unsure an API exists, say so explicitly.

### After generating

- Never claim the code is "tested" or "verified". Only I decide a subtask is done.
- No commit until verification is complete.
- If the output is wrong, I log it in `AI_FAILURE_AUDIT.md` first. Then the AI fixes only that subtask, based on the failure evidence I provide.

---

## 2. Roles

### AI

- Primary code generator. Follows my rules and assigned tasks strictly, with no overstepping.
- Joins project planning and documentation/specification discussions only when I ask.

### Me

- Author of the technical contracts that control AI behavior.
- Verifier and tester of everything the AI produces.
- Owner of the ideas and direction of the project: I lead, control, and confirm.

---

## 3. Code Conventions (stack-specific, adjust per project)

Current stack: React 19 + Vite on the client, Node.js + Express 5 + Mongoose 8 on the server, JavaScript (JSX, ES2024), following the Google JS Style Guide.

| Item | Rule |
|---|---|
| Variables, functions, methods, properties | `camelCase` |
| React components, component files | `PascalCase` (`PersonDetail.jsx`, `PersonDetail.module.css`) |
| Custom hooks | `camelCase` with `use` prefix (`useForumMessages`) |
| Module/global constants | `UPPER_SNAKE_CASE` |
| Other files, directories | `kebab-case` |
| Indentation | 2 spaces, no tabs |
| Line length | 80 characters max |
| Semicolons | Required |
| Strings | Single quotes `'...'`; template literals only for interpolation |
| Variable declarations | `const` by default, `let` only when reassigning |
| Exports | Named exports (`export function App()`) |
| DOM | Render text through JSX `{value}` only; never `dangerouslySetInnerHTML` |

### Banned patterns

| Banned | Use instead |
|---|---|
| `var`, implicit globals | `const`, `let` |
| `keypress`, `e.keyCode` | `keydown`, `e.key` / `e.code` |
| Raw `innerHTML` / `dangerouslySetInnerHTML` | JSX text interpolation |
| Inline HTML handlers (`onclick="..."`), manual `addEventListener` on JSX elements | React event props (`onClick`, `onChange`) |

---

## 4. Git Commit Convention

### Format

```
<type>(<scope>): <description>

[optional body: explain why]
```

### Types

| Type | Use when |
|---|---|
| `feat` | Adding a new feature or function |
| `fix` | Fixing a bug |
| `refactor` | Restructuring code without changing behavior |
| `test` | Adding or changing tests or assertions |
| `docs` | Documentation-only changes |
| `style` | Formatting only, no logic change |
| `perf` | Performance improvement |
| `chore` | Maintenance tasks (config, cleanup) |
| `build` | Build system or dependency changes |
| `revert` | Reverting a previous commit |

### Scope

The module or feature area the change touches (for example `auth`, `api`, `ui`). Keep a consistent set per project. Use `docs` for documentation files.

### Writing rules

- Subject line in imperative mood ("implement", not "implemented" or "implements").
- Lowercase, no trailing period, 72 characters max (aim for under 50).
- One subtask per commit, and only after it is verified.
- Never bundle unrelated changes into one commit.
- If a project or course mandates exact commit messages, use them verbatim.
- Write commits in English.

---

## 5. Lab 05 Global Rules (apply to every Lab 05 exercise)

Source: Lab 05 slides (Pure Reducer Architecture, Short-Video Reels,
Real-Time & Agentic Web).

### Tooling

- React 19 + Vite + ES2024. Mount with `createRoot` from `react-dom/client`
  inside `<StrictMode>`. No router: the active view is reducer state
  (`activeTab`), as in the Exercise 0.1 contract.
- Server: Node.js + Express 5 + Mongoose 8 as ES modules (`"type": "module"`).
  Express 5 forwards rejected async handlers to the error middleware, so
  handlers carry no `try/catch` + `next(err)` boilerplate.
- Tests: Vitest (jsdom + `@testing-library/react`); server tests hit a real
  MongoDB test database.
- Real-time transport: the Pusher protocol (`pusher` on the server,
  `pusher-js` in the browser). Locally it runs against soketi in Docker
  (Pusher-compatible, no account needed); a real Pusher app only changes
  the `.env` values.
- MongoDB runs in Docker as a single-node replica set (`lab5-mongo`, port
  27018), because Change Streams need a replica set.
- Auth: Firebase v10+ modular SDK in the browser (`initializeApp`,
  `getAuth`, `signInWithPopup`) and `firebase-admin` `verifyIdToken` on the
  server. Locally both talk to the Firebase Auth Emulator with a `demo-`
  project id, so no real Firebase project or secret is needed.
- Mandatory artifacts in `docs/`: `project-rules.md`,
  `TASK_DECOMPOSITION.md` (WBS), `AI_FAILURE_AUDIT.md`; `.env.example` at the
  repo root; `public/llms.txt` for agents.
- Every subtask follows the 4-stage contract-first loop: Contract (spec in
  this file or the WBS) -> Fail test (committed red) -> Implement (minimal
  code to turn it green) -> Refactor (tests stay green).
- Never prompt the AI with a whole Exercise (one-shot prompting scores 0% on
  the Git & Audit rubric). One subtask per prompt.
- Out of scope (Tier 3): Redis Pub/Sub multi-node fan-out, server-side MCP.

### Banned legacy APIs

| Banned | Use instead |
|---|---|
| `class=` in JSX, reducers with side effects | `className`; pure `appReducer(state, action)` |
| One monolithic context holding state and setters | `AppStateContext` + `AppDispatchContext` |
| `useState('')` for arrays; slicing pages in a `useEffect` | `useState([])`; derive `totalPages` and visible items during render |
| `key={index}` | `key={item._id}` |
| Fixed `800px` containers | `100dvh`, `clamp()`, `@container` queries |
| `react-ticker`, Material-UI v4, `styled-components`, `phosphor-react` | CSS `@keyframes` marquee, CSS Modules, `lucide-react` |
| `object-fit: fill`; unguarded `video.play()` | `object-fit: cover`; `video.play().catch(...)` |
| `likes: String`; read-modify-write counters (`findById` -> `++` -> `save()`) | `endorsements: { type: Number, default: 0, min: 0 }`; atomic `$inc` |
| Mongoose callbacks, `useNewUrlParser` / `useUnifiedTopology` | `await` + `mongoose.connect(uri)` |
| `[messages]` in a socket effect's dependency array | `[roomId, dispatch]` + `unbind_all()` / `unsubscribe()` / `disconnect()` |
| Firebase v8 `firebase.initializeApp()` / `firebase.auth()` | v10+ modular `initializeApp()` / `getAuth(app)` |
| Hardcoded keys, ports, connection strings | `process.env.*` / `import.meta.env.VITE_*` + `.env.example` |
| Mutating WebMCP tools without consent | `await client.requestUserInteraction(...)` before any write |

### Markup and accessibility

- Semantic JSX only; exactly one top-level `<main>`.
- Every input is paired with `<label htmlFor={id}>` from `useId()`.
- Every action `<button>` has `type="button"`; icon-only buttons have an
  `aria-label`; toggles expose `aria-pressed`.
- Touch targets at least 44x44 px; contrast at least 4.5:1; visible focus.
- `prefers-reduced-motion: reduce` stops the marquee.
- New chat messages are announced through `aria-live="polite"`.
- Responsive from 375px to 1440px with zero horizontal scroll; WCAG 2.2 AA.

### State and rendering

- Components are pure: `UI = f(props, state)`. App state lives in one pure
  `useReducer`; unknown actions return the same state object.
- Immutable updates only; derived data (filtered list, page slice, total
  pages) is computed during render, never synced through an effect.
- Async UI uses an explicit status (`'IDLE' | 'LOADING' | 'SUCCESS' |
  'ERROR'`). No boolean flag soup.
- Optimize only after profiling; `memo` is allowed where a checkpoint
  requires a component not to re-render.

### Effects and memory safety

- Every observer, timer, listener, socket, or fetch inside `useEffect`
  returns a cleanup (`observer.disconnect()`, `controller.abort()`,
  `pusher.disconnect()`, `unregisterTool()`).
- Fetches use `AbortController`; an `AbortError` never sets the `ERROR`
  state. Dependency arrays are honest.

### Server and API contract

- The API contract is written before the code; handlers return JSON with an
  explicit status. Request bodies are whitelisted and validated (400).
- Counters change only through atomic operators (`$inc`).
- CORS allows only the client origin read from the environment.
- Writes to chat require a valid Firebase ID token
  (`Authorization: Bearer <token>`), otherwise 401 before MongoDB is
  touched.

### Agentic web (WebMCP)

- Tools are registered with `navigator.modelContext.registerTool()` only
  when `'modelContext' in navigator`, and removed with `unregisterTool()` on
  unmount. Read-only tools set `readOnlyHint: true`.
- Every mutating tool awaits `client.requestUserInteraction()` and aborts
  when the user declines. WebMCP is not shipped in stable browsers yet, so
  its shape follows the slide contract and is verified with a test double;
  the AI must say so instead of inventing extra API.

### Evaluation (keep the repo defensible at all times)

- Live defense (Block 5): AI tools closed; split-context hierarchy and
  zero-effect pagination defended; DevTools Network proves exactly one
  WebSocket across 15+ messages; an injected bug in the reducer or stream
  fixed within 90 seconds. Challenge bank A-D on slide 28.
- AI failure audit (15% of the lab grade): every broken AI output logged in
  `docs/AI_FAILURE_AUDIT.md` with root cause, proof and the manual fix
  (slide 29 lists the five expected hallucinations).
- Committing a secret costs 20 points: `.env` stays ignored.

---

## 6. In-class Rules: Sprints 1-3 (180-minute session)

The slides mandate no exact commit messages; `TASK_DECOMPOSITION.md` is the
source. Commit scope is the sprint (`sprint1`, `sprint2`, `sprint3`).

### Sprint 1: #JusticeForHimassTanVuu Evidence Dashboard Shell (Ex 0.1, 0.2)

- `appReducer` is pure; state `{ theme, activeTab, activeRoom,
  evidenceList, filterTag, currentPage, pageSize, messages }`.
- `AppProvider` puts `state` in `AppStateContext` and `dispatch` in
  `AppDispatchContext`; `useAppState()` / `useAppDispatch()` throw outside
  the provider. `document.documentElement.dataset.theme` is synced in an
  effect on `[state.theme]` only.
- `EvidenceGrid` derives the filtered list, the page slice and
  `totalPages` during render (`useMemo` per slide 23), keys by `item._id`,
  and clamps an out-of-range page. Changing the filter resets to page 1 in
  the reducer, not in an effect.
- Layout uses `100dvh`, `@container` queries and 44px targets.
- Checkpoint: React Profiler shows `ThemeToggle` does not render when the
  page changes; at least 2 atomic commits.

### Sprint 2: Handcam POV 60fps Reels & Atomic Petition Counter (Ex 1.1, 1.2)

- `EvidenceReel` schema per slide 25 (`title`, `videoUrl`, `fps`,
  `verticalRecoilDeg`, `endorsements` Number min 0, `timestamps`, index
  `{ createdAt: -1, endorsements: -1 }`).
- `GET /api/v2/reels` lists reels; `PATCH /api/v2/reels/:id/endorse`
  increments with `findByIdAndUpdate(id, { $inc: { endorsements: 1 } },
  { new: true, runValidators: true })`: 200 with the document, 404 for an
  unknown id, 400 for a malformed id.
- `ReelCard`: `IntersectionObserver({ threshold: 0.75 })` plays with
  `play().catch()` (falls back to muted) and pauses offscreen; observer
  disconnected on unmount. Feed is `100dvh` with
  `scroll-snap-type: y mandatory`; video `object-fit: cover`; marquee with
  `translate3d` and a reduced-motion stop; playback and endorse buttons are
  accessible.
- Checkpoint: rapid scrolling leaves at most one video playing; N
  simultaneous endorse requests raise the counter by exactly N.

### Sprint 3: Real-Time Agentic Web Chat Workspace (Ex 2.1, 2.2, 3.1, 3.2)

- `Message` schema: `roomId`, `senderUid`, `senderName`, `role`, `text`,
  `timestamps: true`. `GET /api/rooms/:roomId/messages` lists a room;
  `POST /api/rooms/:roomId/messages` requires a verified token (401), takes
  only `text` from the body (400 if blank or over 500 characters) and the
  sender from the token.
- A Change Stream on messages (`$match` insert) triggers
  `room-<roomId>` / `chat-message` with the document `_id`; on stream error
  it reopens after a delay.
- `useRealtimeRoom(roomId)` opens one Pusher connection per room, binds
  `chat-message` to `dispatch({ type: 'APPEND_MESSAGE' })`, deps
  `[roomId, dispatch]`, cleanup `unbind_all` + `unsubscribe` + `disconnect`.
  The reducer drops duplicate `_id`s.
- WebMCP: `searchEvidenceClips` (read-only) and `sendSupportMessage`
  (mutating, consent-gated), both unregistered on unmount; `public/llms.txt`
  documents the API, limits and agent policy.
- Checkpoint: exactly one WebSocket across 10+ messages; new messages
  announced with `aria-live="polite"`; agent posts wait for consent.

---

## 7. Homework Common Rules (apply to sections 8-10)

- Same repo as the In-class sprints; the submitted In-class state is frozen
  at tag `inclass-submission`.
- Branch workflow: one branch per homework (`hw1/telemetry-reels`,
  `hw2/webmcp-copilot`, `hw3/multiroom-deploy`), each cut from `main` after
  the previous homework is merged. Each homework ends in one pull request,
  merged with a merge commit (no squash, no rebase) so every atomic commit
  stays in `main`. Nothing is merged before its verification task is done,
  and I approve every merge.
- Commit scope is the homework id (`hw1`, `hw2`, `hw3`). The slides mandate
  no exact homework commit messages; `TASK_DECOMPOSITION.md` is the source.
- The active tab is mirrored in the URL (`?tab=evidence|reels|chat`) so each
  homework has its own link on the deployed site; an unknown value falls
  back to `evidence`.
- Homework code may change In-class modules only when a WBS task says so
  and why (for example HW 1 replacing the non-idempotent endorse route).
- New dependencies only when a WBS task names them. No schema library: agent
  input is checked by our own JSON Schema validator (section 9).
- The contract-first loop of section 5 applies: logic gets a test committed
  red (missing module, then assertion-level against a throwaway stub)
  before the implementation.
- Every homework logs its own AI defects in `docs/AI_FAILURE_AUDIT.md`,
  continuing the shared numbering and naming the homework in the title,
  e.g. `## AI Failure 05 (HW 1): ...`. HW 3 adds the post-mortem.
- Case data for Himass and TanVuu (ban timeline of 2026-09-23, telemetry,
  tournament stages) is a fictional training case; the UI says so.

### Deployment (used by HW 3, live demo for all three)

- One Render web service runs Express and serves the built client from
  `dist/` (same origin). Production services: MongoDB Atlas (replica set,
  so Change Streams work), Pusher Channels, a real Firebase project with
  Google sign-in and the Render domain in its authorized domains.
- I create every account and enter every secret in the Render dashboard
  myself. Secrets (`MONGODB_URI`, `PUSHER_SECRET`) live only there; the
  repo holds `.env.example` with placeholders. Firebase web config values
  are public by design and are build-time `VITE_*` variables.
- `firebase-admin` verifies ID tokens with the project id only, so no
  service-account key is needed anywhere.
- Express sets `trust proxy` behind Render so `req.ip` is the client
  address.

---

## 8. HW 1 Rules: #JusticeForHimassTanVuu Telemetry Reels Platform

Source: slide 19 (spec) and slide 30 (code contract). Where they differ,
the code contract wins.

### Scope

- `EvidenceReel` gains `player` (`himass` | `tanvuu`), `stage`
  (`group-stage` | `semi-final` | `grand-final`), `zone` (server region) and
  `syncOffsetMs` (Number); seed data follows the fictional case.
- Reels tab filters by player and stage. Filters live in the URL
  (`?tab=reels&player=&stage=`); the list is fetched once per tab visit
  with `AbortController` and filtered during render, with no effect that
  copies a filtered list into state.
- `RecoilTelemetryHud({ telemetry, zone })` overlays each reel with `fps`,
  `verticalRecoilDeg`, `syncOffsetMs`, the zone delta and a badge. The
  badge and delta come from pure functions:

```js
// badge: fps >= 59.4 -> 'NOMINAL'; fps >= 55 -> 'MARGINAL'; else 'DESYNC'
const regionalVariance = useMemo(
  () => calcZoneDelta(verticalRecoilDeg, zone),
  [verticalRecoilDeg, zone]
);
```

- The badge is text plus colour (never colour alone); the HUD marquee is
  CSS `@keyframes` with `translate3d` and stops under reduced motion.

### Idempotent signature contract (slide 30)

```js
// models/AppealSignature.js
schema.index({ reelId: 1, voterHash: 1 }, { unique: true });
voterHash = sha256(req.ip + req.user.uid);
```

- `POST /api/v2/reels/:id/signatures` requires a verified Firebase token
  (401). 400 for a malformed id, 404 for an unknown reel (checked before
  any insert, so no orphan signature).
- Lifecycle: insert the signature; only if that succeeds,
  `findByIdAndUpdate(id, { $inc: { endorsements: 1 } }, { new: true })` and
  answer 201 with the reel. A duplicate key (`MongoServerError` code 11000)
  answers 409 with zero increment.
- N parallel requests from the same voter give exactly one signature and +1.
- The In-class `PATCH /api/v2/reels/:id/endorse` is removed, so no
  non-idempotent path to the counter remains; the Endorse button calls the
  signatures endpoint and needs sign-in.
- Known limit of the slide formula: the same account on a second network
  (different IP) gets a second signature. Kept as specified; recorded in
  VERIFICATION.

### Hard constraints

- Stable `_id` keys, `aria-pressed` toggles, 44 px targets, WCAG 2.2 AA,
  375 px with zero horizontal scroll; Lighthouse and axe as in Task 3.8.

---

## 9. HW 2 Rules: Agentic WebMCP Evidence & Chat Copilot

Source: slide 20 (spec) and slide 31 (code contract).

### Scope

- Read APIs: `GET /api/v2/reels/:id/telemetry` (sub-second samples: angle,
  desync, frame delta) and `GET /api/v2/reels/:id/ban-timeline` (fictional
  server ban log vs. the clip's handcam timestamps).
- Three tools registered in one `useEffect`, all unregistered on unmount,
  nothing registered without `'modelContext' in navigator`:

| Tool | Hint | Does |
|---|---|---|
| `queryEvidenceTelemetry({ reelId })` | `readOnlyHint: true` | fps stability, recoil and desync metrics |
| `compareBanTimeline({ reelId })` | `readOnlyHint: true` | ban log timestamps vs. handcam proof |
| `draftCommunityAppeal({ reelId, verifiedData })` | `readOnlyHint: false` | stages an appeal draft for the human |

- The In-class tools (`searchEvidenceClips`, `sendSupportMessage`) stay.
- `@webmcp/runtime` from slide 31 does not exist on npm (404): it is not
  installed. `client` is the second argument of `execute`, as in the
  In-class tools.

### Agentic safety

- Every tool has an `inputSchema` (JSON Schema, `additionalProperties:
  false`). A small in-repo validator checks input against it before
  `execute` does anything; invalid input throws without side effects.
- `draftCommunityAppeal` awaits `client.requestUserInteraction({ reason })`
  before staging, and staging only fills a draft the human must still
  send: the agent never posts on its own (zero silent mutations).
- Prompt-injection boundary: chat text and any server text returned to an
  agent is marked as untrusted data; agent input is sanitised (control
  characters and markup stripped, length capped) before it reaches the UI
  or the API.
- Read-only tools are limited to 100 calls per minute per page; the limit
  is enforced in the tool layer.
- `public/llms.txt` documents the tools, endpoints, limits and policy;
  `public/robots.txt` allows the site, disallows `/api/` and opts out of
  AI-training crawlers.

---

## 10. HW 3 Rules: Multi-Room Real-Time Chat & Production Deploy

Source: slide 21 (spec) and slide 32 (code contract).

### Scope

- Rooms: Community Appeal Hub (evidence verification) and "Hẹn Hò Nhưng
  Không Yêu" (Khiêm & Hương Giang tactical debate). Chat API, token guard,
  Change Stream and `useRealtimeRoom` come from the In-class sprints.
- Room list becomes a drawer below 600 px of the chat container:

```css
.chat-workspace-container { container-type: inline-size;
  container-name: chatWorkspace; }
@container chatWorkspace (max-width: 600px) {
  .chat-drawer { display: none; }
  .chat-drawer[aria-expanded="true"] { display: block; }
}
```

  driven by a toggle `<button aria-expanded aria-controls>`; the drawer
  closes after a room is picked and on Escape, returning focus to the
  toggle.
- Bubbles meet 4.5:1 (slide: background `#161F30`, text `#F8FAFC`)
  with a light-theme equivalent; toggle and send buttons at least 44 px.

### Production checklist

- Exactly one WebSocket across 20 messages, checked on the deployed URL.
- 401 for missing or forged tokens on the deployed API.
- Lighthouse Accessibility at least 95 on the deployed URL (target 100).
- Change Stream recovers after an error; the service restarts cleanly.
- No secret in git history; `.env.example` lists every variable.
- Deliverables: deployed URL, repo, `AI_FAILURE_AUDIT.md` with the HW 3
  post-mortem.
