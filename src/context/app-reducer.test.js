import { describe, expect, it } from 'vitest';
import { appReducer, initialState } from './app-reducer.js';

describe('appReducer', () => {
  it('toggles the theme without touching other state', () => {
    const next = appReducer(initialState, { type: 'TOGGLE_THEME' });
    expect(next.theme).toBe(initialState.theme === 'dark' ? 'light' : 'dark');
    expect(next.evidenceList).toBe(initialState.evidenceList);
  });

  it('changes the page and the active tab', () => {
    const paged = appReducer(initialState, { type: 'SET_PAGE', page: 3 });
    expect(paged.currentPage).toBe(3);
    const tabbed = appReducer(paged, { type: 'SET_TAB', tab: 'chat' });
    expect(tabbed.activeTab).toBe('chat');
  });

  it('resets to page 1 when the filter changes', () => {
    const paged = { ...initialState, currentPage: 4 };
    const next = appReducer(paged, { type: 'SET_FILTER', tag: 'recoil' });
    expect(next.filterTag).toBe('recoil');
    expect(next.currentPage).toBe(1);
  });

  it('switches room and clears its messages', () => {
    const withMsg = { ...initialState, messages: [{ _id: 'm1' }] };
    const next = appReducer(withMsg, { type: 'SET_ROOM', roomId: 'b' });
    expect(next.activeRoom).toBe('b');
    expect(next.messages).toEqual([]);
  });

  it('appends messages immutably and ignores a duplicate _id', () => {
    const one = appReducer(initialState, {
      type: 'APPEND_MESSAGE',
      payload: { _id: 'm1', text: 'hi' },
    });
    expect(one.messages).toEqual([{ _id: 'm1', text: 'hi' }]);
    expect(initialState.messages).toEqual([]);
    const dup = appReducer(one, {
      type: 'APPEND_MESSAGE',
      payload: { _id: 'm1', text: 'hi' },
    });
    expect(dup).toBe(one);
  });

  it('loads a room history', () => {
    const list = [{ _id: 'a' }, { _id: 'b' }];
    const next = appReducer(initialState, {
      type: 'SET_MESSAGES',
      messages: list,
    });
    expect(next.messages).toBe(list);
  });

  it('returns the same state object for an unknown action', () => {
    expect(appReducer(initialState, { type: 'NOPE' })).toBe(initialState);
  });
});

describe('appReducer reel filters', () => {
  it('sets one filter and keeps the other', () => {
    const one = appReducer(initialState, {
      type: 'SET_REEL_FILTER',
      key: 'player',
      value: 'himass',
    });
    expect(one.reelFilters).toEqual({ player: 'himass', stage: '' });
    expect(initialState.reelFilters).toEqual({ player: '', stage: '' });
  });
});
