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
