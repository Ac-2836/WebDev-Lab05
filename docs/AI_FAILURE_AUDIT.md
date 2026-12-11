# AI Failure Audit

## AI Failure 01: Pusher cleanup closes the socket before the unsubscribe frame is sent

- **AI Prompt:** Task 3.5: `useRealtimeRoom(roomId)` per slide 26, deps
  `[roomId, dispatch]`, cleanup `channel.unbind_all()` +
  `pusher.unsubscribe()` + `pusher.disconnect()`.
- **AI Generated Code:** `src/hooks/useRealtimeRoom.js` (commit `f311606`)
  calls the three cleanup steps back to back in the same tick:

  ```js
  return () => {
    channel.unbind_all();
    pusher.unsubscribe(channelName);
    pusher.disconnect();
  };
  ```

  The code copies the slide order but assumes `unsubscribe()` writes its
  frame immediately. In pusher-js 8 the WebSocket transport's `send()` wraps
  the write in `util.defer()` (a 0 ms `OneOffTimer`), so `disconnect()`
  closes the socket first and the deferred `pusher:unsubscribe` frame is
  written to a socket that is already closing.
- **Risk:** Every room switch and every time the Chat tab is left, the
  browser logs "WebSocket is already in CLOSING or CLOSED state". The
  socket count stays correct, but the cleanup contract is not honoured as
  written (the server never gets the unsubscribe frame), and the console is
  no longer clean for the live defense.
- **Detection Method / DevTools Proof:** Found during Task 3.8 on the
  production build: the console error appeared once per room switch. A
  wrapper around `WebSocket` logged the frames in order:
  `1695 #1 close() rs=1` -> `1700 #1 send {"event":"pusher:unsubscribe",...} rs=2`
  -> `1700 #1 closed`, so `close()` runs 5 ms before the send, which happens
  at `readyState` 2 (CLOSING). Source:
  `node_modules/pusher-js/dist/web/pusher.js`, transport `send(data)` ->
  `util.defer(() => this.socket.send(data))`.
- **Engineering Refactor / Manual Fix:** Keep all three slide steps, but
  queue `disconnect()` behind the deferred send:
  `setTimeout(() => pusher.disconnect(), 0)`. Timers with the same delay run
  in order, so the unsubscribe frame leaves before the socket closes. The
  hook test now waits for `disconnect()` and has a fake-timer case proving
  `disconnect()` runs only after the pending frame (commit `24bbfae`).
- **Verification Evidence:** `npm test` 34/34. Production build, Chat tab,
  4 room switches + leave Chat + return: 0 console errors or warnings,
  6 sockets opened over the session, 1 open at the end; 10 messages still
  arrive on a single socket.

## AI Failure 02: Scrollable chat log cannot be reached by keyboard

- **AI Prompt:** Task 3.5: realtime chat workspace; WCAG 2.2 AA, new
  messages announced with `aria-live="polite"`.
- **AI Generated Code:** `src/components/ChatWorkspace.jsx` (commit
  `f311606`) renders the message log as
  `<ol className={styles.log} aria-live='polite' aria-label=...>` while the
  CSS gives it a fixed height (`clamp(240px, 55dvh, 640px)`) and
  `overflow-y: auto`. The list holds only text, so nothing inside it can
  take focus, and the list itself was not focusable.
- **Risk:** Keyboard-only users cannot scroll back through the room history
  (WCAG 2.1.1 Keyboard). axe rates it serious, so the WCAG 2.2 AA target of
  the rubric is missed on the Chat tab.
- **Detection Method / DevTools Proof:** Found during Task 3.8. Lighthouse
  navigation mode only audits the first tab (Evidence, 100/100/100), so the
  Chat and Reels tabs were scanned with axe-core 4.14.1 (the engine behind
  Lighthouse Accessibility) through Playwright on the production build:
  `scrollable-region-focusable (serious) x1: ol` on Chat, at 375px and
  1350px, dark and light theme. Evidence and Reels had 0 violations.
