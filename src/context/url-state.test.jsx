import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AppProvider, useAppDispatch, useAppState } from './AppProvider.jsx';
import {
  readReelFilters,
  readTab,
  withReelFilters,
  withTab,
} from './url-state.js';

describe('readTab / withTab', () => {
  it('reads a known tab and falls back to evidence', () => {
    expect(readTab('?tab=reels')).toBe('reels');
    expect(readTab('?tab=chat&x=1')).toBe('chat');
    expect(readTab('?tab=admin')).toBe('evidence');
    expect(readTab('')).toBe('evidence');
  });

  it('sets the tab and keeps other parameters', () => {
    expect(withTab('?player=himass', 'reels')).toBe(
      '?player=himass&tab=reels'
    );
    expect(withTab('?tab=chat', 'evidence')).toBe('?tab=evidence');
  });
});

function Probe() {
  const { activeTab } = useAppState();
  const dispatch = useAppDispatch();
  return (
    <>
      <output>{activeTab}</output>
      <button
        type='button'
        onClick={() => dispatch({ type: 'SET_TAB', tab: 'reels' })}
      >
        reels
      </button>
    </>
  );
}

const mount = () =>
  render(
    <AppProvider>
      <Probe />
    </AppProvider>
  );

beforeEach(() => window.history.replaceState(null, '', '/'));
afterEach(cleanup);

describe('AppProvider tab <-> URL', () => {
  it('starts on the tab named in the URL', () => {
    window.history.replaceState(null, '', '/?tab=chat');
    mount();
    expect(screen.getByRole('status').textContent).toBe('chat');
  });

  it('starts on evidence for an unknown tab', () => {
    window.history.replaceState(null, '', '/?tab=nope');
    mount();
    expect(screen.getByRole('status').textContent).toBe('evidence');
  });

  it('pushes one history entry per tab change', () => {
    mount();
    const before = window.history.length;
    fireEvent.click(screen.getByRole('button', { name: 'reels' }));
    expect(window.location.search).toBe('?tab=reels');
    expect(window.history.length).toBe(before + 1);
  });

  it('follows back / forward through popstate', () => {
    window.history.replaceState(null, '', '/?tab=reels');
    mount();
    window.history.replaceState(null, '', '/?tab=chat');
    act(() => window.dispatchEvent(new PopStateEvent('popstate')));
    expect(screen.getByRole('status').textContent).toBe('chat');
  });
});

describe('reel filters in the URL', () => {
  it('reads known filters and ignores unknown values', () => {
    expect(readReelFilters('?player=himass&stage=grand-final')).toEqual({
      player: 'himass',
      stage: 'grand-final',
    });
    expect(readReelFilters('?player=bob&stage=finals')).toEqual({
      player: '',
      stage: '',
    });
  });

  it('writes filters, drops empty ones and keeps the tab', () => {
    expect(
      withReelFilters('?tab=reels&stage=semi-final', {
        player: 'tanvuu',
        stage: '',
      })
    ).toBe('?tab=reels&player=tanvuu');
  });

  it('starts with the filters from the URL', () => {
    window.history.replaceState(null, '', '/?tab=reels&player=tanvuu');
    function Filters() {
      const { reelFilters } = useAppState();
      return <output>{JSON.stringify(reelFilters)}</output>;
    }
    render(
      <AppProvider>
        <Filters />
      </AppProvider>
    );
    expect(screen.getByRole('status').textContent).toBe(
      '{"player":"tanvuu","stage":""}'
    );
  });
});
