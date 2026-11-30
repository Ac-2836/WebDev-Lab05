import { useEffect } from 'react';
import { postMessage } from '../api/chat.js';
import { useAppState } from '../context/AppProvider.jsx';
import { ROOMS, TEXT_MAX } from '../data/rooms.js';

// WebMCP is not in stable browsers yet: the tool shape follows the slide
// contract (registerTool / unregisterTool / client.requestUserInteraction).
export function useWebMcpTools() {
  const { evidenceList } = useAppState();

  useEffect(() => {
    if (!('modelContext' in navigator)) return undefined;
    const { modelContext } = navigator;

    modelContext.registerTool({
      name: 'searchEvidenceClips',
      description: 'Query FPS telemetry and handcam clips by player or tag',
      parameters: {
        type: 'object',
        properties: {
          player: { type: 'string', enum: ['himass', 'tanvuu'] },
          tag: { type: 'string', enum: ['recoil', 'handcam', 'telemetry'] },
        },
      },
      readOnlyHint: true,
      execute: async ({ player, tag } = {}) =>
        evidenceList.filter(
          (e) => (!player || e.player === player) && (!tag || e.tag === tag)
        ),
    });

    modelContext.registerTool({
      name: 'sendSupportMessage',
      description: 'Post a public appeal message to a chat room',
      parameters: {
        type: 'object',
        properties: {
          roomId: { type: 'string', enum: ROOMS.map((r) => r.id) },
          message: { type: 'string', maxLength: TEXT_MAX },
        },
        required: ['roomId', 'message'],
      },
      execute: async ({ roomId, message } = {}, client) => {
        const text = typeof message === 'string' ? message.trim() : '';
        if (!ROOMS.some((r) => r.id === roomId)) {
          throw new Error(`Unknown room: ${roomId}`);
        }
        if (!text || text.length > TEXT_MAX) {
          throw new Error(`Message must be 1-${TEXT_MAX} characters`);
        }
        // Human-in-the-loop: nothing is written until the user confirms.
        const confirmed = await client.requestUserInteraction({
          reason: `Post public appeal to room ${roomId}: "${text}"?`,
        });
        if (!confirmed) throw new Error('Action canceled by user');
        const saved = await postMessage(roomId, text);
        return { _id: saved._id };
      },
    });

    return () => {
      modelContext.unregisterTool('searchEvidenceClips');
      modelContext.unregisterTool('sendSupportMessage');
    };
  }, [evidenceList]);
}