- **Engineering Refactor / Manual Fix:** `tabIndex={0}` on the `<ol>`; it
  already has an accessible name (`aria-label`), and the global
  `:focus-visible` outline shows the focus (commit `fb21e79`).
- **Verification Evidence:** axe rerun: 0 violations on Evidence, Reels and
  Chat across 375px / 1350px and dark / light (12 scans). Keyboard check:
  focus the log, press End, `scrollTop` 0 -> 1028. `npm test` 34/34.

## AI Failure 03: Reels feed height guessed with a fixed offset

- **AI Prompt:** Task 2.3: `100dvh` vertical reels feed with
  `scroll-snap-type: y mandatory`, `object-fit: cover`, responsive 375px to
  1440px.
- **AI Generated Code:** `src/components/Reels.module.css` (commit
  `613e25b`) set `.feed { height: calc(100dvh - 9rem); }`. The 9rem was a
  guess for "header + heading + padding" and was never measured; the header
  wraps to two lines below about 560px, so the real offset changes with the
  width.
- **Risk:** The feed is taller than the space left on screen, so the page
  itself scrolls and the reel's action bar (playback and Endorse) sits on or
  under the bottom edge. A reel that never reaches 75% visibility would also
  never autoplay on a short screen.
- **Detection Method / DevTools Proof:** Found while taking the Task 3.8
  screenshots: the Endorse button touched the bottom edge at 1280x860.
  Measured on the production build:
  `document.documentElement.scrollHeight - innerHeight` = 25 px at
  1280x860 and 57 px at 375x812 / 375x667 (header 61 px vs 93 px).
- **Engineering Refactor / Manual Fix:** No magic number: `#root` is a
  `min-height: 100dvh` flex column, `main` and the reels `<section>` grow
  with `flex: 1`, and the feed takes the rest with `flex: 1 1 0`
  (`min-height: 320px` as a floor) (commit `2bd8ed7`).
- **Verification Evidence:** Reels tab page overflow 0 px at 1440x900,
  1280x860, 375x812 and 375x667; action bar bottom inside the feed at every
  size; reel 1 autoplays, the others stay paused; no horizontal scroll on
  any tab. `npm test` 34/34.

## AI Failure 04: Reel list order depends on equal createdAt values

- **AI Prompt:** Task 2.2: `GET /api/v2/reels` lists reels; seed the
  sample reels.
- **AI Generated Code:** `server/reels/routes.js` (commit `08c4ee5`) sorts
  with `.sort({ createdAt: 1 })` only, while `server/reels/seed.js` inserts
  all reels in one `insertMany`, so they get the same or nearly the same
  `createdAt` (3 of 4 share `2026-11-30T17:09:01.520Z`).
