# VERIFICATION.md: Lab 05 In-class

Screenshots stay in the git-ignored `evidence/` folder. Checks ran on
2026-12-01 against the local stack: MongoDB 8 replica set (`lab5-mongo`),
soketi (`lab5-soketi`), the Firebase Auth Emulator (`demo-lab5`), the API
(`npm run server`) and the client. Browser checks used Playwright (Chromium).

## Automated tests

`npm test`: 33 tests in 6 files, all green.

| File | Covers |
|---|---|
| `src/context/app-reducer.test.js` | Pure reducer: theme, tab, page, filter resets page, room, duplicate `_id`, unknown action |
| `src/components/paginate.test.js` | Filter + slice + total pages + clamping, no mutation |
| `server/reels/reels-api.test.js` | List, +1, 404, 400, 25 parallel endorsements = 25, `min: 0` |
| `server/chat/chat-api.test.js` | 401 without/forged token (nothing written), 400, 404, sender from token, room history |
| `src/hooks/useRealtimeRoom.test.jsx` | One client per room, 12 messages on one socket, duplicate ignored, full teardown on room change and unmount |
| `src/hooks/useWebMcpTools.test.jsx` | No-op without `modelContext`, read-only search, consent before post, decline posts nothing, unknown room rejected, unregister on unmount |

## Sprint 1: Evidence dashboard shell

| Check | Result |
|---|---|
| `ThemeToggle` renders while changing page twice and the filter once (commit hook on the React DevTools global hook, dev build) | 0 renders (1 at mount, 1 more only when the theme is toggled) |
| `dataset.theme` follows the toggle | `dark` -> `light` |
| Filter `handcam` from page 3 | back to page 1, "Page 1 of 1", 5 cards |
| 375px width | no horizontal scroll; no console errors or warnings |

## Sprint 2: Reels and atomic endorse

| Check | Result |
|---|---|
| First reel visible | only video 1 playing |
| Six rapid scroll steps, then settle | only the last reel playing, the rest paused |
| Scroll back to top | only video 1 playing |
| `object-fit` / `scroll-snap-type` | `cover` / `y mandatory` |
| 20 parallel `PATCH .../endorse` from the browser | 0 -> 20, no lost update |
| Endorse button after that | shows 21 (server value) |

Sample clips in `public/reels/` are 4-second WebM files rendered from a
canvas, so the repo carries no third-party video.

## Sprint 3: Real-time agentic chat (production build)

| Check | Result |
|---|---|
| Forged bearer token on `POST /api/rooms/appeal-hub/messages` | 401 |
| Emulator token, one insert | 201, exactly one `chat-message` event on `room-appeal-hub` with the same `_id` |
| WebSockets to soketi while sending 10 messages + 1 agent message | 1 opened, 1 open (no reconnects) |
| Switch room | old socket closed, new one opened: 1 open |
| Sign-in | Google provider through the Auth Emulator popup (`signInWithPopup`) |
| Messages log | `aria-live="polite"`; 14 -> 25 entries, no duplicate from optimistic echo + stream |
| WebMCP (test double for `navigator.modelContext`) | both tools registered; `searchEvidenceClips({ player: 'himass', tag: 'recoil' })` -> `ev-01`, `ev-07`, `ev-13` |
| `sendSupportMessage`, user declines | throws "Action canceled by user"; nothing posted |
| `sendSupportMessage`, user accepts | consent asked first, message posted and shown through the stream |
| 375px on Evidence, Reels, Chat | no horizontal scroll |

## Open observations

- Switching rooms or leaving the Chat tab logs "WebSocket is already in
  CLOSING or CLOSED state" once. A probe on `WebSocket.prototype.send`
  shows pusher-js sending `pusher:unsubscribe` from an event callback after
  the cleanup's `disconnect()` started closing the socket. The socket count
  stays correct. The root cause inside pusher-js is not confirmed yet, so it
  is not logged as an AI failure.
- In the dev server, `<StrictMode>` mounts effects twice, so DevTools shows
  one extra socket opened and closed at once. The single-socket check above
  uses the production build.
- WebMCP is not shipped in stable browsers; the tool shape follows the slide
  contract and was exercised through a test double, not a real agent.
- If the API runs as more than one process, each process opens its own
  Change Stream and broadcasts every insert once; the reducer drops the
  duplicates by `_id`.
