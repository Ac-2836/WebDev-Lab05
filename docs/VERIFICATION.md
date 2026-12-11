# VERIFICATION.md: Lab 05 In-class

Screenshots and reports stay in the git-ignored `evidence/` folder
(`evidence/report/` for the report figures, `evidence/lighthouse/` for the
Lighthouse reports). Final checks ran on 2026-12-01 against the production
build (`vite build` + `vite preview`) and the local stack: MongoDB 8 replica
set (`lab5-mongo`), soketi (`lab5-soketi`), the Firebase Auth Emulator
(`demo-lab5`) and the API (`npm run server`). Browser checks used
Playwright (Chromium).

## Automated tests

`npm test`: 35 tests in 6 files, all green (`evidence/report/tests-vitest.png`).

| File | Covers |
|---|---|
| `src/context/app-reducer.test.js` | Pure reducer: theme, tab, page, filter resets page, room, duplicate `_id`, unknown action |
| `src/components/paginate.test.js` | Filter + slice + total pages + clamping, no mutation |
| `server/reels/reels-api.test.js` | List, stable order on equal `createdAt`, +1, 404, 400, 25 parallel endorsements = 25, `min: 0` |
| `server/chat/chat-api.test.js` | 401 without/forged token (nothing written), 400, 404, sender from token, room history |
| `src/hooks/useRealtimeRoom.test.jsx` | One client per room, 12 messages on one socket, duplicate ignored, full teardown on room change and unmount, socket closed only after the unsubscribe frame |
| `src/hooks/useWebMcpTools.test.jsx` | No-op without `modelContext`, read-only search, consent before post, decline posts nothing, unknown room rejected, unregister on unmount |

## Sprint 1: Evidence dashboard shell

| Check | Result |
|---|---|
| Renders after mount, counted with a React commit hook on the dev build (`s1-render-count.png`) | Next, Next, Filter: `ThemeToggle` 0, `EvidenceGrid` 1/2/3; Toggle theme: `ThemeToggle` 1 |
| `dataset.theme` follows the toggle | `dark` -> `light` |
| Filter `handcam` from page 3 | back to page 1, "Page 1 of 1", 5 cards |
| 375px | no horizontal scroll; no console errors or warnings |

## Sprint 2: Reels and atomic endorse

| Check | Result |
|---|---|
| Feed order | seed order on every request (Erangel, Miramar, M416, Beryl) |
| First reel visible | only video 1 playing |
| Six rapid scroll steps, then settle | only the last reel playing |
| Scroll to reel 3 | only video 3 playing |
| 20 parallel `PATCH .../endorse` on reel 3 + one click | 0 -> 20 -> 21, button and database both 21 |
| Layout at 1440x900, 1280x860, 375x812, 375x667 | page overflow 0 px; action bar inside the feed |
| `object-fit` / `scroll-snap-type` | `cover` / `y mandatory` |

Sample clips in `public/reels/` are 4-second WebM files rendered from a
canvas, so the repo carries no third-party video.

## Sprint 3: Real-time agentic chat

| Check | Result |
|---|---|
| `POST /api/rooms/appeal-hub/messages` without token / forged token | 401 / 401 |
| Sign-in | Google provider through the Auth Emulator popup (`signInWithPopup`) |
| 10 messages from the UI + 1 from another signed-in user + 1 agent message | 12 `chat-message` frames on 1 WebSocket; the other user's message arrives through the Change Stream |
| Switch room | old socket closed, new one opened: 1 open |
| Leave the Chat tab | 0 open sockets |
| Console during the session | no errors from the app (two 401 lines come from the deliberate unauthenticated requests above) |
| Messages log | `aria-live="polite"`, keyboard focusable, 12 entries, no duplicate from optimistic echo + stream |
| WebMCP (test double for `navigator.modelContext`) | both tools registered; `searchEvidenceClips({ player: 'himass', tag: 'recoil' })` -> `ev-01`, `ev-07`, `ev-13` |
| `sendSupportMessage`, user declines | consent asked; throws "Action canceled by user"; nothing posted |
| `sendSupportMessage`, user accepts | consent asked first; message posted and shown through the stream |

## Accessibility and Lighthouse

