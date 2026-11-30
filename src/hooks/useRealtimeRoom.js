import { useEffect } from 'react';
import Pusher from 'pusher-js';
import { useAppDispatch } from '../context/AppProvider.jsx';

const env = import.meta.env;

// Self-hosted Pusher-protocol server (soketi) when VITE_PUSHER_HOST is set.
const SOCKET_OPTIONS = env.VITE_PUSHER_HOST
  ? {
      wsHost: env.VITE_PUSHER_HOST,
      wsPort: Number(env.VITE_PUSHER_PORT),
      forceTLS: false,
      enabledTransports: ['ws'],
    }
  : {};

// One socket per room. Deps are [roomId, dispatch] only: putting messages
// here would tear the socket down and reconnect on every incoming frame.
export function useRealtimeRoom(roomId) {
  const dispatch = useAppDispatch();

  useEffect(() => {
    const pusher = new Pusher(env.VITE_PUSHER_KEY, {
      cluster: env.VITE_PUSHER_CLUSTER,
      ...SOCKET_OPTIONS,
    });
    const channelName = `room-${roomId}`;
    const channel = pusher.subscribe(channelName);
    channel.bind('chat-message', (data) => {
      dispatch({ type: 'APPEND_MESSAGE', payload: data });
    });

    return () => {
      channel.unbind_all();
      pusher.unsubscribe(channelName);
      // pusher-js writes frames on a 0 ms timer; closing in the same tick
      // sends the unsubscribe frame into a closing socket. Queue after it.
      setTimeout(() => pusher.disconnect(), 0);
    };
  }, [roomId, dispatch]);
}
