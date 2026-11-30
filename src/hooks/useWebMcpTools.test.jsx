import { cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppProvider } from '../context/AppProvider.jsx';
import { useWebMcpTools } from './useWebMcpTools.js';

const postMessage = vi.fn();
vi.mock('../api/chat.js', () => ({
  postMessage: (...args) => postMessage(...args),
}));

// Contract (slides 15, 16, 27): with navigator.modelContext present,
// register searchEvidenceClips (readOnlyHint) and sendSupportMessage
// (mutating: awaits client.requestUserInteraction before any request);
// unregister both on unmount. Without modelContext, do nothing.
function Probe() {
  useWebMcpTools();
  return null;
}
const mount = () =>
  render(
    <AppProvider>
      <Probe />
    </AppProvider>
  );

let modelContext;
const toolNamed = (name) =>
  modelContext.registerTool.mock.calls.map(([t]) => t).find(
    (t) => t.name === name
  );

beforeEach(() => {
  postMessage.mockReset();
  modelContext = { registerTool: vi.fn(), unregisterTool: vi.fn() };
  Object.defineProperty(navigator, 'modelContext', {
    value: modelContext,
    configurable: true,
  });
});

afterEach(() => {
  cleanup();
  delete navigator.modelContext;
});

describe('useWebMcpTools', () => {
  it('does nothing when the browser has no modelContext', () => {
    delete navigator.modelContext;
    expect(() => mount()).not.toThrow();
  });

  it('registers a read-only evidence search', async () => {
    mount();
    const tool = toolNamed('searchEvidenceClips');
    expect(tool.readOnlyHint).toBe(true);
    const result = await tool.execute({ player: 'tanvuu' });
    expect(result.length).toBeGreaterThan(0);
    expect(result.every((c) => c.player === 'tanvuu')).toBe(true);
  });

  it('posts only after the user confirms', async () => {
    postMessage.mockResolvedValue({ _id: 'm1' });
    mount();
    const order = [];
    const client = {
      requestUserInteraction: vi.fn(async () => {
        order.push('consent');
        return true;
      }),
    };
    postMessage.mockImplementation(async () => {
      order.push('post');
      return { _id: 'm1' };
    });
    const tool = toolNamed('sendSupportMessage');
    await tool.execute({ roomId: 'appeal-hub', message: 'Free them' }, client);
    expect(order).toEqual(['consent', 'post']);
    expect(postMessage).toHaveBeenCalledWith('appeal-hub', 'Free them');
  });

  it('throws and posts nothing when the user declines', async () => {
    mount();
    const client = { requestUserInteraction: vi.fn(async () => false) };
    const tool = toolNamed('sendSupportMessage');
    await expect(
      tool.execute({ roomId: 'appeal-hub', message: 'Free them' }, client)
    ).rejects.toThrow('Action canceled by user');
    expect(postMessage).not.toHaveBeenCalled();
  });

  it('rejects an unknown room before asking for consent', async () => {
    mount();
    const client = { requestUserInteraction: vi.fn(async () => true) };
    const tool = toolNamed('sendSupportMessage');
    await expect(
      tool.execute({ roomId: 'admin', message: 'x' }, client)
    ).rejects.toThrow();
    expect(client.requestUserInteraction).not.toHaveBeenCalled();
    expect(postMessage).not.toHaveBeenCalled();
  });

  it('unregisters both tools on unmount', () => {
    const { unmount } = mount();
    unmount();
    const names = modelContext.unregisterTool.mock.calls.map(([n]) => n);
    expect(names).toEqual(
      expect.arrayContaining(['searchEvidenceClips', 'sendSupportMessage'])
    );
  });
});
