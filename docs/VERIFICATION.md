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