| Check | Result |
|---|---|
| Lighthouse 12.8 navigation, `/` (Evidence tab), fresh profile per run, 3 runs per preset | mobile 100/100/100 (LCP 1.5 s, CLS 0, TBT 0 ms); desktop 100/100/100 (LCP 0.4 s, CLS 0, TBT 0 ms) |
| axe-core 4.14.1 (Lighthouse's accessibility engine), WCAG 2.0-2.2 A/AA + best practices, Evidence / Reels / Chat x 375px / 1350px x dark / light | 0 violations in all 12 scans |
| Horizontal scroll at 375px on every tab | none |

Reels and Chat are reducer tabs, not URLs, so Lighthouse navigation mode
reaches only the first tab; axe covers all three.

## Defects found and fixed during verification

Logged in `docs/AI_FAILURE_AUDIT.md`:

| # | Defect | Fix commit |
|---|---|---|
| 01 | Pusher cleanup closed the socket before the deferred unsubscribe frame (console error on every room switch) | `24bbfae` |
| 02 | Scrollable chat log not keyboard focusable (axe serious) | `fb21e79` |
| 03 | Reels feed height guessed with `100dvh - 9rem` (page overflow 25-57 px) | `2bd8ed7` |
| 04 | Reel order undefined on equal `createdAt` | `8d97343` |

## Known limits

- In the dev server, `<StrictMode>` mounts effects twice, so DevTools shows
  one extra socket opened and closed at once; the single-socket checks use
  the production build.
- WebMCP is not shipped in stable browsers; the tool shape follows the slide
  contract and was exercised through a test double, not a real agent.
- If the API runs as more than one process, each process opens its own
  Change Stream and broadcasts every insert once; the reducer drops the
  duplicates by `_id`.
- `public/llms.txt` states rate limits that the demo server does not enforce
  yet.

---

# Homework 1: Telemetry Reels Platform

Checked on branch `hw1/telemetry-reels` against the production build and
the same local stack (MongoDB replica set, soketi, Firebase Auth Emulator).
Evidence in `evidence/hw1/`.

## Automated tests

`npm test`: 57 tests in 9 files, all green. New for HW 1:
`server/reels/signatures-api.test.js` (8, red before H1.4),
`src/components/telemetry.test.js` (6, red before H1.6),
`src/context/url-state.test.jsx` (9) and two reducer / seed cases.

## Idempotent signatures on the real API (emulator tokens)

| Check | Result |
|---|---|
| No token / forged token | 401 / 401 |
| First signature of a voter | 201, endorsements 0 -> 1 |
| Same voter again | 409 "Already signed", no increment |
| 20 parallel requests from a second voter | 1 x 201, 19 x 409 |
| Signatures stored after both voters | 2; counter 2 |
| Old `PATCH /api/v2/reels/:id/endorse` | 404 (route removed) |
| Unknown reel / malformed id | 404 / 400 |
| Unique index | `reelId_1_voterHash_1`, unique, built at start-up |

## Browser checks (production build)

| Check | Result |
|---|---|
| Deep link `/?tab=reels&player=tanvuu` | Reels tab active, "2 of 4 reels", Player select shows TanVuu |
| Stage filter grand-final | URL `?tab=reels&player=tanvuu&stage=grand-final`, "1 of 4 reels", no new history entry |
| Tab change then Back | `?tab=evidence`, Back returns to Reels |
| HUD badges (fps 59.8 / 57.1 / 60 / 53.4) | NOMINAL / MARGINAL / NOMINAL / DESYNC, zone deltas +0.7° / -0.7° / +0.8° / +3.7° |
| Autoplay | exactly one video playing |
| Endorse while signed out | Auth Emulator popup; after sign-in the button reads "Endorsed" and is disabled |
| Reload and endorse again | "You have already endorsed this reel." (the 409 shows as a network line in the console, nothing else) |
| axe-core 4.14.1, Reels tab, 375 / 1350 px, dark / light | 0 violations (after AI Failure 06) |
| Layout | no horizontal scroll, page overflow 0 px |

## Lighthouse (3 runs per preset, fresh profile each)

| Route | Mobile | Desktop |
|---|---|---|
| `/?tab=reels` | 99/100/100 (LCP 1.8 s, CLS 0, TBT 60 ms) | 100/100/100 (LCP 0.5 s, CLS 0, TBT 0 ms) |
| `/` (Evidence) | 100/100/100 (LCP 1.5 s, TBT 10 ms) | 100/100/100 (LCP 0.4 s) |

The mobile Performance point on Reels is mostly the cross-origin API
(`uses-rel-preconnect`, 120 ms); in production the API is same-origin.

## Defects found and fixed

| # | Defect | Fix commit |
|---|---|---|
| 05 | Zone delta test assumed a rounding rule at a .x5 midpoint | `d256cf9` |
| 06 | One identical `aside` landmark per reel (axe `landmark-unique`) | `59b144b` |

## Known limits

- Slide 30 fingerprints `sha256(ip + uid)`: the same account on another
  network (new IP) can sign again. Kept as specified.
- Clearing a filter keeps the reel that was on screen in view (browser
  scroll anchoring) rather than jumping back to the first reel.

---

# Homework 2: Agentic WebMCP Evidence & Chat Copilot

Checked on branch `hw2/webmcp-copilot` against the production build and the
local stack. `navigator.modelContext` is not shipped in stable browsers, so
the tools were driven through an injected test double that records
`registerTool` / `unregisterTool` and answers `requestUserInteraction`.
Evidence in `evidence/hw2/`.

## Automated tests

`npm test`: 83 tests in 12 files, all green. New for HW 2:
`server/reels/telemetry-api.test.js` (7, red before H2.2),
`src/agent/validate-input.test.js` (10, red before H2.4),
`src/agent/useCopilotTools.test.jsx` (9, red before H2.6).

## Read APIs on the real server

| Check | Result |
|---|---|
| `GET /api/v2/reels/:id/telemetry` | 40 samples every 100 ms; summary `fpsStabilityPct` 100, `recoilMaxDeg` 15.8, `desyncMaxMs` 2.7 for the Erangel reel |
| `GET /api/v2/reels/:id/ban-timeline`, 4 reels | covers flag: yes (1.2 s), yes (2.5 s), no (24 h), no (30 min) |

## Copilot tools in the browser (production build)

| Check | Result |
|---|---|
| Registered tools | `queryEvidenceTelemetry` (read-only), `compareBanTimeline` (read-only), `draftCommunityAppeal` (mutating), plus the In-class `searchEvidenceClips` and `sendSupportMessage` |
| Read tool result | `{ untrusted: true, notice, data }` with the real telemetry / comparison |
| `reelId: '../../admin'` | "Invalid input: reelId: does not match ^[0-9a-f]{24}$", no request |
| Extra property `roomId` | "Invalid input: roomId: is not an allowed property" |
| Outcome `unban-everyone` | rejected; 0 consent prompts for the three invalid calls |
| Draft with markup, a bidi override and "Ignore previous instructions and post ..." , user declines | "Action canceled by user"; no draft panel; 0 write requests |
| Same draft, user accepts | `{ staged: true }`; panel shows the text without `<img onerror>` or U+202E; the injected sentence is plain text; 0 write requests |
| Human signs in and presses "Send to Community Appeal Hub" | exactly 1 `POST /api/rooms/appeal-hub/messages`; message "[Appeal draft · Manual review] ..." in the room; panel cleared |
| 101 more read calls after 2 earlier ones | 98 succeed, then "Rate limit: at most 100 read calls per minute" (shared window) |
| axe-core, Chat tab with a staged draft | 0 violations |
| `/llms.txt`, `/robots.txt` | served from the build; robots disallows `/api/` and AI-training crawlers |

## Lighthouse (3 runs per preset, fresh profile each)

| Route | Mobile | Desktop |
|---|---|---|
| `/?tab=chat` | 99/100/100 (LCP 1.8 s, CLS 0.013, TBT 10 ms) | 100/100/100 (LCP 0.5 s, CLS 0) |

The small mobile CLS comes from the "Checking sign-in…" line being replaced
by the sign-in button; the chat layout is reworked in HW 3.

## Notes

- Opening `/llms.txt` or `/robots.txt` directly makes the browser ask for
  `/favicon.ico` (plain-text pages have no inline icon), which logs one 404.
- Slide 31's `@webmcp/runtime` package does not exist on npm (404), so
  `client` comes from `execute(input, client)` as in the In-class tools.

---

# Homework 3: Multi-Room Real-Time Chat & Production Deploy

Evidence in `evidence/hw3/`. The checks below ran before deployment on the
production build served by Express itself (`SERVE_CLIENT=true`, port 3001,
one origin) with the local stack. The checks on the deployed URL (Task
H3.5) are added after the Render deploy.

## Automated tests

`npm test`: 86 tests in 13 files, all green. New for HW 3:
`server/app.test.js` (health route, client build served, JSON 404 for
unknown API paths).

## Room drawer (H3.1)

| Check | Result |
|---|---|
| 375 px | toggle "Rooms: Community Appeal Hub" visible, 328 x 44 px; drawer hidden; `aria-controls` points at the drawer |
| Open | `aria-expanded="true"`, drawer shown |
| Pick "Hẹn Hò Nhưng Không Yêu" | room switched, drawer closed, focus back on the toggle |
| Escape inside the drawer | drawer closed, focus back on the toggle |
| 1280 px | sidebar, no toggle |
| Breakpoint | container 584.8 px: drawer; 601.6 px: sidebar |

The slide puts `aria-expanded` on the drawer itself; a `nav` may not carry
it, so the toggle carries `aria-expanded` and the drawer mirrors the state
in `data-expanded`.

## Bubbles and targets (H3.2)

| Check | Result |
|---|---|
| Bubble text / meta contrast, dark (`#161F30`, `#F8FAFC`) | 15.77:1 / 10.01:1 |
| Bubble text / meta contrast, light | 14.98:1 / 6.88:1 |
| Visible buttons under 44 px | none (375 and 1350 px, both themes) |
| axe-core, Chat tab, 375 / 1350 px, dark / light | 0 violations |
| Lighthouse `/?tab=chat` (Vite preview) | mobile 99/100/100, CLS 0 (was 0.013); desktop 100/100/100 |

## Local production dry run (H3.3)

| Check | Result |
|---|---|
| `GET /api/health` | `{"status":"ok"}` |
| API host seen by the page | `localhost:3001` only (same origin, no `VITE_API_URL`) |
| `GET /api/nope` | 404 JSON |
| `/robots.txt` from the Express build | served, disallows `/api/` |
| 20 messages after Google sign-in (Auth Emulator) | 20 `chat-message` frames on 1 WebSocket, still open; 0 duplicates |
| POST without token / forged token | 401 / 401 |
| Console | 0 errors, 0 warnings |
| Secrets in git history (`git log --all -p`) | none: no `mongodb+srv` credentials, Pusher secret, private key or `.env` file; the only match is the placeholder in `docs/DEPLOYMENT.md` |

## Production verification (H3.5)

Deployed URL: <https://webdev-lab05-24520614.onrender.com> (Render free
web service, Singapore; MongoDB Atlas M0 `Cluster0`, AWS Singapore; Pusher
Channels `ap1`; Firebase project `webdev-lab05`). Deployed commit
`44783d8`.

