import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppProvider, useAppState } from '../context/AppProvider.jsx';
import { useRealtimeRoom } from './useRealtimeRoom.js';

// Test double for pusher-js: records every client and its channel calls.
const clients = [];
vi.mock('pusher-js', () => ({
  default: class FakePusher {
    constructor(key, options) {
      this.key = key;
      this.options = options;
      this.handlers = {};
      this.channel = {
        bind: vi.fn((event, fn) => {
          this.handlers[event] = fn;
        }),
        unbind_all: vi.fn(),
      };
      this.subscribe = vi.fn(() => this.channel);
      this.unsubscribe = vi.fn();
      this.disconnect = vi.fn();
      clients.push(this);
    }
  },
}));

function Room({ roomId }) {
  useRealtimeRoom(roomId);
  const { messages } = useAppState();
  return (
    <ul>
      {messages.map((m) => (
        <li key={m._id}>{m.text}</li>
      ))}
    </ul>
  );
}

const renderRoom = (roomId) =>
  render(
    <AppProvider>
      <Room roomId={roomId} />
    </AppProvider>
  );

const emit = (client, payload) =>
  act(() => client.handlers['chat-message'](payload));

beforeEach(() => {
  clients.length = 0;
});
afterEach(cleanup);

describe('useRealtimeRoom', () => {
  it('opens one client and subscribes to room-<roomId>', () => {
    renderRoom('appeal-hub');
    // StrictMode is off here, so exactly one client per mount.
    expect(clients).toHaveLength(1);
    expect(clients[0].subscribe).toHaveBeenCalledWith('room-appeal-hub');
    expect(clients[0].channel.bind).toHaveBeenCalledWith(
      'chat-message',
      expect.any(Function)
    );
  });

  it('keeps the same socket while messages arrive', () => {
    renderRoom('appeal-hub');
    for (let i = 1; i <= 12; i += 1) {
      emit(clients[0], { _id: `m${i}`, text: `message ${i}` });
    }
    expect(screen.getAllByRole('listitem')).toHaveLength(12);
    expect(clients).toHaveLength(1);
    expect(clients[0].disconnect).not.toHaveBeenCalled();
  });

  it('ignores a duplicate event for the same _id', () => {
    renderRoom('appeal-hub');
    emit(clients[0], { _id: 'm1', text: 'once' });
    emit(clients[0], { _id: 'm1', text: 'once' });
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
  });

  it('tears down fully when the room changes and on unmount', async () => {
    const { rerender, unmount } = renderRoom('appeal-hub');
    rerender(
      <AppProvider>
        <Room roomId='hen-ho' />
      </AppProvider>
    );
    const [first, second] = clients;
    expect(first.channel.unbind_all).toHaveBeenCalled();
    expect(first.unsubscribe).toHaveBeenCalledWith('room-appeal-hub');
    await vi.waitFor(() => expect(first.disconnect).toHaveBeenCalled());
    expect(second.subscribe).toHaveBeenCalledWith('room-hen-ho');

    unmount();
    expect(second.channel.unbind_all).toHaveBeenCalled();
    expect(second.unsubscribe).toHaveBeenCalledWith('room-hen-ho');
    await vi.waitFor(() => expect(second.disconnect).toHaveBeenCalled());
  });

  it('closes the socket only after the unsubscribe frame is queued', () => {
    vi.useFakeTimers();
    try {
      const { unmount } = renderRoom('appeal-hub');
      unmount();
      // pusher-js sends frames on a 0 ms timer, so disconnect must wait.
      expect(clients[0].unsubscribe).toHaveBeenCalled();
      expect(clients[0].disconnect).not.toHaveBeenCalled();
      vi.runAllTimers();
      expect(clients[0].disconnect).toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });
});
