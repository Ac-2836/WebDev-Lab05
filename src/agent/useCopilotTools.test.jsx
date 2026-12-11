import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppProvider, useAppState } from '../context/AppProvider.jsx';
import { useCopilotTools } from './useCopilotTools.js';

const fetchTelemetry = vi.fn();
const fetchBanTimeline = vi.fn();
vi.mock('../api/reels.js', () => ({
  fetchTelemetry: (...args) => fetchTelemetry(...args),
  fetchBanTimeline: (...args) => fetchBanTimeline(...args),
}));

// Contract (slides 20, 31): with navigator.modelContext present, register
//   queryEvidenceTelemetry({ reelId })      readOnlyHint true
//   compareBanTimeline({ reelId })          readOnlyHint true
//   draftCommunityAppeal({ reelId, verifiedData: { summary, outcome } })
//                                            readOnlyHint false
// Every tool has an inputSchema and rejects invalid input before any call.
// Read tools return asUntrusted(data) and allow 100 calls per minute.
// draftCommunityAppeal awaits client.requestUserInteraction({ reason }) and
// only then stages a sanitised draft in app state (appealDraft); it never
// posts anything itself. All three are unregistered on unmount.
const REEL = 'a'.repeat(24);
const VALID_DRAFT = {
  reelId: REEL,
  verifiedData: { summary: 'Handcam covers the flag', outcome: 'review' },
};

function Probe() {
  useCopilotTools();
  const { appealDraft } = useAppState();
  return <output>{appealDraft ? JSON.stringify(appealDraft) : 'none'}</output>;
}

let modelContext;
const mount = () =>
  render(
    <AppProvider>
      <Probe />
    </AppProvider>
  );
const tool = (name) =>
  modelContext.registerTool.mock.calls
    .map(([t]) => t)
    .findLast((t) => t.name === name);
const consent = (answer) => ({
  requestUserInteraction: vi.fn(async () => answer),
});

beforeEach(() => {
  fetchTelemetry.mockReset().mockResolvedValue({ summary: { ok: 1 } });
  fetchBanTimeline.mockReset().mockResolvedValue({ comparison: null });
  modelContext = { registerTool: vi.fn(), unregisterTool: vi.fn() };
  Object.defineProperty(navigator, 'modelContext', {
    value: modelContext,
    configurable: true,
  });
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  delete navigator.modelContext;
});

describe('useCopilotTools', () => {
  it('registers nothing without navigator.modelContext', () => {
    delete navigator.modelContext;
    expect(() => mount()).not.toThrow();
  });

  it('registers three typed tools with the right hints', () => {
    mount();
    const hints = Object.fromEntries(
      ['queryEvidenceTelemetry', 'compareBanTimeline', 'draftCommunityAppeal']
        .map((name) => [name, tool(name)])
        .map(([name, t]) => [name, t.readOnlyHint])
    );
    expect(hints).toEqual({
      queryEvidenceTelemetry: true,
      compareBanTimeline: true,
      draftCommunityAppeal: false,
    });
    for (const name of Object.keys(hints)) {
      expect(tool(name).inputSchema.type).toBe('object');
    }
  });

  it('read tools fetch and return data marked untrusted', async () => {
    mount();
    const t = await tool('queryEvidenceTelemetry').execute({ reelId: REEL });
    expect(fetchTelemetry).toHaveBeenCalledWith(REEL);
    expect(t).toMatchObject({ untrusted: true, data: { summary: { ok: 1 } } });
    const b = await tool('compareBanTimeline').execute({ reelId: REEL });
    expect(fetchBanTimeline).toHaveBeenCalledWith(REEL);
    expect(b.untrusted).toBe(true);
  });

  it('rejects invalid input before any network call', async () => {
    mount();
    await expect(
      tool('queryEvidenceTelemetry').execute({ reelId: '../admin' })
    ).rejects.toThrow(/reelId/);
    await expect(
      tool('compareBanTimeline').execute({ reelId: REEL, extra: 1 })
    ).rejects.toThrow(/extra/);
    expect(fetchTelemetry).not.toHaveBeenCalled();
    expect(fetchBanTimeline).not.toHaveBeenCalled();
  });

  it('limits read tools to 100 calls per minute', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-11T10:00:00Z'));
    mount();
    const query = tool('queryEvidenceTelemetry');
    for (let i = 0; i < 100; i += 1) await query.execute({ reelId: REEL });
    await expect(query.execute({ reelId: REEL })).rejects.toThrow(/rate/i);
    expect(fetchTelemetry).toHaveBeenCalledTimes(100);
    vi.setSystemTime(new Date('2026-12-11T10:01:01Z'));
    await expect(query.execute({ reelId: REEL })).resolves.toBeTruthy();
  });

  it('asks for consent before staging an appeal draft', async () => {
    mount();
    const client = consent(true);
    const result = await tool('draftCommunityAppeal').execute(
      {
        ...VALID_DRAFT,
        verifiedData: {
          summary: '<b>Handcam</b> covers‮ the flag',
          outcome: 'review',
        },
      },
      client
    );
    expect(client.requestUserInteraction).toHaveBeenCalledWith(
      expect.objectContaining({ reason: expect.any(String) })
    );
    expect(result).toEqual({ staged: true });
    const draft = JSON.parse(await screen.findByRole('status').then(
      (el) => el.textContent
    ));
    expect(draft).toEqual({
      reelId: REEL,
      outcome: 'review',
      text: 'Handcam covers the flag',
    });
  });

  it('stages nothing when the user declines', async () => {
    mount();
    await expect(
      tool('draftCommunityAppeal').execute(VALID_DRAFT, consent(false))
    ).rejects.toThrow('Action canceled by user');
    expect(screen.getByRole('status').textContent).toBe('none');
  });

  it('rejects an invalid draft before asking for consent', async () => {
    mount();
    const client = consent(true);
    await expect(
      tool('draftCommunityAppeal').execute(
        { ...VALID_DRAFT, verifiedData: { summary: 'x', outcome: 'unban' } },
        client
      )
    ).rejects.toThrow(/outcome/);
    expect(client.requestUserInteraction).not.toHaveBeenCalled();
    expect(screen.getByRole('status').textContent).toBe('none');
  });

  it('unregisters all three tools on unmount', () => {
    const { unmount } = mount();
    unmount();
    const names = modelContext.unregisterTool.mock.calls.map(([n]) => n);
    expect(names).toEqual(
      expect.arrayContaining([
        'queryEvidenceTelemetry',
        'compareBanTimeline',
        'draftCommunityAppeal',
      ])
    );
  });
});