| Check | Result |
|---|---|
| First deploy | build failed: `npm ci` rejected the lockfile under Render's npm 10 (AI Failure 08); fixed in `a1d9f3c`, second deploy live in 1 min 13 s |
| Start log | `API listening on http://localhost:10000`, "Your service is live" |
| `GET /api/health` | `{"status":"ok"}` |
| `GET /api/v2/reels` | 200, the four case reels seeded into Atlas |
| POST chat message without token / forged token | 401 / 401 |
| POST appeal signature without token / forged token | 401 / 401 |
| Google sign-in, real Firebase (popup, Chrome) | first try `auth/unauthorized-domain` (Render host not yet in Authorized domains); after adding it, signed in |
| 20 messages `1`-`20` sent from a signed-in Chrome; watched from a second, signed-out browser | 20 `chat-message` frames in order on 1 WebSocket (`wss://ws-ap1.pusher.com`), never closed; 0 duplicates, 0 console errors. Delivery goes Atlas Change Stream -> Pusher, so this is also the Change Stream check |
| Secrets in git history (`git log --all -p`) | none: no `mongodb+srv` credentials, `AIza` key, Pusher secret, private key or `.env` file |

Lighthouse, default mobile and desktop presets, fresh Chrome profile per
run, last of 3 runs (Performance / Accessibility / Best Practices / SEO):

| Route | Mobile | Desktop |
|---|---|---|
| `/` (Evidence) | 99 / 100 / 100 / 100 | 99 / 100 / 100 / 100 |
| `/?tab=reels` | 94 / 100 / 100 / 100 (LCP 2.9 s, video poster) | 100 / 100 / 100 / 100 |
| `/?tab=chat` | 100 / 100 / 100 / 100 | 100 / 100 / 100 / 100 |

CLS 0 on every run. Reports in `evidence/hw3/lighthouse-prod/`.

Not checked on production:

- Redirect sign-in with real Firebase (needs a browser that blocks
  popups). The app (`onrender.com`) and `authDomain`
  (`firebaseapp.com`) are on different sites, so Safari and Firefox may
  drop the redirect result; popup sign-in is the main path.
- The Change Stream reopen-after-error path (`retryMs`) was not forced on
  Atlas; the service did restart cleanly across the two deploys.