- **Risk:** MongoDB does not define an order between equal sort keys, so the
  feed showed the reels out of seed order (Beryl #4 before Miramar #2), and
  the order the client sees can differ from a later request. An action
  keyed by list position (a test, or an agent that says "endorse the third
  reel") can hit the wrong reel.
- **Detection Method / DevTools Proof:** Found during Task 3.8: the
  screenshot of "reel 3 endorsed" showed the count on a different reel.
  `db.evidencereels.find()` showed the shared `createdAt`, and
  `GET /api/v2/reels` returned `Himass handcam, TanVuu Beryl, Himass M416,
  TanVuu handcam` instead of the seed order.
- **Engineering Refactor / Manual Fix:** Tie-break on the primary key:
  `.sort({ createdAt: 1, _id: 1 })`; ObjectIds grow in insert order. New
  regression test inserts six reels with one fixed `createdAt` and expects
  insertion order; it fails on the old sort and passes on the new one
  (commit `8d97343`).
- **Verification Evidence:** `npm test` 35/35. Three consecutive
  `GET /api/v2/reels` calls on the restarted API return the seed order
  (Erangel, Miramar, M416, Beryl).

## AI Failure 05 (HW 1): Zone delta test assumed a rounding rule at a .x5 midpoint

- **AI Prompt:** Task H1.5: fail test for `calcZoneDelta(deg, zone)`,
  "deg minus the zone baseline, rounded to 0.1 degree".
- **AI Generated Code:** `src/components/telemetry.test.js` (commit
  `7efc496`) expected
  `calcZoneDelta(ZONE_BASELINE_DEG.NA - 1.25, 'NA')` to be `-1.3`. The
  value sits exactly on a rounding midpoint (-12.5 tenths), and the test
  silently assumed "round half away from zero", a rule the contract never
  states.
- **Risk:** The test cannot tell a correct implementation from a wrong one:
  `Math.round` (half towards +infinity, the documented JS behaviour) gives
  `-1.2`, so a correct `calcZoneDelta` fails, and anyone "fixing" it would
  bend the implementation to an unstated rule.
- **Detection Method / DevTools Proof:** Found while implementing H1.6:
  5/6 telemetry tests green, 1 red with `expected -1.2 to be -1.3`.
  `node -e` check: `(15.2 - 1.25) - 15.2` is exactly `-1.25`,
  `Math.round(-12.5) / 10` is `-1.2`.
- **Engineering Refactor / Manual Fix:** The test uses values away from a
  midpoint (`-1.26` -> `-1.3`, `+0.44` -> `+0.4`) and says why in a
  comment; the implementation keeps `Math.round` (commit `d256cf9`).
- **Verification Evidence:** `npm test`: telemetry 6/6 and the full suite
  green after the HUD commit `21fef70`.

## AI Failure 06 (HW 1): One identical complementary landmark per reel

- **AI Prompt:** Task H1.6: `RecoilTelemetryHud` overlay per slide 30,
  WCAG 2.2 AA.
- **AI Generated Code:** `src/components/RecoilTelemetryHud.jsx` (commit
  `21fef70`) wrapped every HUD in `<aside aria-label='Recoil telemetry'>`.
  The feed renders one HUD per reel, so the page held four complementary
  landmarks with the same name.
- **Risk:** Screen-reader users navigating by landmark get four identical
  "Recoil telemetry" entries with no way to tell which reel each belongs
  to; the WCAG 2.2 AA target of the rubric is missed on the Reels tab.
- **Detection Method / DevTools Proof:** Found during Task H1.8: axe-core
  4.14.1 on `/?tab=reels` (production build) reported
  `landmark-unique (moderate)` on `article:nth-child(1) > aside` at 375 px
  and 1350 px, dark and light theme.
- **Engineering Refactor / Manual Fix:** The HUD is a named group, not a
  landmark: `<div role='group'>` with the accessible name
  `Recoil telemetry: <reel title>`
  (commit `59b144b`).
- **Verification Evidence:** axe rerun: 0 violations at 375 px and 1350 px,
  dark and light; 0 `aside` elements on the tab; four groups named after
  their reels. `npm test` 57/57.

## AI Failure 07 (HW 3): Google sign-in hangs where popups are unavailable

- **AI Prompt:** Task 3.5 (In-class): Firebase v10 modular auth with
  `signInWithPopup`; reused by HW 1 (H1.4) for the Endorse button.
- **AI Generated Code:** `src/components/ChatWorkspace.jsx` (commit
  `f311606`) and `src/components/ReelCard.jsx` (commit `858b9ea`) call
  `signInWithPopup(auth, googleProvider)` with no fallback. Where a browser
  cannot open the popup, sign-in either fails with `auth/popup-blocked`
  shown as a raw error, or the page is replaced by the sign-in screen and
  the result never reaches the app.
- **Risk:** In-app browsers (links opened from Zalo or Messenger) and some
  mobile browsers block popups, so those users can never sign in, chat or
  endorse on the deployed site, with no useful message.
- **Detection Method / DevTools Proof:** Found when opening the local
  production build in the Claude desktop browser pane, which loads
  `window.open` targets in the same tab: after picking an account the Auth
  Emulator page showed "Auth Emulator Internal Error: No matching frame" and
  the app stayed signed out. Reproduced in Chromium by making
  `window.open` return `null` (a blocked popup): Firebase rejects with
  `auth/popup-blocked` and nothing else happens.
- **Engineering Refactor / Manual Fix:** `src/lib/sign-in.js`:
  `signInWithGoogle()` tries the popup and falls back to
  `signInWithRedirect` on `auth/popup-blocked` or
  `auth/operation-not-supported-in-environment`; other errors (a closed
  popup) still reach the caller. `AppShell` calls
  `completeRedirectSignIn()` (`getRedirectResult`) once on load and shows
  any redirect error in a `role="alert"` line. Chat and the Endorse
  button use the helper (commit `2eca235`).
- **Verification Evidence:** `src/lib/sign-in.test.js` 5/5 (popup user,
  redirect on both codes, closed popup rethrown, redirect result and its
  error); `npm test` 91/91. Chromium with `window.open` returning
  `null`: Chat -> emulator sign-in page -> back to `?tab=chat` signed in;
  Reels Endorse -> back to `?tab=reels` signed in, next click "Endorsed 1".
  Normal popup sign-in unchanged, 0 console errors. The Claude browser pane
  itself still cannot complete a popup started there, because it never
  raises `auth/popup-blocked`; regular browsers are not affected.

## AI Failure 08 (HW 3): Lockfile rejected by `npm ci` on Render

- **AI Prompt:** Task H3.3: deploy one Render web service with build
  command `npm ci --include=dev && npm run build`.
- **AI Generated Code:** `package-lock.json` (commit `675035e`, written by
  the local npm 11.5.2) and the build command in `docs/DEPLOYMENT.md`
  (commit `f80f5dc`). Render's Node 22.24.0 ships npm 10, which expects
  lock entries for the optional peer `gcp-metadata@5` of the `mongodb`
  driver and its sub-dependencies; npm 11 had left them out.
- **Risk:** The first deploy fails at the install step, so nothing is
  published; local `npm ci` with npm 11 passed and hid the problem.
- **Detection Method / DevTools Proof:** Render build log: `npm error code
  EUSAGE ... package.json and package-lock.json ... are in sync` with
  `Missing: gcp-metadata@5.3.0 from lock file` and 8 more packages.
  Reproduced locally with `npx npm@10 ci --dry-run --include=dev` on a
  copy of the two files: same error.
- **Engineering Refactor / Manual Fix:** Regenerated the lockfile with
  `npx npm@10 install --package-lock-only` (commit `a1d9f3c`): 128 added
  lines, no installed version changed.
- **Verification Evidence:** `npm ci --dry-run` passes with both npm 10
  and npm 11; a clean clone runs the exact Render build command under
  npm 10 (`npm ci --include=dev && npm run build`, `built in 611ms`);
  `npm test` 91/91.

## HW 3 post-mortem: production deploy

- **Outcome:** Live at <https://webdev-lab05-24520614.onrender.com>. On the
  deployed URL: 20 messages on 1 WebSocket, 401 for missing and forged
  tokens, Lighthouse Accessibility 100 on every tab and preset, no secret
  in git history (details in `docs/VERIFICATION.md`, H3.5).
- **What broke:** Two AI defects reached HW 3. Sign-in had no path when
  popups are unavailable (Failure 07, found before deploy) and the
  lockfile written by npm 11 was rejected by Render's npm 10 (Failure 08,
  found by the first deploy). One setup step was missed by hand: the Render
  host was not yet in Firebase Authorized domains, so the first sign-in
  returned `auth/unauthorized-domain`.
- **Why the local checks missed them:** Both defects depend on the
  environment, not the code paths the tests cover: the browser's popup
  support and the npm version on the build machine. The local dry run
  used the same browser and the same npm as development.
- **What held:** Same-origin serving needed no CORS or `VITE_API_URL`
  change; the token guard, idempotent signatures and Change Stream to
  Pusher pipeline behaved on Atlas and hosted Pusher exactly as on the
  local replica set and soketi.
- **Next time:** Run the build command with the host's npm
  (`npx npm@10 ci`) before the first deploy, and add the host to the auth
  provider's allowed domains in the same step that creates the service.
